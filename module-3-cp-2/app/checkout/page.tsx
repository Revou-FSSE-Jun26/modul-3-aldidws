"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { createOrder } from "@/lib/api";

interface FormValues {
  recipient_name: string;
  recipient_phone: string;
  shipping_address: string;
  shipping_city: string;
  shipping_province: string;
  shipping_postal_code: string;
  shipping_cost: string;
  discount: string;
  customer_note: string;
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

const EMPTY_FORM: FormValues = {
  recipient_name: "",
  recipient_phone: "",
  shipping_address: "",
  shipping_city: "",
  shipping_province: "",
  shipping_postal_code: "",
  shipping_cost: "0",
  discount: "0",
  customer_note: "",
};

const PHONE_PATTERN = /^[+\d][\d\s-]{6,}$/;
const POSTAL_PATTERN = /^\d{4,10}$/;

const FIELD_CLASS =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm placeholder:text-slate-400 outline-none transition focus:border-[#17365d] focus:bg-white focus:ring-2 focus:ring-[#17365d]/10";

interface FieldConfig {
  name: keyof FormValues;
  label: string;
  type?: string;
  multiline?: boolean;
  placeholder?: string;
  optional?: boolean;
}

const FIELDS: FieldConfig[] = [
  { name: "recipient_name", label: "Recipient name" },
  { name: "recipient_phone", label: "Recipient phone", type: "tel" },
  { name: "shipping_address", label: "Shipping address", type: "text" },
  { name: "shipping_city", label: "City" },
  { name: "shipping_province", label: "Province" },
  { name: "shipping_postal_code", label: "Postal code", type: "text" },
  { name: "shipping_cost", label: "Shipping cost (Rp)", type: "number" },
  { name: "discount", label: "Discount (Rp)", type: "number" },
  {
    name: "customer_note",
    label: "Customer note",
    multiline: true,
    optional: true,
    placeholder: "Optional delivery notes…",
  },
];

/** Parse a currency-ish string input into a non-negative number (0 when blank/invalid). */
function parseAmount(raw: string): number {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {};

  if (!values.recipient_name.trim()) {
    errors.recipient_name = "Recipient name is required.";
  }

  if (!values.recipient_phone.trim()) {
    errors.recipient_phone = "A phone number is required.";
  } else if (!PHONE_PATTERN.test(values.recipient_phone.trim())) {
    errors.recipient_phone = "Enter a valid phone number.";
  }

  if (!values.shipping_address.trim()) {
    errors.shipping_address = "A shipping address is required.";
  }

  if (!values.shipping_city.trim()) {
    errors.shipping_city = "City is required.";
  }

  if (!values.shipping_province.trim()) {
    errors.shipping_province = "Province is required.";
  }

  if (!values.shipping_postal_code.trim()) {
    errors.shipping_postal_code = "Postal code is required.";
  } else if (!POSTAL_PATTERN.test(values.shipping_postal_code.trim())) {
    errors.shipping_postal_code = "Enter a valid postal code.";
  }

  if (values.shipping_cost.trim() && Number(values.shipping_cost) < 0) {
    errors.shipping_cost = "Shipping cost cannot be negative.";
  }

  if (values.discount.trim() && Number(values.discount) < 0) {
    errors.discount = "Discount cannot be negative.";
  }

  return errors;
}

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

  const shippingCost = parseAmount(values.shipping_cost);
  const discount = parseAmount(values.discount);
  const grandTotal = Math.max(0, totalPrice + shippingCost - discount);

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
      await createOrder(
        {
          recipientName: values.recipient_name.trim(),
          recipientPhone: values.recipient_phone.trim(),
          shippingAddress: values.shipping_address.trim(),
          shippingCity: values.shipping_city.trim(),
          shippingProvince: values.shipping_province.trim(),
          shippingPostalCode: values.shipping_postal_code.trim(),
          shippingCost,
          discount,
          customerNote: values.customer_note.trim() || undefined,
          items: items.map((item) => ({
            productId: item.id,
            quantity: item.quantity,
          })),
        },
        token,
      );

      clear();
      router.push("/orders");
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
            <h1 className="text-3xl font-black tracking-tight text-[#17365d]">Checkout</h1>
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
            <h1 className="text-3xl font-black tracking-tight text-[#17365d]">Checkout</h1>
            <p className="mt-1.5 text-sm text-slate-500">Complete your order.</p>
          </div>
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
            <p className="text-sm text-slate-500">Your cart is empty, so there is nothing to check out.</p>
            <Link
              href="/products"
              className="mt-1 rounded-xl bg-[#17365d] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#1e4a7a] active:bg-[#122a4a]"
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
          <h1 className="text-3xl font-black tracking-tight text-[#17365d]">Checkout</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Fill in your shipping details to complete the order.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_20rem]">

          {/* Shipping details form */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">

              <div className="mb-1 border-b border-slate-100 pb-4">
                <h2 className="text-base font-black tracking-tight text-[#17365d]">Shipping details</h2>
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
                className="mt-1 w-full rounded-xl bg-[#17365d] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#1e4a7a] active:bg-[#122a4a] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? "Placing order…" : "Place order"}
              </button>
            </form>
          </div>

          {/* Order summary */}
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

              <div className="mb-4 border-b border-slate-100 pb-3">
                <h2 className="text-base font-black tracking-tight text-[#17365d]">Order summary</h2>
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
                <div className="flex items-center justify-between text-slate-500">
                  <span>Shipping</span>
                  <span>Rp {shippingCost.toLocaleString("id-ID")}</span>
                </div>
                <div className="flex items-center justify-between text-slate-500">
                  <span>Discount</span>
                  <span>&minus; Rp {discount.toLocaleString("id-ID")}</span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="text-sm font-semibold text-slate-500">Total</span>
                <span className="text-lg font-black text-[#17365d]">
                  Rp {grandTotal.toLocaleString("id-ID")}
                </span>
              </div>
            </div>

            <p className="text-center text-sm text-slate-500">
              Changed your mind?{" "}
              <Link
                href="/cart"
                className="font-semibold text-[#17365d] transition hover:underline"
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
