"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApiApp = createApiApp;
const express_1 = __importDefault(require("express"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const express_rate_limit_1 = require("express-rate-limit");
const zod_1 = require("zod");
const node_path_1 = require("node:path");
const promises_1 = require("node:fs/promises");
const diagnostics_js_1 = require("./diagnostics.js");
const auth_js_1 = require("./auth.js");
const database_js_1 = require("./database.js");
const validation_js_1 = require("./validation.js");
function createApiApp(options) {
    const app = (0, express_1.default)();
    const adminOnly = (0, auth_js_1.requireAdmin)(options.sessionSecret, options.adminEmail);
    const secure = options.production ?? false;
    const defaultVehicleImagePath = options.defaultVehicleImagePath ?? (0, node_path_1.join)(process.cwd(), "assets", "AnikaCraneslogo.png");
    const getDefaultVehicleImage = () => options.defaultVehicleImage
        ? Promise.resolve(options.defaultVehicleImage)
        : (0, promises_1.readFile)(defaultVehicleImagePath);
    const routeId = (req) => typeof req.params.id === "string" ? req.params.id : undefined;
    app.disable("x-powered-by");
    // Allow the public site and separate Admin app to display API-hosted vehicle photos.
    app.use((0, helmet_1.default)({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
    const allowedOrigins = new Set([options.adminOrigin, options.publicOrigin, ...(options.production ? [] : ["http://localhost:5173"])]
        .filter((origin) => Boolean(origin)));
    app.use((0, cors_1.default)({ origin: (origin, callback) => callback(null, !origin || allowedOrigins.has(origin)), credentials: true }));
    if (options.diagnostics)
        app.use(diagnostics_js_1.requestTimingMiddleware);
    if (secure) {
        const allowedAdminOrigins = new Set([options.adminOrigin].filter(Boolean));
        app.use("/api/admin", (req, res, next) => {
            if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method) && !allowedAdminOrigins.has(req.get("origin"))) {
                res.status(403).json({ error: "Request origin is not allowed." });
                return;
            }
            next();
        });
    }
    // Supports the Admin's documented maximum of 12 × 5 MB images plus a 10 MB PDF after base64 encoding.
    app.use(express_1.default.json({ limit: "100mb" }));
    app.use((0, cookie_parser_1.default)());
    const loginLimiter = (0, express_rate_limit_1.rateLimit)({
        windowMs: 15 * 60 * 1000,
        limit: 8,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: "Too many sign-in attempts. Try again in 15 minutes." },
    });
    const enquiryLimiter = (0, express_rate_limit_1.rateLimit)({
        windowMs: 60 * 60 * 1000,
        limit: 12,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: "Too many enquiries. Please try again later." },
    });
    app.get("/health", (_req, res) => res.json({ status: "ok" }));
    app.get("/api/default-vehicle-image", (_req, res, next) => {
        res.set("Cache-Control", "public, max-age=86400").sendFile(defaultVehicleImagePath, (error) => { if (error)
            next(error); });
    });
    const presentVehicle = (vehicle) => ({
        id: vehicle.id,
        mode: vehicle.mode,
        registrationNumber: vehicle.registrationNumber,
        companyName: vehicle.companyName,
        vehicleName: vehicle.vehicleName,
        category: vehicle.category,
        specifications: vehicle.specifications,
        photos: vehicle.vehicleImages.length
            ? vehicle.vehicleImages.map((_image, index) => `/api/vehicles/${vehicle.id}/images/${index}?mode=${vehicle.mode}`)
            : ["/api/default-vehicle-image"],
        brochureUrl: vehicle.brochurePdf ? `/api/vehicles/${vehicle.id}/brochure?mode=${vehicle.mode}` : null,
        operationalHours: vehicle.operationalHours,
        description: vehicle.description,
        rentPerHour: vehicle.rentPerHour,
        price: vehicle.price,
        unitsAvailable: vehicle.unitsAvailable,
        condition: vehicle.condition,
        status: vehicle.status,
        createdAt: vehicle.createdAt,
        updatedAt: vehicle.updatedAt,
    });
    app.get("/api/vehicles", async (req, res) => {
        const mode = req.query.mode;
        if (mode !== undefined && mode !== "rent" && mode !== "sale") {
            res.status(400).json({ error: "Mode must be rent or sale." });
            return;
        }
        const vehicles = await (0, database_js_1.listVehicleListings)(options.db, { mode: mode,
            category: typeof req.query.category === "string" ? req.query.category : undefined,
            search: typeof req.query.search === "string" ? req.query.search : undefined });
        res.json({ vehicles: vehicles.map((vehicle) => presentVehicle(vehicle)) });
    });
    app.get("/api/vehicles/:id", async (req, res) => {
        const mode = req.query.mode === "rent" || req.query.mode === "sale" ? req.query.mode : undefined;
        const vehicle = await (0, database_js_1.getVehicleListing)(options.db, req.params.id, mode);
        if (!vehicle) {
            res.status(404).json({ error: "Vehicle not found." });
            return;
        }
        res.json({ vehicle: presentVehicle(vehicle) });
    });
    app.get("/api/vehicles/:id/images/:index", async (req, res) => {
        const mode = req.query.mode === "sale" ? "sale" : "rent";
        const vehicle = await (0, database_js_1.getVehicleListing)(options.db, req.params.id, mode);
        const image = vehicle?.vehicleImages[Number(req.params.index)];
        if (!image || !Number.isInteger(Number(req.params.index))) {
            res.status(404).end();
            return;
        }
        const mime = image.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? "image/png"
            : image.subarray(0, 4).toString() === "RIFF" && image.subarray(8, 12).toString() === "WEBP" ? "image/webp" : "image/jpeg";
        res.type(mime).set("Cache-Control", "public, max-age=300").send(image);
    });
    app.get("/api/vehicles/:id/brochure", async (req, res) => {
        const mode = req.query.mode === "sale" ? "sale" : "rent";
        const vehicle = await (0, database_js_1.getVehicleListing)(options.db, req.params.id, mode);
        if (!vehicle?.brochurePdf) {
            res.status(404).end();
            return;
        }
        res.type("application/pdf").set("Content-Disposition", `inline; filename*=UTF-8''${encodeURIComponent(vehicle.brochureFilename ?? "brochure.pdf")}`).send(vehicle.brochurePdf);
    });
    app.get("/api/admin/vehicles", adminOnly, async (_req, res) => {
        const vehicles = await (0, database_js_1.listVehicleListings)(options.db, { includeUnavailable: true });
        res.json({ vehicles: vehicles.map((vehicle) => presentVehicle(vehicle)) });
    });
    const saveVehicle = async (req, res, mode, id) => {
        const parsed = validation_js_1.vehicleInputSchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: "Vehicle details are invalid.", details: parsed.error.flatten() });
            return;
        }
        const input = parsed.data;
        const existing = id ? await (0, database_js_1.getVehicleListing)(options.db, id, mode) : null;
        if (id && !existing) {
            res.status(404).json({ error: "Vehicle not found." });
            return;
        }
        const images = (input.vehicleImagesBase64 ?? []).map((value) => Buffer.from(value, "base64"));
        if (images.some((image) => !image.length || image.length > 5 * 1024 * 1024)) {
            res.status(413).json({ error: "Each image must be under 5 MB." });
            return;
        }
        const brochure = input.brochureBase64 ? Buffer.from(input.brochureBase64, "base64") : undefined;
        if (brochure && (brochure.length > 10 * 1024 * 1024 || brochure.subarray(0, 5).toString() !== "%PDF-")) {
            res.status(400).json({ error: "Brochure must be a valid PDF under 10 MB." });
            return;
        }
        const data = { registrationNumber: input.registrationNumber, companyName: input.companyName, vehicleName: input.vehicleName,
            category: input.category, specifications: input.specifications, operationalHours: input.operationalHours, description: input.description,
            rentPerHour: mode === "rent" ? input.rentPerHour ?? null : null, price: mode === "sale" ? input.price ?? null : null,
            unitsAvailable: mode === "sale" ? input.unitsAvailable ?? 1 : null, status: input.status, condition: input.condition ?? existing?.condition ?? "used",
            vehicleImages: images.length ? images : existing?.vehicleImages.length ? existing.vehicleImages : [await getDefaultVehicleImage()],
            brochurePdf: brochure ?? existing?.brochurePdf ?? null,
            brochureFilename: input.brochureFilename ?? existing?.brochureFilename ?? null };
        const vehicle = id ? await (0, database_js_1.updateVehicleListing)(options.db, id, mode, data) : await (0, database_js_1.createVehicleListing)(options.db, mode, data);
        if (!vehicle) {
            res.status(404).json({ error: "Vehicle not found." });
            return;
        }
        if (id && (images.length || brochure)) {
            const otherMode = mode === "rent" ? "sale" : "rent";
            const otherTable = otherMode === "rent" ? "rental_vehicles" : "sale_vehicles";
            const paired = await options.db.query(`SELECT id FROM ${otherTable} WHERE registration_number=$1`, [vehicle.registrationNumber]);
            if (paired.rows[0]) {
                const other = await (0, database_js_1.getVehicleListing)(options.db, paired.rows[0].id, otherMode);
                if (other)
                    await (0, database_js_1.updateVehicleListing)(options.db, other.id, otherMode, { ...other,
                        vehicleImages: images.length ? images : other.vehicleImages,
                        brochurePdf: brochure ?? other.brochurePdf,
                        brochureFilename: input.brochureFilename ?? other.brochureFilename });
            }
        }
        res.status(id ? 200 : 201).json({ vehicle: presentVehicle(vehicle) });
    };
    app.post("/api/admin/vehicles", adminOnly, async (req, res) => {
        const mode = req.query.mode;
        if (mode !== "rent" && mode !== "sale") {
            res.status(400).json({ error: "Mode must be rent or sale." });
            return;
        }
        await saveVehicle(req, res, mode);
    });
    app.put("/api/admin/vehicles/:id", adminOnly, async (req, res) => {
        const mode = req.query.mode;
        if (mode !== "rent" && mode !== "sale") {
            res.status(400).json({ error: "Mode must be rent or sale." });
            return;
        }
        const id = routeId(req);
        if (!id) {
            res.status(400).json({ error: "Vehicle id is invalid." });
            return;
        }
        await saveVehicle(req, res, mode, id);
    });
    app.delete("/api/admin/vehicles/:id", adminOnly, async (req, res) => {
        const id = routeId(req);
        if (!id) {
            res.status(400).json({ error: "Vehicle id is invalid." });
            return;
        }
        const result = await (0, database_js_1.deleteLinkedVehicleListings)(options.db, id);
        if (result === "not_found") {
            res.status(404).json({ error: "Vehicle not found." });
            return;
        }
        if (result === "has_history") {
            res.status(409).json({ error: "This vehicle has rental or sale history and cannot be deleted." });
            return;
        }
        res.status(204).end();
    });
    app.post("/api/admin/vehicles/:id/files", adminOnly, async (req, res) => {
        const upload = req.body;
        if (!Array.isArray(upload.files) || upload.files.length < 1 || upload.files.length > 13) {
            res.status(400).json({ error: "Choose up to 12 photos and one brochure." });
            return;
        }
        const id = routeId(req);
        if (!id) {
            res.status(400).json({ error: "Vehicle id is invalid." });
            return;
        }
        const existing = await (0, database_js_1.getVehicleListing)(options.db, id);
        if (!existing) {
            res.status(404).json({ error: "Vehicle not found." });
            return;
        }
        const accepted = [];
        for (const file of upload.files) {
            const kind = file.kind === "brochure" ? "brochure" : file.kind === "image" ? "image" : null;
            const allowedMime = kind === "brochure" ? file.mimeType === "application/pdf" : Boolean(file.mimeType && ["image/jpeg", "image/png", "image/webp"].includes(file.mimeType));
            if (!kind || !allowedMime || typeof file.name !== "string" || typeof file.dataBase64 !== "string") {
                res.status(400).json({ error: "Only JPEG, PNG, WebP photos and PDF brochures are accepted." });
                return;
            }
            const data = Buffer.from(file.dataBase64, "base64");
            if (!data.length || data.length > (kind === "brochure" ? 10 : 5) * 1024 * 1024) {
                res.status(413).json({ error: "Each photo must be under 5 MB and each PDF under 10 MB." });
                return;
            }
            if ((kind === "brochure" && data.subarray(0, 5).toString() !== "%PDF-") || (kind === "image" && !(["image/jpeg", "image/png", "image/webp"].includes(file.mimeType)))) {
                res.status(400).json({ error: "File contents do not match the selected file type." });
                return;
            }
            accepted.push({ fileKind: kind, mimeType: file.mimeType, originalName: file.name.slice(0, 180), data });
        }
        const imageBuffers = accepted.filter((file) => file.fileKind === "image").map((file) => file.data);
        if (existing.mode === "rent" && imageBuffers.length > 1) {
            res.status(400).json({ error: "Rental listings accept one photo." });
            return;
        }
        const brochureFile = accepted.find((file) => file.fileKind === "brochure");
        const mediaInput = { registrationNumber: existing.registrationNumber,
            companyName: existing.companyName, vehicleName: existing.vehicleName, category: existing.category, specifications: existing.specifications,
            operationalHours: existing.operationalHours, description: existing.description, rentPerHour: existing.rentPerHour, price: existing.price,
            unitsAvailable: existing.unitsAvailable, vehicleImages: imageBuffers.length ? imageBuffers : existing.vehicleImages.length ? existing.vehicleImages : [await getDefaultVehicleImage()],
            brochurePdf: brochureFile?.data ?? existing.brochurePdf, brochureFilename: brochureFile?.originalName ?? existing.brochureFilename,
            status: existing.status, condition: existing.condition };
        await (0, database_js_1.updateVehicleListing)(options.db, existing.id, existing.mode, mediaInput);
        const otherTable = existing.mode === "rent" ? "sale_vehicles" : "rental_vehicles";
        const counterpart = await options.db.query(`SELECT id FROM ${otherTable} WHERE registration_number=$1`, [existing.registrationNumber]);
        if (counterpart.rows[0]) {
            const otherMode = existing.mode === "rent" ? "sale" : "rent";
            const other = await (0, database_js_1.getVehicleListing)(options.db, counterpart.rows[0].id, otherMode);
            if (other)
                await (0, database_js_1.updateVehicleListing)(options.db, other.id, otherMode, { ...mediaInput, rentPerHour: other.rentPerHour, price: other.price, unitsAvailable: other.unitsAvailable });
        }
        res.status(201).json({ files: accepted.map((file, index) => ({ id: `${existing.id}-${index}`, fileKind: file.fileKind,
                originalName: file.originalName, url: file.fileKind === "brochure" ? `/api/vehicles/${existing.id}/brochure?mode=${existing.mode}` : `/api/vehicles/${existing.id}/images/${index}?mode=${existing.mode}` })) });
    });
    app.post("/api/enquiries", enquiryLimiter, async (req, res) => {
        const parsed = validation_js_1.enquiryInputSchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: "Please check the enquiry details and try again.", details: parsed.error.flatten() });
            return;
        }
        try {
            const enquiry = await (0, database_js_1.createCanonicalEnquiry)(options.db, parsed.data);
            res.status(201).json({ enquiry: { id: enquiry.id, status: enquiry.status } });
        }
        catch (error) {
            if (error instanceof Error && error.message.includes("machine could not be found")) {
                res.status(400).json({ error: error.message });
                return;
            }
            throw error;
        }
    });
    app.post("/api/admin/login", loginLimiter, (req, res) => {
        const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
        const password = typeof req.body?.password === "string" ? req.body.password : "";
        if (!(0, auth_js_1.safeEqual)(email.toLowerCase(), options.adminEmail.trim().toLowerCase()) || !(0, auth_js_1.safeEqual)(password, options.adminPassword)) {
            res.status(401).json({ error: "Email or password is incorrect." });
            return;
        }
        const sameSite = secure ? "lax" : "strict";
        (0, auth_js_1.issueSession)(res, options.adminEmail, options.sessionSecret, secure, sameSite);
        res.json({ email: options.adminEmail });
    });
    app.get("/api/admin/me", adminOnly, (_req, res) => res.json({ email: options.adminEmail }));
    app.post("/api/admin/logout", adminOnly, (req, res) => {
        const sameSite = secure ? "lax" : "strict";
        (0, auth_js_1.clearSession)(res, secure, sameSite);
        res.status(204).end();
    });
    app.get("/api/admin/enquiries", adminOnly, async (_req, res) => {
        res.json({ enquiries: await (0, database_js_1.listCanonicalEnquiries)(options.db) });
    });
    app.patch("/api/admin/enquiries/:id/status", adminOnly, async (req, res) => {
        const status = req.body?.status;
        if (status !== "live" && status !== "solved") {
            res.status(400).json({ error: "Status must be live or solved." });
            return;
        }
        const id = routeId(req);
        if (!id) {
            res.status(400).json({ error: "Enquiry id is invalid." });
            return;
        }
        const enquiry = await (0, database_js_1.updateCanonicalEnquiryStatus)(options.db, id, status);
        if (!enquiry) {
            res.status(404).json({ error: "Enquiry not found." });
            return;
        }
        res.json({ enquiry });
    });
    app.get("/api/admin/history/rentals", adminOnly, async (_req, res) => {
        res.json({ history: await (0, database_js_1.listRentalHistory)(options.db) });
    });
    app.post("/api/admin/history/rentals", adminOnly, async (req, res) => {
        const parsed = validation_js_1.rentalHistoryInputSchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: "Rental history details are invalid.", details: parsed.error.flatten() });
            return;
        }
        const history = await (0, database_js_1.createRentalHistory)(options.db, parsed.data);
        if (!history) {
            res.status(404).json({ error: "Rental vehicle not found." });
            return;
        }
        res.status(201).json({ history });
    });
    app.get("/api/admin/history/sales", adminOnly, async (_req, res) => {
        res.json({ history: await (0, database_js_1.listSaleHistory)(options.db) });
    });
    app.post("/api/admin/history/sales", adminOnly, async (req, res) => {
        const parsed = validation_js_1.saleHistoryInputSchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ error: "Sale history details are invalid.", details: parsed.error.flatten() });
            return;
        }
        const result = await (0, database_js_1.createSaleHistory)(options.db, parsed.data);
        if (result === "not_found") {
            res.status(404).json({ error: "Sale vehicle not found." });
            return;
        }
        if (result === "out_of_stock") {
            res.status(409).json({ error: "This sale listing has no available units." });
            return;
        }
        res.status(201).json(result);
    });
    const errors = (error, _req, res, _next) => {
        console.error("API request failed", error);
        if (error instanceof zod_1.ZodError) {
            res.status(400).json({ error: "Request is invalid.", details: error.flatten() });
            return;
        }
        res.status(500).json({ error: "Unexpected API error." });
    };
    app.use(errors);
    return app;
}
