import { z } from "zod";

const nullableNumber = z.preprocess(
  (value) => value === "" || value === undefined ? null : typeof value === "string" ? Number(value) : value,
  z.number().min(0).nullable(),
);
const nullableInteger = z.preprocess(
  (value) => value === "" || value === undefined ? null : typeof value === "string" ? Number(value) : value,
  z.number().int().min(0).nullable(),
);

export const vehicleInputSchema = z.object({
  registrationNumber: z.string().trim().min(1).max(40),
  companyName: z.string().trim().min(1).max(150),
  vehicleName: z.string().trim().max(150).nullable().default(null),
  category: z.string().trim().max(100).nullable().default(null),
  specifications: z.record(z.string(), z.string().max(300)).default({}),
  operationalHours: nullableInteger.default(null),
  description: z.string().trim().max(4000).default(""),
  rentPerHour: nullableNumber.optional(),
  price: nullableNumber.optional(),
  unitsAvailable: nullableInteger.optional(),
  condition: z.enum(["new", "used"]).optional(),
  status: z.enum(["available", "maintenance", "sold", "archived"]).default("available"),
  vehicleImagesBase64: z.array(z.string()).max(12).optional(),
  brochureBase64: z.string().optional(),
  brochureFilename: z.string().max(180).optional(),
}).strict();
export type ParsedVehicleInput = z.infer<typeof vehicleInputSchema>;

export const enquiryInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(7).max(32),
  whatsapp: z.string().trim().max(32).optional().or(z.literal("")),
  email: z.string().trim().email().max(254).optional().or(z.literal("")),
  vehicleId: z.string().uuid().optional().or(z.literal("")),
  type: z.enum(["normal", "rental", "buyer"]),
  location: z.string().trim().max(200).optional(),
  requestedDate: z.string().date().optional().or(z.literal("")),
  details: z.string().trim().max(2000).optional(),
});

const customerFields = {
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(7).max(32),
  whatsapp: z.string().trim().max(32).optional().or(z.literal("")),
  email: z.string().trim().email().max(254).optional().or(z.literal("")),
};

export const rentalHistoryInputSchema = z.object({
  ...customerFields,
  vehicleId: z.string().uuid(),
  paidAmount: z.number().min(0).nullable().optional(),
  startDate: z.string().date(),
  endDate: z.string().date(),
}).refine((record) => record.endDate >= record.startDate, { path: ["endDate"], message: "End date must be on or after the start date." });

export const saleHistoryInputSchema = z.object({
  ...customerFields,
  vehicleId: z.string().uuid(),
  finalPrice: z.number().min(0),
  soldDate: z.string().date(),
});
