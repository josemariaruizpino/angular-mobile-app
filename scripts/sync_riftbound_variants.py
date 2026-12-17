#!/usr/bin/env python3
"""
Sincronizador de versiones alternativas de torneos para Riftbound TCG desde riftwatch.gg.

Lee src/app/core/data/riftbound-decks.json y para cada campeón obtiene hasta 4 listas
recientes y legales (post-banlist) de distintos torneos/jugadores desde riftwatch.gg,
actualizando:
  - src/app/core/data/riftbound-decklist-variants.json
  - src/app/core/data/riftbound-card-images.json

Uso:
  python3 scripts/sync_riftbound_variants.py
  python3 scripts/sync_riftbound_variants.py --per-deck 4
"""

from __future__ import annotations

import argparse
import json
import time
from pathlib import Path
from typing import Any

from update_riftbound import (
    CARD_IMAGES_JSON_PATH,
    DECKS_JSON_PATH,
    POST_BAN_CUTOFF,
    champion_to_riftwatch_slug,
    fetch_dotgg_catalog,
    fetch_riftwatch_tournaments,
    fetch_url,
    normalize_name,
    parse_riftwatch_champion_lists,
    parse_riftwatch_deck_txt,
    score_riftwatch_entry,
)

ROOT_DIR = Path(__file__).resolve().parent.parent
VARIANTS_OUT = ROOT_DIR / "src" / "app" / "core" / "data" / "riftbound-decklist-variants.json"


def deck_signature(dl: dict[str, Any]) -> str:
    parts: list[tuple[str, int]] = [
        (normalize_name(dl.get("legend", "")), 1),
        (normalize_name(dl.get("champion", "")), 1),
    ]
    for k in ("units", "spells", "gears", "battlefields", "runes", "sideboard"):
        for c in dl.get(k, []):
            parts.append((f"{k}:{normalize_name(c['name'])}", int(c["quantity"])))
    return json.dumps(sorted(parts))


def format_event(entry: dict[str, Any]) -> str:
    t_name = entry.get("tournament") or "Riftwatch Tournament"
    place = entry.get("placement")
    place_str = f"#{place}" if place else ""
    players = entry.get("players")
    if place_str and players:
        place_str = f"{place_str} ({players}p)"
    player = entry.get("player") or ""
    date = entry.get("date") or ""
    return " · ".join(p for p in (t_name, place_str, player, date) if p)


def main() -> None:
    parser = argparse.ArgumentParser(description="Sincroniza variantes de torneos de Riftbound desde riftwatch.gg.")
    parser.add_argument("--per-deck", type=int, default=4, help="Máximo de versiones alternativas por campeón")
    args = parser.parse_args()

    decks: list[dict[str, Any]] = json.loads(DECKS_JSON_PATH.read_text(encoding="utf-8"))
    images_map: dict[str, dict[str, Any]] = (
        json.loads(CARD_IMAGES_JSON_PATH.read_text(encoding="utf-8"))
        if CARD_IMAGES_JSON_PATH.exists()
        else {}
    )

    print("[riftbound-variants] Descargando catálogo DotGG y torneos de Riftwatch...")
    card_types, dotgg_banned, dotgg_images = fetch_dotgg_catalog()
    tournaments_map = fetch_riftwatch_tournaments()

    variants_by_slug: dict[str, list[dict[str, Any]]] = {}
    added_images = 0

    for idx, deck in enumerate(decks, start=1):
        slug = deck["slug"]
        champ = deck["champion"]
        rw_slug = champion_to_riftwatch_slug(champ)
        lists_url = f"https://riftwatch.gg/decks/{rw_slug}/lists/"

        body = fetch_url(lists_url, timeout=20)
        if not body:
            print(f"  [{idx}/{len(decks)}] {slug}: sin respuesta de {lists_url}")
            continue

        entries = parse_riftwatch_champion_lists(body, tournaments_map)
        ranked = sorted(entries, key=lambda e: score_riftwatch_entry(e, POST_BAN_CUTOFF), reverse=True)

        seen_sigs: set[str] = set()
        if deck.get("decklist"):
            seen_sigs.add(deck_signature(deck["decklist"]))
        seen_urls: set[str] = set()
        if deck.get("decklistUrl"):
            seen_urls.add(deck["decklistUrl"])
        seen_players: set[str] = set()

        picked: list[dict[str, Any]] = []
        for entry in ranked:
            if len(picked) >= args.per_deck:
                break
            if entry["url"] in seen_urls:
                continue
            player_key = (entry.get("player") or "").strip().lower()
            if player_key and player_key in seen_players and len(ranked) > args.per_deck + 3:
                continue

            txt = fetch_url(entry["txt_url"], timeout=15)
            if not txt:
                continue

            dl, banned_found = parse_riftwatch_deck_txt(txt, deck, card_types, dotgg_banned)
            if not dl or banned_found:
                continue

            sig = deck_signature(dl)
            if sig in seen_sigs:
                continue

            seen_sigs.add(sig)
            seen_urls.add(entry["url"])
            if player_key:
                seen_players.add(player_key)

            # Asegurar imágenes para todas las cartas de esta variante
            all_names = [dl["legend"], dl["champion"]] + [
                c["name"]
                for k in ("units", "spells", "gears", "battlefields", "runes", "sideboard")
                for c in dl.get(k, [])
            ]
            for cname in all_names:
                k = normalize_name(cname)
                if k not in images_map and k in dotgg_images:
                    images_map[k] = dotgg_images[k]
                    added_images += 1

            picked.append({
                "source": "Riftwatch",
                "sourceUrl": entry["url"],
                "event": format_event(entry),
                "decklist": dl,
            })
            time.sleep(0.12)

        if picked:
            variants_by_slug[slug] = picked
        print(f"  [{idx}/{len(decks)}] {slug}: {len(picked)} versiones alternativas")

    if added_images > 0:
        CARD_IMAGES_JSON_PATH.write_text(
            json.dumps(images_map, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
        print(f"[riftbound-variants] Añadidas {added_images} imágenes nuevas a riftbound-card-images.json")

    VARIANTS_OUT.write_text(
        json.dumps(variants_by_slug, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    total = sum(len(v) for v in variants_by_slug.values())
    print(f"[riftbound-variants] Guardado {VARIANTS_OUT.name}: {len(variants_by_slug)} campeones, {total} variantes.")


if __name__ == "__main__":
    main()
