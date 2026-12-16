import { unstable_cache } from "next/cache";
import type { VehicleDto } from "../../../shared/api-contract";
import type { Machine, MachineMode } from "./machine-types";
import { getApiUrl } from "./api-url";

type VehicleResponse = { vehicles: VehicleDto[] };
type InventoryResult = { machines: Machine[]; unavailable: boolean };

const loadCachedInventory = unstable_cache(async (apiUrl: string, mode: MachineMode | "all"): Promise<InventoryResult> => {
  try {
    const query = mode === "all" ? "" : `?mode=${mode}`;
    const response = await fetch(`${apiUrl}/api/vehicles${query}`, { cache: "no-store" });
    if (!response.ok) return { machines: [], unavailable: true };
    const body = await response.json() as VehicleResponse;
    if (!Array.isArray(body.vehicles)) return { machines: [], unavailable: true };
    return { machines: body.vehicles.map((vehicle) => toMachine(vehicle, apiUrl)), unavailable: false };
  } catch {
    return { machines: [], unavailable: true };
  }
}, ["public-vehicle-inventory-v1"], { revalidate: 15 });

const loadCachedVehicle = unstable_cache(async (apiUrl: string, id: string): Promise<{ machine?: Machine; unavailable: boolean }> => {
  try {
    const response = await fetch(`${apiUrl}/api/vehicles/${encodeURIComponent(id)}`, { cache: "no-store" });
    if (response.status === 404) return { unavailable: false };
    if (!response.ok) return { unavailable: true };
    const body = await response.json() as { vehicle?: VehicleDto };
    return body.vehicle ? { machine: toMachine(body.vehicle, apiUrl), unavailable: false } : { unavailable: true };
  } catch {
    return { unavailable: true };
  }
}, ["public-vehicle-detail-v1"], { revalidate: 15 });

function toMachine(vehicle: VehicleDto, apiUrl: string): Machine {
  const name = vehicle.vehicleName ?? vehicle.registrationNumber;
  return {
    id: vehicle.id,
    registrationNumber: vehicle.registrationNumber || null,
    brand: vehicle.companyName,
    name,
    category: vehicle.category ?? "Other",
    description: vehicle.description,
    specifications: vehicle.specifications,
    photos: vehicle.photos.map((photo) => photo.startsWith("/") ? new URL(photo, `${apiUrl}/`).toString() : photo),
    brochureUrl: vehicle.brochureUrl?.startsWith("/") ? new URL(vehicle.brochureUrl, `${apiUrl}/`).toString() : vehicle.brochureUrl,
    hours: vehicle.operationalHours,
    condition: vehicle.condition,
    status: vehicle.status,
    rentPerHour: vehicle.rentPerHour,
    salePrice: vehicle.price,
    forRent: vehicle.mode === "rent",
    forSale: vehicle.mode === "sale",
    createdAt: vehicle.createdAt,
    updatedAt: vehicle.updatedAt,
  };
}

export async function getPublicMachines(mode?: MachineMode): Promise<InventoryResult> {
  return loadCachedInventory(getApiUrl(), mode ?? "all");
}

export async function getPublicMachine(id: string): Promise<{ machine?: Machine; unavailable: boolean }> {
  return loadCachedVehicle(getApiUrl(), id);
}
