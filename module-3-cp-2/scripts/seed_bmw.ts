/**
 * seed_bmw.ts — loads seed_bmw_seed.json and creates products in the live API.
 *
 * Usage (from project root):
 *   npx tsx scripts/seed_bmw.ts
 *
 * The script is idempotent: it skips SKUs that already exist on the backend.
 * Set SEED_API_TOKEN to use an admin token; otherwise it tries without auth.
 *
 * Rate: 1 USD = 16,000 IDR (documented in build_seed.py and seed_bmw_seed.json)
 */
import { readFileSync } from "fs";
import { join } from "path";

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------
const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://revo-otoshop.onrender.com";
const TOKEN = process.env.SEED_API_TOKEN ?? "";
const RATE = 16_000; // 1 USD -> IDR, fixed seed rate

// ---------------------------------------------------------------------------
// Types (match backend Product shape)
// ---------------------------------------------------------------------------
interface FitmentEntry {
  brand: string;
  series?: string;
  model?: string;
  engine?: string;
}

interface SeedProduct {
  name: string;
  description: string;
  price: number; // IDR
  price_usd: number;
  stock: number;
  category: string;
  imageUrl: string;
  brand: string | null;
  sku: string;
  is_featured: boolean;
  is_active: boolean;
  fitments: FitmentEntry[] | null;
  bw_source_url: string;
  fitment_note: string | null;
  needs_review: boolean;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function formatIdr(value: number): string {
  return `Rp ${value.toLocaleString("id-ID")}`;
}

async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
      ...init?.headers,
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `API ${res.status} ${url}: ${text.slice(0, 300)}`,
    );
  }
  return (await res.json()) as T;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  const seedPath = join(process.cwd(), "seed_bmw_seed.json");
  const raw = readFileSync(seedPath, "utf-8");
  const products = JSON.parse(raw) as SeedProduct[];

  console.log(
    `Loaded ${products.length} products from ${seedPath} (rate: 1 USD = ${RATE.toLocaleString("id-ID")} IDR)`,
  );

  // Load existing SKUs so we can skip duplicates
  const { products: existing } = await apiFetch<{ products: Array<{ sku?: string; name: string }> }>(
    `/products`,
  );
  const existingSkus = new Set(
    existing.map((p) => p.sku?.trim().toUpperCase() ?? p.name.trim().toUpperCase()),
  );

  let created = 0;
  let skipped = 0;
  let failed: string[] = [];

  for (const p of products) {
    const key = p.sku.trim().toUpperCase();
    if (existingSkus.has(key)) {
      skipped++;
      continue;
    }

    const payload: Record<string, unknown> = {
      name: p.name,
      price: p.price,
      stock: p.stock,
      description: p.description,
      category_name: p.category,
      image_url: p.imageUrl,
      sku: p.sku,
      is_featured: p.is_featured,
      is_active: p.is_active,
      brand: p.brand ?? "BMW",  // backend requires a brand value; default to "BMW"
    };
    if (p.fitments?.length) payload["fitments"] = p.fitments;

    try {
      await apiFetch(`/products`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      created++;
      console.log(
        `  + ${p.sku}  ${p.name.slice(0, 50)}  Rp ${p.price.toLocaleString("id-ID")} (USD ${p.price_usd.toFixed(2)})`,
      );
    } catch (err) {
      failed.push(`${p.sku}: ${(err as Error).message}`);
      console.error(`  ! ${p.sku}  ${p.name.slice(0, 50)}  ${(err as Error).message}`);
    }

    // Small delay between requests
    await new Promise((r) => setTimeout(r, 300));
  }

  console.log("\n--- Seed summary ---");
  console.log(`Created: ${created}`);
  console.log(`Skipped (already exist): ${skipped}`);
  console.log(`Failed: ${failed.length}`);
  if (failed.length > 0) {
    console.log("\nFailed items:");
    for (const f of failed) console.log(`  ${f}`);
  }

  const review = products.filter((p) => p.needs_review);
  if (review.length > 0) {
    console.log(`\nNeeds manual review (${review.length}):`);
    for (const p of review) {
      console.log(`  ${p.sku}  ${p.name}  (${p.imageUrl ?? "no image"})`);
    }
  }
}

main().catch((err) => {
  console.error("Seed aborted:", err);
  process.exit(1);
});
