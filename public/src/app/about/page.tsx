import Image from "next/image";
import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = { title: "About Anika Enterprises" };

export default function AboutPage() {
  return <div className="inner-page"><PageIntro eyebrow="About us" title="About Anika Enterprises" description="Crane hire, heavy transport and dealership sales from Lucknow, Uttar Pradesh." /><section className="about-story"><div><h2>Equipment for the work ahead</h2><p>Anika Enterprises rents cranes and transport vehicles and sells machines through its dealerships.</p><p>We help project teams find equipment for lifting, moving and site work. Contact us to discuss your project, service area and current availability.</p></div><div className="about-image"><Image src="/images/img18.jpeg" alt="Crane working at a project site" fill sizes="(max-width: 700px) 100vw, 50vw" /></div></section></div>;
}
