"use client";

import { useState, type FormEvent } from "react";
import { enquiryTypeFromSelection } from "@/data/enquiry";

export function EnquiryForm() {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError("");
    const values = new FormData(event.currentTarget);
    const payload = {
      name: String(values.get("name") ?? ""),
      phone: String(values.get("phone") ?? ""),
      whatsapp: String(values.get("whatsapp") ?? ""),
      email: String(values.get("email") ?? ""),
      type: enquiryTypeFromSelection(String(values.get("intent") ?? "Rent a machine")),
      location: String(values.get("location") ?? ""),
      requestedDate: String(values.get("date") ?? ""),
      details: String(values.get("details") ?? ""),
      vehicleId: new URLSearchParams(window.location.search).get("machineId") ?? "",
    };
    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not submit your enquiry.");
      setSent(true);
      form.reset();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not submit your enquiry.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="enquiry-form" onSubmit={handleSubmit}>
      <label>Your name<input name="name" autoComplete="name" required /></label>
      <label>Phone number<input name="phone" type="tel" autoComplete="tel" required /></label>
      <label>WhatsApp number (optional)<input name="whatsapp" type="tel" /></label>
      <label>Email (optional)<input name="email" type="email" autoComplete="email" /></label>
      <label>I want to<select name="intent" defaultValue="Rent a machine"><option>Rent a machine</option><option>Buy a machine</option><option>Ask about services</option></select></label>
      <label>Site location<input name="location" autoComplete="address-level2" /></label>
      <label>Start date<input name="date" type="date" /></label>
      <label>Details of the job<textarea name="details" rows={3} /></label>
      <button className="button button-primary" type="submit" disabled={busy}>{busy ? "Submitting…" : "Send enquiry"}<span aria-hidden="true">→</span></button>
      {sent && <p className="form-status" role="status">Thank you. Your enquiry has been received and our team will contact you.</p>}
      {error && <p className="form-status" role="alert">{error}</p>}
      <p className="form-note">Your enquiry is saved securely so our team can follow up.</p>
    </form>
  );
}
