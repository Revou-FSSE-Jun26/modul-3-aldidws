"use client";

import { memo, useEffect, useState } from "react";
import Link from "next/link";
import {
  Package, Tag, ShoppingBag, TrendingUp,
  AlertTriangle, ArrowRight, ExternalLink,
} from "lucide-react";
import ErrorState from "@/components/ui/ErrorState";
import { getDashboardStats, type DashboardStats } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency", currency: "IDR", maximumFractionDigits: 0,
});
function formatRupiah(v: number) { return rupiahFormatter.format(v); }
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

// ── Stat card ────────────────────────────────────────────────────────────────
const StatCard = memo(function StatCard({
  label, value, hint, icon: Icon, href, variant = "default",
}: {
  label: string; value: string | number; hint?: string;
  icon: React.ElementType; href?: string;
  variant?: "default" | "warning";
}) {
  const iconColor = variant === "warning" ? "text-amber-500" : "text-blue-600";
  const inner = (
    <div className="group flex h-full flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <Icon size={16} className={`shrink-0 ${iconColor}`} aria-hidden />
      </div>
      <div>
        <p className="text-2xl font-bold tabular-nums tracking-tight text-slate-900">{value}</p>
        {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
      </div>
    </div>
  );
  if (href) return (
    <Link href={href} className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2">
      {inner}
    </Link>
  );
  return inner;
});

// ── Quick action ─────────────────────────────────────────────────────────────
const ActionCard = memo(function ActionCard({
  icon: Icon, title, description, href,
}: {
  icon: React.ElementType; title: string; description: string; href: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 transition-colors group-hover:bg-blue-50">
        <Icon size={16} className="text-slate-500 group-hover:text-blue-600" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-800 group-hover:text-blue-700">{title}</p>
        <p className="mt-0.5 text-xs text-slate-500">{description}</p>
      </div>
      <ArrowRight size={14} className="shrink-0 text-slate-300 transition-colors group-hover:text-blue-500" aria-hidden />
    </Link>
  );
});

// ── Main content ─────────────────────────────────────────────────────────────
function DashboardContent() {
  const { token } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    getDashboardStats(token)
      .then((d) => { if (!cancelled) setStats(d); })
      .catch((e) => { if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load dashboard data."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [token]);

  if (loading) return (
    <div className="animate-pulse space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-28 rounded-xl bg-slate-100" />)}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-20 rounded-xl bg-slate-100" />)}
      </div>
      <div className="h-72 rounded-xl bg-slate-100" />
    </div>
  );

  if (error) return <ErrorState title="Failed to load dashboard" message="Ensure the API is running and try again." detail={error} />;
  if (!stats) return null;

  return (
    <div className="space-y-6">

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Products" value={stats.productCount} icon={Package} href="/dashboard/products" />
        <StatCard label="Categories" value={stats.categoryCount} icon={Tag} href="/dashboard/categories" />
        <StatCard label="Orders" value={stats.orderCount} icon={ShoppingBag} href="/dashboard/orders" />
        <StatCard label="Revenue" value={formatRupiah(stats.totalRevenue)} icon={TrendingUp} />
      </div>

      {/* Secondary row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Low stock"
          value={stats.lowStockCount}
          hint="Products with ≤ 5 units"
          icon={AlertTriangle}
          href="/dashboard/products"
          variant="warning"
        />
        <ActionCard icon={Tag} title="Categories" description="Create, edit or remove categories" href="/dashboard/categories" />
        <ActionCard icon={Package} title="Products" description="Add products or update stock" href="/dashboard/products" />
      </div>

      {/* Recent orders */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-700">Recent orders</h2>
          <Link href="/dashboard/orders" className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline">
            View all <ExternalLink size={11} aria-hidden />
          </Link>
        </div>

        {stats.recentOrders.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white py-10 text-center text-sm text-slate-400">
            No orders yet
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50">
                    <th className="px-4 py-3 text-xs font-medium text-slate-500">Order</th>
                    <th className="px-4 py-3 text-xs font-medium text-slate-500">Customer</th>
                    <th className="hidden px-4 py-3 text-xs font-medium text-slate-500 sm:table-cell">Date</th>
                    <th className="px-4 py-3 text-xs font-medium text-slate-500">Status</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-slate-500">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stats.recentOrders.map((order) => (
                    <tr key={order.id} className="transition-colors hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <Link href={`/dashboard/orders/${order.id}`} className="font-mono text-xs font-semibold text-blue-600 hover:underline">
                          #{order.id}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-700">{order.customerName}</td>
                      <td className="hidden px-4 py-3 text-xs tabular-nums text-slate-500 sm:table-cell">{formatDate(order.createdAt)}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-md px-2 py-0.5 text-xs font-medium capitalize ${pill(order.status)}`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-sm tabular-nums font-medium text-slate-800">{formatRupiah(order.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────
export default function AdminDashboardPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="space-y-1">
        <p className="text-xs font-medium text-blue-600">Admin panel</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Overview</h1>
        <p className="text-sm text-slate-500">Catalog, inventory and orders at a glance.</p>
      </header>
      <DashboardContent />
    </div>
  );
}
