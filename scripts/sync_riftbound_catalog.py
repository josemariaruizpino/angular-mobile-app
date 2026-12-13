#!/usr/bin/env python3
"""
Sincronizador del catálogo completo de cartas de Riftbound TCG para "Mi Colección".
Descarga todas las cartas oficiales (sets, rarezas, dominios, tipos, imágenes y precios Cardmarket EUR)
desde api.dotgg.gg y genera `src/app/core/data/riftbound-catalog.json`.
"""

from __future__ import annotations

import json
import ssl
import urllib.request
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
OUT_PATH = ROOT_DIR / "src" / "app" / "core" / "data" / "riftbound-catalog.json"
API_URL = "https://api.dotgg.gg/cgfw/getcards?game=riftbound"


def parse_float(value: object) -> float | None:
    if value is None or value == "":
        return None
    try:
        num = float(str(value).replace(",", "."))
        return round(num, 2) if num > 0 else None
    except ValueError:
        return None


def parse_int(value: object) -> int | None:
    if value is None or value == "":
        return None
    try:
        return int(str(value))
    except ValueError:
        return None


def normalize_set_code(card_id: str) -> str:
    if "-" in card_id:
        return card_id.split("-", 1)[0].upper()
    return "OTHER"


def main() -> None:
    ctx = ssl.create_default_context(
        cafile="/etc/ssl/cert.pem" if Path("/etc/ssl/cert.pem").exists() else None
    )
    req = urllib.request.Request(
        API_URL,
        headers={"User-Agent": "Mozilla/5.0 (FaseDePensar/1.0)"},
    )
    with urllib.request.urlopen(req, context=ctx, timeout=30) as resp:
        raw_cards = json.loads(resp.read().decode("utf-8"))

    if not isinstance(raw_cards, list):
        raise SystemExit("Respuesta inesperada de api.dotgg.gg")

    catalog = []
    seen_ids: set[str] = set()
    sets_count: dict[str, int] = {}

    for item in raw_cards:
        if not isinstance(item, dict):
            continue
        card_id = str(item.get("id") or "").strip()
        name = str(item.get("name") or "").strip()
        image = str(item.get("image") or "").strip()
        if not card_id or not name or not image or card_id in seen_ids:
            continue
        seen_ids.add(card_id)

        set_name = str(item.get("set_name") or "Other").strip()
        set_code = normalize_set_code(card_id)
        domains = [str(c).strip() for c in (item.get("color") or []) if str(c).strip()]
        types = [str(t).strip() for t in (item.get("type") or []) if str(t).strip()]
        card_type = types[0] if types else "Card"
        rarity = str(item.get("rarity") or "Common").strip()

        price_eur = parse_float(item.get("cmPrice")) or parse_float(item.get("price"))
        foil_price_eur = parse_float(item.get("cmFoilPrice")) or parse_float(item.get("foilPrice"))

        entry: dict[str, object] = {
            "id": card_id,
            "name": name,
            "set": set_name,
            "setCode": set_code,
            "domains": domains,
            "type": card_type,
            "rarity": rarity,
            "image": image,
        }

        cost = parse_int(item.get("cost"))
        if cost is not None:
            entry["cost"] = cost
        if price_eur is not None:
            entry["priceEur"] = price_eur
        if foil_price_eur is not None:
            entry["foilPriceEur"] = foil_price_eur
        cm_url = str(item.get("cmurl") or "").strip()
        if cm_url.startswith("https://"):
            entry["cmUrl"] = cm_url
        if str(item.get("hasFoil") or "0") == "1":
            entry["hasFoil"] = True
        if card_type.lower() == "battlefield":
            entry["orientation"] = "landscape"

        catalog.append(entry)
        sets_count[set_name] = sets_count.get(set_name, 0) + 1

    # Orden estable por set y código de coleccionista
    catalog.sort(key=lambda c: (str(c["set"]), str(c["id"])))

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(
        json.dumps(catalog, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )

    size_kb = OUT_PATH.stat().st_size / 1024
    print(f"Catálogo Riftbound generado: {len(catalog)} cartas ({size_kb:.1f} kB)")
    for s_name, count in sorted(sets_count.items(), key=lambda x: -x[1]):
        print(f"  - {s_name}: {count}")


if __name__ == "__main__":
    main()
