"use client";

import { MessageCircle } from "lucide-react";

// shortcut: slug hardcoded; move to NEXT_PUBLIC_ADA_CS_SLUG when multi-tenant
const CS_URL = "https://crm.adacode.ai/revo-otoshop/cs";

export function CsFloat() {
  return (
    <a
      href={CS_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Open AI customer service chat"
      className="fixed bottom-4 right-4 z-[9999] flex items-center gap-2 rounded-full bg-[#17365d] px-5 py-3 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-[#1e4a7a] active:bg-[#122a4a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17365d]/50 sm:right-5"
    >
      <MessageCircle size={18} className="text-[#f2d21b]" aria-hidden="true" />
      Ask AI CS
    </a>
  );
}
