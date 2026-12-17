#!/usr/bin/env python3
"""
Genera el catálogo de cartas de Magic: The Gathering (`src/app/core/data/magic-catalog.json`)
para la pestaña "Mi Colección", usando todas las cartas jugadas en los mazos de
Pauper, Modern, Standard y Pioneer y enriqueciéndolas desde Scryfall
(set, código de coleccionista, colores, tipo, rareza, imagen, precios Cardmarket EUR y enlace).
"""

from __future__ import annotations

import json
import re
import ssl
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
DECKLISTS_PATH = ROOT_DIR / "src" / "app" / "core" / "data" / "magic-decklists.json"
OUT_PATH = ROOT_DIR / "src" / "app" / "core" / "data" / "magic-catalog.json"

SSL_CTX = ssl.create_default_context(
    cafile="/etc/ssl/cert.pem" if Path("/etc/ssl/cert.pem").exists() else None
)
SCRYFALL_HEADERS = {
    "User-Agent": "FaseDePensar/1.0",
    "Accept": "application/json",
    "Content-Type": "application/json",
}

COLOR_LABELS = {
    "W": "White",
    "U": "Blue",
    "B": "Black",
    "R": "Red",
    "G": "Green",
}


def parse_float(value: object) -> float | None:
    if value is None or value == "":
        return None
    try:
        num = float(str(value).replace(",", "."))
        return round(num, 2) if num > 0 else None
    except ValueError:
        return None


def primary_type(type_line: str) -> str:
    tl = type_line.lower()
    if "land" in tl and "creature" not in tl:
        return "Land"
    if "creature" in tl:
        return "Creature"
    if "planeswalker" in tl:
        return "Planeswalker"
    if "instant" in tl:
        return "Instant"
    if "sorcery" in tl:
        return "Sorcery"
    if "artifact" in tl:
        return "Artifact"
    if "enchantment" in tl:
        return "Enchantment"
    if "battle" in tl:
        return "Battle"
    return "Card"


def main() -> None:
    decklists = json.loads(DECKLISTS_PATH.read_text(encoding="utf-8"))
    names_set: set[str] = set()
    for dl in decklists.values():
        for group_key in ("creatures", "planeswalkers", "instants", "sorceries", "artifacts", "enchantments", "lands", "sideboard"):
            for card in dl.get(group_key, []):
                name = str(card.get("name", "")).strip()
                if name:
                    names_set.add(name)

    unique_names = sorted(names_set)
    print(f"Consultando Scryfall para {len(unique_names)} cartas únicas de Magic...")

    catalog: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    sets_count: dict[str, int] = {}

    for i in range(0, len(unique_names), 75):
        batch = unique_names[i : i + 75]
        identifiers = [{"name": re.split(r"\s*/+\s*", n)[0]} for n in batch]
        payload = json.dumps({"identifiers": identifiers}).encode("utf-8")
        req = urllib.request.Request(
            "https://api.scryfall.com/cards/collection",
            data=payload,
            headers=SCRYFALL_HEADERS,
        )
        with urllib.request.urlopen(req, context=SSL_CTX, timeout=30) as resp:
            data = json.loads(resp.read().decode("utf-8"))

        for card in data.get("data", []):
            set_code = str(card.get("set") or "MTG").upper()
            collector_num = str(card.get("collector_number") or "").strip()
            card_id = f"{set_code}-{collector_num}" if collector_num else str(card.get("id", ""))[:12]
            if not card_id or card_id in seen_ids:
                continue
            seen_ids.add(card_id)

            name = str(card.get("name") or "").strip()
            set_name = str(card.get("set_name") or set_code).strip()
            type_line = str(card.get("type_line") or "")
            rarity = str(card.get("rarity") or "common").capitalize()

            image = ""
            colors = list(card.get("colors") or [])
            if isinstance(card.get("image_uris"), dict):
                image = card["image_uris"].get("normal") or card["image_uris"].get("large") or ""
            elif isinstance(card.get("card_faces"), list) and card["card_faces"]:
                face0 = card["card_faces"][0]
                if isinstance(face0.get("image_uris"), dict):
                    image = face0["image_uris"].get("normal") or ""
                if not colors:
                    colors = list(face0.get("colors") or [])

            if not image:
                continue

            domains = [COLOR_LABELS[c] for c in ("W", "U", "B", "R", "G") if c in colors]
            if not domains:
                domains = ["Colorless"]

            prices = card.get("prices") or {}
            price_eur = parse_float(prices.get("eur")) or parse_float(prices.get("usd"))
            foil_price_eur = parse_float(prices.get("eur_foil")) or parse_float(prices.get("usd_foil"))
            finishes = card.get("finishes") or []
            has_foil = "foil" in finishes or foil_price_eur is not None

            purchase_uris = card.get("purchase_uris") or {}
            cm_url = str(purchase_uris.get("cardmarket") or "").strip()
            if not cm_url.startswith("https://"):
                cm_url = f"https://www.cardmarket.com/en/Magic/Products/Search?searchString={urllib.parse.quote(name)}"

            entry: dict[str, Any] = {
                "id": card_id,
                "name": name,
                "set": set_name,
                "setCode": set_code,
                "domains": domains,
                "type": primary_type(type_line),
                "rarity": rarity,
                "image": image,
                "cmUrl": cm_url,
            }

            cmc = card.get("cmc")
            if isinstance(cmc, (int, float)):
                entry["cost"] = int(cmc)
            if price_eur is not None:
                entry["priceEur"] = price_eur
            if foil_price_eur is not None:
                entry["foilPriceEur"] = foil_price_eur
            if has_foil:
                entry["hasFoil"] = True

            catalog.append(entry)
            sets_count[set_name] = sets_count.get(set_name, 0) + 1

        time.sleep(0.12)

    catalog.sort(key=lambda c: (str(c["name"]).lower(), str(c["id"])))
    OUT_PATH.write_text(
        json.dumps(catalog, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )

    size_kb = OUT_PATH.stat().st_size / 1024
    print(f"Catálogo Magic generado: {len(catalog)} cartas ({size_kb:.1f} kB) en {len(sets_count)} sets")


if __name__ == "__main__":
    main()
