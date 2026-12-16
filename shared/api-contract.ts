/** Shared API shapes. Database-only values such as BYTEA buffers stay in backend/src/types.ts. */
export type VehicleMode = "rent" | "sale";
export type VehicleCondition = "new" | "used";
export type VehicleStatus = "available" | "maintenance" | "sold" | "archived";
export type EnquiryStatus = "live" | "solved";
export type EnquiryType = "normal" | "rental" | "buyer";

export type VehicleDto = {
  id: string;
  mode: VehicleMode;
  registrationNumber: string;
  companyName: string;
  vehicleName: string | null;
  category: string | null;
  specifications: Record<string, string>;
  photos: string[];
  brochureUrl: string | null;
  operationalHours: number | null;
  description: string;
  rentPerHour: number | null;
  price: number | null;
  unitsAvailable: number | null;
  condition: VehicleCondition;
  status: VehicleStatus;
  createdAt: string;
  updatedAt: string;
};

export type EnquiryDto = {
  id: string;
  userId: string;
  name: string;
  phone: string;
  whatsapp: string | null;
  email: string | null;
  vehicleId: string | null;
  registrationNumber: string | null;
  machineName: string | null;
  type: EnquiryType;
  location: string | null;
  requestedDate: string | null;
  details: string | null;
  status: EnquiryStatus;
  solvedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type EnquiryInput = {
  name: string;
  phone: string;
  whatsapp?: string;
  email?: string;
  vehicleId?: string;
  type: EnquiryType;
  location?: string;
  requestedDate?: string;
  details?: string;
};

export type RentalHistoryDto = {
  id: string;
  vehicleId: string;
  registrationNumber: string;
  vehicleName: string | null;
  customerName: string;
  phone: string;
  paidAmount: number | null;
  startDate: string;
  endDate: string;
  createdAt: string;
};

export type RentalHistoryInput = {
  vehicleId: string;
  name: string;
  phone: string;
  whatsapp?: string;
  email?: string;
  paidAmount?: number | null;
  startDate: string;
  endDate: string;
};

export type SaleHistoryDto = {
  id: string;
  vehicleId: string;
  registrationNumber: string;
  companyName: string;
  vehicleName: string | null;
  customerName: string;
  phone: string;
  finalPrice: number;
  soldDate: string;
  createdAt: string;
};

export type SaleHistoryInput = {
  vehicleId: string;
  name: string;
  phone: string;
  whatsapp?: string;
  email?: string;
  finalPrice: number;
  soldDate: string;
};
