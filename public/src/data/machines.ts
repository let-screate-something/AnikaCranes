import type { Machine, MachineMode } from "./machine-types";
import { getApiUrl } from "./api-url";

type MachineResponse = { machines: Machine[] };
type InventoryResult = { machines: Machine[]; unavailable: boolean };

export async function getPublicMachines(mode?: MachineMode): Promise<InventoryResult> {
  const query = mode ? `?mode=${mode}` : "";
  try {
    const apiUrl = getApiUrl();
    const response = await fetch(`${apiUrl}/api/machines${query}`, { cache: "no-store" });
    if (!response.ok) return { machines: [], unavailable: true };
    const body = await response.json() as MachineResponse;
    if (!Array.isArray(body.machines)) return { machines: [], unavailable: true };
    const machines = body.machines.map((machine) => ({
      ...machine,
      photos: machine.photos.map((photo) => photo.startsWith("/") ? new URL(photo, `${apiUrl}/`).toString() : photo),
      ...(machine.brochureUrl?.startsWith("/") ? { brochureUrl: new URL(machine.brochureUrl, `${apiUrl}/`).toString() } : {}),
    }));
    return { machines, unavailable: false };
  } catch {
    return { machines: [], unavailable: true };
  }
}

export async function getPublicMachine(id: string): Promise<{ machine?: Machine; unavailable: boolean }> {
  const inventory = await getPublicMachines();
  return {
    machine: inventory.machines.find((machine) => machine.id === id),
    unavailable: inventory.unavailable,
  };
}
