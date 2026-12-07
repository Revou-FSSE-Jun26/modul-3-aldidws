import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import ProductDetailActions from "./ProductDetailActions";
import AdminProductActions from "./AdminProductActions";
import { getProducts, getProduct, type CacheOptions } from "@/lib/api";

export const revalidate = 120;

export async function generateStaticParams() {
try {
const products = await getProducts(undefined, { cache: "force-cache" });
return products.map((product) => ({ id: String(product.id) }));
} catch {
return [];
}
}

const productCache = (id: string): CacheOptions => ({
  revalidate: 120,
  tags: ["products", `product:${id}`],
});

export async function generateMetadata({
  params,
}: PageProps<"/products/[id]">): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id, productCache(id));

  if (!product) {
    return { title: "Product not found — Revo Otoshop" };
  }

  return {
    title: `${product.name} — Revo Otoshop`,
    description:
      product.description ??
      `Product details for ${product.name} at Revo Otoshop.`,
  };
}

export default async function ProductDetailPage({
params,
}: PageProps<"/products/[id]">) {
const { id } = await params;
const product = await getProduct(id, productCache(id));

if (!product) {
notFound();
}

const price = Number(product.price);

const formattedPrice = new Intl.NumberFormat("id-ID", {
style: "currency",
currency: "IDR",
maximumFractionDigits: 0,
}).format(price);

// Product type currently uses imageUrl and category.
const imageUrl = product.imageUrl;

return (
<main className="min-h-screen bg-slate-50 px-4 py-8 text-foreground sm:px-6 lg:px-8">
<div className="mx-auto max-w-7xl">
  {/* Breadcrumb */}
  <nav className="mb-8 text-sm text-slate-500" aria-label="Breadcrumb">
    <Link href="/" className="transition-colors hover:text-[#17365d]">
      Home
    </Link>
    <span className="mx-2">›</span>
    <Link href="/products" className="transition-colors hover:text-[#17365d]">
      Products
    </Link>
    <span className="mx-2">›</span>
    <span className="font-medium text-slate-800">
      {product.name}
    </span>
  </nav>

  {/* Product detail */}
  <section className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2 lg:gap-10">

    {/* Main image */}
    <div>
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={product.name}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-contain p-4 sm:p-6"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">
            No image available
          </div>
        )}
      </div>
    </div>

    {/* Product information */}
    <div className="flex flex-col gap-5">

      {/* Info card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

        {product.category && (
          <span className="mb-4 inline-block w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            {product.category}
          </span>
        )}

        <h1 className="text-2xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-3xl">
          {product.name}
        </h1>

        <p
          className={`mt-3 flex items-center gap-2 text-sm font-medium ${
            product.stock > 0 ? "text-emerald-600" : "text-red-600"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              product.stock > 0 ? "bg-emerald-500" : "bg-red-500"
            }`}
          />
          {product.stock > 0 ? "In stock" : "Out of stock"}
        </p>

        <div className="mt-5 border-y border-slate-100 py-4">
          <p className="text-2xl font-bold text-slate-900">
            {formattedPrice}
          </p>
        </div>

        {/* Quantity selector and cart button */}
        <div className="mt-5">
          <ProductDetailActions
            id={product.id}
            name={product.name}
            price={price}
            stock={product.stock}
          />
        </div>
      </div>

      {/* Description card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 bg-slate-50 px-5 py-4">
          <h2 className="text-sm font-medium text-slate-500">
            Description
          </h2>
        </div>
        <div className="px-5 py-4">
          <p className="whitespace-pre-line text-sm leading-6 text-slate-600">
            {product.description ||
              "No description available."}
          </p>
        </div>
      </div>

      {/* Admin-only actions */}
          <AdminProductActions product={product} />
        </div>
      </section>
    </div>
  </main>
);
}