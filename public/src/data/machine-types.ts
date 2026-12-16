export type MachineCategory = "Cranes" | "Trailers" | "Trucks";
export type MachineCondition = "new" | "used";
export type MachineStatus = "available" | "maintenance" | "sold" | "archived";
export type MachineMode = "rent" | "sale";

export type Machine = {
  id: string;
  registrationNumber: string | null;
  modelId: string;
  brand: string;
  name: string;
  category: MachineCategory;
  description: string;
  specifications: Record<string, string>;
  photos: string[];
  brochureUrl?: string | null;
  branch: string;
  year: number;
  hours: number | null;
  condition: MachineCondition;
  status: MachineStatus;
  rentPerHour: number | null;
  salePrice: number | null;
  forRent: boolean;
  forSale: boolean;
  createdAt: string;
  updatedAt: string;
};

export function formatPrice(amount: number | null, perDay = false): string {
  if (amount === null) return "On request";
  const formatted = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
  return perDay ? `${formatted} / day` : formatted;
}

export function filterMachines(
  inventory: Machine[],
  options: { category?: MachineCategory | "All"; condition?: MachineCondition | "All"; query?: string },
): Machine[] {
  const query = options.query?.trim().toLowerCase() ?? "";
  return inventory.filter((machine) => {
    const matchesCategory = !options.category || options.category === "All" || machine.category === options.category;
    const matchesCondition = !options.condition || options.condition === "All" || machine.condition === options.condition;
    const searchable = `${machine.name} ${machine.brand} ${machine.category} ${Object.values(machine.specifications).join(" ")} ${machine.branch}`.toLowerCase();
    return matchesCategory && matchesCondition && searchable.includes(query);
  });
}

export function formatSpecificationName(name: string): string {
  return name.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function getMachineCapacity(machine: Machine): string {
  return machine.specifications.capacity ?? machine.specifications.payload ?? "Details on request";
}

export function applyMachineLimit(inventory: Machine[], limit?: number): Machine[] {
  return limit === undefined ? inventory : inventory.slice(0, limit);
}
