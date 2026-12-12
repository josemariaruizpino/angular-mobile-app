#!/usr/bin/env python3
"""
Cyberpunk TCG Data & Card Images Sync (zero external dependencies)
==================================================================

Sincroniza los principales arquetipos del metagame de Cyberpunk Trading Card Game
desde https://ripperdeck.gg/decks/archetypes y el catálogo oficial de cartas e imágenes
desde https://api.dotgg.gg/cgfw/getcards?game=cyberpunk.

Uso:
  python3 scripts/update_cyberpunk.py --sync --validate
  python3 scripts/update_cyberpunk.py --validate --report
"""

from __future__ import annotations

import argparse
import concurrent.futures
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
DECKS_JSON_PATH = ROOT_DIR / "src" / "app" / "core" / "data" / "cyberpunk-decks.json"
IMAGES_JSON_PATH = ROOT_DIR / "src" / "app" / "core" / "data" / "cyberpunk-card-images.json"

USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)

VALID_COLORS = {"Red", "Blue", "Green", "Yellow"}
COLOR_INITIAL = {"Red": "R", "Blue": "B", "Green": "G", "Yellow": "Y"}

# Arquetipos curados del top del meta (coinciden con ripperdeck.gg/decks/archetypes)
TARGET_ARCHETYPES: list[dict[str, Any]] = [
    {
        "slug": "dum-dum-river-ward-royce",
        "ripper_slug": "dum-dum-maelstrom-triggerman-river-ward-detective-on-the-hunt-royce-psycho-on-the-edge",
        "shortName": "Maelstrom Aggro",
        "tier": "S",
        "archetypeType": "Aggro",
        "winCondition": "Presión explosiva con Maelstrom, Cyberware barato (Mantis Blades, Gorilla Arms) y robo agresivo de Gigs antes del turno 5.",
        "description": "El arquetipo más jugado del metagame de Night City. Combina la agresividad implacable de Dum Dum y Royce con la consistencia táctica de River Ward para abrumar la mesa desde el primer turno y cerrar la partida con 7 Gigs antes de que control estabilice.",
        "proTips": [
            "Prioriza manos con curvas de coste 1-2 y al menos un Gear agresivo (Mantis Blades o Gorilla Arms) para presionar Gigs desde turno 2.",
            "Usa a River Ward para filtrar respuestas clave o encontrar el último punto de daño letal cuando el rival intente bloquear.",
            "No sobreextiendas todas tus Unidades contra mazos Azules (BBG/BBB): guarda siempre un seguimiento tras un barrido o bounce.",
            "En partidas largas, aprovecha The Relic y Satori para convertir unidades baratas en amenazas que exigen respuesta inmediata."
        ],
    },
    {
        "slug": "alt-hanako-jackie-control",
        "ripper_slug": "alt-cunningham-soulkiller-architect-hanako-arasaka-daughter-of-the-emperor-jackie-welles-pour-one-out-for-me",
        "shortName": "BBG Hanako Control",
        "tier": "S",
        "archetypeType": "Control",
        "winCondition": "Control absoluto de la mesa con Programas Azules, valor incremental de Hanako/Alt y cierre inevitable en juego tardío.",
        "description": "El motor de control dominante de Cyberpunk TCG. Alt Cunningham y Hanako Arasaka desmantelan el plan rival con disrupción quirúrgica y ventaja de cartas, mientras Jackie Welles aporta presencia verde y supervivencia para llevar la partida a tu terreno.",
        "proTips": [
            "En los primeros turnos prioriza proteger tus Gigs y negar el ritmo rival antes de comprometer tus amenazas de coste alto.",
            "Coordina las llamadas de Alt Cunningham con tus Programas más eficientes para generar un 2-por-1 constante.",
            "Jackie Welles te permite aguantar la embestida de Maelstrom Aggro; no dudes en usarlo para intercambiar de forma favorable.",
            "Una vez superado el turno 5 con mano llena, encadena tus cierres para alcanzar los 6 Gigs al inicio de turno sin riesgo."
        ],
    },
    {
        "slug": "goro-saburo-yorinobu-arasaka",
        "ripper_slug": "goro-takemura-hands-unclean-saburo-arasaka-stubborn-patriarch-yorinobu-arasaka-embracing-destruction",
        "shortName": "Arasaka Midrange",
        "tier": "S",
        "archetypeType": "Midrange",
        "winCondition": "Sinergia corporativa de Arasaka con amenazas de alto Poder, control del combate y dominio progresivo de Gigs.",
        "description": "La tríada imperial de Arasaka en todo su esplendor. Goro Takemura, Saburo y Yorinobu dominan los intercambios de medio juego con unidades de estadísticas superiores y herramientas corporativas capaces de adaptarse tanto a aggro como a control.",
        "proTips": [
            "Aprovecha el escalado de estadísticas de tus unidades Arasaka para forzar bloqueos desfavorables en cada disputa de Gigs.",
            "Secuencia tus Eddies con disciplina para jugar tus piezas clave en curva sin quedarte expuesto a Programas de tempo.",
            "Contra Aggro adopta el rol defensivo los turnos 1-3 y gira la esquina con tus amenazas pesadas en turno 4.",
            "Contra Control presiona de forma constante con 2 amenazas simultáneas para agotar su interacción."
        ],
    },
    {
        "slug": "alt-judy-v-streetkid",
        "ripper_slug": "alt-cunningham-soulkiller-architect-judy-a-lvarez-braindance-maestro-v-streetkid",
        "shortName": "Netrunner Tempo",
        "tier": "A",
        "archetypeType": "Tempo",
        "winCondition": "Combinar quickhacks y trucos de Braindance de Alt y Judy con la presión directa de V: Streetkid para robar Gigs clave.",
        "description": "Un arquetipo de tempo muy técnico que mezcla la manipulación de mano y mesa de Judy Álvarez y Alt Cunningham con la versatilidad ofensiva de V: Streetkid. Excelente para jugadores que disfrutan castigando cada error de secuenciación.",
        "proTips": [
            "Mantén Eddies disponibles en turnos clave para amenazar Programas reactivos y frenar el avance rival.",
            "Judy Álvarez brilla filtrando tus robos y preparando turnos explosivos con V: Streetkid.",
            "No gastes tu disrupción en unidades menores: resérvala para los Gears y amenazas que realmente decidan los Gigs.",
            "Busca cerrar en los turnos 5-6 antes de que mazos de control puro tomen el mando del juego tardío."
        ],
    },
    {
        "slug": "adam-smasher-padre-v-streetkid",
        "ripper_slug": "adam-smasher-ender-of-legends-padre-man-of-the-cross-v-streetkid",
        "shortName": "Smasher Heywood Aggro",
        "tier": "A",
        "archetypeType": "Aggro",
        "winCondition": "Fuerza bruta con Adam Smasher, presión constante de Heywood con Padre y remate rápido con V: Streetkid.",
        "description": "Fuerza imparable desde el turno 1. Adam Smasher impone respeto en cualquier combate mientras Padre y V: Streetkid mantienen un flujo constante de presión y recursos para arrasar mesas poco preparadas.",
        "proTips": [
            "Aprovecha el enorme Poder de Adam Smasher para castigar cualquier intento de defensa pasiva.",
            "Combina mejoras de equipo con tus atacantes más rápidos para acelerar el contador de Gigs.",
            "Contra rivales lentos, castiga sus turnos de preparación forzando bloqueos desde turno 2.",
            "Guarda al menos un recurso de remate para superar bloqueadores con la palabra clave Blocker."
        ],
    },
    {
        "slug": "adam-smasher-river-ward-viktor",
        "ripper_slug": "adam-smasher-ender-of-legends-river-ward-detective-on-the-hunt-viktor-vektor-sit-down-and-relax",
        "shortName": "Ripperdoc Cyberware",
        "tier": "A",
        "archetypeType": "Midrange",
        "winCondition": "Potenciar unidades con Cyberware y Gears mediante Viktor Vektor mientras Adam Smasher y River Ward dominan el tablero.",
        "description": "El mazo insignia de sinergia de Cyberware. Viktor Vektor convierte cada implante en ventaja real de combate, River Ward asegura consistencia y Adam Smasher actúa como el rematador definitivo de Night City.",
        "proTips": [
            "Maximiza el valor de Viktor Vektor encadenando Gears eficientes sobre unidades difíciles de eliminar.",
            "No apiles todos tus Gears en una sola unidad contra mazos con mucho removal puntual.",
            "River Ward te ayuda a encontrar tanto piezas de equipo como respuestas de sideboard según el cruce.",
            "Domina la fase de combate del turno 4 en adelante para asegurar los Gigs decisivos."
        ],
    },
    {
        "slug": "jackie-v-corpo-viktor",
        "ripper_slug": "jackie-welles-pour-one-out-for-me-v-corporate-exile-viktor-vektor-sit-down-and-relax",
        "shortName": "Corpo Value Midrange",
        "tier": "A",
        "archetypeType": "Midrange",
        "winCondition": "Ventaja sostenida de recursos con V: Corporate Exile, equipo de Viktor y resiliencia de Jackie Welles.",
        "description": "Un bloque sólido y equilibrado pensado para ganar partidas de desgaste. V: Corporate Exile optimiza la economía de Eddies, Viktor potencia tu mesa y Jackie Welles sostiene la línea frente a mazos rápidos.",
        "proTips": [
            "Explota la ventaja económica de V: Corporate Exile para desplegar dos jugadas por turno antes que el rival.",
            "Prioriza intercambios limpios que te dejen con presencia en mesa y ventaja de cartas.",
            "Usa tu banquillo de Programas para ajustarte a control o añadir bloqueadores contra aggro.",
            "En Overtime, tu calidad media de robo te da ventaja sobre mazos más explosivos."
        ],
    },
    {
        "slug": "adam-smasher-saburo-v-streetkid",
        "ripper_slug": "adam-smasher-ender-of-legends-saburo-arasaka-stubborn-patriarch-v-streetkid",
        "shortName": "Smasher Arasaka",
        "tier": "A",
        "archetypeType": "Midrange",
        "winCondition": "Combinación letal de la fuerza bruta de Adam Smasher con el motor corporativo de Saburo Arasaka.",
        "description": "Une el músculo de Adam Smasher con el poder estratégico de Saburo Arasaka y la flexibilidad de V: Streetkid. Capaz de jugar tanto a la ofensiva rápida como a dominar el medio juego con amenazas pesadas.",
        "proTips": [
            "Adapta tu rol según el rival: eres el agresor contra Control y el muro de valor contra Aggro puro.",
            "Protege tus amenazas de coste medio con posicionamiento inteligente antes de comprometer a Smasher.",
            "Saburo recompensa partidas donde controlas el ritmo de los Gigs turno a turno.",
            "Aprovecha el sideboard para ganar flexibilidad contra Cyberware o listas de descarte."
        ],
    },
    {
        "slug": "jackie-padre-v-streetkid",
        "ripper_slug": "jackie-welles-mama-s-favorite-padre-man-of-the-cross-v-streetkid",
        "shortName": "Heywood Street Tempo",
        "tier": "A",
        "archetypeType": "Tempo",
        "winCondition": "Sinergia de calle con Jackie Welles, Padre y V: Streetkid para asegurar Gigs consecutivos con curvas muy eficientes.",
        "description": "El orgullo de Heywood en formato competitivo. Mantiene una curva ágil y resiliente que presiona desde el inicio sin quedarse sin combustible en el juego medio.",
        "proTips": [
            "Asegura presencia en mesa desde turno 1-2 para presionar el marcador de Gigs constantemente.",
            "Usa las sinergias de Padre y Jackie para ganar combates ajustados sin perder cartas.",
            "Mide bien cuándo invertir Eddies en ampliar mesa frente a guardar respuesta táctica.",
            "Castiga a mazos codiciosos de 3 colores con arranques limpios y directos."
        ],
    },
    {
        "slug": "alt-hanako-judy-triple-blue",
        "ripper_slug": "alt-cunningham-soulkiller-architect-hanako-arasaka-daughter-of-the-emperor-judy-a-lvarez-braindance-maestro",
        "shortName": "BBB Netrunner Control",
        "tier": "B",
        "archetypeType": "Control",
        "winCondition": "Máximo acceso a RAM Azul para desplegar los Programas más poderosos y bloquear cualquier intento de puntuación rival.",
        "description": "Control puro mono-Azul (BBB). Al alinear a Alt Cunningham, Hanako Arasaka y Judy Álvarez desbloqueas todo el techo de RAM Azul para dominar la pila, manipular manos y controlar la mesa de principio a fin.",
        "proTips": [
            "Tu techo máximo de RAM Azul te permite jugar los Programas más exigentes del formato en curva.",
            "Gestiona con calma los primeros 3 turnos: perder 1 o 2 Gigs tempranos es aceptable si estabilizas la mesa.",
            "Usa a Judy y Alt para mantener siempre respuestas en mano contra las amenazas clave del oponente.",
            "Ten paciencia al cerrar: asegúrate de tener protección antes de ir a por los últimos Gigs."
        ],
    },
    {
        "slug": "johnny-kerry-rogue-samurai",
        "ripper_slug": "johnny-silverhand-rocking-renegade-kerry-eurodyne-axe-attitude-audience-rogue-amendiares-preem-solo",
        "shortName": "Samurai Rockerboys",
        "tier": "B",
        "archetypeType": "Combo",
        "winCondition": "Turnos explosivos con Johnny Silverhand, Kerry Eurodyne y Rogue Amendiares para dar la vuelta al marcador de Gigs en un solo golpe.",
        "description": "La banda legendaria de Night City reunida en un arquetipo explosivo. Johnny Silverhand, Kerry Eurodyne y Rogue Amendiares combinan trucos agresivos, sinergias de ataque y presión inesperada que castiga cualquier descuido.",
        "proTips": [
            "Prepara turnos de alto impacto combinando la presión de Rogue con los impulsos de Johnny y Kerry.",
            "Aprende qué interacciones rivales cortan tu secuencia explosiva y juega alrededor de ellas.",
            "No reveles todas tus piezas demasiado pronto contra mazos Azules de control.",
            "El efecto sorpresa y el daño acumulado en un solo turno son tu mejor arma para cerrar en 7 Gigs."
        ],
    },
    {
        "slug": "evelyn-judy-v-corpo-braindance",
        "ripper_slug": "evelyn-parker-beautiful-enigma-judy-a-lvarez-braindance-maestro-v-corporate-exile",
        "shortName": "Braindance Control",
        "tier": "B",
        "archetypeType": "Control",
        "winCondition": "Manipulación de recursos e información con Evelyn Parker, Judy Álvarez y V: Corporate Exile para dominar el juego tardío.",
        "description": "Un arquetipo de control y ventaja de cartas centrado en la sinergia de Braindance y economía corporativa. Brilla en metas lentos y frente a mazos midrange.",
        "proTips": [
            "Usa la ventaja de Eddies de V: Corporate Exile para adelantarte al ritmo del oponente.",
            "Evelyn y Judy te permiten seleccionar exactamente las respuestas necesarias en cada momento.",
            "Contra Aggro rápido, haz mulligan agresivo buscando interacción barata y bloqueadores.",
            "Gana por agotamiento de recursos antes de asegurar los 6 Gigs definitivos."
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


def fetch_url(url: str, timeout: int = 20) -> str | None:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "text/html,application/json,*/*",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout, context=_ssl_ctx()) as resp:
            return resp.read().decode("utf-8", errors="replace")
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        print(f"  [WARN] Error descargando {url}: {exc}")
        return None


def load_dotgg_catalog() -> tuple[dict[str, dict[str, Any]], dict[str, dict[str, Any]]]:
    """
    Descarga el catálogo oficial de Cyberpunk TCG desde api.dotgg.gg.
    Devuelve (main_catalog, legend_catalog) indexados por nombre normalizado.
    Prioriza cartas del set principal (wnc-*) sobre promos.
    """
    raw = fetch_url("https://api.dotgg.gg/cgfw/getcards?game=cyberpunk", timeout=25)
    if not raw:
        raise RuntimeError("No se pudo descargar el catálogo de Cyberpunk TCG desde DotGG.")
    cards = json.loads(raw)
    main_index: dict[str, dict[str, Any]] = {}
    legend_index: dict[str, dict[str, Any]] = {}

    def card_priority(card: dict[str, Any]) -> int:
        cid = str(card.get("id") or "").lower()
        if cid.startswith("wnc-"):
            return 0
        if cid.startswith("ncsd"):
            return 1
        if cid.startswith("eos"):
            return 2
        if cid.startswith("wncb-"):
            return 3
        return 4

    for c in sorted(cards, key=card_priority):
        img = c.get("image") or ""
        if not img:
            continue
        display = c.get("display_name") or c.get("name") or ""
        base_name = c.get("name") or ""
        title = c.get("title") or ""
        ctype = str(c.get("type") or "Unit")
        color = str(c.get("color") or "Red")
        entry = {
            "id": c.get("id", ""),
            "name": display,
            "short_name": base_name,
            "type": ctype,
            "color": color,
            "ram": c.get("ram"),
            "cost": c.get("cost"),
            "text": c.get("text") or "",
            "url": img,
            "orientation": "portrait",
        }
        variants = [display, base_name]
        if base_name and title:
            variants.append(f"{base_name} - {title}")
            variants.append(f"{base_name}: {title}")
            variants.append(f"{base_name}, {title}")
        if ":" in display:
            variants.append(display.replace(":", " -"))
        if " - " in display:
            variants.append(display.replace(" - ", ": "))

        target = legend_index if ctype.lower() == "legend" else main_index
        for v in variants:
            k = normalize_name(v)
            if k and k not in target:
                target[k] = entry

    return main_index, legend_index


def lookup_card(name: str, catalog: dict[str, dict[str, Any]]) -> dict[str, Any] | None:
    k = normalize_name(name)
    if k in catalog:
        return catalog[k]
    # Intentar sin subtítulo si existe ' - ' o ': '
    for sep in (" - ", ": "):
        if sep in name:
            short = name.split(sep, 1)[0].strip()
            ks = normalize_name(short)
            if ks in catalog:
                return catalog[ks]
    return None


def fetch_archetype_meta_counts() -> dict[str, tuple[int, str]]:
    """Extrae el número de mazos y % de meta de cada arquetipo desde ripperdeck.gg/decks/archetypes."""
    body = fetch_url("https://ripperdeck.gg/decks/archetypes", timeout=25)
    if not body:
        return {}
    counts: dict[str, tuple[int, str]] = {}
    for m in re.finditer(r'href="/decks/archetypes/([^"]+)"', body):
        rslug = m.group(1)
        if rslug in counts:
            continue
        chunk = body[max(0, m.start() - 400) : m.end() + 200]
        dm = re.search(r"(\d+)\s*decks", chunk)
        pm = re.search(r"(&lt;1|\d+(?:\.\d+)?)%", chunk)
        cnt = int(dm.group(1)) if dm else 10
        pct = (pm.group(1).replace("&lt;", "<") + "%") if pm else "1%"
        counts[rslug] = (cnt, pct)
    return counts


def parse_ripperdeck_archetype(
    rslug: str,
    catalog: dict[str, dict[str, Any]],
    legend_catalog: dict[str, dict[str, Any]],
) -> dict[str, Any] | None:
    url = f"https://ripperdeck.gg/decks/archetypes/{rslug}"
    page = fetch_url(url, timeout=25)
    if not page:
        return None

    # 1. Extraer las 3 Leyendas del título o enlaces de leyenda
    title_m = re.search(r"<title>(.*?)</title>", page, re.S)
    raw_title = html.unescape(title_m.group(1)) if title_m else ""
    clean_name = re.split(r"\s*[—–|]\s*", raw_title)[0].strip()
    clean_name = re.sub(r"\s+Deck$", "", clean_name, flags=re.I).strip()

    # Extraer cartas del consenso principal: href="/cards/<slug>"><span>3×</span><span>Card Name</span>
    main_cards: list[tuple[str, int]] = []
    seen_main: set[str] = set()
    for m in re.finditer(
        r'href="/cards/([^"]+)"[^>]*><span[^>]*>(\d+)(?:<!-- -->)?×</span><span[^>]*>([^<]+)</span>',
        page,
    ):
        qty = int(m.group(2))
        cname = html.unescape(m.group(3)).strip()
        k = normalize_name(cname)
        if k not in seen_main:
            seen_main.add(k)
            main_cards.append((cname, qty))

    # Extraer las 3 leyendas usando legend_catalog
    legends: list[str] = []
    legend_colors: list[str] = []
    first_main_pos = page.find(main_cards[0][0]) if main_cards else len(page)
    header_slice = page[: max(first_main_pos, 0)]
    seen_leg: set[str] = set()

    def try_add_legend(raw_label: str) -> None:
        if len(legends) >= 3:
            return
        info = lookup_card(raw_label, legend_catalog)
        if info:
            lk = normalize_name(info["name"])
            if lk not in seen_leg:
                seen_leg.add(lk)
                legends.append(info["name"])
                legend_colors.append(info["color"])

    for lm in re.finditer(r'href="/cards/([^"]+)"[^>]*>([^<]+)</a>', header_slice):
        lname = html.unescape(lm.group(2)).strip()
        if lname and len(lname) >= 2:
            try_add_legend(lname)
        if len(legends) >= 3:
            break

    # Fallback: usar las 3 partes del título "A / B / C"
    if len(legends) < 3 and "/" in clean_name:
        for part in [p.strip() for p in clean_name.split("/")]:
            try_add_legend(part)

    # Extraer cartas flexibles / tech (tabla de inclusión) para Sideboard y Maybeboard
    flex_cards: list[tuple[str, int]] = []
    for fm in re.finditer(
        r'href="/cards/([^"]+)"[^>]*>([^<]+)</a>.*?(\d+)%</td>',
        page,
        re.S,
    ):
        fname = html.unescape(fm.group(2)).strip()
        pct = int(fm.group(3))
        fk = normalize_name(fname)
        if fk in seen_main or fk in seen_leg:
            continue
        info = lookup_card(fname, catalog)
        if info:
            flex_cards.append((info["name"], pct))
            seen_main.add(fk)

    # Clasificar main_cards en units / gears / programs usando DotGG
    units: list[dict[str, Any]] = []
    gears: list[dict[str, Any]] = []
    programs: list[dict[str, Any]] = []
    resolved_main_names: list[str] = []

    for cname, qty in main_cards:
        info = lookup_card(cname, catalog)
        if not info:
            continue
        ctype = info["type"].lower()
        canonical = info["name"]
        resolved_main_names.append(canonical)
        entry = {"name": canonical, "quantity": qty}
        if ctype == "gear":
            gears.append(entry)
        elif ctype == "program":
            programs.append(entry)
        else:
            units.append(entry)

    # Sideboard: 8-10 cartas tech reales del arquetipo (2 copias cada una hasta llegar a 8-10 cartas)
    sideboard: list[dict[str, Any]] = []
    sb_total = 0
    for fname, _pct in flex_cards[:6]:
        q = 2 if sb_total + 2 <= 10 else 1
        if sb_total + q > 10:
            break
        sideboard.append({"name": fname, "quantity": q})
        sb_total += q

    # Fallback si el arquetipo en Ripperdeck aún no tiene suficientes tech cards publicadas
    if sb_total < 6:
        color_set = set(legend_colors) or {"Blue"}
        seen_sb = set(seen_main) | set(seen_leg)
        for info in catalog.values():
            if sb_total >= 8:
                break
            if info["color"] not in color_set or info["type"].lower() == "legend":
                continue
            ik = normalize_name(info["name"])
            if ik in seen_sb:
                continue
            seen_sb.add(ik)
            sideboard.append({"name": info["name"], "quantity": 2})
            sb_total += 2

    # Maybeboard: siguientes 4 cartas flexibles
    maybeboard = [
        {
            "name": fname,
            "note": f"Opción técnica jugada en el {pct}% de las listas de este arquetipo en Ripperdeck.",
        }
        for fname, pct in flex_cards[6:10]
    ]

    # Colores únicos ordenados y código RAM (ej. RRY, BBG, GGR)
    ram_letters = "".join(sorted(COLOR_INITIAL.get(c, "R") for c in legend_colors)) or "RRY"
    unique_colors = list(dict.fromkeys(c for c in legend_colors if c in VALID_COLORS)) or ["Red"]

    # Imagen hero: primera leyenda
    hero_img = ""
    if legends:
        leg_info = lookup_card(legends[0], legend_catalog)
        if leg_info:
            hero_img = leg_info["url"]

    return {
        "name": clean_name or " / ".join(legends),
        "url": url,
        "legends": legends,
        "colors": unique_colors,
        "ramCode": ram_letters,
        "imageUrl": hero_img,
        "units": units,
        "gears": gears,
        "programs": programs,
        "sideboard": sideboard,
        "keyCards": resolved_main_names[:6],
        "sideboardCards": [c["name"] for c in sideboard],
        "maybeboard": maybeboard,
    }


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
    tier_val = {"S": 2, "A": 1, "B": 0}
    delta = tier_val.get(me["tier"], 0) - tier_val.get(opp["tier"], 0)
    total = score + (1 if delta >= 2 else (-1 if delta <= -2 else 0))
    if total >= 1:
        return "favorable"
    if total <= -1:
        return "unfavorable"
    return "even"


def build_matchups(decks: list[dict[str, Any]]) -> None:
    """Construye una matriz completa de emparejamientos recíprocos con cartas reales de cada mazo."""
    for deck in decks:
        sb_cards = deck["decklist"]["sideboard"]
        main_pool = (
            deck["decklist"]["programs"]
            + deck["decklist"]["gears"]
            + deck["decklist"]["units"]
        )
        matchups: list[dict[str, Any]] = []
        for opp in decks:
            is_mirror = opp["slug"] == deck["slug"]
            vs_name = f"{opp['shortName']} (Mirror)" if is_mirror else opp["shortName"]
            diff = "even" if is_mirror else estimate_difficulty(deck, opp)

            # Elegir 2-3 entradas reales del sideboard y cortes equivalentes del maindeck
            in_cards = []
            out_cards = []
            total_in = 0
            for idx, sc in enumerate(sb_cards[:3]):
                q = min(sc["quantity"], 2)
                in_cards.append(
                    {
                        "cardName": sc["name"],
                        "quantity": q,
                        "role": "in",
                        "reason": (
                            f"Refuerza tu plan contra {opp['shortName']} ({opp['archetypeType']}) "
                            f"mejorando la interacción en los turnos clave de Gigs."
                        ),
                    }
                )
                total_in += q

            rem = total_in
            for mc in reversed(main_pool):
                if rem <= 0:
                    break
                q = min(mc["quantity"], rem, 2)
                out_cards.append(
                    {
                        "cardName": mc["name"],
                        "quantity": q,
                        "role": "out",
                        "reason": (
                            f"Menos eficiente frente a la curva y plan de {opp['shortName']}."
                        ),
                    }
                )
                rem -= q

            role_label = (
                "Mirror técnico"
                if is_mirror
                else (
                    "Agresor"
                    if deck["archetypeType"] in ("Aggro", "Tempo")
                    else "Control / Valor"
                )
            )
            tips = [
                f"Identifica rápido el techo de RAM ({opp['ramCode']}) de {opp['shortName']} para anticipar sus Programas y Gears clave.",
                (
                    "Protege tu ventaja de Gigs evitando sobreextenderte antes de asegurar el turno 6."
                    if deck["archetypeType"] in ("Control", "Midrange")
                    else "Acelera la presión de Gigs desde turno 2 para cerrar antes de que el rival estabilice."
                ),
                f"Prioriza tu banquillo de {in_cards[0]['cardName'] if in_cards else 'interacción'} en partidas 2 y 3.",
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


def build_card_images_map(
    decks: list[dict[str, Any]],
    catalog: dict[str, dict[str, Any]],
    legend_catalog: dict[str, dict[str, Any]],
) -> dict[str, dict[str, str]]:
    images: dict[str, dict[str, str]] = {}
    missing: list[str] = []

    def register(cname: str, prefer_legend: bool = False) -> None:
        k = normalize_name(cname)
        if not k or k in images:
            return
        info = (
            lookup_card(cname, legend_catalog) or lookup_card(cname, catalog)
            if prefer_legend
            else lookup_card(cname, catalog) or lookup_card(cname, legend_catalog)
        )
        if info:
            images[k] = {
                "name": info["name"],
                "url": info["url"],
                "orientation": info["orientation"],
            }
        else:
            missing.append(cname)

    for d in decks:
        dl = d["decklist"]
        for leg in dl["legends"]:
            register(leg, prefer_legend=True)
        for sec in ("units", "gears", "programs", "sideboard"):
            for c in dl[sec]:
                register(c["name"])
        for c in d.get("keyCards", []) + d.get("sideboardCards", []):
            register(c)
        for mb in d.get("maybeboard", []):
            register(mb["name"])
        for mp in d.get("matchups", []):
            for c in mp.get("inCards", []) + mp.get("outCards", []):
                register(c["cardName"])

    if missing:
        print(f"  [WARN] {len(missing)} cartas sin imagen en DotGG: {missing[:10]}")
    return dict(sorted(images.items()))


def validate_decks(decks: list[dict[str, Any]], images: dict[str, dict[str, str]]) -> list[str]:
    errors: list[str] = []
    seen_slugs: set[str] = set()
    for d in decks:
        slug = d.get("slug", "?")
        if slug in seen_slugs:
            errors.append(f"{slug}: slug duplicado")
        seen_slugs.add(slug)
        dl = d.get("decklist") or {}
        if len(dl.get("legends", [])) != 3:
            errors.append(f"{slug}: debe tener exactamente 3 Legends (tiene {len(dl.get('legends', []))})")
        main_cnt = sum(c["quantity"] for s in ("units", "gears", "programs") for c in dl.get(s, []))
        if main_cnt < 30:
            errors.append(f"{slug}: Main Deck demasiado pequeño ({main_cnt} cartas)")
        for leg in dl.get("legends", []):
            if normalize_name(leg) not in images:
                errors.append(f"{slug}: sin imagen para legend '{leg}'")
        for s in ("units", "gears", "programs", "sideboard"):
            for c in dl.get(s, []):
                if normalize_name(c["name"]) not in images:
                    errors.append(f"{slug}: sin imagen para '{c['name']}'")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description="Sincronizador de datos de Cyberpunk TCG")
    parser.add_argument("--sync", action="store_true", help="Descarga arquetipos reales de Ripperdeck + imágenes de DotGG")
    parser.add_argument("--validate", action="store_true", help="Valida esquema y cobertura de imágenes")
    parser.add_argument("--report", action="store_true", help="Muestra resumen de arquetipos")
    args = parser.parse_args()

    if args.sync:
        print("[Cyberpunk] Descargando catálogo oficial desde api.dotgg.gg...")
        catalog, legend_catalog = load_dotgg_catalog()
        print(
            f"[Cyberpunk] Catálogo indexado: {len(catalog)} claves Main Deck, "
            f"{len(legend_catalog)} claves Legend."
        )

        meta_counts = fetch_archetype_meta_counts()
        print(f"[Cyberpunk] Arquetipos indexados en Ripperdeck: {len(meta_counts)}.")

        decks: list[dict[str, Any]] = []

        def fetch_one(cfg: dict[str, Any]) -> dict[str, Any] | None:
            parsed = parse_ripperdeck_archetype(cfg["ripper_slug"], catalog, legend_catalog)
            if not parsed:
                return None
            cnt, pct = meta_counts.get(cfg["ripper_slug"], (20, "1%"))
            return {
                "id": cfg["slug"],
                "slug": cfg["slug"],
                "name": parsed["name"],
                "shortName": cfg["shortName"],
                "tier": cfg["tier"],
                "metaPercentage": pct,
                "metaCount": cnt,
                "imageUrl": parsed["imageUrl"],
                "colors": parsed["colors"],
                "ramCode": parsed["ramCode"],
                "archetypeType": cfg["archetypeType"],
                "legendsSummary": " · ".join(parsed["legends"]),
                "winCondition": cfg["winCondition"],
                "description": cfg["description"],
                "decklistUrl": parsed["url"],
                "decklistSource": "Ripperdeck",
                "keyCards": parsed["keyCards"],
                "sideboardCards": parsed["sideboardCards"],
                "decklist": {
                    "legends": parsed["legends"],
                    "units": parsed["units"],
                    "gears": parsed["gears"],
                    "programs": parsed["programs"],
                    "sideboard": parsed["sideboard"],
                },
                "maybeboard": parsed["maybeboard"],
                "proTips": cfg["proTips"],
                "matchups": [],
            }

        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
            results = list(pool.map(fetch_one, TARGET_ARCHETYPES))

        decks = [r for r in results if r is not None]
        build_matchups(decks)
        images = build_card_images_map(decks, catalog, legend_catalog)

        DECKS_JSON_PATH.parent.mkdir(parents=True, exist_ok=True)
        DECKS_JSON_PATH.write_text(json.dumps(decks, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        IMAGES_JSON_PATH.write_text(json.dumps(images, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"[GUARDADO] {len(decks)} arquetipos en {DECKS_JSON_PATH}")
        print(f"[GUARDADO] {len(images)} imágenes de cartas en {IMAGES_JSON_PATH}")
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
        print(f"[OK] Esquema y cobertura de imágenes 100% válidos para {len(decks)} mazos de Cyberpunk TCG.")

    if args.report or not (args.sync or args.validate):
        print(f"\n{'ARQUETIPO':<24} {'TIER':<5} {'META':<6} {'RAM':<5} {'MAIN':<5} {'SB':<4} {'MATCHUPS'}")
        print("-" * 72)
        for d in decks:
            dl = d["decklist"]
            m_cnt = sum(c["quantity"] for s in ("units", "gears", "programs") for c in dl[s])
            sb_cnt = sum(c["quantity"] for c in dl["sideboard"])
            print(
                f"{d['shortName']:<24} {d['tier']:<5} {d['metaPercentage']:<6} "
                f"{d['ramCode']:<5} {m_cnt:<5} {sb_cnt:<4} {len(d['matchups'])}"
            )
    return 0


if __name__ == "__main__":
    sys.exit(main())
