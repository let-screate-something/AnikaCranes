"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

const links = [
  ["Services", "/services"],
  ["Rent", "/rent"],
  ["Buy", "/buy"],
  ["About", "/about"],
  ["Contact", "/contact"],
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="site-header">
      <Link className="brand" href="/" aria-label="Anika Enterprises home">
        <Image className="brand-mark" src="/images/anika-logo.png" alt="" width={40} height={40} priority />
        <span>Anika <b>Enterprises</b><small>CRANES &amp; TRANSPORT</small></span>
      </Link>
      <nav aria-label="Main navigation">
        {links.map(([label, href]) => {
          const current = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
          return <Link href={href} key={href} className={current ? "current" : undefined} aria-current={current ? "page" : undefined}>{label}</Link>;
        })}
      </nav>
      <Link className="header-cta" href="/contact">Get a quote <span aria-hidden="true">↗</span></Link>
    </header>
  );
}
