import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("next/cache", () => ({ unstable_cache: (load: (...args: never[]) => unknown) => load }));
import { getApiUrl } from "./api-url";
import { getPublicMachine, getPublicMachines } from "./machines";
import { applyMachineLimit, filterMachines, formatPrice, type Machine } from "./machine-types";

const originalApiUrl = process.env.ANIKA_API_URL;
const environment = process.env as Record<string, string | undefined>;
const originalNodeEnv = environment.NODE_ENV;
afterEach(() => {
  vi.unstubAllGlobals();
  if (originalApiUrl === undefined) delete process.env.ANIKA_API_URL;
  else process.env.ANIKA_API_URL = originalApiUrl;
  if (originalNodeEnv === undefined) delete environment.NODE_ENV;
  else environment.NODE_ENV = originalNodeEnv;
});

const machine: Machine = {
  id: "unit-1", registrationNumber: "UP32TEST", brand: "Anika", name: "50T Mobile Crane", category: "Cranes",
  description: "Sample unit", specifications: { capacity: "50 tonnes", boom: "44 m" }, photos: ["/images/crane.jpg"],
  hours: 100, condition: "used", status: "available", rentPerHour: 32000,
  salePrice: null, forRent: true, forSale: false, createdAt: "2026-01-01", updatedAt: "2026-01-01",
};
const vehicle = { id: machine.id, mode: "rent", registrationNumber: "UP32TEST", companyName: "Anika", vehicleName: machine.name,
  category: "Cranes", specifications: machine.specifications, photos: machine.photos, brochureUrl: null, operationalHours: 100,
  description: machine.description, rentPerHour: 32000, price: null, unitsAvailable: null, condition: "used", status: "available",
  createdAt: machine.createdAt, updatedAt: machine.updatedAt };

describe("public inventory API client", () => {
  it("uses the configured backend origin in production", () => {
    environment.NODE_ENV = "production";
    process.env.ANIKA_API_URL = "https://server.anikacranes.com/";
    expect(getApiUrl()).toBe("https://server.anikacranes.com");
  });

  it("loads the requested listing mode from the canonical vehicle endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ vehicles: [vehicle] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    process.env.ANIKA_API_URL = "http://api.example.test/";

    const result = await getPublicMachines("rent");

    expect(fetchMock).toHaveBeenCalledWith("http://api.example.test/api/vehicles?mode=rent", { cache: "no-store" });
    expect(result).toEqual({
      machines: [{ ...machine, photos: ["http://api.example.test/images/crane.jpg"] }],
      unavailable: false,
    });
  });

  it("uses the Hostinger API subdomain as the production fallback", () => {
    environment.NODE_ENV = "production";
    delete process.env.ANIKA_API_URL;
    expect(getApiUrl()).toBe("https://server.anikacranes.com");
  });

  it("reports backend failures without presenting stale fixture data", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("API offline")));
    const result = await getPublicMachines("sale");
    expect(result).toEqual({ machines: [], unavailable: true });
  });

  it("loads one vehicle for a direct link", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ vehicle }), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 404 })));
    const apiMachine = { ...machine, photos: ["http://localhost:4000/images/crane.jpg"] };
    await expect(getPublicMachine("unit-1")).resolves.toEqual({ machine: apiMachine, unavailable: false });
    await expect(getPublicMachine("missing")).resolves.toEqual({ unavailable: false });
  });
});

describe("machine view helpers", () => {
  it("filters current API inventory by category and searchable machine details", () => {
    expect(filterMachines([machine], { category: "Cranes" })).toHaveLength(1);
    expect(filterMachines([machine], { query: "44 m" })).toHaveLength(1);
    expect(filterMachines([machine], { query: "truck" })).toHaveLength(0);
  });

  it("formats listed and on-request prices", () => {
    expect(formatPrice(32000, true)).toContain("32,000");
    expect(formatPrice(null)).toBe("On request");
  });

  it("keeps the full inventory on listing pages and applies home page limits", () => {
    const inventory = [machine, { ...machine, id: "unit-2" }, { ...machine, id: "unit-3" }];
    expect(applyMachineLimit(inventory)).toHaveLength(3);
    expect(applyMachineLimit(inventory, 2)).toHaveLength(2);
  });
});
