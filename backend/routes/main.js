import express from "express";
import errs from "../lib/error.js";
import logRequest from "../lib/express/log-request.js";
import pjson from "../package.json" with { type: "json" };
import { isSetup } from "../setup.js";
import auditLogRoutes from "./audit-log.js";
import logsRoutes from "./logs.js";
import accessListsRoutes from "./angie/access_lists.js";
import certificatesHostsRoutes from "./angie/certificates.js";
import deadHostsRoutes from "./angie/dead_hosts.js";
import proxyHostsRoutes from "./angie/proxy_hosts.js";
import redirectionHostsRoutes from "./angie/redirection_hosts.js";
import streamsRoutes from "./angie/streams.js";
import reportsRoutes from "./reports.js";
import schemaRoutes from "./schema.js";
import settingsRoutes from "./settings.js";
import tokensRoutes from "./tokens.js";
import usersRoutes from "./users.js";

const router = express.Router({
	caseSensitive: true,
	strict: true,
	mergeParams: true,
});

router.use(logRequest);

/**
 * Health Check
 * GET /api
 */
router.get("/", async (_, res /*, next*/) => {
	const version = pjson.version.split("-").shift().split(".");
	const setup = await isSetup();

	res.status(200).send({
		status: "OK",
		setup,
		version: {
			major: Number.parseInt(version.shift(), 10),
			minor: Number.parseInt(version.shift(), 10),
			revision: Number.parseInt(version.shift(), 10),
		},
	});
});

router.use("/schema", schemaRoutes);
router.use("/tokens", tokensRoutes);
router.use("/users", usersRoutes);
router.use("/audit-log", auditLogRoutes);
router.use("/logs", logsRoutes);
router.use("/reports", reportsRoutes);
router.use("/settings", settingsRoutes);
router.use("/angie/proxy-hosts", proxyHostsRoutes);
router.use("/angie/redirection-hosts", redirectionHostsRoutes);
router.use("/angie/dead-hosts", deadHostsRoutes);
router.use("/angie/streams", streamsRoutes);
router.use("/angie/access-lists", accessListsRoutes);
router.use("/angie/certificates", certificatesHostsRoutes);

/**
 * API 404 for all other routes
 *
 * ALL /api/*
 */
router.all(/(.+)/, (req, _, next) => {
	req.params.page = req.params["0"];
	next(new errs.ItemNotFoundError(req.params.page));
});

export default router;
