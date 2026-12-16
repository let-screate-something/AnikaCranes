import Link from "next/link";
import Image from "next/image";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <Link className="brand footer-brand" href="/">
        <Image className="brand-mark" src="/images/anika-logo.png" alt="" width={40} height={40} /><span>Anika <b>Enterprises</b><small>CRANES &amp; TRANSPORT</small></span>
      </Link>
      <p>Reliable lifting and transport equipment, backed by a team that knows the work.</p>
      <div className="footer-links"><Link href="/rent">Rent</Link><Link href="/buy">Buy</Link><Link href="/contact">Contact</Link></div>
      <small>© {new Date().getFullYear()} Anika Enterprises · Lucknow, Uttar Pradesh</small>
    </footer>
  );
}
