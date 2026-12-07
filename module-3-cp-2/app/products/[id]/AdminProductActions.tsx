"use client";

import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import DeleteProductForm from "@/components/dashboard/DeleteProductForm";
import EditProductForm from "@/components/dashboard/EditProductForm";
import type { Product } from "@/lib/types";

interface AdminProductActionsProps {
  product: Product;
}

export default function AdminProductActions({
  product,
}: AdminProductActionsProps) {
  const { isAdmin } = useAuth();
  const [mounted] = useState(() => typeof window !== "undefined");

  if (!mounted || !isAdmin) return null;

  return (
    <section className="mt-6 border-t border-black/10 pt-6 dark:border-white/15">
      <EditProductForm key={product.id} product={product} />
      <DeleteProductForm product={product} />
    </section>
  );
}
