#!/usr/bin/env python3
"""
Sincronizador de versiones alternativas de torneos/jugadores para cada mazo de Magic.

Lee src/app/core/data/magic-decklists.json y para cada arquetipo obtiene hasta 4 listas
recientes y distintas desde MTGGoldfish (priorizando Top 8 de Challenges/Torneos y 5-0
de distintos jugadores), clasifica sus cartas con Scryfall y actualiza:
  - src/app/core/data/magic-decklist-variants.json
  - src/app/core/data/magic-card-images.json

Uso:
  python3 scripts/sync_magic_variants.py
  python3 scripts/sync_magic_variants.py --slug mono-red-madness
  python3 scripts/sync_magic_variants.py --per-deck 4
"""

from __future__ import annotations

import argparse
import html
import json
import re
import ssl
import time
import unicodedata
import urllib.request
from pathlib import Path
from typing import Any

from sync_magic_decklists import (
    IMAGES_OUT,
    classify_magic_card,
    fetch_scryfall_batch,
    fetch_text,
    normalize_key,
    parse_deck_event,
    parse_mtgo_decklist,
)

ROOT_DIR = Path(__file__).resolve().parent.parent
DECKLISTS_IN = ROOT_DIR / "src" / "app" / "core" / "data" / "magic-decklists.json"
VARIANTS_OUT = ROOT_DIR / "src" / "app" / "core" / "data" / "magic-decklist-variants.json"


def extract_deck_id(url: str) -> str | None:
    m = re.search(r"/deck/(\d+)", url or "")
    return m.group(1) if m else None


def extract_archetype_path(deck_html: str) -> str | None:
    m = re.search(r'href="(/archetype/[^"#]+)(?:#[^"]*)?"', deck_html)
    return m.group(1) if m else None


def place_score(place_text: str) -> tuple[int, int]:
    """Menor es mejor: prioriza puestos Top 8 (#1-#8) sobre 5-0 / 4-1 / otros."""
    t = place_text.strip().lower()
    m_ord = re.match(r"^(\d+)(?:st|nd|rd|th)$", t)
    if m_ord:
        rank = int(m_ord.group(1))
        if rank <= 8:
            return (0, rank)
        if rank <= 16:
            return (1, rank)
        return (2, rank)
    m_rec = re.match(r"^(\d+)\s*-\s*(\d+)$", t)
    if m_rec:
        wins, losses = int(m_rec.group(1)), int(m_rec.group(2))
        if losses == 0 and wins >= 5:
            return (1, 20 - wins)
        return (2, 20 - wins + losses)
    return (3, 99)


def parse_archetype_candidates(arch_html: str, exclude_id: str | None) -> list[dict[str, Any]]:
    """Extrae los mazos recientes del arquetipo ordenados por resultado y diversidad de jugador."""
    candidates: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    if exclude_id:
        seen_ids.add(exclude_id)

    row_pattern = re.compile(
        r"<tr[^>]*>\s*<td class=['\"]column-place['\"][^>]*>(.*?)</td>\s*"
        r"<td class=['\"]column-deck['\"][^>]*>(.*?)</td>\s*"
        r"<td class=['\"]column-player['\"][^>]*>(.*?)</td>",
        re.S,
    )

    for m in row_pattern.finditer(arch_html):
        place_raw = re.sub(r"<[^>]+>", "", html.unescape(m.group(1))).strip()
        deck_cell = m.group(2)
        player_raw = re.sub(r"<[^>]+>", "", html.unescape(m.group(3))).strip()

        m_id = re.search(r'/deck/(\d+)(?:#[^"]*)?', deck_cell)
        if not m_id:
            continue
        deck_id = m_id.group(1)
        if deck_id in seen_ids:
            continue
        seen_ids.add(deck_id)

        candidates.append({
            "deckId": deck_id,
            "place": place_raw,
            "player": player_raw,
            "score": place_score(place_raw),
        })

    # Si no hubo tabla estructurada, fallback por enlaces /deck/<id>
    if not candidates:
        for deck_id in dict.fromkeys(re.findall(r'href="/deck/(\d+)(?:#[^"]*)?"', arch_html)):
            if deck_id in seen_ids:
                continue
            seen_ids.add(deck_id)
            candidates.append({
                "deckId": deck_id,
                "place": "",
                "player": "",
                "score": (3, 99),
            })

    candidates.sort(key=lambda c: c["score"])
    return candidates


def deck_signature(main: list[dict[str, Any]], side: list[dict[str, Any]]) -> str:
    m_sig = sorted((normalize_key(c["name"]), c["quantity"]) for c in main)
    s_sig = sorted((normalize_key(c["name"]), c["quantity"]) for c in side)
    return json.dumps([m_sig, s_sig])


def primary_signature(dl: dict[str, Any]) -> str:
    main: list[dict[str, Any]] = []
    for k in ("creatures", "planeswalkers", "instants", "sorceries", "artifacts", "enchantments", "lands"):
        main.extend(dl.get(k, []))
    return deck_signature(main, dl.get("sideboard", []))


def build_classified_decklist(
    deck_id: str,
    event: str,
    main: list[dict[str, Any]],
    side: list[dict[str, Any]],
    card_info: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    groups: dict[str, list[dict[str, Any]]] = {
        "creatures": [],
        "planeswalkers": [],
        "instants": [],
        "sorceries": [],
        "artifacts": [],
        "enchantments": [],
        "lands": [],
    }
    for card in main:
        key = normalize_key(card["name"])
        info = card_info.get(key)
        type_line = info.get("typeLine", "") if info else ""
        bucket = classify_magic_card(type_line)
        groups[bucket].append({"name": card["name"], "quantity": card["quantity"]})

    return {
        "source": "MTGGoldfish",
        "sourceUrl": f"https://www.mtggoldfish.com/deck/{deck_id}#paper",
        "event": event,
        **groups,
        "sideboard": [{"name": c["name"], "quantity": c["quantity"]} for c in side],
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Sincroniza variantes de mazos de Magic desde MTGGoldfish.")
    parser.add_argument("--slug", help="Sincronizar solo un slug concreto (ej. mono-red-madness)")
    parser.add_argument("--per-deck", type=int, default=4, help="Máximo de versiones alternativas por mazo (default: 4)")
    args = parser.parse_args()

    decklists: dict[str, dict[str, Any]] = json.loads(DECKLISTS_IN.read_text(encoding="utf-8"))
    images_map: dict[str, dict[str, Any]] = (
        json.loads(IMAGES_OUT.read_text(encoding="utf-8")) if IMAGES_OUT.exists() else {}
    )
    existing_variants: dict[str, list[dict[str, Any]]] = (
        json.loads(VARIANTS_OUT.read_text(encoding="utf-8")) if VARIANTS_OUT.exists() else {}
    )

    slugs = [args.slug] if args.slug else list(decklists.keys())
    archetype_html_cache: dict[str, str] = {}
    raw_variants_by_slug: dict[str, list[dict[str, Any]]] = {}
    all_needed_cards: set[str] = set()

    print(f"[variants] Procesando {len(slugs)} mazos de Magic (máx {args.per_deck} variantes c/u)...")

    for idx, slug in enumerate(slugs, start=1):
        dl = decklists.get(slug)
        if not dl:
            print(f"  [{idx}/{len(slugs)}] {slug}: no encontrado en magic-decklists.json")
            continue

        source_url = dl.get("sourceUrl", "")
        primary_id = extract_deck_id(source_url)
        arch_path: str | None = None

        m_arch = re.search(r"(/archetype/[^#?]+)", source_url)
        if m_arch:
            arch_path = m_arch.group(1)
        elif primary_id:
            try:
                deck_html = fetch_text(f"https://www.mtggoldfish.com/deck/{primary_id}")
                time.sleep(0.15)
                arch_path = extract_archetype_path(deck_html)
            except Exception as exc:
                print(f"  [{idx}/{len(slugs)}] {slug}: error al leer deck primario {primary_id}: {exc}")
                continue

        if not arch_path:
            print(f"  [{idx}/{len(slugs)}] {slug}: sin enlace de arquetipo ({source_url})")
            continue

        if arch_path not in archetype_html_cache:
            try:
                archetype_html_cache[arch_path] = fetch_text(f"https://www.mtggoldfish.com{arch_path}")
                time.sleep(0.18)
            except Exception as exc:
                print(f"  [{idx}/{len(slugs)}] {slug}: error al leer arquetipo {arch_path}: {exc}")
                continue

        candidates = parse_archetype_candidates(archetype_html_cache[arch_path], exclude_id=primary_id)
        seen_sigs = {primary_signature(dl)}
        seen_players: set[str] = set()
        picked: list[dict[str, Any]] = []

        for cand in candidates:
            if len(picked) >= args.per_deck:
                break
            player_norm = cand["player"].strip().lower()
            if player_norm and player_norm in seen_players and len(candidates) > args.per_deck + 2:
                continue

            cid = cand["deckId"]
            try:
                raw_txt = fetch_text(f"https://www.mtggoldfish.com/deck/download/{cid}")
                main_cards, side_cards = parse_mtgo_decklist(raw_txt)
                main_total = sum(c["quantity"] for c in main_cards)
                if main_total < 60:
                    continue
                sig = deck_signature(main_cards, side_cards)
                if sig in seen_sigs:
                    continue

                cand_html = fetch_text(f"https://www.mtggoldfish.com/deck/{cid}")
                event_str = parse_deck_event(cand_html)
                if not event_str:
                    parts = [p for p in ("MTGGoldfish Event", cand["place"], cand["player"]) if p]
                    event_str = " · ".join(parts)

                seen_sigs.add(sig)
                if player_norm:
                    seen_players.add(player_norm)

                picked.append({
                    "deckId": cid,
                    "event": event_str,
                    "main": main_cards,
                    "side": side_cards,
                })
                for c in main_cards + side_cards:
                    all_needed_cards.add(c["name"])
                time.sleep(0.18)
            except Exception:
                continue

        raw_variants_by_slug[slug] = picked
        print(f"  [{idx}/{len(slugs)}] {slug}: {len(picked)} versiones alternativas")

    # Resolver metadatos/imágenes en Scryfall para todas las cartas (necesitamos typeLine)
    print(f"[variants] Consultando Scryfall para {len(all_needed_cards)} cartas únicas...")
    scryfall_info = fetch_scryfall_batch(sorted(all_needed_cards)) if all_needed_cards else {}

    # Actualizar magic-card-images.json con cualquier carta nueva
    added_images = 0
    for key, info in scryfall_info.items():
        if key not in images_map and info.get("url"):
            images_map[key] = {
                "name": info["name"],
                "url": info["url"],
                "typeLine": info.get("typeLine", ""),
                "manaCost": info.get("manaCost", ""),
            }
            added_images += 1
        elif key in images_map and "typeLine" not in images_map[key]:
            images_map[key]["typeLine"] = info.get("typeLine", "")
            images_map[key]["manaCost"] = info.get("manaCost", "")
            added_images += 1

    if added_images > 0:
        IMAGES_OUT.write_text(json.dumps(images_map, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"[variants] Añadidas {added_images} imágenes nuevas a magic-card-images.json")

    for slug, picked in raw_variants_by_slug.items():
        if picked:
            existing_variants[slug] = [
                build_classified_decklist(p["deckId"], p["event"], p["main"], p["side"], scryfall_info)
                for p in picked
            ]

    VARIANTS_OUT.write_text(json.dumps(existing_variants, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    total_variants = sum(len(v) for v in existing_variants.values())
    print(f"[variants] Guardado {VARIANTS_OUT.name}: {len(existing_variants)} mazos, {total_variants} variantes.")


if __name__ == "__main__":
    main()
