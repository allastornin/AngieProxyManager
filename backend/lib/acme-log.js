import moment from "moment";

// 2026/12/15 22:48:14 [error] 521#521: *4 <message>, acme_client: "apm_2"
const LOG_LINE = /^(\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}) \[(\w+)\] \d+#\d+: (?:\*\d+ )?(.*?), acme_client: "([^"]+)"/;
const SEVERE = new Set(["error", "crit", "alert", "emerg"]);
// Angie reports a failed exchange with the ACME server only by a return code; the reason
// (DNS lookup, connect, TLS) is logged just before it for the same client.
const GENERIC_FAILURE = /request to ACME server failed/;
const MAX_CAUSES = 3;
const MAX_LENGTH = 500;

/**
 * The last ACME error Angie logged for a client since `since`, with the reason when Angie
 * only logged a generic failure.
 *
 * @param   {String[]}  lines   error log lines, oldest first
 * @param   {String}    client  acme_client name
 * @param   {Number}    since   timestamp (ms), older lines are ignored
 * @returns {String|null}
 */
const findAcmeError = (lines, client, since) => {
	const sinceSeconds = Math.floor(since / 1000) - 1;
	let primary = null;
	const causes = [];

	for (let i = lines.length - 1; i >= 0; i--) {
		const match = lines[i].match(LOG_LINE);
		if (!match || match[4] !== client || !SEVERE.has(match[2])) {
			continue;
		}
		const at = moment(match[1], "YYYY/MM/DD HH:mm:ss");
		if (at.isValid() && at.unix() < sinceSeconds) {
			break;
		}
		const message = match[3];
		if (primary === null) {
			primary = message;
			if (!GENERIC_FAILURE.test(message)) {
				break;
			}
		} else if (GENERIC_FAILURE.test(message)) {
			// an earlier attempt, its causes were collected already or belong to it
			if (causes.length) {
				break;
			}
		} else if (!causes.includes(message)) {
			causes.push(message);
			if (causes.length >= MAX_CAUSES) {
				break;
			}
		}
	}

	if (primary === null) {
		return null;
	}
	const text = causes.length ? `${primary}; ${causes.join("; ")}` : primary;
	return text.slice(0, MAX_LENGTH);
};

/**
 * Whether an ACME error from findAcmeError means the ACME server could not be reached at all.
 *
 * @param   {String|null}  reason
 * @returns {Boolean}
 */
const isAcmeServerUnreachable = (reason) => !!reason && GENERIC_FAILURE.test(reason);

export { findAcmeError, isAcmeServerUnreachable };
