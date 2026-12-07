import Link from "next/link";
import AddCategoryForm from "@/components/dashboard/AddCategoryForm";
import { getCategories } from "@/lib/api";
import { LayoutGrid } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Categories — Dashboard" };

export default async function CategoriesPage() {
  const categories = await getCategories();

  return (
    <div className="mx-auto max-w-7xl space-y-8">

      {/* Header */}
      <header className="space-y-1">
        <p className="text-xs font-medium text-blue-600">Catalog</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Categories</h1>
        <p className="text-sm text-slate-500">
          {categories.length} categor{categories.length === 1 ? "y" : "ies"} in catalog
        </p>
      </header>

      {/* Grid */}
      {categories.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-12 text-center text-sm text-slate-400">
          No categories yet. Add one below.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/dashboard/categories/${category.id}`}
              aria-label={`Manage ${category.name}`}
              className="group rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              <div className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md">

                {/* Image */}
                <div className="relative aspect-square w-full overflow-hidden bg-slate-50">
                  {category.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={category.imageUrl}
                      alt={category.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <LayoutGrid size={24} className="text-slate-300" aria-hidden />
                    </div>
                  )}

                  {typeof category.productCount === "number" && (
                    <span className="absolute right-2 top-2 rounded-md bg-black/60 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white backdrop-blur-sm">
                      {category.productCount}
                    </span>
                  )}
                </div>

                {/* Name */}
                <div className="px-3 py-2.5">
                  <p className="truncate text-xs font-semibold text-slate-800 group-hover:text-blue-700">
                    {category.name}
                  </p>
                  {category.description && (
                    <p className="mt-0.5 line-clamp-1 text-[10px] text-slate-400">
                      {category.description}
                    </p>
                  )}
                  <p className="mt-1 text-[10px] font-medium text-blue-500 opacity-0 transition-opacity group-hover:opacity-100">
                    Manage →
                  </p>
                </div>

              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Add category */}
      <section className="border-t border-slate-200 pt-8">
        <div className="mb-6 space-y-1">
          <h2 className="text-base font-semibold text-slate-900">Add category</h2>
          <p className="text-sm text-slate-500">Create a new product category for the catalog.</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <AddCategoryForm />
        </div>
      </section>

    </div>
  );
}
