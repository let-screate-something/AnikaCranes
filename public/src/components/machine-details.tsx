import Image from "next/image";
import Link from "next/link";
import { formatPrice, formatSpecificationName, type Machine } from "@/data/machine-types";

export function MachineDetails({ machine, modal = false }: { machine: Machine; modal?: boolean }) {
  return (
    <article className={`machine-details ${modal ? "in-dialog" : ""}`}>
      <div className="details-heading"><div><p className="eyebrow">{machine.forRent && machine.forSale ? "Rental and dealership listing" : machine.forRent ? "Rental machine" : "Dealership listing"}</p><h1>{machine.name}</h1></div></div>
      <div className="details-layout">
        <div className="details-photo details-gallery">{(machine.photos.length ? machine.photos : ["/images/anika-logo.png"]).map((photo, index) => <div className="details-gallery-image" key={photo}><Image src={photo} alt={`${machine.name} photo ${index + 1}`} fill unoptimized sizes="(max-width: 800px) 100vw, 50vw" onError={(event) => { event.currentTarget.src = "/images/anika-logo.png"; }} /></div>)}</div>
        <div className="details-copy">
          <span className="availability">{machine.status === "available" ? "Available" : machine.status}</span>
          <dl className="spec-grid">
            {Object.entries(machine.specifications).map(([name, value]) => <div key={name}><dt>{formatSpecificationName(name)}</dt><dd>{value}</dd></div>)}
            <div><dt>Category</dt><dd>{machine.category}</dd></div>
            <div><dt>Company</dt><dd>{machine.brand}</dd></div>
            {machine.registrationNumber && <div><dt>Registration</dt><dd>{machine.registrationNumber}</dd></div>}
            {machine.hours !== null && <div><dt>Operating hours</dt><dd>{machine.hours.toLocaleString("en-IN")}</dd></div>}
          </dl>
          <p className="details-description">{machine.description}</p>
          {machine.brochureUrl && <a className="whatsapp-action" href={machine.brochureUrl} target="_blank" rel="noreferrer">Download machine brochure (PDF) ↗</a>}
          <div className="details-prices">{machine.forRent && <strong>Rent: {formatPrice(machine.rentPerHour)} / hour</strong>}{machine.forSale && <strong>Price: {formatPrice(machine.salePrice)}</strong>}<small>Contact us to confirm current availability.</small></div>
          <div className="details-actions"><Link className="button button-primary" href="/contact">Get a quote</Link><a className="button button-outline" href="tel:+919876543210">Call</a></div>
          <Link className="whatsapp-action" href={`/contact?machineId=${encodeURIComponent(machine.id)}`}>Enquire about this machine ↗</Link>
          {modal && <Link className="full-page-link" href={`/machines/${machine.id}`}>Open full machine page</Link>}
        </div>
      </div>
    </article>
  );
}
