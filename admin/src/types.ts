import type { EnquiryDto, RentalHistoryDto, SaleHistoryDto, VehicleCondition, VehicleStatus } from "../../shared/api-contract";

export type Machine = {
  id: string; registrationNumber: string | null; brand: string; name: string; category: string;
  description: string; specifications: Record<string, string>; photos: string[];
  hours: number | null; status: VehicleStatus; condition: VehicleCondition;
  rentPerHour: number | null; salePrice: number | null; forRent: boolean; forSale: boolean;
  unitsAvailable?: number;
  createdAt: string; updatedAt: string;
};
export type MachineDraft = Omit<Machine, "id" | "createdAt" | "updatedAt" | "photos">;
export type VehicleUpload = { kind: "image" | "brochure"; name: string; mimeType: string; dataBase64: string };

export type Enquiry = EnquiryDto;
export type RentalHistory = RentalHistoryDto;
export type SaleHistory = SaleHistoryDto;
