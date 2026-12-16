"use client";

import { useMemo, useState } from "react";
import { applyMachineLimit, filterMachines, type Machine, type MachineMode } from "@/data/machine-types";
import { MachineCard } from "./machine-card";
import { MachineDialog } from "./machine-dialog";

const rentFilters = ["All", "Cranes", "Trailers", "Trucks"] as const;
const saleFilters = ["All", "New", "Used"] as const;

export function MachineGrid({ mode, machines, unavailable = false, limit, showControls = true }: { mode: MachineMode; machines: Machine[]; unavailable?: boolean; limit?: number; showControls?: boolean }) {
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Machine | null>(null);
  const filters = mode === "sale" ? saleFilters : rentFilters;
  const visibleMachines = useMemo(() => {
    const filtered = mode === "sale"
      ? filterMachines(machines, { condition: filter === "All" ? "All" : filter.toLowerCase() as Machine["condition"], query })
      : filterMachines(machines, { category: filter === "All" ? "All" : filter as Machine["category"], query });
    return applyMachineLimit(filtered, limit);
  }, [machines, filter, mode, query, limit]);

  return (
    <>
      {showControls && <div className="listing-controls">
        <div className="filter-pills" aria-label="Filter machines">
          {filters.map((item) => <button className={filter === item ? "active" : ""} key={item} onClick={() => setFilter(item)} aria-pressed={filter === item}>{item}</button>)}
        </div>
        <label className="search-box"><span className="sr-only">Search machines</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search machines" /><span aria-hidden="true">⌕</span></label>
      </div>}
      <div className="machine-grid">
        {visibleMachines.map((machine) => <MachineCard machine={machine} mode={mode} onView={setSelected} key={machine.id} />)}
      </div>
      {visibleMachines.length === 0 && <p className="empty-results">{unavailable ? "Machine listings are temporarily unavailable. Please try again shortly." : "No machines match this search. Try a different name or category."}</p>}
      {selected && <MachineDialog machine={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
