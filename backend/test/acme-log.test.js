import assert from "node:assert/strict";
import { describe, it } from "node:test";
import moment from "moment";
import { findAcmeError, isAcmeServerUnreachable } from "../lib/acme-log.js";

const since = moment("2026/12/16 21:35:30", "YYYY/MM/DD HH:mm:ss").valueOf();
const line = (time, level, message, client = "apm_1") =>
	`2026/12/16 ${time} [${level}] 252#252: ${message}, acme_client: "${client}"`;

describe("findAcmeError", () => {
	it("returns the last error of the client", () => {
		const lines = [
			line("21:35:40", "error", "ACME: failed to create new order, server returned: rejected"),
			line("21:35:41", "error", "ACME: something else", "apm_2"),
		];
		assert.equal(
			findAcmeError(lines, "apm_1", since),
			"ACME: failed to create new order, server returned: rejected",
		);
	});

	it("adds the reason logged before a generic request failure", () => {
		const lines = [
			line(
				"21:35:31",
				"error",
				"*4 connect() to [2606:4700::1]:443 failed (101: Network unreachable) while connecting to upstream",
			),
			line("21:35:31", "warn", "*4 upstream server temporarily disabled while connecting to upstream"),
			line(
				"21:35:32",
				"error",
				"*4 connect() to 172.65.32.248:443 failed (110: Connection timed out) while connecting to upstream",
			),
			line("21:35:33", "error", "request to ACME server failed: -1"),
		];
		assert.equal(
			findAcmeError(lines, "apm_1", since),
			"request to ACME server failed: -1; connect() to 172.65.32.248:443 failed (110: Connection timed out) while connecting to upstream; connect() to [2606:4700::1]:443 failed (101: Network unreachable) while connecting to upstream",
		);
	});

	it("does not take reasons from an earlier attempt", () => {
		const lines = [
			line("21:35:31", "error", "*2 old reason"),
			line("21:35:32", "error", "request to ACME server failed: -1"),
			line("21:35:40", "error", "*4 new reason"),
			line("21:35:41", "error", "request to ACME server failed: -1"),
		];
		assert.equal(findAcmeError(lines, "apm_1", since), "request to ACME server failed: -1; new reason");
	});

	it("ignores lines older than since and returns null without errors", () => {
		const lines = [line("21:30:00", "error", "ACME: stale"), line("21:35:40", "warn", "ACME: only a warning")];
		assert.equal(findAcmeError(lines, "apm_1", since), null);
	});

	it("tells an unreachable ACME server apart from a refused order", () => {
		assert.equal(isAcmeServerUnreachable("request to ACME server failed: -1; upstream timed out"), true);
		assert.equal(isAcmeServerUnreachable("ACME: failed to create new order"), false);
		assert.equal(isAcmeServerUnreachable(null), false);
	});
});
