#!/usr/bin/env python3
"""
Crawl bimmerworld.com category pages and product pages into seed JSON.
Usage: python3 -I crawl_bimmerworld.py
"""
import json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"}
BASE = "https://www.bimmerworld.com"
OUT = Path("seed_bmw_catalog.json")

# Category name -> (bimmerworld listing URL, storefront category)
# Storefront category names must match the live API category names:
#   Brake System | Engine & Maintenance | Exhaust System |
#   Exterior & Body Kit | Interior & Accessories |
#   Lighting & Electrical | Suspensi & Handling | Wheels & Tires
CATEGORIES = {
    "Brakes": ("Brakes", "Brake System"),
    "Suspension": ("Suspension-Steering", "Suspensi & Handling"),
    "Engine & Turbo": ("Intake-Fuel", "Engine & Maintenance"),
    "Exhaust": ("Exhaust", "Exhaust System"),
    "Body & Aero": ("Body-Aerodynamics", "Exterior & Body Kit"),
    "Interior": ("Interior-Trimming", "Interior & Accessories"),
    "Electrical": ("Electrical-Wiring-Misc", "Lighting & Electrical"),
}

PRODUCT_PATH_RE = re.compile(r'href="(/[^"<>]*?\.html)"')
SKIP_RE = re.compile(r"/(About-Us|Gift|Cars-for-Sale|NT530|BimmerWorld-Staff|Contact|Careers|Fluids/(Oil-Change|Fluid-Service))", re.I)

def get(url, timeout=30):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "replace")

def extract_products(html, url):
    """Parse a BimmerWorld product page. Returns dict or None."""
    d = {}
    m = re.search(r'<h1[^>]*>(.*?)</h1>', html, re.S)
    if m:
        d["name"] = re.sub(r"\s+", " ", m.group(1)).strip()
    m = re.search(r'itempricecheck="\$([\d,]+\.?\d*)"', html)
    d["price_usd"] = float(m.group(1).replace(",", "")) if m else None
    m = re.search(r'<meta\s+property="og:image"\s+content="([^"]+)"', html)
    d["image"] = m.group(1) if m else None
    m = re.search(r'<meta\s+property="og:description"\s+content="([^"]*)"', html)
    d["og_desc"] = m.group(1) if m else None
    m = re.search(r'<meta name="description" content="([^"]*)"', html)
    d["meta_desc"] = m.group(1) if m else None
    m = re.search(r'var fitment = "([^"]*)"', html)
    d["fitment_note"] = m.group(1) if m else None
    # product URL for reference
    m = re.search(r'<link rel=\'canonical\' href=\'([^\']+)\'', html)
    d["source_url"] = m.group(1) if m else url
    # chassis codes in title/name/desc
    text = " ".join([d["name"] or "", d["meta_desc"] or "", d["og_desc"] or "", d["fitment_note"] or ""])
    m = re.search(r"BMW parts item (\d{6,11})", d["meta_desc"] or "")
    d["part_no"] = m.group(1) if m else None
    return d

def main():
    items, seen = [], set()
    for label, (cat, store_cat) in CATEGORIES.items():
        try:
            html = get(f"{BASE}/{cat}/")
        except Exception as e:
            print(f"[{cat}] listing failed: {e}", file=sys.stderr)
            continue
        links = [u for u in re.findall(PRODUCT_PATH_RE, html) if not SKIP_RE.search(u)]
        seen_cat = []
        for link in links:
            if link in seen:
                continue
            seen.add(link)
            url = BASE + link
            try:
                ph = get(url)
                item = extract_products(ph, url)
            except Exception as e:
                print(f"  {link} failed: {e}", file=sys.stderr)
                continue
            if not item.get("price_usd") or not item.get("name"):
                continue
            item["category"] = store_cat
            item["bw_category"] = label
            items.append(item)
            seen_cat.append(link)
            time.sleep(0.35)
            if len(items) >= 120:
                break
        print(f"[{label}] {len(seen_cat)} products")
        if len(items) >= 120:
            break
    OUT.write_text(json.dumps(items, indent=1), encoding="utf-8")
    print(f"Wrote {len(items)} items -> {OUT}")

if __name__ == "__main__":
    main()
