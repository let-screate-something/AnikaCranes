import type {
  EnquiryDto,
  EnquiryInput as SharedEnquiryInput,
  EnquiryStatus as SharedEnquiryStatus,
  EnquiryType as SharedEnquiryType,
  RentalHistoryDto,
  RentalHistoryInput as SharedRentalHistoryInput,
  SaleHistoryDto,
  SaleHistoryInput as SharedSaleHistoryInput,
  VehicleCondition,
  VehicleMode,
  VehicleStatus,
} from "../../shared/api-contract.js";

export type { EnquiryDto, RentalHistoryDto, SaleHistoryDto, VehicleCondition, VehicleMode, VehicleStatus } from "../../shared/api-contract.js";

export type VehicleListing = {
  id: string;
  registrationNumber: string;
  companyName: string;
  vehicleName: string | null;
  category: string | null;
  specifications: Record<string, string>;
  vehicleImages: Buffer[];
  brochurePdf: Buffer | null;
  brochureFilename: string | null;
  operationalHours: number | null;
  description: string;
  rentPerHour: number | null;
  price: number | null;
  unitsAvailable: number | null;
  condition: VehicleCondition;
  status: VehicleStatus;
  createdAt: string;
  updatedAt: string;
  mode: VehicleMode;
};

export type VehicleInput = Omit<VehicleListing, "id" | "createdAt" | "updatedAt" | "mode" | "condition"> & { condition?: VehicleCondition };

export type Enquiry = EnquiryDto;
export type EnquiryType = SharedEnquiryType;
export type EnquiryStatus = SharedEnquiryStatus;
export type EnquiryInput = SharedEnquiryInput;
export type RentalHistoryInput = SharedRentalHistoryInput;
export type RentalHistory = RentalHistoryDto;
export type SaleHistoryInput = SharedSaleHistoryInput;
export type SaleHistory = SaleHistoryDto;
