"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const node_fs_1 = require("node:fs");
const promises_1 = require("node:fs/promises");
const pg_1 = require("pg");
const node_path_1 = require("node:path");
const database_js_1 = require("./database.js");
const app_js_1 = require("./app.js");
const diagnostics_js_1 = require("./diagnostics.js");
const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
const sessionSecret = process.env.SESSION_SECRET;
if (!adminEmail || !adminPassword || !sessionSecret || sessionSecret.length < 32) {
    throw new Error("Set ADMIN_EMAIL, ADMIN_PASSWORD, and a SESSION_SECRET of at least 32 characters in backend/.env.");
}
if (process.env.NODE_ENV === "production" && (!process.env.ADMIN_ORIGIN || !process.env.PUBLIC_ORIGIN)) {
    throw new Error("Set ADMIN_ORIGIN and PUBLIC_ORIGIN to the deployed Admin/API and public website HTTPS origins.");
}
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl)
    throw new Error("Set DATABASE_URL to your Neon PostgreSQL connection string.");
const configuredAdminEmail = adminEmail;
const configuredAdminPassword = adminPassword;
const configuredSessionSecret = sessionSecret;
const db = new pg_1.Pool({ connectionString: databaseUrl, max: 5, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 10_000 });
const diagnostics = process.env.NODE_ENV !== "production" || process.env.DB_QUERY_TIMING === "true";
if (diagnostics)
    (0, diagnostics_js_1.instrumentPoolQueryTiming)(db);
const port = Number(process.env.PORT ?? 4000);
const defaultVehicleImagePath = (0, node_path_1.resolve)(process.cwd(), "assets", "AnikaCraneslogo.png");
const previousDefaultVehicleImagePath = (0, node_path_1.resolve)(process.cwd(), "assets", "default-vehicle.jpeg");
async function start() {
    await (0, database_js_1.initializeDatabase)(db);
    await (0, database_js_1.migrateLegacyInventory)(db);
    if (process.env.SEED_SAMPLE_DATA === "true")
        await (0, database_js_1.seedDatabase)(db);
    const defaultVehicleImage = await (0, promises_1.readFile)(defaultVehicleImagePath);
    const previousDefaultVehicleImage = (0, node_fs_1.existsSync)(previousDefaultVehicleImagePath)
        ? await (0, promises_1.readFile)(previousDefaultVehicleImagePath)
        : undefined;
    const imageDefaults = await (0, database_js_1.fillVehicleImageDefaults)(db, defaultVehicleImage, previousDefaultVehicleImage);
    if (imageDefaults.rentals || imageDefaults.sales) {
        console.log(`Applied default vehicle logo to ${imageDefaults.rentals} rental and ${imageDefaults.sales} sale vehicle records.`);
    }
    const app = (0, app_js_1.createApiApp)({ db, adminEmail: configuredAdminEmail, adminPassword: configuredAdminPassword,
        sessionSecret: configuredSessionSecret,
        adminOrigin: process.env.ADMIN_ORIGIN,
        publicOrigin: process.env.PUBLIC_ORIGIN,
        defaultVehicleImagePath,
        defaultVehicleImage,
        production: process.env.NODE_ENV === "production",
        diagnostics });
    const server = app.listen(port, () => console.log(`Anika API listening on port ${port}`));
    for (const signal of ["SIGINT", "SIGTERM"]) {
        process.on(signal, () => server.close(() => { void db.end().finally(() => process.exit(0)); }));
    }
}
void start().catch((error) => {
    console.error("API failed to start", error);
    void db.end().finally(() => { process.exitCode = 1; });
});
