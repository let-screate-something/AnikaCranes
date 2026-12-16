import Link from "next/link";
import Image from "next/image";
import { MachineGrid } from "@/components/machine-grid";
import { getPublicMachines } from "@/data/machines";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [rentInventory, saleInventory] = await Promise.all([getPublicMachines("rent"), getPublicMachines("sale")]);
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow hero-badge"><span className="eyebrow-dot" /> Lifting India forward since 1998</p>
          <h1>Big machines.<br /><em>Solid ground.</em></h1>
          <p className="hero-description">The right crane or transport vehicle for the job, with experienced people ready when you are.</p>
          <div className="hero-actions"><Link className="button button-primary" href="/rent">Explore rental fleet <span aria-hidden="true">↗</span></Link><Link className="text-link" href="/contact">Talk to our team <span aria-hidden="true">→</span></Link></div>
          <div className="hero-proof"><div className="proof-number">24<span>/7</span></div><p>Dispatch support<br />when the job calls</p><i /></div>
        </div>
        <div className="hero-brand-lockup"><Image src="/images/anika-logo.svg" alt="Anika Enterprises AE logo" width={150} height={150} priority /><p>Crane hire · Heavy transport · Dealership</p></div>
      </section>

      <section className="section fleet-preview">
        <div className="section-heading"><div><p className="eyebrow">Ready for your next project</p><h2>Popular<br /><em>machines.</em></h2></div><p>Browse a few machines from our rental fleet and dealership. Open a listing for details or ask us about availability.</p></div>
        <div className="inventory-heading"><h3>For rent</h3><Link href="/rent">View all rentals <span aria-hidden="true">↗</span></Link></div>
        <MachineGrid mode="rent" machines={rentInventory.machines} unavailable={rentInventory.unavailable} limit={3} showControls={false} />
        <div className="inventory-heading sale-heading"><h3>For sale</h3><Link href="/buy">View all machines <span aria-hidden="true">↗</span></Link></div>
        <MachineGrid mode="sale" machines={saleInventory.machines} unavailable={saleInventory.unavailable} limit={3} showControls={false} />
      </section>

      <section className="dark-cta"><div><p className="eyebrow">Planning a lift?</p><h2>Let’s make the<br /><em>heavy part easy.</em></h2></div><div className="cta-side"><p>Tell us what you’re moving, where you’re working, and when you need us. Our team will help you plan the next step.</p><Link className="button button-light" href="/contact">Start a conversation <span aria-hidden="true">↗</span></Link></div><span className="cta-watermark">AE</span></section>
    </>
  );
}
