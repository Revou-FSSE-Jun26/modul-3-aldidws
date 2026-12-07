import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCategory } from "@/lib/api";
import EditCategoryForm from "@/components/dashboard/EditCategoryForm";
import DeleteCategoryForm from "@/components/dashboard/DeleteCategoryForm";
import { ArrowLeft, ImageIcon, Tag, LayoutGrid } from "lucide-react";

export async function generateMetadata({
  params,
}: PageProps<"/dashboard/categories/[categories_id]">): Promise<Metadata> {
  const { categories_id } = await params;
  const category = await getCategory(categories_id);
  if (!category) return { title: "Category not found — Dashboard" };
  return {
    title: `${category.name} — Dashboard`,
    description: category.description ?? `Edit ${category.name}`,
  };
}

export default async function DashboardCategoryDetailPage({
  params,
}: PageProps<"/dashboard/categories/[categories_id]">) {
  const { categories_id } = await params;
  const category = await getCategory(categories_id);
  if (!category) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">

      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm" aria-label="Breadcrumb">
        <Link
          href="/dashboard/categories"
          className="flex items-center gap-1.5 text-slate-500 transition-colors hover:text-blue-600"
        >
          <ArrowLeft size={14} aria-hidden />
          Categories
        </Link>
        <span className="text-slate-300" aria-hidden>/</span>
        <span className="line-clamp-1 font-medium text-slate-800">{category.name}</span>
      </nav>

      {/* Hero */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col sm:flex-row">

          {/* Image */}
          <div className="relative aspect-square w-full shrink-0 overflow-hidden bg-slate-50 sm:w-48 md:w-56">
            {category.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={category.imageUrl}
                alt={category.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <ImageIcon size={32} className="text-slate-300" aria-hidden />
              </div>
            )}
          </div>

          {/* Meta */}
          <div className="flex flex-1 flex-col justify-between gap-4 p-5">
            <div className="space-y-3">
              <div>
                <p className="text-xs font-medium text-blue-600">Category</p>
                <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900">{category.name}</h1>
              </div>

              {category.description && (
                <p className="text-sm leading-relaxed text-slate-500">{category.description}</p>
              )}

              <div className="flex flex-wrap gap-2">
                {typeof category.productCount === "number" && (
                  <span className="flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                    <LayoutGrid size={11} aria-hidden />
                    {category.productCount} product{category.productCount !== 1 ? "s" : ""}
                  </span>
                )}
                <span className="flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                  <Tag size={11} aria-hidden />
                  ID #{category.id}
                </span>
              </div>
            </div>

            <Link
              href={`/products?category=${encodeURIComponent(category.name)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-blue-300 hover:text-blue-600"
            >
              View in store →
            </Link>
          </div>
        </div>
      </div>

      {/* Edit form */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-sm font-semibold text-slate-700">Edit category</h2>
          <p className="mt-0.5 text-xs text-slate-500">Update name, description and image.</p>
        </div>
        <div className="p-6">
          <EditCategoryForm category={category} />
        </div>
      </div>

      {/* Delete */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <DeleteCategoryForm category={category} />
      </div>

    </div>
  );
}
