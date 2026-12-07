"use client";

import { useState } from "react";
import { ShoppingCart, Check } from "lucide-react";
import toast from "react-hot-toast";
import { useCart } from "@/hooks/useCart";

interface ProductDetailActionsProps {
id: number | string;
name: string;
price: number;
stock: number;
}

export default function ProductDetailActions({
id,
name,
price,
stock,
}: ProductDetailActionsProps) {
const [quantity, setQuantity] = useState(1);
const [added, setAdded] = useState(false);
const { addItem } = useCart();

const isOutOfStock = stock <= 0;

function handleAddToCart() {
if (isOutOfStock) {
toast.error("Product is out of stock");
return;
}

addItem({ id, name, price, stock }, quantity);
toast.success(`${name} added to cart`);

setAdded(true);
window.setTimeout(() => setAdded(false), 1500);

}

return (
<div className="flex flex-col gap-4">
<div>
<label className="mb-2 block text-sm font-medium text-slate-700">
Quantity
</label>

    <div className="flex h-11 w-fit items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
      <button
        type="button"
        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
        disabled={isOutOfStock || quantity <= 1}
        aria-label="Decrease quantity"
        className="flex h-full w-11 items-center justify-center text-base font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
      >
        −
      </button>

      <span
        aria-live="polite"
        className="min-w-10 bg-slate-50 text-center text-sm font-medium text-slate-900"
      >
        {quantity}
      </span>

      <button
        type="button"
        onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
        disabled={isOutOfStock || quantity >= stock}
        aria-label="Increase quantity"
        className="flex h-full w-11 items-center justify-center text-base font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
      >
        +
      </button>
    </div>
  </div>

  <button
    type="button"
    onClick={handleAddToCart}
    disabled={isOutOfStock}
    className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
      isOutOfStock
        ? "cursor-not-allowed bg-slate-100 text-slate-400"
        : added
          ? "bg-emerald-600 text-white"
          : "bg-[#17365d] text-white hover:bg-[#1e4a7a] active:bg-[#122a4a]"
    }`}
  >
    {isOutOfStock
      ? "Out of stock"
      : added ? (
        <>
          <Check size={15} aria-hidden />
          Added to cart
        </>
      ) : (
        <>
          <ShoppingCart size={15} aria-hidden />
          Add to cart
        </>
      )}
  </button>
</div>

);
}