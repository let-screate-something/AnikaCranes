"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.saleHistoryInputSchema = exports.rentalHistoryInputSchema = exports.enquiryInputSchema = exports.vehicleInputSchema = void 0;
const zod_1 = require("zod");
const nullableNumber = zod_1.z.preprocess((value) => value === "" || value === undefined ? null : typeof value === "string" ? Number(value) : value, zod_1.z.number().min(0).nullable());
const nullableInteger = zod_1.z.preprocess((value) => value === "" || value === undefined ? null : typeof value === "string" ? Number(value) : value, zod_1.z.number().int().min(0).nullable());
exports.vehicleInputSchema = zod_1.z.object({
    registrationNumber: zod_1.z.string().trim().min(1).max(40),
    companyName: zod_1.z.string().trim().min(1).max(150),
    vehicleName: zod_1.z.string().trim().max(150).nullable().default(null),
    category: zod_1.z.string().trim().max(100).nullable().default(null),
    specifications: zod_1.z.record(zod_1.z.string(), zod_1.z.string().max(300)).default({}),
    operationalHours: nullableInteger.default(null),
    description: zod_1.z.string().trim().max(4000).default(""),
    rentPerHour: nullableNumber.optional(),
    price: nullableNumber.optional(),
    unitsAvailable: nullableInteger.optional(),
    condition: zod_1.z.enum(["new", "used"]).optional(),
    status: zod_1.z.enum(["available", "maintenance", "sold", "archived"]).default("available"),
    vehicleImagesBase64: zod_1.z.array(zod_1.z.string()).max(12).optional(),
    brochureBase64: zod_1.z.string().optional(),
    brochureFilename: zod_1.z.string().max(180).optional(),
}).strict();
exports.enquiryInputSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(1).max(120),
    phone: zod_1.z.string().trim().min(7).max(32),
    whatsapp: zod_1.z.string().trim().max(32).optional().or(zod_1.z.literal("")),
    email: zod_1.z.string().trim().email().max(254).optional().or(zod_1.z.literal("")),
    vehicleId: zod_1.z.string().uuid().optional().or(zod_1.z.literal("")),
    type: zod_1.z.enum(["normal", "rental", "buyer"]),
    location: zod_1.z.string().trim().max(200).optional(),
    requestedDate: zod_1.z.string().date().optional().or(zod_1.z.literal("")),
    details: zod_1.z.string().trim().max(2000).optional(),
});
const customerFields = {
    name: zod_1.z.string().trim().min(1).max(120),
    phone: zod_1.z.string().trim().min(7).max(32),
    whatsapp: zod_1.z.string().trim().max(32).optional().or(zod_1.z.literal("")),
    email: zod_1.z.string().trim().email().max(254).optional().or(zod_1.z.literal("")),
};
exports.rentalHistoryInputSchema = zod_1.z.object({
    ...customerFields,
    vehicleId: zod_1.z.string().uuid(),
    paidAmount: zod_1.z.number().min(0).nullable().optional(),
    startDate: zod_1.z.string().date(),
    endDate: zod_1.z.string().date(),
}).refine((record) => record.endDate >= record.startDate, { path: ["endDate"], message: "End date must be on or after the start date." });
exports.saleHistoryInputSchema = zod_1.z.object({
    ...customerFields,
    vehicleId: zod_1.z.string().uuid(),
    finalPrice: zod_1.z.number().min(0),
    soldDate: zod_1.z.string().date(),
});
