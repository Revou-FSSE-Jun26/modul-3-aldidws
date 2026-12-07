"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, User, Hash, Calendar, Truck, MapPin } from "lucide-react";
import ErrorState from "@/components/ui/ErrorState";
import { getOrder } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import type { Order } from "@/lib/types";

const rupiahFormatter = new Intl.NumberFormat("id-ID");
function formatRupiah(v: number) { return `Rp ${rupiahFormatter.format(v)}`; }

const STATUS_PILL: Record<string, string> = {
  pending:    "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  processing: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  shipped:    "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200",
  delivered:  "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  completed:  "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  cancelled:  "bg-red-50 text-red-600 ring-1 ring-red-200",
};
function pill(s: string) { return STATUS_PILL[s.toLowerCase()] ?? "bg-slate-100 text-slate-600 ring-1 ring-slate-200"; }

function Row({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-right text-sm font-medium text-slate-800">{value}</span>
    </div>
  );
}

export default function DashboardOrderDetailPage() {
  const params = useParams<{ order_id: string }>();
  const orderId = params.order_id;
  const { token } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setOrder(null);
    setNotFound(false);
    getOrder(orderId, token)
      .then((d) => {
        if (cancelled) return;
        if (!d) setNotFound(true);
        else setOrder(d);
      })
      .catch((e) => { if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load order."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [token, orderId]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">

      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm" aria-label="Breadcrumb">
        <Link href="/dashboard/orders" className="flex items-center gap-1.5 text-slate-500 transition-colors hover:text-blue-600">
          <ArrowLeft size={14} aria-hidden />
          Orders
        </Link>
        <span className="text-slate-300" aria-hidden>/</span>
        <span className="font-medium text-slate-800">Order #{orderId}</span>
      </nav>

      <header className="space-y-1">
        <p className="text-xs font-medium text-blue-600">Order detail</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Order #{orderId}</h1>
      </header>

      {loading ? (
        <div className="space-y-4">
          <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-32 animate-pulse rounded-xl bg-slate-100" />
        </div>
      ) : error ? (
        <ErrorState title="Failed to load order" message="Ensure the API is running and try again." detail={error} />
      ) : notFound || !order ? (
        <ErrorState title="Order not found" message="This order does not exist or you do not have access to it." />
      ) : (
        <div className="space-y-4">

          {/* Summary */}
          <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-sm font-semibold text-slate-700">Summary</h2>
              <span className={`rounded-md px-2.5 py-1 text-xs font-semibold capitalize ${pill(order.status)}`}>
                {order.status}
              </span>
            </div>
            <div className="divide-y divide-slate-100 px-5">
              <Row label="Customer" value={order.customerName} />
              {order.orderNumber && <Row label="Order number" value={order.orderNumber} />}
              {order.createdAt && (
                <Row
                  label="Date placed"
                  value={new Date(order.createdAt).toLocaleDateString("en-GB", {
                    day: "2-digit", month: "long", year: "numeric",
                  })}
                />
              )}
              <div className="flex items-center justify-between py-3">
                <span className="text-sm text-slate-500">Total</span>
                <span className="text-base font-bold tabular-nums text-slate-900">{formatRupiah(order.total)}</span>
              </div>
            </div>
          </section>

          {/* Shipping */}
          {(order.recipientName || order.shippingAddress) && (
            <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
                <Truck size={14} className="text-slate-400" aria-hidden />
                <h2 className="text-sm font-semibold text-slate-700">Shipping</h2>
              </div>
              <div className="divide-y divide-slate-100 px-5">
                <Row label="Recipient" value={order.recipientName} />
                <Row label="Phone" value={order.recipientPhone} />
                <Row label="Address" value={order.shippingAddress} />
                <Row label="City" value={order.shippingCity} />
                <Row label="Province" value={order.shippingProvince} />
                <Row label="Postal code" value={order.shippingPostalCode} />
                {order.customerNote && <Row label="Note" value={order.customerNote} />}
              </div>
            </section>
          )}

          {/* Items */}
          {order.items && order.items.length > 0 && (
            <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="text-sm font-semibold text-slate-700">Items ({order.items.length})</h2>
              </div>
              <ul className="divide-y divide-slate-100">
                {order.items.map((item) => (
                  <li key={item.productId} className="flex items-center justify-between gap-4 px-5 py-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">{item.productName}</p>
                      <p className="mt-0.5 text-xs tabular-nums text-slate-500">
                        {item.quantity} × {formatRupiah(item.price)}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-800">
                      {formatRupiah(item.price * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-5 py-4">
                <span className="text-sm text-slate-500">Order total</span>
                <span className="text-base font-bold tabular-nums text-slate-900">{formatRupiah(order.total)}</span>
              </div>
            </section>
          )}

        </div>
      )}
    </div>
  );
}
