"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import ErrorState from "@/components/ui/ErrorState";
import { getAdminOrders } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import type { Order } from "@/lib/types";

const rupiahFormatter = new Intl.NumberFormat("id-ID");
function formatRupiah(v: number) { return `Rp ${rupiahFormatter.format(v)}`; }
function formatDate(iso?: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

const STATUS_PILL: Record<string, string> = {
  pending:    "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  processing: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  shipped:    "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200",
  delivered:  "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  completed:  "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  cancelled:  "bg-red-50 text-red-600 ring-1 ring-red-200",
};
function pill(s: string) { return STATUS_PILL[s.toLowerCase()] ?? "bg-slate-100 text-slate-600 ring-1 ring-slate-200"; }

export default function DashboardOrdersPage() {
  const { token } = useAuth();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    getAdminOrders(token)
      .then((d) => { if (!cancelled) setOrders(d); })
      .catch((e) => { if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load orders."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [token]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">

      {/* Header */}
      <header className="space-y-1">
        <p className="text-xs font-medium text-blue-600">Manage</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Orders</h1>
        {orders && (
          <p className="text-sm text-slate-500">{orders.length} order{orders.length !== 1 ? "s" : ""} total</p>
        )}
      </header>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : error ? (
        <ErrorState title="Failed to load orders" message="Ensure the API is running and try again." detail={error} />
      ) : !orders || orders.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-12 text-center text-sm text-slate-400">
          No orders yet.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50">
                  <th className="px-4 py-3 text-xs font-medium text-slate-500">Order</th>
                  <th className="px-4 py-3 text-xs font-medium text-slate-500">Customer</th>
                  <th className="hidden px-4 py-3 text-xs font-medium text-slate-500 md:table-cell">Date</th>
                  <th className="px-4 py-3 text-xs font-medium text-slate-500">Status</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-slate-500">Total</th>
                  <th className="w-8 px-4 py-3" aria-hidden />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => (
                  <tr key={order.id} className="group transition-colors hover:bg-slate-50">
                    <td className="px-4 py-3.5">
                      <Link href={`/dashboard/orders/${order.id}`} className="font-mono text-xs font-semibold text-blue-600 hover:underline">
                        #{order.id}
                      </Link>
                      {order.orderNumber && (
                        <p className="mt-0.5 font-mono text-[10px] text-slate-400">{order.orderNumber}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-sm text-slate-700">{order.customerName}</td>
                    <td className="hidden px-4 py-3.5 text-xs tabular-nums text-slate-500 md:table-cell">{formatDate(order.createdAt)}</td>
                    <td className="px-4 py-3.5">
                      <span className={`rounded-md px-2 py-0.5 text-xs font-medium capitalize ${pill(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right text-sm tabular-nums font-medium text-slate-800">
                      {formatRupiah(order.total)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link href={`/dashboard/orders/${order.id}`} aria-label={`View order #${order.id}`}>
                        <ChevronRight size={15} className="text-slate-300 transition-colors group-hover:text-slate-500" aria-hidden />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
