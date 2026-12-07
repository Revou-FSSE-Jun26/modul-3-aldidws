import type { Metadata } from "next";
import { getProducts } from "@/lib/api";
import ProductCard from "@/components/ui/ProductCard";
import AddProductForm from "@/components/dashboard/AddProductForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Products — Dashboard" };

export default async function ProductsPage({
  searchParams,
}: PageProps<"/products">) {
  const { q, category } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q)?.toLowerCase().trim() ?? "";
  const activeCategory = (Array.isArray(category) ? category[0] : category)?.trim() ?? "";

  const products = await getProducts({ search: query, category: activeCategory });

  return (
    <div className="mx-auto max-w-7xl space-y-8">

      {/* Header */}
      <header className="space-y-1">
        <p className="text-xs font-medium text-blue-600">Catalog</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Products</h1>
        <p className="text-sm text-slate-500">
          {query || activeCategory
            ? `${products.length} result${products.length === 1 ? "" : "s"}${query ? ` for "${query}"` : ""}${activeCategory ? ` in ${activeCategory}` : ""}`
            : `${products.length} products in catalog`}
        </p>
      </header>

      {/* Grid */}
      {products.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-12 text-center text-sm text-slate-400">
          No matching products found.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              id={product.id}
              name={product.name}
              price={product.price}
              stock={product.stock}
              description={product.description}
              brand={product.brand}
              sku={product.sku}
              image_url={product.imageUrl}
              is_featured={product.is_featured}
              showCartButton={false}
              detailHref={`/dashboard/products/${product.id}`}
            />
          ))}
        </div>
      )}

      {/* Add product */}
      <section className="border-t border-slate-200 pt-8">
        <div className="mb-6 space-y-1">
          <h2 className="text-base font-semibold text-slate-900">Add product</h2>
          <p className="text-sm text-slate-500">Fill in the details to add a new product to the catalog.</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <AddProductForm />
        </div>
      </section>

    </div>
  );
}
