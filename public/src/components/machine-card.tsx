import Image from "next/image";
import { formatPrice, getMachineCapacity, type Machine, type MachineMode } from "@/data/machine-types";

export function MachineCard({ machine, mode, onView }: { machine: Machine; mode: MachineMode; onView: (machine: Machine) => void }) {
  return (
    <article className="machine-card">
      <div className="machine-image">
        <Image src={machine.photos[0] || "/images/anika-logo.png"} alt={`${getMachineCapacity(machine)} ${machine.name}`} fill unoptimized sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw" onError={(event) => { event.currentTarget.src = "/images/anika-logo.png"; }} />
        <span className="image-label">{mode === "rent" ? "Available to rent" : "Available to buy"}</span>
      </div>
      <div className="machine-info">
        <div className="machine-category">{machine.category}</div>
        <h3>{machine.name}</h3>
        <div className="machine-meta"><span>{getMachineCapacity(machine)}</span><span>{machine.registrationNumber ?? machine.category}</span></div>
        <div className="machine-card-bottom"><strong>{mode === "rent" ? `Rent: ${formatPrice(machine.rentPerHour)} / hour` : `Price: ${formatPrice(machine.salePrice)}`}</strong></div>
        <button className={`view-details ${mode === "sale" ? "sale-details" : ""}`} onClick={() => onView(machine)}>View details <span aria-hidden="true">↗</span></button>
      </div>
    </article>
  );
}
