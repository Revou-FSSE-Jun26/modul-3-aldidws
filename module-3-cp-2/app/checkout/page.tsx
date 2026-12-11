"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { createOrder, getPaymentToken } from "@/lib/api";
import {
  type FormValues,
  type FormErrors,
  EMPTY_FORM,
  FIELDS,
  validate,
} from "@/lib/orderForm";

const FIELD_CLASS =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm placeholder:text-slate-400 outline-none transition-colors focus:border-[#17365d] focus:bg-white focus:ring-2 focus:ring-[#17365d]/10";

export default function CheckoutPage() {
  const { items, totalItems, totalPrice, clear } = useCart();
  const { token, status } = useAuth(true);
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push(`/login?redirect=${encodeURIComponent("/checkout")}`);
    }
  }, [status, router]);

  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const grandTotal = totalPrice;

  // shortcut: window.snap type assumed from Midtrans docs, upgrade when @types/midtrans-snap exists
  const snap =
    typeof window !== "undefined"
      ? (
          window as unknown as {
            snap?: {
              pay: (
                token: string,
                options: {
                  onSuccess?: () => void;
                  onPending?: () => void;
                  onError?: () => void;
                  onClose?: () => void;
                },
              ) => void;
            };
          }
        ).snap
      : undefined;

  function handleChange(
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    if (items.length === 0) {
      setSubmitError("Your cart is empty.");
      return;
    }

    if (!token) {
      router.push(`/login?redirect=${encodeURIComponent("/checkout")}`);
      return;
    }

    setSubmitting(true);
    try {
      const order = await createOrder(
        {
          recipientName: values.recipient_name.trim(),
          recipientPhone: values.recipient_phone.trim(),
          shippingAddress: values.shipping_address.trim(),
          shippingCity: values.shipping_city.trim(),
          shippingProvince: values.shipping_province.trim(),
          shippingPostalCode: values.shipping_postal_code.trim(),
          customerNote: values.customer_note.trim() || undefined,
          items: items.map((item) => ({
            productId: item.id,
            quantity: item.quantity,
          })),
        },
        token,
      );

      const orderId = order.id;
      const paymentData = await getPaymentToken(orderId, token);
      const snapToken = paymentData.token;

      if (!snap) {
        setSubmitError("Payment is unavailable. Please refresh the page.");
        setSubmitting(false);
        return;
      }
      snap.pay(snapToken, {
        onSuccess: () => {
          clear();
          router.push(`/orders/${orderId}`);
        },
        onPending: () => {
          clear();
          router.push(`/orders/${orderId}`);
        },
        onError: () => {
          setSubmitError("Payment failed. Please try again.");
          setSubmitting(false);
        },
        onClose: () => {
          setSubmitting(false);
        },
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Could not place your order. Please try again.",
      );
      setSubmitting(false);
    }
  }

  // --- Auth loading --------------------------------------------------------
  if (status === "loading") {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-4xl">
          <div className="mb-8">
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Checkout</h1>
            <p className="mt-1.5 text-sm text-slate-500">Complete your order.</p>
          </div>
          <p className="py-10 text-center text-sm text-slate-400" aria-live="polite">
            Loading…
          </p>
        </div>
      </div>
    );
  }

  // --- Empty cart ----------------------------------------------------------
  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-4xl">
          <div className="mb-8">
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Checkout</h1>
            <p className="mt-1.5 text-sm text-slate-500">Complete your order.</p>
          </div>
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
            <p className="text-sm text-slate-500">Your cart is empty, so there is nothing to check out.</p>
            <Link
              href="/products"
              className="mt-1 rounded-xl bg-[#17365d] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#1e4a7a] active:bg-[#122a4a]"
            >
              Browse products
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // --- Checkout form + summary --------------------------------------------
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-4xl">

        {/* Page header */}
        <div className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Checkout</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Fill in your shipping details to complete the order.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_20rem]">

          {/* Shipping details form */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">

              <div className="mb-1 border-b border-slate-100 pb-4">
                <h2 className="text-base font-semibold text-slate-900">Shipping details</h2>
                <p className="mt-0.5 text-xs text-slate-400">All fields are required unless marked optional.</p>
              </div>

              {FIELDS.map((config) => {
                const { name, label, type, multiline, placeholder, optional } = config;
                const error = errors[name];
                const shared = {
                  id: name,
                  name,
                  value: values[name],
                  onChange: handleChange,
                  placeholder,
                  "aria-invalid": Boolean(error),
                  className: `${FIELD_CLASS}${error ? " border-red-300 focus:border-red-400 focus:ring-red-400/10" : ""}`,
                } as const;

                return (
                  <div key={name} className="flex flex-col gap-1.5">
                    <label htmlFor={name} className="text-sm font-semibold text-slate-700">
                      {label}
                      {optional && (
                        <span className="ml-1 text-xs font-normal text-slate-400">(optional)</span>
                      )}
                    </label>
                    {multiline ? (
                      <textarea {...shared} rows={3} />
                    ) : (
                      <input
                        {...shared}
                        type={type ?? "text"}
                        {...(type === "number" ? { min: 0, inputMode: "numeric" as const } : {})}
                      />
                    )}
                    {error && (
                      <p className="flex items-center gap-1 text-xs text-red-500" aria-live="polite">
                        <span aria-hidden>⚠</span>{error}
                      </p>
                    )}
                  </div>
                );
              })}

              {submitError && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600"
                >
                  <span className="mt-0.5 shrink-0">⚠</span>
                  {submitError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 w-full rounded-xl bg-[#17365d] py-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#1e4a7a] active:bg-[#122a4a] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? "Placing order…" : "Place order"}
              </button>
            </form>
          </div>

          {/* Order summary */}
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

              <div className="mb-4 border-b border-slate-100 pb-3">
                <h2 className="text-base font-semibold text-slate-900">Order summary</h2>
              </div>

              <ul className="flex flex-col gap-3">
                {items.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-3 text-sm">
                    <span className="flex flex-col">
                      <span className="font-semibold text-slate-800">{item.name}</span>
                      <span className="text-xs text-slate-400">
                        {item.quantity} &times; Rp {item.price.toLocaleString("id-ID")}
                      </span>
                    </span>
                    <span className="whitespace-nowrap text-sm font-bold text-slate-800">
                      Rp {(item.price * item.quantity).toLocaleString("id-ID")}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4 text-sm">
                <div className="flex items-center justify-between text-slate-500">
                  <span>Subtotal ({totalItems} item{totalItems === 1 ? "" : "s"})</span>
                  <span>Rp {totalPrice.toLocaleString("id-ID")}</span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="text-sm font-semibold text-slate-500">Total</span>
                <span className="text-lg font-bold text-[#17365d]">
                  Rp {grandTotal.toLocaleString("id-ID")}
                </span>
              </div>
            </div>

            <p className="text-center text-sm text-slate-500">
              Changed your mind?{" "}
              <Link
                href="/cart"
                className="font-medium text-[#17365d] transition-colors hover:underline"
              >
                Back to cart
              </Link>
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}
