import type { Metadata } from "next";
import "./globals.css";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: { default: "Anika Enterprises | Crane & Transport Hire", template: "%s | Anika Enterprises" },
  description: "Crane hire, heavy transport and dealership vehicles from Anika Enterprises in Lucknow, Uttar Pradesh.",
  icons: { icon: "/images/anika-logo.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><SiteHeader /><main>{children}</main><SiteFooter /></body></html>;
}
