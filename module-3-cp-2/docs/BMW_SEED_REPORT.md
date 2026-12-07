# BMW 120 Product Seed — BimmerWorld Integration Report

## Status: ✅ LIVE
120 products active in `https://revo-otoshop.onrender.com` as of 2026-12-08.

## Pipeline
| Step | File | What it does |
|---|---|---|
| Crawl | `scripts/crawl_bimmerworld.py` | Fetches 3 BimmerWorld category listing pages (Brakes, Suspension-Steering, Intake-Fuel), extracts product links, fetches each product page, extracts name/price USD/image/SKU/fitment note → `seed_bmw_catalog.json` |
| Build | `scripts/build_seed.py` | USD→IDR @ 16,000 IDR/USD, parses chassis codes (E/F/G/U) → `vehicle-data.ts` series/model fitments, maps to valid backend category names → `seed_bmw_seed.json` |
| Seed | `scripts/seed_bmw.ts` | POSTs all products to live API, idempotent (skips existing SKUs), defaults `brand: "BMW"` when unset |

## Run
```bash
# Crawl + build
python -I scripts/crawl_bimmerworld.py && python -I scripts/build_seed.py

# Seed to live API
SEED_API_TOKEN="<admin-jwt>" npx tsx scripts/seed_bmw.ts
```

## Category Distribution
| Backend category | Items |
|---|---|
| Brake System | 40 |
| Suspensi & Handling | 40 |
| Engine & Maintenance | 40 |

## Fitment
- **83/120** have structured fitments (chassis → series → model from `vehicle-data.ts`)
- **37/120** universal (no chassis code in name/description)
- Fitment notes from BimmerWorld are embedded in `description` for manual reference

## Manual Review Items
| SKU | Product | Issue |
|---|---|---|
| `BW-0032-34108343695` | Motorsport Caliper Rebuild Kit, AP Racing — M235i/M240i Racing | `imageUrl` = `MISSING_IMAGE://brakes-&-cooling/32` — source page had no image. Find image and update via dashboard or API PUT. |

## Backend Constraints Discovered
- `category_name` must exactly match an existing category name in the DB (no auto-create)
- `brand` is required and non-null; any string accepted (`BMW`, `BOSCH`, `HAWK`, etc.)
- `fitments` is optional; empty array or null both valid
- `image_url` can be any HTTPS URL; `next.config.ts` must include it in `remotePatterns` for `next/image` rendering

## Test Products Left in DB
IDs 106–120 (SKU `TEST-*`) were created during brand validation probing. They have not been deleted (requires manual admin action). Delete via dashboard or:
```bash
TOKEN="<admin-jwt>"
for id in 106 107 108 109 110 111 112 113 114 115 116 117 118 119 120; do
  curl -s -X DELETE "https://revo-otoshop.onrender.com/products/$id" \
    -H "Authorization: Bearer $TOKEN"
done
```
