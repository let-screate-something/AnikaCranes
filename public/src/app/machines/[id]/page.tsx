import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MachineDetails } from "@/components/machine-details";
import { getPublicMachine } from "@/data/machines";

type MachinePageProps = { params: Promise<{ id: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: MachinePageProps): Promise<Metadata> {
  const { id } = await params;
  const { machine } = await getPublicMachine(id);
  return { title: machine?.name ?? "Machine details" };
}

export default async function MachinePage({ params }: MachinePageProps) {
  const { id } = await params;
  const { machine, unavailable } = await getPublicMachine(id);
  if (unavailable) return <div className="full-machine-page"><p className="inventory-error">Machine listings are temporarily unavailable. Please try again shortly.</p></div>;
  if (!machine) notFound();

  return <div className="full-machine-page"><Link className="back-link" href={machine.forRent ? "/rent" : "/buy"}>← Back to {machine.forRent ? "rentals" : "machines for sale"}</Link><MachineDetails machine={machine} /></div>;
}
