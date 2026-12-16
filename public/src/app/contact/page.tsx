import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";
import { EnquiryForm } from "@/components/enquiry-form";

export const metadata: Metadata = { title: "Get a quote" };

export default function ContactPage() {
  return <div className="inner-page contact-page"><PageIntro eyebrow="Contact" title="Get a quote" description="Tell us about the job and our team will get back to you." /><div className="contact-layout"><EnquiryForm /><aside className="contact-aside"><section className="reach-card"><h2>Reach us</h2><p><b>Phone and WhatsApp:</b><br /><a href="tel:+919876543210">+91 98765 43210</a></p><p><b>Email:</b><br /><a href="mailto:info@anikaenterprises.com">info@anikaenterprises.com</a></p><p><b>Address:</b><br />Moon City, Lucknow, Uttar Pradesh</p><p><b>Hours:</b><br />Dispatch support available 24/7</p></section><div className="map-card"><iframe title="Map showing Moon City, Lucknow" src="https://maps.google.com/maps?q=Moon%20City%2C%20Lucknow&t=&z=13&ie=UTF8&iwloc=&output=embed" loading="lazy" referrerPolicy="no-referrer-when-downgrade" /></div></aside></div></div>;
}
