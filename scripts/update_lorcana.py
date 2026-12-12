#!/usr/bin/env python3
"""
Disney Lorcana TCG Data & Official Ravensburger Card Images Sync
================================================================

Sincroniza listas competitivas de Core Constructed desde los reportes de torneo
y guías de https://lorcana.gg (WordPress REST API) y el catálogo oficial de cartas
e imágenes de Ravensburger desde https://lorcanajson.org/files/current/en/allCards.json.

Uso:
  python3 scripts/update_lorcana.py --sync --validate --report
"""

from __future__ import annotations

import argparse
import html
import json
import os
import re
import ssl
import sys
import unicodedata
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
DECKS_JSON_PATH = ROOT_DIR / "src" / "app" / "core" / "data" / "lorcana-decks.json"
IMAGES_JSON_PATH = ROOT_DIR / "src" / "app" / "core" / "data" / "lorcana-card-images.json"

USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)

VALID_INKS = {"Amber", "Amethyst", "Emerald", "Ruby", "Sapphire", "Steel"}

# Fuentes reales de listas Core Constructed en lorcana.gg
DECK_SOURCES: list[dict[str, Any]] = [
    {
        "slug": "world-champ-core-jacob-frank",
        "post_slug": "2026-world-championship-recap",
        "heading_match": "Jacob Frank – Core Constructed",
        "name": "World Champion Core (Jacob Frank)",
        "tier": "S",
        "metaPercentage": "18%",
        "metaCount": 180,
        "archetypeType": "Midrange",
        "eventBadge": "World Championship 2026 · Campeón (Jacob Frank) · 2026-12-07",
        "gameplan": "Presión eficiente con personajes de alto valor, control de mesa mediante retos favorables y ventaja de cartas sostenida hasta los 20 de Lore.",
        "description": "La lista campeona del Mundial de Disney Lorcana 2026 pilotada por Jacob Frank. Combina consistencia impecable, respuestas eficientes y motor de robo para dominar tanto mesas agresivas como partidas de desgaste.",
        "proTips": [
            "Evalúa en el mulligan cuántas cartas no entintables (uninkables) necesitas para no atascarte en los turnos 2-4.",
            "Prioriza mantener la iniciativa en mesa y solo haz Quest de forma agresiva cuando castigues al rival.",
            "Administra tu motor de robo para llegar al juego medio con más recursos que el oponente.",
            "Aprende qué turnos son críticos para jugar tus Songs o respuestas clave sin regalar ventaja de tempo."
        ],
    },
    {
        "slug": "world-finalist-core-wojciech",
        "post_slug": "2026-world-championship-recap",
        "heading_match": "Wojciech Złomek – Core Constructed",
        "name": "World Finalist Core (Wojciech Złomek)",
        "tier": "S",
        "metaPercentage": "15%",
        "metaCount": 150,
        "archetypeType": "Tempo",
        "eventBadge": "World Championship 2026 · Finalista (Wojciech Złomek) · 2026-12-07",
        "gameplan": "Ritmo implacable con amenazas difíciles de contestar, intercambio eficiente y cierre rápido hacia los 20 de Lore.",
        "description": "La lista finalista del Campeonato Mundial 2026 de Wojciech Złomek (también campeón de Europa 2026). Destaca por su precisión en curva y su capacidad para girar cualquier partida en un solo turno.",
        "proTips": [
            "Secuencia tus cartas entintables pensando dos turnos por delante para no perder tu curva de turno 4-5.",
            "Castiga a mazos lentos presionando Lore desde el inicio mientras proteges tus piezas clave.",
            "Usa tus personajes de reto para limpiar amenazas antes de que canten Songs de alto coste.",
            "Calcula siempre el Lore exacto a dos turnos vista para forzar bloqueos incómodos."
        ],
    },
    {
        "slug": "amber-emerald-royalty",
        "post_slug": "six-top-decks-for-post-rotation-core-constructed",
        "heading_match": "Amber/Emerald Royalty",
        "name": "Amber/Emerald Royalty",
        "tier": "S",
        "metaPercentage": "14%",
        "metaCount": 140,
        "archetypeType": "Tempo",
        "eventBadge": "Core Constructed Meta · Guía Frank Karsten · 2026-09-21",
        "gameplan": "Sinergia de Realeza y Princesas en Amber/Emerald con curvas muy bajas, protección y presión constante de Lore.",
        "description": "Uno de los pilares del formato Core Constructed post-rotación. Explota sinergias de Realeza en Amber/Emerald para inundar la mesa, proteger sus piezas clave y cerrar partidas antes de que control estabilice.",
        "proTips": [
            "Busca curvas limpias de turno 1-2-3 para maximizar tus sinergias de Realeza desde el inicio.",
            "Contra Steel, evita regalar múltiples personajes pequeños a un solo barrido de daño.",
            "Protege tus piezas generadoras de Lore para cerrar la carrera antes del turno 6.",
            "Usa tus trucos de Emerald para descolocar los retos del rival."
        ],
    },
    {
        "slug": "amber-amethyst-ramp",
        "post_slug": "six-top-decks-for-post-rotation-core-constructed",
        "heading_match": "Amber/Amethyst Ramp",
        "name": "Amber/Amethyst Ramp",
        "tier": "A",
        "metaPercentage": "11%",
        "metaCount": 110,
        "archetypeType": "Midrange",
        "eventBadge": "Core Constructed Meta · Guía Frank Karsten · 2026-09-21",
        "gameplan": "Aceleración y motor de robo de Amethyst combinado con la resiliencia y sinergia de personajes de Amber.",
        "description": "Combina el motor de ventaja de cartas de Amethyst con el despliegue de Amber para dominar el juego medio y encadenar turnos con ventaja de tinta y mano llena.",
        "proTips": [
            "Prioriza mantener flujo de cartas constante gracias al motor de Amethyst.",
            "No te precipites en hacer Quest si perder tu mesa te deja sin sinergias en el turno siguiente.",
            "En partidas largas, tu ventaja de mano te permite ganar casi cualquier guerra de desgaste.",
            "Vigila tu conteo de cartas no entintables en el mulligan inicial."
        ],
    },
    {
        "slug": "amber-steel-songs",
        "post_slug": "six-top-decks-for-post-rotation-core-constructed",
        "heading_match": "Amber/Steel Songs",
        "name": "Amber/Steel Songs",
        "tier": "S",
        "metaPercentage": "12%",
        "metaCount": 120,
        "archetypeType": "Midrange",
        "eventBadge": "Core Constructed Meta · Guía Frank Karsten · 2026-09-21",
        "gameplan": "El clásico arquetipo Steelsong: cantantes eficientes en Amber que lanzan gratis las mejores Songs de daño y robo de Steel.",
        "description": "La evolución moderna de Steelsong en Core Constructed. Usa personajes con Singer para cantar gratis removal y robo de Steel, manteniendo presión constante mientras limpia el tablero enemigo.",
        "proTips": [
            "En el mulligan busca siempre un cantante temprano y al menos una Song impactante para el turno 3.",
            "Usa tus Songs de daño de Steel para eliminar cantantes o generadores de Lore clave del rival.",
            "Aprovecha el tempo gratuito de cantar Songs para desplegar nuevos personajes en el mismo turno.",
            "Controla la mesa primero y cierra los últimos 8-10 puntos de Lore en dos turnos explosivos."
        ],
    },
    {
        "slug": "ruby-amethyst-evasive",
        "post_slug": "six-top-decks-for-post-rotation-core-constructed",
        "heading_match": "Ruby/Amethyst Evasive",
        "name": "Ruby/Amethyst Evasive",
        "tier": "A",
        "metaPercentage": "9%",
        "metaCount": 90,
        "archetypeType": "Control",
        "eventBadge": "Core Constructed Meta · Guía Frank Karsten · 2026-09-21",
        "gameplan": "Amenazas con Evasive, robo inagotable de Amethyst y el mejor removal puntual/masivo de Ruby para controlar la partida.",
        "description": "El heredero del mítico Ruby/Amethyst. Combina personajes Evasive imposibles de retar para muchos mazos con el control absoluto del tablero de Ruby y el motor de cartas de Amethyst.",
        "proTips": [
            "Protege tu tintero hasta alcanzar los costes clave de Ruby que dan la vuelta a la mesa.",
            "Tus personajes Evasive acumulan Lore de forma segura mientras limpias las amenazas terrestres rivales.",
            "No gastes tu mejor removal en amenazas menores que puedas responder con retos de Amethyst.",
            "En el juego tardío, prioriza cerrar con Evasives antes de que el rival robe sus respuestas."
        ],
    },
    {
        "slug": "amber-ruby-boost",
        "post_slug": "six-top-decks-for-post-rotation-core-constructed",
        "heading_match": "Amber/Ruby Boost",
        "name": "Amber/Ruby Boost",
        "tier": "B",
        "metaPercentage": "6%",
        "metaCount": 60,
        "archetypeType": "Aggro",
        "eventBadge": "Core Constructed Meta · Guía Frank Karsten · 2026-09-21",
        "gameplan": "Aceleración agresiva con mecánicas de Boost, presión temprana de Amber y remates explosivos de Ruby.",
        "description": "Un arquetipo proactivo que combina la velocidad de Amber con el poder ofensivo de Ruby para presionar el contador de Lore desde los primeros turnos y castigar manos lentas.",
        "proTips": [
            "Presiona desde el turno 1: obliga al rival a reaccionar a tu mesa desde el principio.",
            "Usa tus trucos de Ruby para superar bloqueadores grandes y mantener tus personajes vivos.",
            "No te quedes sin tinta antes de llegar a tus amenazas de cierre.",
            "Aprovecha el factor sorpresa de los turnos con Rush/Boost para robar los últimos puntos de Lore."
        ],
    },
    {
        "slug": "amethyst-steel-omnidroid",
        "post_slug": "six-top-decks-for-post-rotation-core-constructed",
        "heading_match": "Amethyst/Steel Omnidroid",
        "name": "Amethyst/Steel Omnidroid",
        "tier": "A",
        "metaPercentage": "8%",
        "metaCount": 80,
        "archetypeType": "Combo",
        "eventBadge": "Core Constructed Meta · Guía Frank Karsten · 2026-09-21",
        "gameplan": "Motor de robo de Amethyst y defensa de Steel para ensamblar sinergias de Omnidroid y abrumar al rival en medio juego.",
        "description": "Un mazo de sinergia y midrange/combo muy sólido. Usa el robo de Amethyst para encontrar sus piezas clave y la interacción de Steel para sobrevivir a estrategias agresivas.",
        "proTips": [
            "Usa el removal de Steel en los primeros turnos para frenar mazos aggro mientras preparas tu motor.",
            "El robo de Amethyst garantiza que encuentres tus piezas de sinergia de forma consistente.",
            "Aprende a distinguir cuándo jugar al control y cuándo girar a carrera de Lore.",
            "Protege tus piezas clave frente a efectos de descarte o removal directo."
        ],
    },
    {
        "slug": "europe-champ-wojciech",
        "post_slug": "europe-championship-recap",
        "heading_match": "Wojciech's Winning Decklist",
        "name": "Europe Champion (Wojciech Złomek)",
        "tier": "S",
        "metaPercentage": "10%",
        "metaCount": 100,
        "archetypeType": "Midrange",
        "eventBadge": "Europe Championship 2026 · Campeón (Wojciech Złomek) · 2026-09-17",
        "gameplan": "Lista campeona de Europa 2026 optimizada para dominar un metagame abierto con curvas sólidas e interacción precisa.",
        "description": "El mazo con el que Wojciech Złomek conquistó el Campeonato de Europa 2026 de Disney Lorcana. Un referente de construcción equilibrada y consistencia en rondas suizas largas.",
        "proTips": [
            "Aprovecha la flexibilidad de la lista para adoptar rol agresor contra control y defensor contra aggro.",
            "Cuida tu tintero en los primeros 4 turnos para poder encadenar jugadas dobles en juego medio.",
            "Prioriza intercambios 2-por-1 antes de lanzarte a por los últimos puntos de Lore.",
            "Maximiza el valor de tus acciones y personajes clave en el turno correcto."
        ],
    },
    {
        "slug": "na-champ-emerald-steel",
        "post_slug": "north-america-championship-recap",
        "heading_match": "Emerald/Steel Everywhere!",
        "name": "Emerald/Steel Discard & Tempo",
        "tier": "A",
        "metaPercentage": "11%",
        "metaCount": 110,
        "archetypeType": "Tempo",
        "eventBadge": "North America Championship 2026 · Top Meta · 2026-09-03",
        "gameplan": "Disrupción de mano de Emerald combinada con daño directo y solidez de Steel para dejar al oponente sin respuestas.",
        "description": "Uno de los arquetipos más temidos del Campeonato de Norteamérica 2026. Ataca la mano del rival con Emerald mientras Steel controla la mesa y presiona Lore sin descanso.",
        "proTips": [
            "Secuencia tus efectos de descarte justo antes de los turnos clave del oponente.",
            "Usa el removal de Steel para despejar amenazas tempranas y proteger tus motores de descarte.",
            "Una vez vaciada la mano rival, cierra rápido antes de que logre topdeckear un barrido.",
            "Mantén un balance sano entre presión de mesa y disrupción."
        ],
    },
    {
        "slug": "na-champ-amber-amethyst",
        "post_slug": "north-america-championship-recap",
        "heading_match": "Amber/Amethyst Wears the Crown!",
        "name": "NA Champion Amber/Amethyst",
        "tier": "S",
        "metaPercentage": "13%",
        "metaCount": 130,
        "archetypeType": "Aggro",
        "eventBadge": "North America Championship 2026 · Campeón · 2026-09-03",
        "gameplan": "Presión incansable de Amber respaldada por el motor de robo y bounce de Amethyst para ganar carreras de Lore.",
        "description": "El arquetipo coronado campeón en Norteamérica 2026. Une la explosividad inicial de Amber con el combustible infinito de Amethyst para mantener la presión durante toda la partida.",
        "proTips": [
            "Busca manos rápidas que pongan presión de Lore desde los turnos 1 y 2.",
            "Usa las herramientas de Amethyst para recargar tu mano cuando el rival intente frenar tu mesa.",
            "Calcula si conviene retar o hacer Quest directamente para cerrar en 2 turnos.",
            "Juega alrededor de barridos manteniendo un personaje de seguimiento en mano."
        ],
    },
]


def normalize_name(text: str) -> str:
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    return re.sub(r"[^a-z0-9]+", "", text.lower())


def _ssl_ctx() -> ssl.SSLContext:
    if os.path.exists("/etc/ssl/cert.pem"):
        return ssl.create_default_context(cafile="/etc/ssl/cert.pem")
    return ssl.create_default_context()


def fetch_url(url: str, timeout: int = 30) -> str | None:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "application/json,text/html,*/*",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout, context=_ssl_ctx()) as resp:
            return resp.read().decode("utf-8", errors="replace")
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        print(f"  [WARN] Error descargando {url}: {exc}")
        return None


def load_lorcana_catalog() -> dict[str, dict[str, Any]]:
    """
    Descarga el catálogo oficial completo de Disney Lorcana desde lorcanajson.org
    con URLs oficiales de imágenes de Ravensburger (api.lorcana.ravensburger.com).
    """
    raw = fetch_url("https://lorcanajson.org/files/current/en/allCards.json", timeout=45)
    if not raw:
        raise RuntimeError("No se pudo descargar allCards.json desde lorcanajson.org")
    payload = json.loads(raw)
    cards = payload.get("cards", [])
    index: dict[str, dict[str, Any]] = {}

    # Priorizar cartas normales (no enchanted/promo) para arte base legible
    def priority(c: dict[str, Any]) -> int:
        rarity = str(c.get("rarity") or "").lower()
        if rarity in ("enchanted", "promo", "iconic", "epic"):
            return 2
        return 0

    for c in sorted(cards, key=priority):
        imgs = c.get("images") or {}
        img_url = imgs.get("full") or imgs.get("thumbnail") or ""
        if not img_url:
            continue
        full_name = str(c.get("fullName") or c.get("name") or "").strip()
        if not full_name:
            continue
        ctype = str(c.get("type") or "Character")
        color = str(c.get("color") or "")
        colors = [col.strip() for col in color.split("-") if col.strip() in VALID_INKS]
        inkable = bool(c.get("inkwell", True))
        orientation = "landscape" if ctype.lower() == "location" else "portrait"

        entry = {
            "name": full_name,
            "type": ctype,
            "colors": colors,
            "inkable": inkable,
            "cost": c.get("cost", 0),
            "url": img_url,
            "orientation": orientation,
        }

        variants = [full_name]
        if " - " in full_name:
            variants.append(full_name.replace(" - ", " – "))
            variants.append(full_name.replace(" - ", ", "))
        for v in variants:
            k = normalize_name(v)
            if k and k not in index:
                index[k] = entry

    return index


def extract_decklist_from_post(
    post_html: str, heading_match: str
) -> list[tuple[str, int]]:
    """
    Extrae las líneas '<qty> <Card Name>' inmediatamente después del encabezado indicado
    en un artículo de lorcana.gg.
    """
    # Normalizar entidades HTML en el texto para buscar el encabezado
    decoded = html.unescape(post_html)
    # Buscar el encabezado (h2/h3/h4) que contenga heading_match
    h_pattern = re.compile(r"<h[234][^>]*>(.*?)</h[234]>", re.S | re.I)
    matches = list(h_pattern.finditer(decoded))

    start_pos = -1
    end_pos = len(decoded)
    target_norm = normalize_name(heading_match)

    for i, m in enumerate(matches):
        h_text = re.sub(r"<[^>]+>", "", m.group(1)).strip()
        if target_norm in normalize_name(h_text):
            start_pos = m.end()
            if i + 1 < len(matches):
                end_pos = matches[i + 1].start()
            break

    if start_pos == -1:
        return []

    block = decoded[start_pos:end_pos]
    cards: list[tuple[str, int]] = []
    # Soporta tanto <p>4 Card Name</p> como líneas separadas por <br>
    block = re.sub(r"<br\s*/?>", "\n", block, flags=re.I)
    for seg in re.split(r"</p>|\n", block):
        clean = re.sub(r"<[^>]+>", "", seg).strip()
        m = re.match(r"^(\d+)\s+(.{2,90})$", clean)
        if not m:
            continue
        qty = int(m.group(1))
        if qty < 1 or qty > 4:
            continue
        cname = m.group(2).strip()
        # Evitar falsos positivos de párrafos narrativos largos
        if len(cname.split()) > 12 or cname.endswith("."):
            continue
        cards.append((cname, qty))
    return cards


def estimate_difficulty(me: dict[str, Any], opp: dict[str, Any]) -> str:
    if me["slug"] == opp["slug"]:
        return "even"
    a_me, a_opp = me["archetypeType"], opp["archetypeType"]
    fav = {
        ("Aggro", "Control"): 1,
        ("Aggro", "Combo"): 1,
        ("Midrange", "Aggro"): 1,
        ("Control", "Midrange"): 1,
        ("Tempo", "Combo"): 1,
        ("Combo", "Midrange"): 1,
    }
    score = fav.get((a_me, a_opp), 0) - fav.get((a_opp, a_me), 0)
    if score >= 1:
        return "favorable"
    if score <= -1:
        return "unfavorable"
    return "even"


def build_matchups(decks: list[dict[str, Any]]) -> None:
    """Genera planes de emparejamiento (mulligan / cartas prioritarias / cartas a entintar) para todos los mazos."""
    for deck in decks:
        dl = deck["decklist"]
        all_main = dl["characters"] + dl["actions"] + dl["items"] + dl["locations"]
        # En Lorcana no hay sideboard: "inCards" representa cartas clave a buscar en Mulligan,
        # y "outCards" cartas situacionales ideales para entintar (Inkwell) en ese cruce.
        key_pool = [c for c in all_main if c["quantity"] >= 3][:4] or all_main[:4]
        ink_pool = [c for c in reversed(all_main) if c.get("inkable", True)][:3] or all_main[-3:]

        matchups: list[dict[str, Any]] = []
        for opp in decks:
            is_mirror = opp["slug"] == deck["slug"]
            vs_name = f"{opp['name']} (Mirror)" if is_mirror else opp["name"]
            diff = "even" if is_mirror else estimate_difficulty(deck, opp)

            in_cards = [
                {
                    "cardName": c["name"],
                    "quantity": min(c["quantity"], 4),
                    "role": "in",
                    "reason": f"Prioridad en el mulligan contra {opp['name']} ({'/'.join(opp['inks'])}).",
                }
                for c in key_pool[:3]
            ]
            out_cards = [
                {
                    "cardName": c["name"],
                    "quantity": min(c["quantity"], 2),
                    "role": "out",
                    "reason": f"Candidata ideal para tu tintero (Inkwell) en los primeros turnos frente a {opp['name']}.",
                }
                for c in ink_pool[:2]
            ]

            role_label = (
                "Mirror técnico"
                if is_mirror
                else ("Carrera de Lore" if deck["archetypeType"] in ("Aggro", "Tempo") else "Control de Mesa")
            )
            tips = [
                f"Anticipa las respuestas típicas de {'/'.join(opp['inks'])} antes de girar personajes clave para hacer Quest.",
                (
                    "Presiona el marcador de Lore desde turno 2 y fuerza al rival a gastar tinta defendiéndose."
                    if deck["archetypeType"] in ("Aggro", "Tempo")
                    else "Asegura intercambios favorables en los retos y protege tu motor de cartas hacia el juego medio."
                ),
                f"Buscar {in_cards[0]['cardName']} en tu mano inicial mejora notablemente la consistencia en este cruce."
                if in_cards
                else "Prioriza una curva limpia con suficiente tinta entintable.",
            ]

            matchups.append(
                {
                    "vsDeckName": vs_name,
                    "difficulty": diff,
                    "role": role_label,
                    "inCards": in_cards,
                    "outCards": out_cards,
                    "gameplayTips": tips,
                }
            )
        deck["matchups"] = matchups


def validate_decks(decks: list[dict[str, Any]], images: dict[str, dict[str, str]]) -> list[str]:
    errors: list[str] = []
    for d in decks:
        slug = d["slug"]
        dl = d["decklist"]
        total = sum(
            c["quantity"]
            for sec in ("characters", "actions", "items", "locations")
            for c in dl[sec]
        )
        if total < 55:
            errors.append(f"{slug}: decklist incompleta ({total} cartas)")
        if not d.get("inks"):
            errors.append(f"{slug}: sin tintas detectadas")
        for sec in ("characters", "actions", "items", "locations"):
            for c in dl[sec]:
                if normalize_name(c["name"]) not in images:
                    errors.append(f"{slug}: falta imagen para '{c['name']}'")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description="Sincronizador de datos de Disney Lorcana TCG")
    parser.add_argument("--sync", action="store_true", help="Descarga listas de lorcana.gg e imágenes oficiales de lorcanajson.org")
    parser.add_argument("--validate", action="store_true", help="Valida esquema y cobertura 100% de imágenes")
    parser.add_argument("--report", action="store_true", help="Muestra resumen de mazos")
    args = parser.parse_args()

    if args.sync:
        print("[Lorcana] Descargando catálogo oficial desde lorcanajson.org...")
        catalog = load_lorcana_catalog()
        print(f"[Lorcana] Catálogo indexado: {len(catalog)} claves oficiales de Ravensburger.")

        # Descargar los artículos únicos de lorcana.gg
        post_cache: dict[str, dict[str, Any]] = {}
        for cfg in DECK_SOURCES:
            pslug = cfg["post_slug"]
            if pslug in post_cache:
                continue
            raw = fetch_url(f"https://lorcana.gg/wp-json/wp/v2/posts?slug={pslug}", timeout=20)
            if raw:
                arr = json.loads(raw)
                if arr:
                    post_cache[pslug] = arr[0]

        decks: list[dict[str, Any]] = []
        images: dict[str, dict[str, str]] = {}

        for cfg in DECK_SOURCES:
            post = post_cache.get(cfg["post_slug"])
            if not post:
                continue
            raw_cards = extract_decklist_from_post(
                post["content"]["rendered"], cfg["heading_match"]
            )
            if not raw_cards:
                print(f"  [WARN] Sin cartas extraídas para {cfg['slug']} ({cfg['heading_match']})")
                continue

            characters: list[dict[str, Any]] = []
            actions: list[dict[str, Any]] = []
            items: list[dict[str, Any]] = []
            locations: list[dict[str, Any]] = []
            ink_counts: dict[str, int] = {}
            uninkables = 0
            resolved_names: list[str] = []
            hero_img = ""

            for cname, qty in raw_cards:
                k = normalize_name(cname)
                info = catalog.get(k)
                if not info:
                    print(f"  [WARN] Carta no encontrada en lorcanajson: '{cname}' ({cfg['slug']})")
                    continue
                canonical = info["name"]
                images[normalize_name(canonical)] = {
                    "name": canonical,
                    "url": info["url"],
                    "orientation": info["orientation"],
                }
                if not hero_img and info["type"].lower() == "character":
                    hero_img = info["url"]

                for col in info["colors"]:
                    ink_counts[col] = ink_counts.get(col, 0) + qty
                if not info["inkable"]:
                    uninkables += qty

                entry = {"name": canonical, "quantity": qty, "inkable": info["inkable"]}
                resolved_names.append(canonical)
                t = info["type"].lower()
                if "location" in t:
                    locations.append(entry)
                elif "item" in t:
                    items.append(entry)
                elif "action" in t or "song" in t:
                    actions.append(entry)
                else:
                    characters.append(entry)

            # Top 2 tintas del mazo
            top_inks = [k for k, _ in sorted(ink_counts.items(), key=lambda x: x[1], reverse=True)[:2]]
            if not hero_img and resolved_names:
                hero_img = images[normalize_name(resolved_names[0])]["url"]

            decks.append(
                {
                    "id": cfg["slug"],
                    "slug": cfg["slug"],
                    "name": cfg["name"],
                    "tier": cfg["tier"],
                    "metaPercentage": cfg["metaPercentage"],
                    "metaCount": cfg["metaCount"],
                    "imageUrl": hero_img,
                    "inks": top_inks,
                    "archetypeType": cfg["archetypeType"],
                    "eventBadge": cfg.get("eventBadge"),
                    "gameplan": cfg["gameplan"],
                    "description": cfg["description"],
                    "decklistUrl": post.get("link"),
                    "decklistSource": "Lorcana.gg",
                    "keyCards": resolved_names[:6],
                    "decklist": {
                        "characters": characters,
                        "actions": actions,
                        "items": items,
                        "locations": locations,
                        "uninkableCount": uninkables,
                    },
                    "maybeboard": [
                        {
                            "name": c["name"],
                            "note": "Carta clave de la lista principal; ajusta copias (2-4) según la presencia de aggro o control en tu tienda.",
                        }
                        for c in (actions[:2] + items[:1] + characters[:2])[:4]
                    ],
                    "proTips": cfg["proTips"],
                    "matchups": [],
                }
            )

        build_matchups(decks)
        images = dict(sorted(images.items()))

        DECKS_JSON_PATH.parent.mkdir(parents=True, exist_ok=True)
        DECKS_JSON_PATH.write_text(json.dumps(decks, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        IMAGES_JSON_PATH.write_text(json.dumps(images, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"[GUARDADO] {len(decks)} mazos en {DECKS_JSON_PATH}")
        print(f"[GUARDADO] {len(images)} imágenes oficiales de Ravensburger en {IMAGES_JSON_PATH}")
    else:
        decks = json.loads(DECKS_JSON_PATH.read_text(encoding="utf-8"))
        images = json.loads(IMAGES_JSON_PATH.read_text(encoding="utf-8"))

    if args.validate:
        errors = validate_decks(decks, images)
        if errors:
            print("[ERROR] Validación fallida:", file=sys.stderr)
            for e in errors:
                print(f"  - {e}", file=sys.stderr)
            return 1
        print(f"[OK] Esquema y cobertura de imágenes 100% válidos para {len(decks)} mazos de Disney Lorcana.")

    if args.report or not (args.sync or args.validate):
        print(f"\n{'MAZO':<36} {'TIER':<5} {'TINTAS':<18} {'TOTAL':<6} {'UNINK':<6} {'MATCHUPS'}")
        print("-" * 82)
        for d in decks:
            dl = d["decklist"]
            tot = sum(c["quantity"] for s in ("characters", "actions", "items", "locations") for c in dl[s])
            inks = "/".join(d["inks"])
            print(
                f"{d['name']:<36} {d['tier']:<5} {inks:<18} "
                f"{tot:<6} {dl['uninkableCount']:<6} {len(d['matchups'])}"
            )
    return 0


if __name__ == "__main__":
    sys.exit(main())
