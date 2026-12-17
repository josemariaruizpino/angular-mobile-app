#!/usr/bin/env python3
"""
Sincronizador de versiones alternativas de torneos para Pokémon TCG desde limitlesstcg.com.

Lee src/app/core/data/pokemon-decks.json y para cada arquetipo obtiene hasta 4 listas
de 60 cartas de distintos torneos/jugadores desde Limitless TCG, actualizando:
  - src/app/core/data/pokemon-decklist-variants.json
  - src/app/core/data/pokemon-card-images.json

Uso:
  python3 scripts/sync_pokemon_variants.py
  python3 scripts/sync_pokemon_variants.py --per-deck 4
"""

from __future__ import annotations

import argparse
import html
import json
import re
import time
from pathlib import Path
from typing import Any

from update_pokemon import (
    DECKS_JSON_PATH,
    IMAGES_JSON_PATH,
    fetch_url,
    normalize_name,
    parse_limitless_meta,
    upgrade_limitless_img,
)

ROOT_DIR = Path(__file__).resolve().parent.parent
VARIANTS_OUT = ROOT_DIR / "src" / "app" / "core" / "data" / "pokemon-decklist-variants.json"

CARD_PAT = re.compile(
    r'<div class="decklist-card"[^>]*'
    r'data-set="([^"]*)"[^>]*data-number="([^"]*)"[^>]*'
    r'data-type="([^"]+)"[^>]*data-name="([^"]+)"[^>]*'
    r'data-image="([^"]+)"[^>]*>.*?'
    r'<span class="card-count">(\d+)</span>',
    re.S,
)


def deck_signature(dl: dict[str, Any]) -> str:
    parts = [
        (f"{sec}:{normalize_name(c['name'])}", int(c["quantity"]))
        for sec in ("pokemon", "trainers", "energy")
        for c in dl.get(sec, [])
    ]
    return json.dumps(sorted(parts))


def parse_limitless_list_page(
    list_id: str,
    arch_name: str,
) -> tuple[dict[str, Any], dict[str, dict[str, str]]] | None:
    list_url = f"https://limitlesstcg.com/decks/list/{list_id}"
    lpage = fetch_url(list_url, timeout=20)
    if not lpage:
        return None

    title_m = re.search(r"<title>(.*?)</title>", lpage, re.S)
    page_title = html.unescape(title_m.group(1)).strip() if title_m else arch_name
    player_m = re.search(r"\bby\s+([^–\-|]+)", page_title)
    player_name = player_m.group(1).strip() if player_m else ""

    ev_m = re.search(r'href="/tournaments/\d+"[^>]*>(.*?)</a>', lpage, re.S)
    event_name = html.unescape(re.sub(r"<[^>]+>", "", ev_m.group(1))).strip() if ev_m else "Limitless Standard"

    place_m = re.search(r"(\d+)(?:st|nd|rd|th)\s+Place", lpage, re.I)
    place_str = f"#{place_m.group(1)}" if place_m else ""

    grouped: dict[str, dict[str, dict[str, Any]]] = {"pokemon": {}, "trainer": {}, "energy": {}}
    card_images: dict[str, dict[str, str]] = {}

    for cm in CARD_PAT.finditer(lpage):
        set_code, num, ctype, raw_cname, img_url, qty_s = cm.groups()
        cname = html.unescape(raw_cname).strip()
        qty = int(qty_s)
        bucket = ctype.lower()
        if bucket not in grouped:
            bucket = "trainer"

        norm = normalize_name(cname)
        if norm not in card_images:
            card_images[norm] = {
                "name": cname,
                "url": upgrade_limitless_img(img_url),
                "orientation": "portrait",
            }

        if norm in grouped[bucket]:
            grouped[bucket][norm]["quantity"] += qty
        else:
            grouped[bucket][norm] = {
                "name": cname,
                "quantity": qty,
                "setCode": set_code,
                "cardNumber": num,
            }

    pokemon = list(grouped["pokemon"].values())
    trainers = list(grouped["trainer"].values())
    energy = list(grouped["energy"].values())
    total = sum(c["quantity"] for sec in (pokemon, trainers, energy) for c in sec)
    if total != 60:
        return None

    event_badge = " · ".join(p for p in (event_name, place_str, player_name) if p)
    return (
        {
            "source": "Limitless TCG",
            "sourceUrl": list_url,
            "event": event_badge,
            "decklist": {
                "pokemon": pokemon,
                "trainers": trainers,
                "energy": energy,
            },
        },
        card_images,
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Sincroniza variantes de torneos de Pokémon TCG desde Limitless.")
    parser.add_argument("--per-deck", type=int, default=4, help="Máximo de versiones alternativas por arquetipo")
    args = parser.parse_args()

    decks: list[dict[str, Any]] = json.loads(DECKS_JSON_PATH.read_text(encoding="utf-8"))
    images_map: dict[str, dict[str, str]] = (
        json.loads(IMAGES_JSON_PATH.read_text(encoding="utf-8")) if IMAGES_JSON_PATH.exists() else {}
    )

    print("[pokemon-variants] Consultando metagame en Limitless TCG...")
    meta_archetypes = parse_limitless_meta(limit=40)
    arch_by_norm = {normalize_name(a["name"]): a for a in meta_archetypes}

    variants_by_slug: dict[str, list[dict[str, Any]]] = {}
    added_images = 0

    for idx, deck in enumerate(decks, start=1):
        slug = deck["slug"]
        name = deck["name"]
        arch = arch_by_norm.get(normalize_name(name))
        if not arch:
            # Coincidencia parcial por nombre
            dn = normalize_name(name)
            for k, a in arch_by_norm.items():
                if k in dn or dn in k:
                    arch = a
                    break

        if not arch:
            print(f"  [{idx}/{len(decks)}] {slug}: no encontrado en Limitless meta")
            continue

        arch_html = fetch_url(arch["archetype_url"], timeout=20)
        if not arch_html:
            continue

        list_ids = list(dict.fromkeys(re.findall(r'href="/decks/list/(\d+)"', arch_html)))
        primary_url = deck.get("decklistUrl", "")
        seen_sigs = {deck_signature(deck["decklist"])}
        seen_urls = {primary_url}
        picked: list[dict[str, Any]] = []

        for lid in list_ids[:16]:
            if len(picked) >= args.per_deck:
                break
            url = f"https://limitlesstcg.com/decks/list/{lid}"
            if url in seen_urls:
                continue

            parsed = parse_limitless_list_page(lid, name)
            time.sleep(0.15)
            if not parsed:
                continue

            variant, new_imgs = parsed
            sig = deck_signature(variant["decklist"])
            if sig in seen_sigs:
                continue

            seen_sigs.add(sig)
            seen_urls.add(url)
            picked.append(variant)

            for k, img in new_imgs.items():
                if k not in images_map:
                    images_map[k] = img
                    added_images += 1

        if picked:
            variants_by_slug[slug] = picked
        print(f"  [{idx}/{len(decks)}] {slug}: {len(picked)} versiones alternativas")

    if added_images > 0:
        IMAGES_JSON_PATH.write_text(
            json.dumps(images_map, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
        print(f"[pokemon-variants] Añadidas {added_images} imágenes nuevas a pokemon-card-images.json")

    VARIANTS_OUT.write_text(
        json.dumps(variants_by_slug, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    total = sum(len(v) for v in variants_by_slug.values())
    print(f"[pokemon-variants] Guardado {VARIANTS_OUT.name}: {len(variants_by_slug)} arquetipos, {total} variantes.")


if __name__ == "__main__":
    main()
