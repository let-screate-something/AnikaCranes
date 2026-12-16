"use client";

import { useEffect } from "react";
import type { Machine } from "@/data/machine-types";
import { MachineDetails } from "./machine-details";

export function MachineDialog({ machine, onClose }: { machine: Machine; onClose: () => void }) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="machine-dialog" role="dialog" aria-modal="true" aria-label={`${machine.name} details`}>
        <button className="dialog-close" onClick={onClose} aria-label="Close machine details">×</button>
        <MachineDetails machine={machine} modal />
      </section>
    </div>
  );
}
