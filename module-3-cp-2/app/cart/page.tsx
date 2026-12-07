"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";

export default function CartPage() {
  const { items, totalItems, totalPrice, updateQuantity, removeItem, clear } =
    useCart();
  const { status } = useAuth(true);
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => { setHydrated(true); }, []);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, router]);

  function handleCheckout() {
    if (status !== "authenticated") {
      router.push(`/login?redirect=${encodeURIComponent("/checkout")}`);
      return;
    }
    router.push("/checkout");
  }

  function handleRemove(id: number | string) {
    removeItem(id);
    toast.success("Item removed");
  }

  function handleClear() {
    clear();
    toast.success("Cart cleared");
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-4xl">

        {/* Page header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Cart</h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Review your selected items before checkout.
            </p>
          </div>
          {hydrated && items.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-100 hover:text-red-700 active:bg-red-200"
            >
              Clear cart
            </button>
          )}
        </div>

        {!hydrated || items.length === 0 ? (

          /* Empty state */
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
            <p className="text-sm text-slate-500">Your cart is empty.</p>
            <Link
              href="/products"
              className="mt-1 rounded-xl bg-[#17365d] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#1e4a7a] active:bg-[#122a4a]"
            >
              Browse products
            </Link>
          </div>

        ) : (
          <div className="flex flex-col gap-4">

            {/* Cart table */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50 text-left text-xs font-medium text-slate-500">
                      <th className="px-5 py-3">Product</th>
                      <th className="px-5 py-3">Price</th>
                      <th className="px-5 py-3">Qty</th>
                      <th className="px-5 py-3 text-right">Subtotal</th>
                      <th className="px-5 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((item) => (
                      <tr key={item.id} className="transition-colors hover:bg-slate-50">
                        <td className="px-5 py-4 font-semibold text-slate-800">{item.name}</td>
                        <td className="px-5 py-4 text-slate-500">
                          Rp {item.price.toLocaleString("id-ID")}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex w-fit items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              aria-label={`Reduce quantity of ${item.name}`}
                              className="px-3 py-1.5 text-base font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#17365d]"
                            >
                              &minus;
                            </button>
                            <span className="min-w-8 text-center text-sm font-bold text-slate-800">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              disabled={item.stock != null && item.quantity >= item.stock}
                              aria-label={`Increase quantity of ${item.name}`}
                              className="px-3 py-1.5 text-base font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#17365d] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-right font-bold text-slate-800">
                          Rp {(item.price * item.quantity).toLocaleString("id-ID")}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemove(item.id)}
                            aria-label={`Remove ${item.name} from cart`}
                            className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 transition-colors hover:bg-red-100 hover:text-red-700 active:bg-red-200"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Order total */}
            <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">
                  {totalItems} item{totalItems === 1 ? "" : "s"}
                </span>
                <div className="text-right">
                  <p className="text-xs font-medium text-slate-400">Total</p>
                  <p className="text-xl font-bold text-[#17365d]">
                    Rp {totalPrice.toLocaleString("id-ID")}
                  </p>
                </div>
              </div>
            </div>

            {/* Checkout button */}
            <button
              type="button"
              onClick={handleCheckout}
              className="mt-1 w-full rounded-xl bg-[#17365d] py-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#1e4a7a] active:bg-[#122a4a] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Proceed to checkout
            </button>

            <p className="text-center text-sm text-slate-500">
              Want to keep shopping?{" "}
              <Link
                href="/products"
                className="font-medium text-[#17365d] transition-colors hover:underline"
              >
                Browse products
              </Link>
            </p>

          </div>
        )}

      </div>
    </div>
  );
}
