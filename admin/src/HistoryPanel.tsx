import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { api } from "./api";
import type { Machine, RentalHistory, SaleHistory } from "./types";

type HistoryMode = "rent" | "sale";
const today = () => new Date().toISOString().slice(0, 10);
const money = (value: number | null) => value === null ? "Not recorded" : `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(value)}`;
const dateLabel = (value: string) => new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", { dateStyle: "medium" });

export function HistoryPanel({ mode, machines, onInventoryChange }: { mode: HistoryMode; machines: Machine[]; onInventoryChange: () => Promise<void> }) {
  const [rentals, setRentals] = useState<RentalHistory[]>([]);
  const [sales, setSales] = useState<SaleHistory[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [amount, setAmount] = useState("");
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);

  const eligibleMachines = useMemo(() => machines.filter((machine) => mode === "rent"
    ? machine.forRent && machine.status === "available"
    : machine.forSale && machine.status === "available" && (machine.unitsAvailable ?? 0) > 0), [machines, mode]);

  const refresh = useCallback(async () => {
    if (mode === "rent") setRentals((await api.rentalHistory()).history);
    else setSales((await api.saleHistory()).history);
  }, [mode]);

  useEffect(() => { void refresh().catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load transaction history.")); }, [refresh]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      if (mode === "rent") {
        await api.createRentalHistory({ vehicleId, name, phone, whatsapp, email, paidAmount: amount === "" ? null : Number(amount), startDate, endDate });
        setNotice("Rental history saved.");
      } else {
        await api.createSaleHistory({ vehicleId, name, phone, whatsapp, email, finalPrice: Number(amount), soldDate: startDate });
        setNotice("Sale recorded and inventory updated.");
        await onInventoryChange();
      }
      await refresh(); setOpen(false); setName(""); setPhone(""); setWhatsapp(""); setEmail(""); setAmount("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save transaction history."); }
    finally { setBusy(false); }
  }

  const title = mode === "rent" ? "Rental history" : "Sale history";
  return <>
    <section className="fleet-panel">
      <div className="fleet-panel-head"><div><p className="eyebrow">Records</p><h2>{title} <span>{mode === "rent" ? rentals.length : sales.length}</span></h2></div><button className="button button-primary" onClick={() => { setError(""); setVehicleId(eligibleMachines[0]?.id ?? ""); setStartDate(today()); setEndDate(today()); setOpen(true); }}>＋ Record {mode === "rent" ? "rental" : "sale"}</button></div>
      <div className="table-scroll"><table><thead><tr>{mode === "rent"
        ? <><th>Vehicle</th><th>Customer</th><th>Rental dates</th><th>Paid amount</th><th>Contact</th></>
        : <><th>Vehicle</th><th>Customer</th><th>Sale date</th><th>Final price</th><th>Contact</th></>}</tr></thead><tbody>
        {mode === "rent" ? rentals.map((record) => <tr key={record.id}><td><b>{record.vehicleName ?? "Vehicle"}</b><small>{record.registrationNumber}</small></td><td>{record.customerName}</td><td>{dateLabel(record.startDate)} – {dateLabel(record.endDate)}</td><td>{money(record.paidAmount)}</td><td><a href={`tel:${record.phone}`}>{record.phone}</a></td></tr>)
          : sales.map((record) => <tr key={record.id}><td><b>{record.vehicleName ?? record.companyName}</b><small>{record.registrationNumber}</small></td><td>{record.customerName}</td><td>{dateLabel(record.soldDate)}</td><td>{money(record.finalPrice)}</td><td><a href={`tel:${record.phone}`}>{record.phone}</a></td></tr>)}
        {mode === "rent" && rentals.length === 0 && <tr><td colSpan={5} className="no-machines">No rental history has been recorded.</td></tr>}
        {mode === "sale" && sales.length === 0 && <tr><td colSpan={5} className="no-machines">No sale history has been recorded.</td></tr>}
      </tbody></table></div>
      <div className="table-footer">{mode === "rent" ? "Rental records preserve the listing and customer details for each hire." : "Sale records are snapshots; each sale also reduces available inventory."}</div>
    </section>
    {notice && <div className="toast" role="status">✓ {notice}</div>}
    {open && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setOpen(false); }}><section className="machine-form-modal" role="dialog" aria-modal="true" aria-labelledby="history-form-title">
      <div className="modal-head"><div><p className="kicker">Fleet records</p><h2 id="history-form-title">Record a {mode === "rent" ? "rental" : "sale"}</h2></div><button type="button" className="icon-button" onClick={() => setOpen(false)} aria-label="Close form">×</button></div>
      <form className="machine-form" onSubmit={(event) => void submit(event)}>
        <label>Vehicle<select required value={vehicleId} onChange={(event) => setVehicleId(event.target.value)}><option value="">Choose a vehicle</option>{eligibleMachines.map((machine) => <option key={machine.id} value={machine.id}>{machine.name} · {machine.registrationNumber}</option>)}</select></label>
        {!eligibleMachines.length && <p className="form-error">There are no available {mode === "rent" ? "rental" : "sale"} vehicles to select.</p>}
        <div className="form-grid"><label>Customer name<input required value={name} onChange={(event) => setName(event.target.value)} maxLength={120} /></label><label>Phone number<input required type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={32} /></label><label>WhatsApp number<input type="tel" value={whatsapp} onChange={(event) => setWhatsapp(event.target.value)} maxLength={32} /></label><label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} /></label>
          {mode === "rent" && <label>Amount paid / agreed (₹)<input type="number" min="0" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Optional" /></label>}
          {mode === "sale" && <label>Final sale price (₹)<input required type="number" min="0" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} /></label>}
          <label>{mode === "rent" ? "Start date" : "Sale date"}<input required type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
          {mode === "rent" && <label>End date<input required type="date" min={startDate} value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label>}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions"><button type="button" className="button button-muted" onClick={() => setOpen(false)} disabled={busy}>Cancel</button><button className="button button-primary" disabled={busy || !eligibleMachines.length}>{busy ? "Saving…" : "Save record"}</button></div>
      </form>
    </section></div>}
  </>;
}
