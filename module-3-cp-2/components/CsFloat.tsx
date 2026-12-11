"use client";

import { useState } from "react";
import { MessageCircle, X } from "lucide-react";

// shortcut: slug hardcoded; move to NEXT_PUBLIC_ADA_CS_SLUG env var when multi-tenant
const CS_URL = "https://crm.adacode.ai/revo-otoshop/cs";

export function CsFloat() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Panel */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="AI Customer Service"
          className="fixed bottom-20 right-4 z-[9998] flex h-[420px] w-80 flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/10 sm:right-5"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-[#17365d] px-4 py-3">
            <div className="flex items-center gap-2">
              <MessageCircle size={16} className="text-[#f2d21b]" aria-hidden="true" />
              <span className="font-poppins text-sm font-semibold text-white">
                Revo Otoshop
              </span>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="rounded-full p-1 text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <X size={16} />
            </button>
          </div>

          {/* Body — iframe with new-tab fallback if CSP blocks embedding */}
          <iframe
            src={CS_URL}
            className="flex-1 border-none"
            title="AI CS Revo Otoshop"
            allow="clipboard-write"
            onError={(e) => {
              // fallback: hide iframe, show link (see below)
              (e.currentTarget as HTMLIFrameElement).style.display = "none";
              (e.currentTarget.nextElementSibling as HTMLElement | null)?.style.setProperty("display", "flex");
            }}
          />
          {/* CSP fallback — hidden until iframe errors */}
          <a
            href={CS_URL}
            target="_blank"
            rel="noopener noreferrer"
            style={{ display: "none" }}
            className="flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-sm text-slate-600 no-underline"
          >
            <MessageCircle size={32} className="text-[#17365d]" />
            <span>
              Chat is unavailable inline.{" "}
              <span className="font-medium text-[#17365d] underline">
                Open in new tab →
              </span>
            </span>
          </a>
        </div>
      )}

      {/* Floating button */}
      <button
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? "Close AI customer service chat" : "Open AI customer service chat"}
        aria-expanded={open}
        className="fixed bottom-4 right-4 z-[9999] flex items-center gap-2 rounded-full bg-[#17365d] px-5 py-3 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-[#1e4a7a] active:bg-[#122a4a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17365d]/50 sm:right-5"
      >
        <MessageCircle size={18} className="text-[#f2d21b]" aria-hidden="true" />
        {open ? "Close" : "Ask AI CS"}
      </button>
    </>
  );
}
