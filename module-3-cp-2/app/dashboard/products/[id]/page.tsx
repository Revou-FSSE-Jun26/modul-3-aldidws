import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProduct } from "@/lib/api";
import ProductEditSection from "@/components/dashboard/ProductEditSection";
import { ArrowLeft, ImageIcon, Tag, Package, Layers, Hash, Star } from "lucide-react";

export async function generateMetadata({ params }: PageProps<"/products/[id]">): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) return { title: "Product not found — RevoShop" };
  return { title: `${product.name} — Dashboard`, description: product.description ?? `Edit ${product.name}` };
}

export default async function ProductDetailPage({ params }: PageProps<"/products/[id]">) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();

  const formattedPrice = new Intl.NumberFormat("id-ID", {
    style: "currency", currency: "IDR", maximumFractionDigits: 0,
  }).format(Number(product.price) || 0);

  const outOfStock = product.stock <= 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">

      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm" aria-label="Breadcrumb">
        <Link href="/dashboard/products" className="flex items-center gap-1.5 text-slate-500 transition-colors hover:text-blue-600">
          <ArrowLeft size={14} aria-hidden />
          Products
        </Link>
        <span className="text-slate-300" aria-hidden>/</span>
        <span className="line-clamp-1 font-medium text-slate-800">{product.name}</span>
      </nav>

      {/* Hero */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col sm:flex-row">

          {/* Image */}
          <div className="relative aspect-square w-full shrink-0 overflow-hidden bg-slate-50 sm:w-52 md:w-64">
            {product.imageUrl ? (
              <Image
                src={product.imageUrl}
                alt={product.name}
                fill
                sizes="(max-width: 640px) 100vw, 256px"
                className="object-contain p-4"
                priority
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <ImageIcon size={32} className="text-slate-300" aria-hidden />
              </div>
            )}
            <div className="absolute left-3 top-3 flex flex-col gap-1.5">
              {product.is_featured && (
                <span className="flex items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-slate-900">
                  <Star size={9} fill="currentColor" aria-hidden /> Featured
                </span>
              )}
              {outOfStock && (
                <span className="rounded-md bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">
                  Out of stock
                </span>
              )}
            </div>
          </div>

          {/* Meta */}
          <div className="flex flex-1 flex-col justify-between gap-4 p-5">
            <div className="space-y-3">
              {product.brand && (
                <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">{product.brand}</p>
              )}
              <h1 className="text-xl font-bold tracking-tight text-slate-900">{product.name}</h1>

              {product.description && (
                <p className="line-clamp-2 text-sm leading-relaxed text-slate-500">{product.description}</p>
              )}

              <div>
                <p className="text-xl font-bold tabular-nums text-slate-900">{formattedPrice}</p>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className={`h-1.5 w-1.5 rounded-full ${outOfStock ? "bg-red-400" : "bg-emerald-500"}`} aria-hidden />
                  <span className={`text-xs font-medium ${outOfStock ? "text-red-500" : "text-emerald-600"}`}>
                    {outOfStock ? "Out of stock" : `${product.stock} in stock`}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {product.category && (
                  <span className="flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                    <Layers size={11} aria-hidden />{product.category}
                  </span>
                )}
                {product.sku && (
                  <span className="flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                    <Hash size={11} aria-hidden />{product.sku}
                  </span>
                )}
                <span className="flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                  <Tag size={11} aria-hidden />ID #{product.id}
                </span>
                <span className="flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                  <Package size={11} aria-hidden />{product.stock} units
                </span>
              </div>
            </div>

            <Link
              href={`/products/${product.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-blue-300 hover:text-blue-600"
            >
              View in store →
            </Link>
          </div>
        </div>
      </div>

      {/* Edit + Delete */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 space-y-1 border-b border-slate-100 pb-5">
          <h2 className="text-base font-semibold text-slate-900">Edit product</h2>
          <p className="text-sm text-slate-500">Update details, pricing, stock and fitment.</p>
        </div>
        <ProductEditSection product={product} />
      </div>

    </div>
  );
}
