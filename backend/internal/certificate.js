import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import path from "path";
import { ZipArchive } from "archiver";
import _ from "lodash";
import moment from "moment";
import { ProxyAgent } from "proxy-agent";
import tempWrite from "temp-write";
import error from "../lib/error.js";
import utils from "../lib/utils.js";
import { debug, ssl as logger } from "../logger.js";
import certificateModel from "../models/certificate.js";
import userModel from "../models/user.js";
import internalAuditLog from "./audit-log.js";
import internalAngie from "./angie.js";

// Angie's acme_client_path (see /etc/angie/angie.conf). Each ACME client keeps
// account.key, private.key and certificate.pem in its own subdirectory.
const acmeDataDir = "/data/acme";
// Angie status API, see /etc/angie/conf.d/status-api.conf
const angieApiSocket = "/run/angie/api.sock";
// Angie logs ACME errors to the http error log, see /etc/angie/angie.conf
const acmeErrorLog = "/data/logs/fallback_error.log";
// How long to wait for Angie to obtain a certificate before giving up
const acmeTimeout = (Number.parseInt(process.env.ACME_TIMEOUT, 10) || 180) * 1000;
const acmePollInterval = 2000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const omissions = () => {
	return ["is_deleted", "owner.is_deleted", "meta.certificate_key"];
};

const internalCertificate = {
	allowedSslFiles: ["certificate", "certificate_key", "intermediate_certificate"],
	intervalTimeout: 1000 * 60 * 60, // 1 hour
	interval: null,
	intervalProcessing: false,
	initTimer: () => {
		logger.info("ACME certificate sync timer initialized");
		internalCertificate.interval = setInterval(
			internalCertificate.syncAcmeCertificates,
			internalCertificate.intervalTimeout,
		);
		// And do this now as well
		internalCertificate.syncAcmeCertificates();
	},

	/**
	 * Angie requests and renews Let's Encrypt certificates on its own. This keeps every
	 * certificate row in step with what Angie has on disk: the expiry date of the current
	 * certificate, and an ACME client config for every certificate (so a lost config is
	 * written again and Angie takes over the certificate).
	 *
	 * @returns {Promise}
	 */
	syncAcmeCertificates: async () => {
		if (internalCertificate.intervalProcessing) {
			return;
		}
		internalCertificate.intervalProcessing = true;

		try {
			const certificates = await certificateModel
				.query()
				.where("is_deleted", 0)
				.andWhere("provider", "letsencrypt");

			let configsWritten = 0;
			for (const certificate of certificates) {
				try {
					if (!fs.existsSync(internalAngie.getAcmeConfigName(certificate.id))) {
						logger.warn(`Certificate #${certificate.id} had no ACME client config, writing it`);
						const email = await internalCertificate.getAcmeEmail(certificate);
						await internalAngie.generateAcmeClientConfig(certificate, { email });
						configsWritten++;
					}
					await internalCertificate.updateExpiryFromAcme(certificate);
				} catch (err) {
					logger.error(`Certificate #${certificate.id}: ${err.message}`);
				}
			}

			if (configsWritten) {
				await internalAngie.reload().catch((err) => {
					logger.error(`Could not reload Angie after writing ACME client configs: ${err.message}`);
				});
			}
			debug(logger, "Completed ACME certificate sync");
		} catch (err) {
			logger.error(err);
		} finally {
			internalCertificate.intervalProcessing = false;
		}
	},

	/**
	 * @param   {Number}  certificateId
	 * @returns {String}  the directory Angie keeps this certificate's ACME files in
	 */
	getAcmeCertDir: (certificateId) => `${acmeDataDir}/${internalAngie.getAcmeClientName(certificateId)}`,

	/**
	 * @param   {Number}  certificateId
	 * @returns {String}
	 */
	getAcmeCertFile: (certificateId) => `${internalCertificate.getAcmeCertDir(certificateId)}/certificate.pem`,

	/**
	 * The ACME account contact for a certificate: its owner's email address.
	 *
	 * @param   {Object}  certificate
	 * @returns {Promise<String|null>}
	 */
	getAcmeEmail: async (certificate) => {
		const user = await userModel.query().where("is_deleted", 0).andWhere("id", certificate.owner_user_id).first();
		return user?.email || null;
	},

	/**
	 * Reads the certificate Angie currently has for a certificate row and stores its expiry date.
	 *
	 * @param   {Object}  certificate
	 * @returns {Promise<Object|null>}  certificate info, or null when Angie has none yet
	 */
	updateExpiryFromAcme: async (certificate) => {
		const certFile = internalCertificate.getAcmeCertFile(certificate.id);
		if (!fs.existsSync(certFile)) {
			return null;
		}
		const certInfo = await internalCertificate.getCertificateInfoFromFile(certFile);
		const expiresOn = moment(certInfo.dates.to, "X").format("YYYY-MM-DD HH:mm:ss");
		const current = certificate.expires_on ? moment(certificate.expires_on).format("YYYY-MM-DD HH:mm:ss") : null;
		if (current !== expiresOn) {
			await certificateModel.query().where("id", certificate.id).patch({ expires_on: expiresOn });
			logger.info(`Certificate #${certificate.id} now expires on ${expiresOn}`);
		}
		return certInfo;
	},

	/**
	 * Reads the state of a certificate's ACME client from the Angie status API.
	 *
	 * @param   {Number}  certificateId
	 * @returns {Promise<Object|null>}
	 */
	getAcmeClientStatus: (certificateId) => {
		const name = internalAngie.getAcmeClientName(certificateId);
		return new Promise((resolve) => {
			const req = http.get({ socketPath: angieApiSocket, path: `/status/http/acme_clients/${name}` }, (res) => {
				let body = "";
				res.on("data", (chunk) => {
					body += chunk;
				});
				res.on("end", () => {
					if (res.statusCode !== 200) {
						resolve(null);
						return;
					}
					try {
						resolve(JSON.parse(body));
					} catch {
						resolve(null);
					}
				});
			});
			req.on("error", () => resolve(null));
			req.setTimeout(5000, () => {
				req.destroy();
				resolve(null);
			});
		});
	},

	/**
	 * Asks Angie for a certificate and waits until it has one.
	 *
	 * Writes the certificate's ACME client config and reloads Angie, which then requests the
	 * certificate for the certificate's domain names. With `renew`, the config is loaded once with
	 * `renew_on_load` to force a new certificate even when the current one is still valid.
	 *
	 * @param   {Object}   certificate
	 * @param   {String}   email
	 * @param   {Object}   [options]
	 * @param   {Boolean}  [options.renew]
	 * @returns {Promise<Object>}  the new certificate's info
	 */
	requestAcmeCertificate: async (certificate, email, options = {}) => {
		const renew = !!options.renew;
		const certFile = internalCertificate.getAcmeCertFile(certificate.id);
		let since = 0;
		try {
			since = fs.statSync(certFile).mtimeMs;
		} catch {
			// no certificate yet
		}

		logger.info(
			`${renew ? "Renewing" : "Requesting"} Let's Encrypt certificate #${certificate.id} via Angie ACME (${certificate.meta?.dns_challenge ? "dns-01" : "http-01"}, ECDSA P-384): ${certificate.domain_names.join(", ")}`,
		);

		await internalAngie.generateAcmeClientConfig(certificate, { email, renewOnLoad: renew });
		try {
			await internalAngie.reload();
			return await internalCertificate.waitForAcmeCertificate(certificate, since);
		} finally {
			if (renew) {
				// renew_on_load would renew again on every reload, take it out
				await internalAngie.generateAcmeClientConfig(certificate, { email });
				await internalAngie.reload().catch((err) => {
					logger.error(`Could not reload Angie: ${err.message}`);
				});
			}
		}
	},

	/**
	 * Waits until Angie writes a certificate file newer than `since`.
	 *
	 * @param   {Object}  certificate
	 * @param   {Number}  since  mtime (ms) of the previous certificate file, 0 if there was none
	 * @returns {Promise<Object>}  certificate info
	 */
	waitForAcmeCertificate: async (certificate, since) => {
		const certFile = internalCertificate.getAcmeCertFile(certificate.id);
		const started = Date.now();
		const deadline = started + acmeTimeout;
		let sawRequesting = false;
		let status = null;

		while (Date.now() < deadline) {
			await sleep(acmePollInterval);
			let stat = null;
			try {
				stat = fs.statSync(certFile);
			} catch {
				// not there yet
			}
			if (stat && stat.mtimeMs > since && stat.size > 0) {
				// Give Angie a moment to finish writing the file
				await sleep(500);
				return await internalCertificate.getCertificateInfoFromFile(certFile);
			}

			// Angie gives up on its own (and retries after retry_after_error), stop waiting then.
			// A "failed" state seen right after the reload may still be the previous attempt's.
			status = await internalCertificate.getAcmeClientStatus(certificate.id);
			if (status?.state === "requesting") {
				sawRequesting = true;
			} else if (status?.state === "failed" && (sawRequesting || Date.now() - started > 15000)) {
				break;
			}
		}

		if (!status) {
			status = await internalCertificate.getAcmeClientStatus(certificate.id);
		}
		if (status) {
			logger.error(`ACME client state for certificate #${certificate.id}: ${JSON.stringify(status)}`);
		}
		const reason = internalCertificate.getAcmeErrorFromLog(certificate.id, started);
		const hint = certificate.meta?.dns_challenge
			? "Check that _acme-challenge of every domain is delegated (NS) to this server and UDP port 53 is reachable."
			: "Check that every domain points to this server and port 80 is reachable from the internet.";
		const what =
			status?.state === "failed"
				? "Angie could not obtain the certificate."
				: `Angie did not obtain the certificate within ${Math.round(acmeTimeout / 1000)} seconds.`;
		throw new error.ValidationError(`${what} ${hint}${reason ? ` (Angie: ${reason})` : ""}`);
	},

	/**
	 * The last ACME error Angie logged for a certificate's client since `since`.
	 *
	 * @param   {Number}  certificateId
	 * @param   {Number}  since  timestamp (ms)
	 * @returns {String|null}
	 */
	getAcmeErrorFromLog: (certificateId, since) => {
		const client = internalAngie.getAcmeClientName(certificateId);
		let lines;
		try {
			// Only the tail of the log is of interest
			const fd = fs.openSync(acmeErrorLog, "r");
			const size = fs.fstatSync(fd).size;
			const length = Math.min(size, 256 * 1024);
			const buffer = Buffer.alloc(length);
			fs.readSync(fd, buffer, 0, length, size - length);
			fs.closeSync(fd);
			lines = buffer.toString("utf8").split("\n");
		} catch {
			return null;
		}

		const sinceSeconds = Math.floor(since / 1000) - 1;
		for (let i = lines.length - 1; i >= 0; i--) {
			const line = lines[i];
			if (!line.includes(`acme_client: "${client}"`) || !/\[(error|crit|alert|emerg)\]/.test(line)) {
				continue;
			}
			// 2026/12/15 22:48:14 [error] 521#521: ACME: <message>, acme_client: "apm_2"
			const match = line.match(/^(\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}) \[\w+\] [^:]+: (.*?), acme_client: /);
			if (!match) {
				continue;
			}
			const at = moment(match[1], "YYYY/MM/DD HH:mm:ss");
			if (at.isValid() && at.unix() < sinceSeconds) {
				break;
			}
			return match[2].slice(0, 500);
		}
		return null;
	},

	/**
	 * Stops Angie managing a certificate and removes its ACME files. Never throws.
	 *
	 * @param   {Object}  certificate
	 * @returns {Promise<String[]>}  paths that could not be removed
	 */
	removeAcmeClient: async (certificate) => {
		await internalAngie.deleteAcmeClientConfig(certificate);
		await internalAngie.reload().catch((err) => {
			logger.error(`Could not reload Angie after removing certificate #${certificate.id}: ${err.message}`);
		});
		const dir = internalCertificate.getAcmeCertDir(certificate.id);
		try {
			fs.rmSync(dir, { recursive: true, force: true });
			return [];
		} catch (err) {
			logger.error(`Could not remove ${dir}: ${err.message}`);
			return [dir];
		}
	},

	/**
	 * Checks that Angie can request a certificate for these domain names.
	 *
	 * @param   {Object}  data
	 * @throws  {ValidationError}
	 */
	assertAcmeDomains: (data) => {
		for (const name of data.domain_names || []) {
			if (name.startsWith("~")) {
				throw new error.ValidationError(`Regular expressions are not supported in certificates: ${name}`);
			}
			if (name.includes("*") && !data.meta?.dns_challenge) {
				throw new error.ValidationError(`Wildcard domain ${name} requires the DNS challenge`);
			}
		}
	},
	/**
	 * @param   {Access}  access
	 * @param   {Object}  data
	 * @returns {Promise}
	 */
	create: async (access, data) => {
		await access.can("certificates:create", data);
		data.owner_user_id = access.token.getUserId(1);

		if (data.provider === "letsencrypt") {
			data.nice_name = data.domain_names.join(", ");
			internalCertificate.assertAcmeDomains(data);
		}

		// this command really should clean up and delete the cert if it can't fully succeed
		const certificate = await certificateModel.query().insertAndFetch(data);

		try {
			if (certificate.provider === "letsencrypt") {
				const email = await internalCertificate.getAcmeEmail(certificate);
				if (!email) {
					throw new error.ValidationError(
						"A valid email address must be set on your user account to use Let's Encrypt",
					);
				}

				// Files left behind by an earlier certificate with this id must not be mistaken for ours
				fs.rmSync(internalCertificate.getAcmeCertDir(certificate.id), { recursive: true, force: true });

				let certInfo;
				try {
					certInfo = await internalCertificate.requestAcmeCertificate(certificate, email);
				} catch (err) {
					await internalCertificate.removeAcmeClient(certificate);
					throw err;
				}

				const savedRow = await certificateModel
					.query()
					.patchAndFetchById(certificate.id, {
						expires_on: moment(certInfo.dates.to, "X").format("YYYY-MM-DD HH:mm:ss"),
					})
					.then(utils.omitRow(omissions()));

				// Add cert data for audit log
				savedRow.meta = _.assign({}, savedRow.meta, {
					letsencrypt_certificate: certInfo,
				});

				await internalCertificate.addCreatedAuditLog(access, certificate.id, savedRow);

				return savedRow;
			}
		} catch (err) {
			// Delete the certificate here. This is a hard delete, since it never existed properly
			await certificateModel.query().deleteById(certificate.id);
			throw err;
		}

		data.meta = _.assign({}, data.meta || {}, certificate.meta);

		// Add to audit log
		await internalCertificate.addCreatedAuditLog(access, certificate.id, utils.omitRow(omissions())(data));

		return utils.omitRow(omissions())(certificate);
	},
	addCreatedAuditLog: async (access, certificate_id, meta) => {
		await internalAuditLog.add(access, {
			action: "created",
			object_type: "certificate",
			object_id: certificate_id,
			meta: meta,
		});
	},

	/**
	 * @param  {Access}  access
	 * @param  {Object}  data
	 * @param  {Number}  data.id
	 * @param  {String}  [data.email]
	 * @param  {String}  [data.name]
	 * @return {Promise}
	 */
	update: async (access, data) => {
		await access.can("certificates:update", data.id);
		const row = await internalCertificate.get(access, { id: data.id });

		if (row.id !== data.id) {
			// Sanity check that something crazy hasn't happened
			throw new error.InternalValidationError(
				`Certificate could not be updated, IDs do not match: ${row.id} !== ${data.id}`,
			);
		}

		const savedRow = await certificateModel
			.query()
			.patchAndFetchById(row.id, data)
			.then(utils.omitRow(omissions()));

		savedRow.meta = internalCertificate.cleanMeta(savedRow.meta);
		data.meta = internalCertificate.cleanMeta(data.meta);

		// Add row.nice_name for custom certs
		if (savedRow.provider === "other") {
			data.nice_name = savedRow.nice_name;
		}

		// Add to audit log
		await internalAuditLog.add(access, {
			action: "updated",
			object_type: "certificate",
			object_id: row.id,
			meta: _.omit(data, ["expires_on"]), // this prevents json circular reference because expires_on might be raw
		});

		return savedRow;
	},

	/**
	 * @param  {Access}   access
	 * @param  {Object}   data
	 * @param  {Number}   data.id
	 * @param  {Array}    [data.expand]
	 * @param  {Array}    [data.omit]
	 * @return {Promise}
	 */
	get: async (access, data) => {
		const accessData = await access.can("certificates:get", data.id);
		const query = certificateModel
			.query()
			.where("is_deleted", 0)
			.andWhere("id", data.id)
			.allowGraph("[owner,proxy_hosts,redirection_hosts,dead_hosts,streams]")
			.first();

		if (accessData.permission_visibility !== "all") {
			query.andWhere("owner_user_id", access.token.getUserId(1));
		}

		if (typeof data.expand !== "undefined" && data.expand !== null) {
			query.withGraphFetched(`[${data.expand.join(", ")}]`);
		}

		const row = await query.then(utils.omitRow(omissions()));
		if (!row?.id) {
			throw new error.ItemNotFoundError(data.id);
		}
		// Custom omissions
		if (typeof data.omit !== "undefined" && data.omit !== null) {
			return _.omit(row, [...data.omit]);
		}

		return internalCertificate.cleanExpansions(row);
	},

	cleanExpansions: (row) => {
		if (typeof row.proxy_hosts !== "undefined") {
			row.proxy_hosts = utils.omitRows(["is_deleted"])(row.proxy_hosts);
		}
		if (typeof row.redirection_hosts !== "undefined") {
			row.redirection_hosts = utils.omitRows(["is_deleted"])(row.redirection_hosts);
		}
		if (typeof row.dead_hosts !== "undefined") {
			row.dead_hosts = utils.omitRows(["is_deleted"])(row.dead_hosts);
		}
		if (typeof row.streams !== "undefined") {
			row.streams = utils.omitRows(["is_deleted"])(row.streams);
		}
		return row;
	},

	/**
	 * @param   {Access}  access
	 * @param   {Object}  data
	 * @param   {Number}  data.id
	 * @returns {Promise}
	 */
	download: async (access, data) => {
		await access.can("certificates:get", data);
		const certificate = await internalCertificate.get(access, data);
		if (certificate.provider === "letsencrypt") {
			const dir = internalCertificate.getAcmeCertDir(data.id);
			const files = [
				{ path: `${dir}/certificate.pem`, name: "fullchain.pem" },
				{ path: `${dir}/private.key`, name: "privkey.pem" },
			];
			if (!files.every((f) => fs.existsSync(f.path))) {
				throw new error.ItemNotFoundError(`Certificate ${certificate.nice_name} does not exists`);
			}

			const downloadName = `apm-${data.id}-${Date.now()}.zip`;
			const opName = `/tmp/${downloadName}`;

			await internalCertificate.zipFiles(files, opName);
			debug(logger, "zip completed : ", opName);
			return {
				fileName: opName,
			};
		}
		throw new error.ValidationError("Only Let'sEncrypt certificates can be downloaded");
	},
	/**
	 * @param   {Array<{path: String, name: String}>}  source
	 * @param   {String}  out
	 * @returns {Promise}
	 */
	zipFiles: async (source, out) => {
		const archive = new ZipArchive({ zlib: { level: 9 } });
		const stream = fs.createWriteStream(out);

		return new Promise((resolve, reject) => {
			for (const file of source) {
				debug(logger, file.path, "added to certificate zip");
				archive.file(file.path, { name: file.name });
			}
			archive.on("error", (err) => reject(err)).pipe(stream);
			stream.on("close", () => resolve());
			archive.finalize();
		});
	},
	/**
	 * @param {Access}  access
	 * @param {Object}  data
	 * @param {Number}  data.id
	 * @param {String}  [data.reason]
	 * @returns {Promise}
	 */
	delete: async (access, data) => {
		await access.can("certificates:delete", data.id);
		const hostRelations = ["proxy_hosts", "redirection_hosts", "dead_hosts", "streams"];
		const row = await internalCertificate.get(access, { id: data.id, expand: hostRelations });

		if (!row?.id) {
			throw new error.ItemNotFoundError(data.id);
		}

		// A certificate that hosts still use can't be deleted: their rendered configs include its
		// files, and revoking it would leave them serving a revoked certificate. Hosts may belong
		// to other users, so only counts are reported.
		const labels = {
			proxy_hosts: "proxy host",
			redirection_hosts: "redirection host",
			dead_hosts: "404 host",
			streams: "stream",
		};
		const usage = hostRelations
			.map((rel) => ({ rel, count: row[rel]?.length || 0 }))
			.filter((u) => u.count > 0)
			.map((u) => `${u.count} ${labels[u.rel]}${u.count === 1 ? "" : "s"}`);
		if (usage.length) {
			throw new error.ValidationError(
				`Certificate is in use by ${usage.join(", ")}. Remove it from them before deleting it.`,
			);
		}
		for (const rel of hostRelations) {
			delete row[rel];
		}

		await certificateModel.query().where("id", row.id).patch({
			is_deleted: 1,
		});

		// Add to audit log
		row.meta = internalCertificate.cleanMeta(row.meta);

		await internalAuditLog.add(access, {
			action: "deleted",
			object_type: "certificate",
			object_id: row.id,
			meta: _.omit(row, omissions()),
		});

		if (row.provider === "letsencrypt") {
			// Angie's ACME module has no revocation: stop managing the certificate and remove its files.
			// No host uses it; that was checked above. The row is already deleted and audited, so
			// leftover files are logged, not thrown.
			const leftover = await internalCertificate.removeAcmeClient(row);
			if (leftover.length) {
				logger.warn(
					`Certificate #${row.id} was deleted, but these files could not be removed and should be deleted by hand: ${leftover.join(", ")}`,
				);
			}
		}
		return true;
	},

	/**
	 * All Certs
	 *
	 * @param   {Access}  access
	 * @param   {Array}   [expand]
	 * @param   {String}  [searchQuery]
	 * @returns {Promise}
	 */
	getAll: async (access, expand, searchQuery) => {
		const accessData = await access.can("certificates:list");

		const query = certificateModel
			.query()
			.where("is_deleted", 0)
			.groupBy("id")
			.allowGraph("[owner,proxy_hosts,redirection_hosts,dead_hosts,streams]")
			.orderBy("nice_name", "ASC");

		if (accessData.permission_visibility !== "all") {
			query.andWhere("owner_user_id", access.token.getUserId(1));
		}

		// Query is used for searching
		if (typeof searchQuery === "string") {
			query.where(function () {
				this.where("nice_name", "like", `%${searchQuery}%`);
			});
		}

		if (typeof expand !== "undefined" && expand !== null) {
			query.withGraphFetched(`[${expand.join(", ")}]`);
		}

		const r = await query.then(utils.omitRows(omissions()));
		for (let i = 0; i < r.length; i++) {
			r[i] = internalCertificate.cleanExpansions(r[i]);
		}
		return r;
	},

	/**
	 * Report use
	 *
	 * @param   {Number}  userId
	 * @param   {String}  visibility
	 * @returns {Promise}
	 */
	getCount: async (userId, visibility) => {
		const query = certificateModel.query().count("id as count").where("is_deleted", 0);

		if (visibility !== "all") {
			query.andWhere("owner_user_id", userId);
		}

		const row = await query.first();
		return Number.parseInt(row.count, 10);
	},

	/**
	 * @param   {Object} certificate
	 * @returns {Promise}
	 */
	writeCustomCert: async (certificate) => {
		logger.info("Writing Custom Certificate:", certificate);

		const dir = `/data/custom_ssl/apm-${certificate.id}`;

		return new Promise((resolve, reject) => {
			if (certificate.provider === "letsencrypt") {
				reject(new Error("Refusing to write letsencrypt certs here"));
				return;
			}

			let certData = certificate.meta.certificate;
			if (typeof certificate.meta.intermediate_certificate !== "undefined") {
				certData = `${certData}\n${certificate.meta.intermediate_certificate}`;
			}

			try {
				if (!fs.existsSync(dir)) {
					fs.mkdirSync(dir);
				}
			} catch (err) {
				reject(err);
				return;
			}

			fs.writeFile(`${dir}/fullchain.pem`, certData, (err) => {
				if (err) {
					reject(err);
				} else {
					resolve();
				}
			});
		}).then(() => {
			return new Promise((resolve, reject) => {
				fs.writeFile(`${dir}/privkey.pem`, certificate.meta.certificate_key, (err) => {
					if (err) {
						reject(err);
					} else {
						resolve();
					}
				});
			});
		});
	},

	/**
	 * @param   {Access}   access
	 * @param   {Object}   data
	 * @param   {Array}    data.domain_names
	 * @returns {Promise}
	 */
	createQuickCertificate: async (access, data) => {
		return await internalCertificate.create(access, {
			provider: "letsencrypt",
			domain_names: data.domain_names,
			meta: data.meta,
		});
	},

	/**
	 * Validates that the certs provided are good.
	 * Nothing is changed or stored, but the files go through openssl, so it needs the same access as creating one.
	 *
	 * @param   {Access}  access
	 * @param   {Object}  data
	 * @param   {Object}  data.files
	 * @returns {Promise}
	 */
	validate: async (access, data) => {
		await access.can("certificates:create");
		// Put file contents into an object
		const files = {};
		_.map(data.files, (file, name) => {
			if (internalCertificate.allowedSslFiles.indexOf(name) !== -1) {
				files[name] = file.data.toString();
			}
		});

		// For each file, create a temp file and write the contents to it
		// Then test it depending on the file type
		const promises = [];
		_.map(files, (content, type) => {
			promises.push(
				new Promise((resolve) => {
					if (type === "certificate_key") {
						resolve(internalCertificate.checkPrivateKey(content));
					} else {
						// this should handle `certificate` and intermediate certificate
						resolve(internalCertificate.getCertificateInfo(content, true));
					}
				}).then((res) => {
					return { [type]: res };
				}),
			);
		});

		return Promise.all(promises).then((files) => {
			let data = {};
			_.each(files, (file) => {
				data = _.assign({}, data, file);
			});
			return data;
		});
	},

	/**
	 * @param   {Access}  access
	 * @param   {Object}  data
	 * @param   {Number}  data.id
	 * @param   {Object}  data.files
	 * @returns {Promise}
	 */
	upload: async (access, data) => {
		const row = await internalCertificate.get(access, { id: data.id });
		if (row.provider !== "other") {
			throw new error.ValidationError("Cannot upload certificates for this type of provider");
		}

		const validations = await internalCertificate.validate(access, data);
		if (typeof validations.certificate === "undefined") {
			throw new error.ValidationError("Certificate file was not provided");
		}

		// row came through get(), which omits meta.certificate_key so it never goes out over
		// the API. update() replaces meta wholesale, so build on the stored meta (read from the
		// model directly) or an upload without a key would erase the stored one.
		const stored = await certificateModel.query().where("id", row.id).first();
		const meta = { ...(stored?.meta || {}) };
		const uploaded = [];

		_.map(data.files, (file, name) => {
			if (internalCertificate.allowedSslFiles.indexOf(name) !== -1) {
				meta[name] = file.data.toString();
				uploaded.push(name);
			}
		});

		// Fail before anything is written: without a key, writeCustomCert would overwrite
		// fullchain.pem and then fail on privkey.pem, leaving angie with a mismatched pair.
		if (!meta.certificate_key) {
			throw new error.ValidationError("Certificate Key file was not provided");
		}
		// The key may be the stored one (a certificate-only upload), so check the pair belongs
		// together; a mismatch would make angie -t fail for every host on the next reload.
		await internalCertificate.checkKeyMatchesCertificate(meta.certificate, meta.certificate_key);

		const certificate = await internalCertificate.update(access, {
			id: data.id,
			expires_on: moment(validations.certificate.dates.to, "X").format("YYYY-MM-DD HH:mm:ss"),
			domain_names: validations.certificate.cn ? [validations.certificate.cn] : [],
			meta: _.clone(meta), // Prevent the update method from changing this value that we'll use later
		});

		certificate.meta = meta;
		await internalCertificate.writeCustomCert(certificate);
		// Only echo back what was uploaded in this request, never the stored key
		return _.pick(meta, uploaded);
	},

	/**
	 * Throws unless the private key is the one the certificate was issued for, by comparing the
	 * public key derived from each.
	 *
	 * @param   {String}  certificate  PEM certificate (the leaf comes first)
	 * @param   {String}  privateKey   PEM private key
	 * @returns {Promise}
	 */
	checkKeyMatchesCertificate: async (certificate, privateKey) => {
		const certPath = await tempWrite(certificate);
		const keyPath = await tempWrite(privateKey);
		try {
			const [certPub, keyPub] = await Promise.all([
				utils.execFile("openssl", ["x509", "-in", certPath, "-pubkey", "-noout"]),
				utils.execFile("openssl", ["pkey", "-in", keyPath, "-pubout"]),
			]);
			if (!certPub.trim() || certPub.trim() !== keyPub.trim()) {
				throw new error.ValidationError("Certificate does not match the Certificate Key");
			}
		} catch (err) {
			if (err instanceof error.ValidationError) {
				throw err;
			}
			throw new error.ValidationError("Could not check that the Certificate matches the Certificate Key");
		} finally {
			fs.rmSync(certPath, { force: true });
			fs.rmSync(keyPath, { force: true });
		}
	},

	/**
	 * Uses the openssl command to validate the private key.
	 * It will save the file to disk first, then run commands on it, then delete the file.
	 *
	 * @param {String}  privateKey    This is the entire key contents as a string
	 */
	checkPrivateKey: async (privateKey) => {
		const filepath = await tempWrite(privateKey);
		const failTimeout = setTimeout(() => {
			throw new error.ValidationError(
				"Result Validation Error: Validation timed out. This could be due to the key being passphrase-protected.",
			);
		}, 10000);

		try {
			const result = await utils.exec(`openssl pkey -in ${filepath} -check -noout 2>&1 `);
			clearTimeout(failTimeout);
			if (!result.toLowerCase().includes("key is valid")) {
				throw new error.ValidationError(`Result Validation Error: ${result}`);
			}
			fs.unlinkSync(filepath);
			return true;
		} catch (err) {
			clearTimeout(failTimeout);
			fs.unlinkSync(filepath);
			throw new error.ValidationError(`Certificate Key is not valid (${err.message})`, err);
		}
	},

	/**
	 * Uses the openssl command to both validate and get info out of the certificate.
	 * It will save the file to disk first, then run commands on it, then delete the file.
	 *
	 * @param {String}  certificate      This is the entire cert contents as a string
	 * @param {Boolean} [throwExpired]  Throw when the certificate is out of date
	 */
	getCertificateInfo: async (certificate, throwExpired) => {
		const filepath = await tempWrite(certificate);
		try {
			const certData = await internalCertificate.getCertificateInfoFromFile(filepath, throwExpired);
			fs.unlinkSync(filepath);
			return certData;
		} catch (err) {
			fs.unlinkSync(filepath);
			throw err;
		}
	},

	/**
	 * Uses the openssl command to both validate and get info out of the certificate.
	 * It will save the file to disk first, then run commands on it, then delete the file.
	 *
	 * @param {String}  certificateFile The file location on disk
	 * @param {Boolean} [throw_expired]  Throw when the certificate is out of date
	 */
	getCertificateInfoFromFile: async (certificateFile, throw_expired) => {
		const certData = {};

		try {
			const result = await utils.execFile("openssl", ["x509", "-in", certificateFile, "-subject", "-noout"]);

			// Examples:
			// subject=CN = *.example.com
			// subject=CN = something.example.com
			// subject=CN=*.example.com
			const regex = /(?:subject=)?[^=]+=\s*(\S+)/gim;
			const match = regex.exec(result);
			if (match && typeof match[1] !== "undefined") {
				certData.cn = match[1].trim();
			}

			const result2 = await utils.execFile("openssl", ["x509", "-in", certificateFile, "-issuer", "-noout"]);
			// Examples:
			// issuer=C = US, O = Let's Encrypt, CN = Let's Encrypt Authority X3
			// issuer=C = US, O = Let's Encrypt, CN = E5
			// issuer=O = AngieProxyManager, CN = AngieProxyManager Intermediate CA","O = AngieProxyManager, CN = AngieProxyManager Intermediate CA
			const regex2 = /^(?:issuer=)?(.*)$/gim;
			const match2 = regex2.exec(result2);
			if (match2 && typeof match2[1] !== "undefined") {
				certData.issuer = match2[1];
			}

			const result3 = await utils.execFile("openssl", ["x509", "-in", certificateFile, "-dates", "-noout"]);
			// notBefore=Jul 14 04:04:29 2018 GMT
			// notAfter=Oct 12 04:04:29 2018 GMT
			let validFrom = null;
			let validTo = null;

			const lines = result3.split("\n");
			lines.map((str) => {
				const regex = /^(\S+)=(.*)$/gim;
				const match = regex.exec(str.trim());

				if (match && typeof match[2] !== "undefined") {
					const date = Number.parseInt(moment(match[2], "MMM DD HH:mm:ss YYYY z").format("X"), 10);

					if (match[1].toLowerCase() === "notbefore") {
						validFrom = date;
					} else if (match[1].toLowerCase() === "notafter") {
						validTo = date;
					}
				}
				return true;
			});

			if (!validFrom || !validTo) {
				throw new error.ValidationError(`Could not determine dates from certificate: ${result}`);
			}

			if (throw_expired && validTo < Number.parseInt(moment().format("X"), 10)) {
				throw new error.ValidationError("Certificate has expired");
			}

			certData.dates = {
				from: validFrom,
				to: validTo,
			};

			return certData;
		} catch (err) {
			throw new error.ValidationError(`Certificate is not valid (${err.message})`, err);
		}
	},

	/**
	 * Cleans the ssl keys from the meta object and sets them to "true"
	 *
	 * @param   {Object}  meta
	 * @param   {Boolean} [remove]
	 * @returns {Object}
	 */
	cleanMeta: (meta, remove) => {
		internalCertificate.allowedSslFiles.map((key) => {
			if (typeof meta[key] !== "undefined" && meta[key]) {
				if (remove) {
					delete meta[key];
				} else {
					meta[key] = true;
				}
			}
			return true;
		});
		return meta;
	},

	/**
	 * Forces Angie to get a new certificate now. Angie renews on its own before expiry,
	 * so this is only needed when the current certificate must be replaced early.
	 *
	 * @param   {Access}  access
	 * @param   {Object}  data
	 * @param   {Number}  data.id
	 * @returns {Promise}
	 */
	renew: async (access, data) => {
		await access.can("certificates:update", data);
		const certificate = await internalCertificate.get(access, data);

		if (certificate.provider !== "letsencrypt") {
			throw new error.ValidationError("Only Let'sEncrypt certificates can be renewed");
		}

		const email = await internalCertificate.getAcmeEmail(certificate);
		const certInfo = await internalCertificate.requestAcmeCertificate(certificate, email, { renew: true });

		const updatedCertificate = await certificateModel
			.query()
			.patchAndFetchById(certificate.id, {
				expires_on: moment(certInfo.dates.to, "X").format("YYYY-MM-DD HH:mm:ss"),
			})
			.then(utils.omitRow(omissions()));

		// Add to audit log
		await internalAuditLog.add(access, {
			action: "renewed",
			object_type: "certificate",
			object_id: updatedCertificate.id,
			meta: updatedCertificate,
		});

		return updatedCertificate;
	},
	/**
	 *
	 * @param   {Object}    payload
	 * @param   {string[]}  payload.domains
	 * @returns
	 */
	testHttpsChallenge: async (access, payload) => {
		await access.can("certificates:list");

		// Create a test challenge file
		const testChallengeDir = "/data/letsencrypt-acme-challenge/.well-known/acme-challenge";
		const testChallengeFile = `${testChallengeDir}/test-challenge`;
		fs.mkdirSync(testChallengeDir, { recursive: true });
		fs.writeFileSync(testChallengeFile, "Success", { encoding: "utf8" });

		const results = {};
		for (const domain of payload.domains) {
			results[domain] = await internalCertificate.performTestForDomain(domain);
		}

		// Remove the test challenge file
		fs.unlinkSync(testChallengeFile);

		return results;
	},

	performTestForDomain: async (domain) => {
		logger.info(`Testing http challenge for ${domain}`);
		const agent = new ProxyAgent();
		const url = `http://${domain}/.well-known/acme-challenge/test-challenge`;
		const formBody = `method=G&url=${encodeURI(url)}&bodytype=T&requestbody=&headername=User-Agent&headervalue=None&locationid=1&ch=false&cc=false`;
		const options = {
			method: "POST",
			headers: {
				"User-Agent": "Mozilla/5.0",
				"Content-Type": "application/x-www-form-urlencoded",
				"Content-Length": Buffer.byteLength(formBody),
			},
			agent,
		};

		const result = await new Promise((resolve) => {
			const req = https.request("https://www.site24x7.com/tools/restapi-tester", options, (res) => {
				let responseBody = "";

				res.on("data", (chunk) => {
					responseBody = responseBody + chunk;
				});

				res.on("end", () => {
					try {
						const parsedBody = JSON.parse(`${responseBody}`);
						if (res.statusCode !== 200) {
							logger.warn(
								`Failed to test HTTP challenge for domain ${domain} because HTTP status code ${res.statusCode} was returned: ${parsedBody.message}`,
							);
							resolve(undefined);
						} else {
							resolve(parsedBody);
						}
					} catch (err) {
						if (res.statusCode !== 200) {
							logger.warn(
								`Failed to test HTTP challenge for domain ${domain} because HTTP status code ${res.statusCode} was returned`,
							);
						} else {
							logger.warn(
								`Failed to test HTTP challenge for domain ${domain} because response failed to be parsed: ${err.message}`,
							);
						}
						resolve(undefined);
					}
				});
			});

			// Make sure to write the request body.
			req.write(formBody);
			req.end();
			req.on("error", (e) => {
				logger.warn(`Failed to test HTTP challenge for domain ${domain}`, e);
				resolve(undefined);
			});
		});

		if (!result) {
			// Some error occurred while trying to get the data
			return "failed";
		}
		if (result.error) {
			logger.info(
				`HTTP challenge test failed for domain ${domain} because error was returned: ${result.error.msg}`,
			);
			return `other:${result.error.msg}`;
		}
		if (`${result.responsecode}` === "200" && result.htmlresponse === "Success") {
			// Server exists and has responded with the correct data
			return "ok";
		}
		if (`${result.responsecode}` === "200") {
			// Server exists but has responded with wrong data
			logger.info(
				`HTTP challenge test failed for domain ${domain} because of invalid returned data:`,
				result.htmlresponse,
			);
			return "wrong-data";
		}
		if (`${result.responsecode}` === "404") {
			// Server exists but responded with a 404
			logger.info(`HTTP challenge test failed for domain ${domain} because code 404 was returned`);
			return "404";
		}
		if (
			`${result.responsecode}` === "0" ||
			(typeof result.reason === "string" && result.reason.toLowerCase() === "host unavailable")
		) {
			// Server does not exist at domain
			logger.info(`HTTP challenge test failed for domain ${domain} the host was not found`);
			return "no-host";
		}
		// Other errors
		logger.info(`HTTP challenge test failed for domain ${domain} because code ${result.responsecode} was returned`);
		return `other:${result.responsecode}`;
	},
};

export default internalCertificate;
