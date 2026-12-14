#!/usr/bin/env python3
"""
Sincronizador de listas de cartas (60 Main + 15 Sideboard), guías de Pioneer
(matchups IN/OUT, consejos, maybeboard) e imágenes Scryfall para Magic: The Gathering.

Uso:
  python3 scripts/sync_magic_decklists.py             # Sincroniza Pauper + Modern + Pioneer
  python3 scripts/sync_magic_decklists.py --pioneer   # Solo Pioneer (rápido, top 12 metagame)
  python3 scripts/sync_magic_decklists.py --pioneer --limit 15

Genera:
  - src/app/core/data/magic-decklists.json
  - src/app/core/data/magic-card-images.json
  - src/app/core/data/magic-pioneer-decks.json
  - src/app/core/data/content-en/pioneer.en.json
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

ROOT_DIR = Path(__file__).resolve().parent.parent
DECKLISTS_OUT = ROOT_DIR / "src" / "app" / "core" / "data" / "magic-decklists.json"
IMAGES_OUT = ROOT_DIR / "src" / "app" / "core" / "data" / "magic-card-images.json"
PIONEER_DECKS_OUT = ROOT_DIR / "src" / "app" / "core" / "data" / "magic-pioneer-decks.json"
PIONEER_EN_OUT = ROOT_DIR / "src" / "app" / "core" / "data" / "content-en" / "pioneer.en.json"
STANDARD_DECKS_OUT = ROOT_DIR / "src" / "app" / "core" / "data" / "magic-standard-decks.json"
STANDARD_EN_OUT = ROOT_DIR / "src" / "app" / "core" / "data" / "content-en" / "standard.en.json"

SSL_CTX = ssl.create_default_context(
    cafile="/etc/ssl/cert.pem" if Path("/etc/ssl/cert.pem").exists() else None
)
HEADERS = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"}
SCRYFALL_HEADERS = {
    "User-Agent": "FaseDePensar/1.0",
    "Accept": "application/json",
    "Content-Type": "application/json",
}

MAGIC_DECK_SPECS: dict[str, dict[str, Any]] = {
    # Pauper
    "mono-red-madness": {"format": "pauper", "deckId": "7741866", "keywords": ["red madness", "madness burn", "burn"]},
    "blue-terror": {"format": "pauper", "keywords": ["mono-blue terror", "mono blue terror", "blue terror"]},
    "flicker-tron": {"format": "pauper", "keywords": ["ephemerate tron", "flicker tron", "tron"]},
    "monster-tron": {"format": "pauper", "keywords": ["monster tron", "tron"]},
    "elves": {"format": "pauper", "keywords": ["elves"]},
    "grixis-affinity": {"format": "pauper", "keywords": ["grixis affinity", "affinity"]},
    "bogles": {"format": "pauper", "keywords": ["bogles"]},
    "dimir-faeries": {"format": "pauper", "keywords": ["dimir faeries"]},
    "spy-combo": {"format": "pauper", "keywords": ["spy", "one land spy", "walls spy", "balustrade spy"]},
    "jund-wildfire": {"format": "pauper", "keywords": ["jund wildfire", "jund gardens", "wildfire"]},
    "white-aggro": {"format": "pauper", "keywords": ["white weenie", "mono-white", "white", "caw-gates", "caw gates", "heroic"]},
    "mono-red-rally": {"format": "pauper", "keywords": ["kuldotha", "mono-red rally", "red synth", "mono-red synth", "mono-red aggro", "rally"]},
    "esper-affinity": {"format": "pauper", "keywords": ["esper affinity", "azorius affinity", "affinity"]},
    "golgari-gardens": {"format": "pauper", "keywords": ["gardens", "golgari gardens", "bg gardens"]},
    "mono-blue-faeries": {"format": "pauper", "keywords": ["mono-blue faeries", "mono blue faeries", "blue faeries"]},
    "grixis-control": {"format": "pauper", "keywords": ["grixis control", "grixis affinity"]},
    "rakdos-madness": {"format": "pauper", "keywords": ["rakdos madness", "madness burn", "rakdos burn"]},
    "ruby-storm": {"format": "pauper", "keywords": ["ruby storm", "high tide", "cycle storm", "storm"]},
    "gruul-ponza": {"format": "pauper", "keywords": ["gruul ramp", "gruul ponza", "ponza", "gruul monsters"]},
    "familiars": {"format": "pauper", "keywords": ["familiars", "azorius familiars"]},
    "jeskai-ephemerate": {"format": "pauper", "keywords": ["jeskai ephemerate"]},
    "dimir-terror": {"format": "pauper", "keywords": ["dimir terror"]},
    "boros-synthesizer": {"format": "pauper", "keywords": ["boros synthesizer", "mardu synthesizer", "synthesizer"]},
    "turbo-fog": {"format": "pauper", "keywords": ["turbo fog", "fog"]},
    "walls-combo": {"format": "pauper", "keywords": ["walls combo", "walls"]},
    # Modern
    "modern-eldrazi": {"format": "modern", "keywords": ["eldrazi", "eldrazi aggro", "eldrazi ramp", "gruul eldrazi"]},
    "modern-izzet-prowess": {"format": "modern", "keywords": ["izzet prowess", "prowess"]},
    "modern-eldrazi-ramp": {"format": "modern", "keywords": ["eldrazi ramp", "rg eldrazi", "gruul eldrazi"]},
    "modern-esper-blink": {"format": "modern", "keywords": ["esper blink", "orzhov blink", "blink"]},
    "modern-affinity": {"format": "modern", "keywords": ["affinity", "izzet affinity"]},
    "modern-domain-zoo": {"format": "modern", "keywords": ["domain zoo", "zoo"]},
    "modern-boros-energy": {"format": "modern", "keywords": ["boros energy", "energy"]},
    "modern-goryos-vengeance": {"format": "modern", "keywords": ["goryo", "esper goryo"]},
    "modern-jeskai-energy": {"format": "modern", "keywords": ["jeskai energy", "jeskai control", "jeskai blink"]},
    "modern-ruby-storm": {"format": "modern", "keywords": ["ruby storm", "storm"]},
    "modern-broodscale-combo": {"format": "modern", "keywords": ["broodscale", "eldrazi", "golgari yawgmoth"]},
    "modern-azorius-control": {"format": "modern", "keywords": ["azorius control", "jeskai control", "uw control"]},
    "modern-amulet-titan": {"format": "modern", "keywords": ["amulet titan"]},
    "modern-tron": {"format": "modern", "keywords": ["eldrazi tron", "tron", "mono-green tron"]},
    "modern-rakdos-midrange": {"format": "modern", "keywords": ["rakdos", "hollow one", "dimir frog", "orzhov"]},
}

# Clasificación táctica de cartas habituales de sideboard en Pioneer
SIDEBOARD_HATE_KEYWORDS: list[tuple[str, list[str], str, str]] = [
    (
        "graveyard",
        ["unlicensed hearse", "leyline of the void", "rest in peace", "soul-guide lantern", "ghost vacuum", "go blank", "cling to dust", "scavenging ooze", "grafdigger", "containment priest", "weathered runestone", "ashio"],
        "Corta el cementerio rival y neutraliza Greasefang, Sacrifice o recursión clave.",
        "Shuts down the opponent's graveyard against Greasefang, Sacrifice, and recursion engines.",
    ),
    (
        "counter",
        ["mystical dispute", "dovins veto", "negate", "disdainful stroke", "test of talents", "spell pierce", "aether gust", "narset", "change the equation", "ceremonious rejection", "flashfreeze"],
        "Interacción eficiente en la pila para frenar hechizos clave, combo o control.",
        "Efficient stack interaction to stop key spells, combo turns, or control finishers.",
    ),
    (
        "discard",
        ["thoughtseize", "duress", "dreams of steel", "go blank", "pilfer", "intimidate", "legion's end"],
        "Desarma la mano rival antes de que resuelva sus piezas de combo o motores de ventaja.",
        "Strips key combo pieces or card-advantage engines from the opponent's hand.",
    ),
    (
        "sweeper",
        ["temporary lockdown", "supreme verdict", "sunfall", "extinction event", "path of peril", "brotherhood", "anger of the gods", "pyroclasm", "cinderclasm", "meathook", "languish", "ritual of soot", "settle the wreckage", "farewell", "split up", "witch's vengeance"],
        "Limpia tableros anchos contra barajas agresivas y recupera el tempo en un solo turno.",
        "Sweeps wide boards against aggro decks and swings tempo back in one turn.",
    ),
    (
        "removal",
        ["fatal push", "cut down", "go for the throat", "sheoldred's edict", "eliminate", "abrade", "fry", "rending volley", "litjara", "march of otherworldly", "get lost", "portable hole", "knockout blow", "torch the tower", "fiery impulse", "roast", "reprobation", "seal away", "stasis snare", "heartless act", "power word kill", "withering torment"],
        "Eliminación barata y eficiente para responder a amenazas tempranas o criaturas clave.",
        "Cheap, efficient removal to answer early threats and must-kill creatures.",
    ),
    (
        "artifact_enchant",
        ["pick your poison", "boseiju", "knight of autumn", "wear", "tear", "abrade", "kolaghan", "dromoka", "cindervines", "back to nature", "destroy evil", "fraying line", "haywire mite", "reclamation sage", "force of vigor", "tear asunder", "pest control", "brotherhood"],
        "Responde a artefactos, encantamientos o vehículos críticos del oponente.",
        "Answers critical opposing artifacts, enchantments, or Vehicles.",
    ),
    (
        "combo_hate",
        ["damping sphere", "alpine moon", "deafening silence", "high noon", "archon of emeria", "drannith magistrate", "pithing needle", "dampening", "unmoored ego", "necromentia", "the stone brain", "kutzil", "grand abolisher", "voice of victory", "damping"],
        "Bloquea la línea de combo o las tierras clave del rival (Scapeshift, Creativity, Lessons).",
        "Locks down the opponent's combo line or key lands (Scapeshift, Creativity, Lessons).",
    ),
    (
        "grind",
        ["sheoldred", "chandra", "liliana", "kaito", "wandering emperor", "teferi", "shark typhoon", "reckoner bankbuster", "mazemind tome", "unholy annex", "invoke despair", "kiora", "nissa", "vivien", "elspeth", "kalitas", "graveyard trespasser", "glissa", "ob nixilis", "hullbreaker"],
        "Aporta ventaja de cartas y presión sostenida para ganar partidas largas de desgaste.",
        "Provides sustained card advantage and pressure to win long grindy games.",
    ),
]


def normalize_key(name: str) -> str:
    nfkd = unicodedata.normalize("NFD", name)
    ascii_only = "".join(ch for ch in nfkd if unicodedata.category(ch) != "Mn")
    return re.sub(r"[^a-z0-9]", "", ascii_only.lower())


def slugify(text: str) -> str:
    nfkd = unicodedata.normalize("NFD", text)
    ascii_only = "".join(ch for ch in nfkd if unicodedata.category(ch) != "Mn")
    s = re.sub(r"[^a-z0-9]+", "-", ascii_only.lower()).strip("-")
    return s


def fetch_text(url: str, timeout: int = 20) -> str:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, context=SSL_CTX, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="replace")


def fetch_metagame_archetypes(fmt: str) -> list[tuple[str, str]]:
    url = f"https://www.mtggoldfish.com/metagame/{fmt}/full#paper"
    html_text = fetch_text(url)
    found: list[tuple[str, str]] = []
    seen: set[str] = set()
    for match in re.finditer(r'href="(/archetype/[^"#]+)(?:#[^"]*)?"[^>]*>([^<]+)</a>', html_text):
        path, name = match.group(1), html.unescape(match.group(2)).strip()
        if not name or path in seen:
            continue
        seen.add(path)
        found.append((name, f"https://www.mtggoldfish.com{path}"))
    return found


def fetch_format_metagame_tiles(fmt: str, limit: int = 12) -> list[dict[str, Any]]:
    """Extrae los top arquetipos de un formato (pioneer/standard) con su % real de metagame."""
    url = f"https://www.mtggoldfish.com/metagame/{fmt}/full#paper"
    html_text = fetch_text(url)
    tiles = re.split(r"<div class=['\"]archetype-tile['\"]", html_text)[1:]
    results: list[dict[str, Any]] = []
    seen_slugs: set[str] = set()
    link_re = re.compile(rf'href="(/archetype/{fmt}-[^"#]+)(?:#[^"]*)?"[^>]*>([^<]+)</a>')

    for tile in tiles:
        if len(results) >= limit:
            break
        m_link = link_re.search(tile)
        if not m_link:
            continue
        path = m_link.group(1)
        name = html.unescape(m_link.group(2)).strip()
        if not name:
            continue

        slug = f"{fmt}-{slugify(name)}"
        if slug in seen_slugs:
            continue
        seen_slugs.add(slug)

        m_pct = re.search(r"(\d+(?:\.\d+)?)%", tile)
        meta_pct = f"{m_pct.group(1)}%" if m_pct else "2.0%"
        m_cnt = re.search(r"\((\d+)\)", tile)
        meta_count = int(m_cnt.group(1)) if m_cnt else 25

        results.append({
            "slug": slug,
            "name": name,
            "archetypeUrl": f"https://www.mtggoldfish.com{path}",
            "metaPercentage": meta_pct,
            "metaCount": meta_count,
        })

    return results


def find_archetype_url(archetypes: list[tuple[str, str]], keywords: list[str]) -> tuple[str, str] | None:
    for kw in keywords:
        kw_low = kw.lower()
        for name, url in archetypes:
            if kw_low == name.lower():
                return name, url
    for kw in keywords:
        kw_low = kw.lower()
        for name, url in archetypes:
            if kw_low in name.lower():
                return name, url
    return None


def extract_deck_id_from_archetype(archetype_url: str) -> str | None:
    html_text = fetch_text(archetype_url)
    m = re.search(r"/deck/download/(\d+)", html_text)
    if m:
        return m.group(1)
    m2 = re.search(r"/deck/(\d+)", html_text)
    return m2.group(1) if m2 else None


def parse_deck_event(page: str) -> str | None:
    """Torneo, puesto, récord, jugador y fecha de la página de un mazo, si los publica."""
    m = re.search(r'Event:\s*<a href="/tournament/\d+">([^<]+)</a>([^<]*)<', page)
    if not m:
        return None

    name = html.unescape(m.group(1)).strip()
    date = ""
    dated = re.match(r"^(.*?)\s+(\d{4}-\d{2}-\d{2})$", name)
    if dated:
        name, date = dated.group(1), dated.group(2)

    place = re.search(r"(\d+)(?:st|nd|rd|th)", m.group(2))
    record = re.search(r"\b\d+-\d+(?:-\d+)?\b", m.group(2))
    rank = f"#{place.group(1)}" if place else ""
    if record:
        rank = f"{rank} ({record.group(0)})" if rank else record.group(0)

    author = re.search(r"<span class=['\"]author['\"]>by ([^<]+)</span>", page)
    player = html.unescape(author.group(1)).strip() if author else ""

    return " · ".join(part for part in (name, rank, player, date) if part)


def fetch_deck_event(deck_id: str) -> str | None:
    try:
        event = parse_deck_event(fetch_text(f"https://www.mtggoldfish.com/deck/{deck_id}"))
    except Exception as exc:
        print(f"  [WARN] Sin datos de torneo para el mazo {deck_id}: {exc}")
        return None
    time.sleep(0.25)
    return event


def parse_mtgo_decklist(raw_text: str) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    main: list[dict[str, Any]] = []
    side: list[dict[str, Any]] = []
    in_sideboard = False

    for raw_line in raw_text.splitlines():
        line = raw_line.strip()
        if not line:
            if main:
                in_sideboard = True
            continue
        if line.lower().startswith("sideboard"):
            in_sideboard = True
            continue
        m = re.match(r"^(\d+)\s+(.+)$", line)
        if not m:
            continue
        qty = int(m.group(1))
        name = m.group(2).strip()
        target = side if in_sideboard else main
        target.append({"name": name, "quantity": qty})

    return main, side


def fetch_scryfall_batch(names: list[str]) -> dict[str, dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    unique_names = sorted(set(names))

    for i in range(0, len(unique_names), 75):
        batch = unique_names[i : i + 75]
        identifiers = [{"name": re.split(r"\s*/+\s*", n)[0]} for n in batch]
        payload = json.dumps({"identifiers": identifiers}).encode("utf-8")
        req = urllib.request.Request(
            "https://api.scryfall.com/cards/collection",
            data=payload,
            headers=SCRYFALL_HEADERS,
        )
        with urllib.request.urlopen(req, context=SSL_CTX, timeout=25) as resp:
            data = json.loads(resp.read().decode("utf-8"))

        for card in data.get("data", []):
            full_name = str(card.get("name", ""))
            type_line = str(card.get("type_line", ""))
            mana_cost = str(card.get("mana_cost", ""))
            colors = list(card.get("colors") or [])
            image_url = ""
            art_crop = ""
            if isinstance(card.get("image_uris"), dict):
                image_url = card["image_uris"].get("normal") or card["image_uris"].get("large") or ""
                art_crop = card["image_uris"].get("art_crop") or image_url
            elif isinstance(card.get("card_faces"), list) and card["card_faces"]:
                face0 = card["card_faces"][0]
                if isinstance(face0.get("image_uris"), dict):
                    image_url = face0["image_uris"].get("normal") or ""
                    art_crop = face0["image_uris"].get("art_crop") or image_url
                if not mana_cost:
                    mana_cost = str(face0.get("mana_cost", ""))
                if not colors:
                    colors = list(face0.get("colors") or [])

            info = {
                "name": full_name,
                "url": image_url,
                "artCrop": art_crop,
                "typeLine": type_line,
                "manaCost": mana_cost,
                "colors": colors,
            }
            result[normalize_key(full_name)] = info
            if " // " in full_name:
                front = full_name.split(" // ")[0]
                result[normalize_key(front)] = info
                result[normalize_key(full_name.replace(" // ", "/"))] = info

        time.sleep(0.12)

    return result


def classify_magic_card(type_line: str) -> str:
    tl = type_line.lower()
    if "land" in tl and "creature" not in tl:
        return "lands"
    if "creature" in tl:
        return "creatures"
    if "planeswalker" in tl:
        return "planeswalkers"
    if "instant" in tl:
        return "instants"
    if "sorcery" in tl:
        return "sorceries"
    if "artifact" in tl:
        return "artifacts"
    if "enchantment" in tl:
        return "enchantments"
    return "instants"


def infer_archetype_type(name: str, groups: dict[str, list[dict[str, Any]]]) -> str:
    low = name.lower()
    if any(k in low for k in ["control", "uw ", "azorius control"]):
        return "Control"
    if any(k in low for k in ["scapeshift", "ramp", "devotion", "niv"]):
        return "Ramp"
    if any(k in low for k in ["greasefang", "creativity", "combo", "lotus", "phoenix", "lessons", "quintorius", "amalia"]):
        return "Combo"
    if any(k in low for k in ["prowess", "humans", "aggro", "burn", "heroic", "spirits", "convoke", "mice", "red"]):
        return "Aggro"
    if any(k in low for k in ["midrange", "sacrifice", "demons", "vampires", "rock"]):
        return "Midrange"
    creatures_n = sum(c["quantity"] for c in groups["creatures"])
    return "Aggro" if creatures_n >= 22 else "Midrange"


def infer_deck_colors(main: list[dict[str, Any]], sf_map: dict[str, dict[str, Any]]) -> list[str]:
    counts: dict[str, int] = {"W": 0, "U": 0, "B": 0, "R": 0, "G": 0}
    for c in main:
        sf = sf_map.get(normalize_key(c["name"]))
        if not sf:
            continue
        for col in sf.get("colors", []):
            if col in counts:
                counts[col] += c["quantity"]
    ordered = [col for col in ["W", "U", "B", "R", "G"] if counts[col] >= 4]
    return ordered if ordered else [col for col in ["W", "U", "B", "R", "G"] if counts[col] > 0] or ["C"]


def classify_sideboard_role(card_name: str, type_line: str) -> tuple[str, str, str]:
    low = card_name.lower()
    for role, keywords, reason_es, reason_en in SIDEBOARD_HATE_KEYWORDS:
        if any(kw in low for kw in keywords):
            return role, reason_es, reason_en
    tl = type_line.lower()
    if "instant" in tl or "sorcery" in tl:
        return (
            "removal",
            "Interacción flexible del banquillo para ajustar las respuestas al plan rival.",
            "Flexible sideboard interaction tailored to the opponent's gameplan.",
        )
    if "planeswalker" in tl or "enchantment" in tl:
        return (
            "grind",
            "Amenaza difícil de responder que genera ventaja en partidas de desgaste.",
            "Hard-to-answer threat that generates card advantage in grindy post-board games.",
        )
    return (
        "grind",
        "Pieza de banquillo orientada a mejorar la consistencia y el plan post-sideboard.",
        "Sideboard tool that improves post-board consistency and matchup resilience.",
    )


def desired_roles_vs_opponent(opp_name: str, opp_type: str) -> list[str]:
    low = opp_name.lower()
    roles: list[str] = []
    if any(k in low for k in ["greasefang", "sacrifice", "phoenix", "lessons"]):
        roles.append("graveyard")
    if any(k in low for k in ["scapeshift", "creativity", "lessons", "greasefang", "lotus"]):
        roles.append("combo_hate")
    if opp_type == "Aggro":
        roles.extend(["sweeper", "removal", "artifact_enchant"])
    elif opp_type == "Control":
        roles.extend(["discard", "counter", "grind"])
    elif opp_type == "Combo":
        roles.extend(["discard", "counter", "graveyard", "combo_hate", "artifact_enchant"])
    elif opp_type == "Ramp":
        roles.extend(["counter", "discard", "combo_hate", "removal"])
    else:  # Midrange
        roles.extend(["grind", "removal", "graveyard", "artifact_enchant"])
    return roles


def build_pioneer_matchups(
    deck_info: dict[str, Any],
    all_pioneer: list[dict[str, Any]],
    sf_map: dict[str, dict[str, Any]],
    en_map: dict[str, str],
) -> list[dict[str, Any]]:
    def reg(es: str, en: str) -> str:
        en_map[es] = en
        return es

    my_slug = deck_info["slug"]
    my_type = deck_info["archetypeType"]
    my_side = deck_info["rawSideboard"]
    my_nonlands = [
        c for c in deck_info["rawMain"]
        if classify_magic_card((sf_map.get(normalize_key(c["name"])) or {}).get("typeLine", "")) != "lands"
    ]

    # Pre-clasificar cartas del sideboard propio
    side_classified = []
    for c in my_side:
        tl = (sf_map.get(normalize_key(c["name"])) or {}).get("typeLine", "")
        role, r_es, r_en = classify_sideboard_role(c["name"], tl)
        side_classified.append({**c, "role": role, "reasonEs": r_es, "reasonEn": r_en})

    matchups: list[dict[str, Any]] = []
    opponents = [d for d in all_pioneer if d["slug"] != my_slug][:9]

    for opp in opponents:
        opp_name = opp["name"]
        opp_type = opp["archetypeType"]
        wanted = desired_roles_vs_opponent(opp_name, opp_type)

        # Seleccionar hasta 6 cartas IN relevantes del sideboard real
        in_cards: list[dict[str, Any]] = []
        total_in = 0
        for role_pref in wanted:
            for sc in side_classified:
                if sc["role"] != role_pref:
                    continue
                if any(x["cardName"] == sc["name"] for x in in_cards):
                    continue
                qty = min(sc["quantity"], max(1, 6 - total_in))
                if qty <= 0:
                    continue
                in_cards.append({
                    "cardName": sc["name"],
                    "quantity": qty,
                    "role": "in",
                    "reason": reg(sc["reasonEs"], sc["reasonEn"]),
                })
                total_in += qty
                if total_in >= 6:
                    break
            if total_in >= 6:
                break

        # Garantizar al menos 2-4 cambios de banquillo si existen cartas en el sideboard
        if total_in < 2:
            for sc in side_classified:
                if any(x["cardName"] == sc["name"] for x in in_cards):
                    continue
                qty = min(sc["quantity"], 3 - total_in)
                if qty <= 0:
                    continue
                in_cards.append({
                    "cardName": sc["name"],
                    "quantity": qty,
                    "role": "in",
                    "reason": reg(sc["reasonEs"], sc["reasonEn"]),
                })
                total_in += qty
                if total_in >= 3:
                    break

        # Seleccionar exactamente el mismo número de cartas OUT del maindeck real (no tierras)
        # REGLA ESTRICTA: jamás sacar una carta que ya está entrando desde el banquillo (IN ∩ OUT = ∅)
        in_keys = {normalize_key(c["cardName"]) for c in in_cards}
        cut_candidates = [
            c for c in my_nonlands
            if normalize_key(c["name"]) not in in_keys
        ]

        out_cards: list[dict[str, Any]] = []
        remaining_out = total_in
        # Prioridad de cortes según el tipo de rival
        def cut_priority(card: dict[str, Any]) -> tuple[int, int]:
            tl = (sf_map.get(normalize_key(card["name"])) or {}).get("typeLine", "")
            role = classify_sideboard_role(card["name"], tl)[0]
            if opp_type == "Control" and role in {"removal", "sweeper"}:
                return (0, card["quantity"])
            if opp_type == "Aggro" and role in {"discard", "grind", "counter"}:
                return (0, card["quantity"])
            if opp_type == "Combo" and role in {"removal", "sweeper", "grind"}:
                return (0, card["quantity"])
            if opp_type == "Ramp" and role in {"removal", "sweeper"}:
                return (0, card["quantity"])
            return (1, card["quantity"])

        sorted_cuts = sorted(cut_candidates, key=cut_priority)
        for mc in sorted_cuts:
            if remaining_out <= 0:
                break
            cut_qty = min(mc["quantity"], remaining_out, 3)
            if cut_qty <= 0:
                continue
            if opp_type == "Control":
                out_es = f"Menos efectivo contra el plan reactivo de {opp_name}; reducimos cartas muertas."
                out_en = f"Less effective against {opp_name}'s reactive gameplan; trimming dead draws."
            elif opp_type == "Aggro":
                out_es = f"Demasiado lento frente a la presión inicial de {opp_name}."
                out_en = f"Too slow against {opp_name}'s early board pressure."
            elif opp_type == "Combo":
                out_es = f"Recortamos cartas de menor impacto para dar entrada a disrupción contra {opp_name}."
                out_en = f"Trimming lower-impact slots to bring in disruption against {opp_name}."
            else:
                out_es = f"Ajuste de curva y flexibilidad para las partidas post-banquillo contra {opp_name}."
                out_en = f"Curve and flexibility trim for post-board games against {opp_name}."

            out_cards.append({
                "cardName": mc["name"],
                "quantity": cut_qty,
                "role": "out",
                "reason": reg(out_es, out_en),
            })
            remaining_out -= cut_qty

        # Si faltaron cortes válidos para igualar total_in, ajustamos in_cards para mantener IN == OUT
        while remaining_out > 0 and in_cards:
            last = in_cards[-1]
            if last["quantity"] <= remaining_out:
                remaining_out -= last["quantity"]
                in_cards.pop()
            else:
                last["quantity"] -= remaining_out
                remaining_out = 0

        # Validación de integridad: jamás puede coincidir una carta en IN y OUT
        out_keys = {normalize_key(c["cardName"]) for c in out_cards}
        assert in_keys.isdisjoint(out_keys), f"IN/OUT overlap in {my_slug} vs {opp_name}"

        # Dificultad táctica realista según triángulo de arquetipos
        diff = "even"
        if (my_type == "Aggro" and opp_type in {"Combo", "Ramp"}) or (my_type == "Control" and opp_type in {"Midrange", "Ramp"}) or (my_type == "Combo" and opp_type == "Midrange"):
            diff = "favorable"
        elif (my_type == "Aggro" and opp_type == "Midrange") or (my_type == "Control" and opp_type == "Aggro") or (my_type == "Ramp" and opp_type == "Aggro"):
            diff = "unfavorable"

        tip1_es = f"Prioriza manos iniciales con interacción o curva rápida adecuada al plan {opp_type} de {opp_name}."
        tip1_en = f"Prioritize opening hands with early interaction or curve tailored to {opp_name}'s {opp_type} plan."
        tip2_es = (
            f"Tras banquillear, las cartas clave a buscar son {', '.join(c['cardName'] for c in in_cards[:3])}."
            if in_cards
            else f"Mantén la consistencia del plan principal sin sobre-banquillear contra {opp_name}."
        )
        tip2_en = (
            f"Post-board, prioritize finding {', '.join(c['cardName'] for c in in_cards[:3])}."
            if in_cards
            else f"Preserve your maindeck consistency and avoid over-sideboarding against {opp_name}."
        )
        tip3_es = f"Controla el ritmo de los turnos 2 a 4 para impedir que {opp_name} estabilice su motor principal."
        tip3_en = f"Control the pace of turns 2–4 to stop {opp_name} from establishing its core engine."

        matchups.append({
            "vsDeckName": opp_name,
            "difficulty": diff,
            "role": opp_type,
            "inCards": in_cards,
            "outCards": out_cards,
            "gameplayTips": [
                reg(tip1_es, tip1_en),
                reg(tip2_es, tip2_en),
                reg(tip3_es, tip3_en),
            ],
        })

    return matchups


def sync_format_guides(
    fmt: str,
    decks_out: Path,
    en_out: Path,
    limit: int,
    existing_decks: dict[str, Any],
    existing_images: dict[str, Any],
) -> None:
    fmt_label = fmt.capitalize()
    print(f"Descargando top {limit} arquetipos de {fmt_label} desde MTGGoldfish...")
    tiles = fetch_format_metagame_tiles(fmt, limit=limit)
    print(f"  Encontrados: {len(tiles)} arquetipos de {fmt_label}")

    raw_items: list[dict[str, Any]] = []
    all_names: list[str] = []

    for tile in tiles:
        try:
            deck_id = extract_deck_id_from_archetype(tile["archetypeUrl"])
            time.sleep(0.25)
            if not deck_id:
                print(f"  [WARN] Sin deck_id para {tile['slug']}")
                continue
            txt = fetch_text(f"https://www.mtggoldfish.com/deck/download/{deck_id}")
            time.sleep(0.2)
            main, side = parse_mtgo_decklist(txt)
            if not main:
                continue
            raw_items.append({
                **tile,
                "event": fetch_deck_event(deck_id),
                "deckId": deck_id,
                "rawMain": main,
                "rawSideboard": side,
            })
            for c in main + side:
                all_names.append(c["name"])
            print(f"  [OK] {tile['slug']:34} -> {sum(c['quantity'] for c in main)} Main / {sum(c['quantity'] for c in side)} Side ({tile['metaPercentage']})")
        except Exception as exc:
            print(f"  [WARN] Error en {tile['slug']}: {exc}")

    print(f"\nConsultando Scryfall para {len(set(all_names))} cartas únicas de {fmt_label}...")
    sf_map = fetch_scryfall_batch(all_names)

    for key, sf in sf_map.items():
        if sf.get("url"):
            existing_images[key] = {
                "name": sf["name"],
                "url": sf["url"],
                "typeLine": sf["typeLine"],
                "manaCost": sf["manaCost"],
            }

    enriched: list[dict[str, Any]] = []
    for item in raw_items:
        groups: dict[str, list[dict[str, Any]]] = {
            "creatures": [],
            "planeswalkers": [],
            "instants": [],
            "sorceries": [],
            "artifacts": [],
            "enchantments": [],
            "lands": [],
        }
        for c in item["rawMain"]:
            sf = sf_map.get(normalize_key(c["name"]))
            cat = classify_magic_card(sf["typeLine"]) if sf else "instants"
            groups.get(cat, groups["instants"]).append(c)

        existing_decks[item["slug"]] = {
            "source": "MTGGoldfish",
            "sourceUrl": item["archetypeUrl"],
            **({"event": item["event"]} if item["event"] else {}),
            **groups,
            "sideboard": item["rawSideboard"],
        }

        nonlands = [
            c for c in item["rawMain"]
            if classify_magic_card((sf_map.get(normalize_key(c["name"])) or {}).get("typeLine", "")) != "lands"
        ]
        nonlands_sorted = sorted(nonlands, key=lambda c: -c["quantity"])
        key_cards = [c["name"] for c in nonlands_sorted[:8]]
        flagship_sf = sf_map.get(normalize_key(key_cards[0])) if key_cards else None
        image_url = (flagship_sf or {}).get("artCrop") or (flagship_sf or {}).get("url") or ""

        enriched.append({
            **item,
            "groups": groups,
            "archetypeType": infer_archetype_type(item["name"], groups),
            "colors": infer_deck_colors(item["rawMain"], sf_map),
            "keyCards": key_cards,
            "sideboardCards": [c["name"] for c in item["rawSideboard"]],
            "imageUrl": image_url,
        })

    en_map: dict[str, str] = {}
    guides: list[dict[str, Any]] = []

    def reg(es: str, en: str) -> str:
        en_map[es] = en
        return es

    for item in enriched:
        name = item["name"]
        arch_type = item["archetypeType"]
        keys_str = ", ".join(item["keyCards"][:3])

        desc_es = f"Arquetipo competitivo de {fmt_label} ({arch_type}) centrado en {keys_str}, con lista y banquillo sincronizados desde MTGGoldfish."
        desc_en = f"Competitive {fmt_label} {arch_type} archetype built around {keys_str}, with live decklist and sideboard synced from MTGGoldfish."

        pro_tips = [
            reg(
                f"En {fmt_label}, {name} brilla cuando protege su curva inicial y maximiza el valor de {keys_str}.",
                f"In {fmt_label}, {name} excels when protecting its early curve and maximizing the value of {keys_str}.",
            ),
            reg(
                "Evalúa siempre tu mano inicial pensando en si necesitas interacción turno 1-2 o velocidad pura según el rival.",
                "Always evaluate your opening hand around whether you need turn 1–2 interaction or pure speed against the opponent.",
            ),
            reg(
                "No sobre-banquillees: mantén el núcleo sinérgico del Main Deck y cambia solo las piezas de menor impacto.",
                "Avoid over-sideboarding: preserve your Main Deck's core synergy and only trim lower-impact slots.",
            ),
        ]

        maybeboard = [
            {
                "name": sc["name"],
                "note": reg(
                    classify_sideboard_role(
                        sc["name"],
                        (sf_map.get(normalize_key(sc["name"])) or {}).get("typeLine", ""),
                    )[1],
                    classify_sideboard_role(
                        sc["name"],
                        (sf_map.get(normalize_key(sc["name"])) or {}).get("typeLine", ""),
                    )[2],
                ),
            }
            for sc in item["rawSideboard"][:4]
        ]

        matchups = build_pioneer_matchups(item, enriched, sf_map, en_map)

        guides.append({
            "id": item["slug"],
            "slug": item["slug"],
            "name": name,
            "metaPercentage": item["metaPercentage"],
            "metaCount": item["metaCount"],
            "imageUrl": item["imageUrl"],
            "colors": item["colors"],
            "archetypeType": arch_type,
            "format": fmt,
            "decklistUrl": item["archetypeUrl"],
            "description": reg(desc_es, desc_en),
            "keyCards": item["keyCards"],
            "sideboardCards": item["sideboardCards"],
            "proTips": pro_tips,
            "maybeboard": maybeboard,
            "matchups": matchups,
        })

    decks_out.write_text(json.dumps(guides, ensure_ascii=False, indent=2), encoding="utf-8")
    en_out.parent.mkdir(parents=True, exist_ok=True)
    en_out.write_text(json.dumps(en_map, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nGuías de {fmt_label} guardadas: {len(guides)} mazos -> {decks_out.name}")
    print(f"Traducciones EN de {fmt_label} guardadas: {len(en_map)} entradas -> {en_out.name}")


def sync_pauper_and_modern(existing_decks: dict[str, Any], existing_images: dict[str, Any]) -> None:
    print("Descargando índice metagame de Pauper y Modern desde MTGGoldfish...")
    pauper_archetypes = fetch_metagame_archetypes("pauper")
    modern_archetypes = fetch_metagame_archetypes("modern")

    raw_decks: dict[str, dict[str, Any]] = {}
    all_card_names: list[str] = []
    deck_cache: dict[str, tuple[list[dict[str, Any]], list[dict[str, Any]]]] = {}
    archetype_id_cache: dict[str, str | None] = {}

    for slug, spec in MAGIC_DECK_SPECS.items():
        fmt = spec["format"]
        archetypes = pauper_archetypes if fmt == "pauper" else modern_archetypes
        deck_id = spec.get("deckId")
        source_url = f"https://www.mtggoldfish.com/deck/{deck_id}#paper" if deck_id else ""

        if not deck_id:
            match = find_archetype_url(archetypes, spec["keywords"])
            if match:
                _, arch_url = match
                source_url = arch_url
                if arch_url not in archetype_id_cache:
                    try:
                        archetype_id_cache[arch_url] = extract_deck_id_from_archetype(arch_url)
                        time.sleep(0.25)
                    except Exception:
                        archetype_id_cache[arch_url] = None
                deck_id = archetype_id_cache[arch_url]

        if not deck_id:
            continue

        if deck_id not in deck_cache:
            try:
                txt = fetch_text(f"https://www.mtggoldfish.com/deck/download/{deck_id}")
                deck_cache[deck_id] = parse_mtgo_decklist(txt)
                time.sleep(0.2)
            except Exception:
                continue

        main, side = deck_cache[deck_id]
        if not main:
            continue

        raw_decks[slug] = {
            "event": fetch_deck_event(deck_id),
            "source": "MTGGoldfish",
            "sourceUrl": source_url or f"https://www.mtggoldfish.com/deck/{deck_id}#paper",
            "main": main,
            "sideboard": side,
        }
        for c in main + side:
            all_card_names.append(c["name"])

    sf_map = fetch_scryfall_batch(all_card_names)
    for slug, info in raw_decks.items():
        groups: dict[str, list[dict[str, Any]]] = {
            "creatures": [],
            "planeswalkers": [],
            "instants": [],
            "sorceries": [],
            "artifacts": [],
            "enchantments": [],
            "lands": [],
        }
        for card in info["main"]:
            key = normalize_key(card["name"])
            sf = sf_map.get(key)
            cat = classify_magic_card(sf["typeLine"]) if sf else "instants"
            groups.get(cat, groups["instants"]).append(card)
            if sf and sf.get("url"):
                existing_images[key] = {
                    "name": sf["name"],
                    "url": sf["url"],
                    "typeLine": sf["typeLine"],
                    "manaCost": sf["manaCost"],
                }
        for card in info["sideboard"]:
            key = normalize_key(card["name"])
            sf = sf_map.get(key)
            if sf and sf.get("url"):
                existing_images[key] = {
                    "name": sf["name"],
                    "url": sf["url"],
                    "typeLine": sf["typeLine"],
                    "manaCost": sf["manaCost"],
                }
        existing_decks[slug] = {
            "source": info["source"],
            "sourceUrl": info["sourceUrl"],
            **({"event": info["event"]} if info["event"] else {}),
            **groups,
            "sideboard": info["sideboard"],
        }


def main() -> None:
    parser = argparse.ArgumentParser(description="Sincroniza listas y guías de Magic (Pauper, Modern, Standard y Pioneer)")
    parser.add_argument("--pioneer", action="store_true", help="Sincronizar solo Pioneer (guías + listas + imágenes)")
    parser.add_argument("--standard", action="store_true", help="Sincronizar solo Standard (guías + listas + imágenes)")
    parser.add_argument("--limit", type=int, default=12, help="Número de arquetipos a sincronizar por formato")
    args = parser.parse_args()

    existing_decks = json.loads(DECKLISTS_OUT.read_text(encoding="utf-8")) if DECKLISTS_OUT.exists() else {}
    existing_images = json.loads(IMAGES_OUT.read_text(encoding="utf-8")) if IMAGES_OUT.exists() else {}

    run_all = not args.pioneer and not args.standard

    if run_all:
        sync_pauper_and_modern(existing_decks, existing_images)
    if run_all or args.pioneer:
        sync_format_guides("pioneer", PIONEER_DECKS_OUT, PIONEER_EN_OUT, args.limit, existing_decks, existing_images)
    if run_all or args.standard:
        sync_format_guides("standard", STANDARD_DECKS_OUT, STANDARD_EN_OUT, args.limit, existing_decks, existing_images)

    DECKLISTS_OUT.write_text(json.dumps(existing_decks, ensure_ascii=False, indent=2), encoding="utf-8")
    IMAGES_OUT.write_text(json.dumps(existing_images, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nTotal listas en {DECKLISTS_OUT.name}: {len(existing_decks)}")
    print(f"Total imágenes en {IMAGES_OUT.name}: {len(existing_images)}")


if __name__ == "__main__":
    main()
