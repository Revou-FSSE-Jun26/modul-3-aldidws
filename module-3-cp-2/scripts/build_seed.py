#!/usr/bin/env python3
"""
Build seed_bmw_seed.json from crawled BimmerWorld data.
- Converts USD -> IDR at a fixed documented rate.
- Parses chassis/series codes from name + fitment_note into structured fitment.
- Emits a JSON file matching the backend Product shape.
"""
import json, re
from pathlib import Path

# Documented rate: 1 USD = 16,000 IDR (fixed seed rate, rounded to nearest Rp 1,000)
USD_TO_IDR = 16_000

RAW = Path("seed_bmw_catalog.json")
OUT = Path("seed_bmw_seed.json")

# Legacy category name -> valid backend category name
CATEGORY_MAP = {
    "Braking & Cooling": "Brake System",
    "Suspension & Steering": "Suspensi & Handling",
    "Engine & Turbo": "Engine & Maintenance",
}

# Map chassis code -> (series, model)
# Series key matches vehicle-data.ts series names.
CHASSIS_MAP = {
    # E-codes
    "E30": ("3 Series", "3 Series (E30) (1982–1994)"),
    "E36": ("3 Series", "3 Series (E36) (1990–2000)"),
    "E46": ("3 Series", "3 Series (E46) (1998–2006)"),
    "E90": ("3 Series", "3 Series (E90/E91/E92/E93) (2005–2013)"),
    "E92": ("3 Series", "3 Series (E90/E91/E92/E93) (2005–2013)"),
    "E93": ("3 Series", "3 Series (E90/E91/E92/E93) (2005–2013)"),
    "F30": ("3 Series", "3 Series (F30/F31/F34) (2011–2019)"),
    "F31": ("3 Series", "3 Series (F30/F31/F34) (2011–2019)"),
    "F34": ("3 Series", "3 Series (F30/F31/F34) (2011–2019)"),
    "G20": ("3 Series", "3 Series (G20/G21) (2018–present)"),
    "G21": ("3 Series", "3 Series (G20/G21) (2018–present)"),
    # 1 Series
    "E81": ("1 Series", "1 Series (E81/E82/E87/E88) (2004–2013)"),
    "E82": ("1 Series", "1 Series (E81/E82/E87/E88) (2004–2013)"),
    "E87": ("1 Series", "1 Series (E81/E82/E87/E88) (2004–2013)"),
    "E88": ("1 Series", "1 Series (E81/E82/E87/E88) (2004–2013)"),
    "F20": ("1 Series", "1 Series (F20/F21) (2011–2019)"),
    "F21": ("1 Series", "1 Series (F20/F21) (2011–2019)"),
    "F40": ("1 Series", "1 Series (F40) (2019–2024)"),
    "F70": ("1 Series", "1 Series (F70) (2024–present)"),
    # 2 Series
    "F22": ("2 Series", "2 Series Coupe (F22) (2013–2021)"),
    "F23": ("2 Series", "2 Series Convertible (F23) (2014–2021)"),
    "F45": ("2 Series", "2 Series Active Tourer (F45) (2014–2021)"),
    "F46": ("2 Series", "2 Series Gran Tourer (F46) (2015–2022)"),
    "F44": ("2 Series", "2 Series Gran Coupe (F44) (2019–2024)"),
    "G42": ("2 Series", "2 Series Coupe (G42) (2021–present)"),
    "U06": ("2 Series", "2 Series Active Tourer (U06) (2021–present)"),
    "F74": ("2 Series", "2 Series Gran Coupe (F74) (2024–present)"),
    # 4 Series
    "F32": ("4 Series", "4 Series (F32/F33/F36) (2013–2020)"),
    "F33": ("4 Series", "4 Series (F32/F33/F36) (2013–2020)"),
    "F36": ("4 Series", "4 Series (F32/F33/F36) (2013–2020)"),
    "G22": ("4 Series", "4 Series (G22/G23/G26) (2020–present)"),
    "G23": ("4 Series", "4 Series (G22/G23/G26) (2020–present)"),
    "G26": ("4 Series", "4 Series (G22/G23/G26) (2020–present)"),
    # 5 Series
    "E28": ("5 Series", "5 Series (E28) (1981–1988)"),
    "E34": ("5 Series", "5 Series (E34) (1987–1996)"),
    "E39": ("5 Series", "5 Series (E39) (1995–2003)"),
    "E60": ("5 Series", "5 Series (E60/E61) (2003–2010)"),
    "E61": ("5 Series", "5 Series (E60/E61) (2003–2010)"),
    "F10": ("5 Series", "5 Series (F10/F11) (2010–2017)"),
    "F11": ("5 Series", "5 Series (F10/F11) (2010–2017)"),
    "G30": ("5 Series", "5 Series (G30/G31) (2017–2023)"),
    "G31": ("5 Series", "5 Series (G30/G31) (2017–2023)"),
    "G60": ("5 Series", "5 Series (G60/G61) (2023–present)"),
    "G61": ("5 Series", "5 Series (G60/G61) (2023–present)"),
    # 6 Series
    "E24": ("6 Series", "6 Series Coupe/Convertible (E24) (1976–1989)"),
    "E63": ("6 Series", "6 Series (E63/E64) (2003–2010)"),
    "E64": ("6 Series", "6 Series (E63/E64) (2003–2010)"),
    "F06": ("6 Series", "6 Series (F06/F12/F13) (2011–2018)"),
    "F12": ("6 Series", "6 Series (F06/F12/F13) (2011–2018)"),
    "F13": ("6 Series", "6 Series (F06/F12/F13) (2011–2018)"),
    "G32": ("6 Series", "6 Series Gran Turismo (G32) (2017–2023)"),
    # 7 Series
    "E23": ("7 Series", "7 Series (E23) (1977–1986)"),
    "E32": ("7 Series", "7 Series (E32) (1986–1994)"),
    "E38": ("7 Series", "7 Series (E38) (1994–2001)"),
    "E65": ("7 Series", "7 Series (E65/E66) (2001–2008)"),
    "E66": ("7 Series", "7 Series (E65/E66) (2001–2008)"),
    "F01": ("7 Series", "7 Series (F01/F02) (2008–2015)"),
    "F02": ("7 Series", "7 Series (F01/F02) (2008–2015)"),
    "G11": ("7 Series", "7 Series (G11/G12) (2015–2022)"),
    "G12": ("7 Series", "7 Series (G11/G12) (2015–2022)"),
    "G70": ("7 Series", "7 Series (G70) (2022–present)"),
    # 8 Series
    "E31": ("8 Series", "8 Series (E31) (1990–1999)"),
    "G14": ("8 Series", "8 Series (G14/G15/G16) (2018–present)"),
    "G15": ("8 Series", "8 Series (G14/G15/G16) (2018–present)"),
    "G16": ("8 Series", "8 Series (G14/G15/G16) (2018–present)"),
    # Z Series
    "E36": ("Z Series", "Z3 (E36/7/E36/8) (1995–2002)"),  # Z3 uses E36 body
    "E85": ("Z Series", "Z4 (E85/E86) (2002–2008)"),
    "E86": ("Z Series", "Z4 (E85/E86) (2002–2008)"),
    "E89": ("Z Series", "Z4 (E89) (2009–2016)"),
    "G29": ("Z Series", "Z4 (G29) (2018–present)"),
    # X Series
    "E84": ("X1", "X1 (E84) (2009–2015)"),
    "F48": ("X1", "X1 (F48) (2015–2022)"),
    "U11": ("X1", "X1 (U11) (2022–present)"),
    "F39": ("X2", "X2 (F39) (2018–2023)"),
    "U10": ("X2", "X2 (U10) (2023–present)"),
    "E83": ("X3", "X3 (E83) (2003–2010)"),
    "F25": ("X3", "X3 (F25) (2010–2017)"),
    "G01": ("X3", "X3 (G01) (2017–2024)"),
    "G45": ("X3", "X3 (G45) (2024–present)"),
    "F26": ("X4", "X4 (F26) (2014–2018)"),
    "G02": ("X4", "X4 (G02) (2018–2025)"),
    "E53": ("X5", "X5 (E53) (1999–2006)"),
    "E70": ("X5", "X5 (E70) (2006–2013)"),
    "F15": ("X5", "X5 (F15) (2013–2018)"),
    "G05": ("X5", "X5 (G05) (2018–present)"),
    "E71": ("X6", "X6 (E71) (2008–2014)"),
    "F16": ("X6", "X6 (F16) (2014–2019)"),
    "G06": ("X6", "X6 (G06) (2019–present)"),
    "G07": ("X7", "X7 (G07) (2019–present)"),
    # M models
    "F80": ("M Models", "BMW M3 (F80)"),
    "F87": ("M Models", "BMW M2 (F87)"),
    "F82": ("M Models", "BMW M4 (F82/F83)"),
    "F83": ("M Models", "BMW M4 (F82/F83)"),
    "F90": ("M Models", "BMW M5 (F90)"),
    "G80": ("M Models", "BMW M3 (G80/G81)"),
    "G81": ("M Models", "BMW M3 (G80/G81)"),
    "G87": ("M Models", "BMW M2 (G87)"),
    "F9x": ("8 Series", "8 Series (G14/G15/G16) (2018–present)"),
    "F9X": ("8 Series", "8 Series (G14/G15/G16) (2018–present)"),
    # electric
    "I01": ("i Series (Electric)", "BMW i3 (I01) (2013–2022)"),
    "G26": ("4 Series", "4 Series (G22/G23/G26) (2020–present)"),  # i4 shares G26
}

# E9x shorthand
SHORTHAND_MAP = {
    "E9X": ["E90", "E92"],
    "E9x": ["E90", "E92"],
    "F1X": ["F10", "F11"],
    "F3X": ["F30", "F32"],
    "G0X": ["G01", "G05"],
}

CHASSIS_RE = re.compile(r"\b([EFGU][0-9]{2})\b")
SHORTHAND_RE = re.compile(r"\b([EFG]9[Xx]|[EFG][0-9][Xx])\b")

def resolve_chassis(token: str):
    """Return (series, model) for a chassis code, or None."""
    if token in SHORTHAND_MAP:
        # return first concrete code in the group
        for code in SHORTHAND_MAP[token]:
            if code in CHASSIS_MAP:
                return CHASSIS_MAP[code]
        return None
    if token in CHASSIS_MAP:
        return CHASSIS_MAP[token]
    return None

def extract_chassis(text: str):
    """Extract all unique (series, model) pairs from text."""
    found = set()
    # shorthand first (E9X, F3X etc.)
    for m in SHORTHAND_RE.finditer(text):
        token = m.group(1).upper()
        if token in SHORTHAND_MAP:
            for code in SHORTHAND_MAP[token]:
                r = resolve_chassis(code)
                if r: found.add(r)
    # concrete codes
    for m in CHASSIS_RE.finditer(text):
        token = m.group(1).upper()
        if token in SHORTHAND_MAP: continue
        r = resolve_chassis(token)
        if r: found.add(r)
    return sorted(found)

def usd_to_idr(usd: float) -> int:
    """Round to nearest 1000 for clean display."""
    return int(round(usd * USD_TO_IDR / 1000) * 1000)

def slugify(name: str, part_no: str | None) -> str:
    import slugify
    return part_no or slugify.slugify(name.upper())

def main():
    raw = json.loads(RAW.read_text(encoding="utf-8"))
    products = []
    for i, item in enumerate(raw, 1):
        name = item["name"]
        usd = item["price_usd"]
        if usd is None: continue
        idr = usd_to_idr(usd)
        text = " ".join([name, item.get("fitment_note") or "", item.get("og_desc") or ""])
        chassis_list = extract_chassis(text)
        fitments = []
        for series, model in chassis_list:
            fitments.append({"brand": "BMW", "series": series, "model": model})
        # dedupe fitments
        seen = set()
        deduped = []
        for f in fitments:
            key = (f["series"], f["model"])
            if key not in seen:
                seen.add(key)
                deduped.append(f)
        part_no = item.get("part_no")
        if part_no:
            sku = f"BW-{i:04d}-{part_no}"
        else:
            sku = f"BW-{i:04d}-{re.sub(r'[^A-Z0-9]', '', name.upper())[:20]}"
        desc_parts = [item.get("og_desc") or ""]
        if item.get("fitment_note"):
            desc_parts.append(f"Application note: {item['fitment_note']}")
        # brand: only "BMW" or omit entirely.
        # Backend rejects other brand values (e.g. "HAWK", "PFC", "BOSCH").
        brand = "BMW" if re.search(
            r"(BMW|E\d\d|F\d\d|G\d\d|U\d\d|B\d\d|M2|M3|M4|M5|M6|M8|BimmerWorld|OEM|Genuine)",
            name, re.I) else None
        if brand is not None and brand != "BMW":
            brand = None  # fallback: omit brand if not BMW
        image = item.get("image")
        # fallback image for items missing one: use category-specific placeholder pattern
        if not image:
            image = f"MISSING_IMAGE://{item['bw_category'].lower().replace(' ','-')}/{i}"
        products.append({
            "name": name,
            "description": " ".join(p for p in desc_parts if p).strip(),
            "price": idr,
            "price_usd": usd,
            "stock": 25,
            "category": CATEGORY_MAP.get(item["category"], item["category"]),
            "imageUrl": image,
            "brand": brand,
            "sku": sku,
            "is_featured": False,
            "is_active": True,
            "fitments": deduped or None,
            "bw_source_url": item.get("source_url"),
            "fitment_note": item.get("fitment_note"),
            "needs_review": not image or image.startswith("MISSING_IMAGE://"),
        })
    OUT.write_text(json.dumps(products, indent=2), encoding="utf-8")
    no_fit = sum(1 for p in products if not p["fitments"])
    no_img = sum(1 for p in products if not p["imageUrl"])
    print(f"Wrote {len(products)} products -> {OUT}")
    print(f"no fitment: {no_fit}, no image: {no_img}")

if __name__ == "__main__":
    main()
