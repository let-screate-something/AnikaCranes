import type { Metadata } from "next";
import { MachineGrid } from "@/components/machine-grid";
import { PageIntro } from "@/components/page-intro";
import { getPublicMachines } from "@/data/machines";

export const metadata: Metadata = { title: "Buy Cranes & Transport Vehicles" };

export const dynamic = "force-dynamic";

export default async function BuyPage() {
  const inventory = await getPublicMachines("sale");
  return <div className="inventory-page sale-page"><PageIntro eyebrow="Dealership" title="Machines for sale" description="New and used machines from our dealership." /><MachineGrid mode="sale" machines={inventory.machines} unavailable={inventory.unavailable} /></div>;
}
