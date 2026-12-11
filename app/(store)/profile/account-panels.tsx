"use client";
import { useState } from "react";
import { ChevronDown, ShieldCheck, User, X } from "lucide-react";
type Key = "personal" | "security";
export default function AccountPanels({ summary, personal, security }: { summary: string; personal: React.ReactNode; security: React.ReactNode }) {
  const [open, setOpen] = useState<Key | null>(null);
  const cards = [
    { key: "personal", Icon: User, title: "Personal & Delivery", sub: summary, action: "Edit", panel: personal },
    { key: "security", Icon: ShieldCheck, title: "Security & Password", sub: "Update account password", action: "Manage", panel: security },
  ] as const;
  return <div className="pf-accounts">
    <div className="pf-minis">{cards.map(({ key, Icon, title, sub, action }) => (
      <button type="button" key={key} className="pf-mini" aria-expanded={open === key} aria-controls={`pf-${key}`} onClick={() => setOpen(open === key ? null : key)}>
        <span className="pf-icon"><Icon size={20} /></span>
        <span className="pf-text"><b>{title}</b><small>{sub}</small></span>
        <span className="pf-action">{action} <ChevronDown size={16} /></span>
      </button>
    ))}</div>
    {cards.map(({ key, panel }) => (
      <div key={key} id={`pf-${key}`} className="pf-panel" hidden={open !== key}>
        <button type="button" className="pf-close" onClick={() => setOpen(null)}><X size={14} /> Close</button>
        {panel}
      </div>
    ))}
  </div>;
}
