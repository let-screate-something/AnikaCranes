import type { Metadata } from "next";
import { MachineGrid } from "@/components/machine-grid";
import { PageIntro } from "@/components/page-intro";
import { getPublicMachines } from "@/data/machines";

export const metadata: Metadata = { title: "Rent Cranes & Transport" };

export const dynamic = "force-dynamic";

export default async function RentPage() {
  const inventory = await getPublicMachines("rent");
  return <div className="inventory-page"><PageIntro eyebrow="Rental fleet" title="Machines on rent" description="Pick a machine to see its details and ask for a quote." /><MachineGrid mode="rent" machines={inventory.machines} unavailable={inventory.unavailable} /></div>;
}
