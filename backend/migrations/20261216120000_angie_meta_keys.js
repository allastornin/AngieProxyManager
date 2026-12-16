import { migrate as logger } from "../logger.js";

const migrateName = "angie_meta_keys";
const tables = ["proxy_host", "redirection_host", "dead_host", "stream"];
const defaultSiteDescription = "What to show when Angie is hit with an unknown Host";

/**
 * Host config status used to be stored in meta as nginx_online / nginx_err.
 * Rename those keys in every row that still has them.
 *
 * @param {Object} knex
 * @param {String} from  key prefix to rename from
 * @param {String} to    key prefix to rename to
 */
const renameMetaKeys = async (knex, from, to) => {
	for (const table of tables) {
		const rows = await knex(table).select("id", "meta");
		for (const row of rows) {
			let meta = row.meta;
			if (typeof meta === "string") {
				try {
					meta = JSON.parse(meta);
				} catch {
					continue;
				}
			}
			if (!meta || typeof meta !== "object") {
				continue;
			}
			let changed = false;
			for (const suffix of ["online", "err"]) {
				const oldKey = `${from}_${suffix}`;
				if (Object.hasOwn(meta, oldKey)) {
					meta[`${to}_${suffix}`] = meta[oldKey];
					delete meta[oldKey];
					changed = true;
				}
			}
			if (changed) {
				await knex(table)
					.where("id", row.id)
					.update({ meta: JSON.stringify(meta) });
			}
		}
		logger.info(`[${migrateName}] ${table} meta keys renamed`);
	}
};

/**
 * Migrate
 *
 * @param   {Object} knex
 * @returns {Promise}
 */
const up = async (knex) => {
	logger.info(`[${migrateName}] Migrating Up...`);
	await renameMetaKeys(knex, "nginx", "angie");
	await knex("setting").where("id", "default-site").update({ description: defaultSiteDescription });
};

/**
 * Undo Migrate
 *
 * @param   {Object} knex
 * @returns {Promise}
 */
const down = async (knex) => {
	logger.info(`[${migrateName}] Migrating Down...`);
	await renameMetaKeys(knex, "angie", "nginx");
};

export { up, down };
