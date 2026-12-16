import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = { title: "Services" };

const services = [
  { title: "Crane rental", description: "Lifting and erection work. Share the load, height, site and dates so we can suggest the right crane.", image: "/images/img18.jpeg", alt: "Mobile crane for lifting work", href: "/rent", link: "See cranes on rent" },
  { title: "Transport vehicles", description: "Trailers and trucks to move machinery and materials between project sites.", image: "/images/hero-fleet.jpg", alt: "Transport vehicle for site logistics", href: "/rent", link: "See vehicles on rent" },
  { title: "Sales and dealership", description: "Buy cranes and transport vehicles, with help choosing what suits your work.", image: "/images/img18.jpeg", alt: "Machine available through the dealership", href: "/buy", link: "See machines for sale" },
];

export default function ServicesPage() {
  return <div className="inner-page"><PageIntro eyebrow="Services" title="Our services" description="Rent for a job, or buy for your own fleet." /><div className="service-feature-list">{services.map((service, index) => <article className={`service-feature ${index % 2 ? "reverse" : ""}`} key={service.title}><div className="service-feature-image"><Image src={service.image} alt={service.alt} fill sizes="(max-width: 700px) 100vw, 50vw" /></div><div className="service-feature-copy"><span className="feature-number">0{index + 1}</span><h2>{service.title}</h2><p>{service.description}</p><Link href={service.href}>{service.link} <b aria-hidden="true">↗</b></Link></div></article>)}</div></div>;
}
