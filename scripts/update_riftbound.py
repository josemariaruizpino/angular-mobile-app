#!/usr/bin/env python3
"""
Riftbound TCG Content Updater & Scraper (zero external dependencies)
====================================================================

Actualiza y enriquece `src/app/core/data/riftbound-decks.json` sin gastar tokens de IA:
  1. Scraping web de guías reales (--scrape o --url <URL> --deck <slug>)
     compatible con CardsRealm (data-name), RiftMana, Riftbound.gg y artículos HTML/Markdown.
  2. Matriz recíproca y enriquecimiento táctico (--enrich-matrix --min-matchups 10)
     para garantizar que todos los campeones tengan enfrentamientos completos contra el
     top del metagame usando sus cartas reales de sideboard/maindeck.
  3. Auditoría de cobertura (--report) y validación estricta de esquema (--validate).

Ejemplos de uso:
  python3 scripts/update_riftbound.py --report
  python3 scripts/update_riftbound.py --enrich-matrix --min-matchups 10
  python3 scripts/update_riftbound.py --scrape --enrich-matrix --min-matchups 10
  python3 scripts/update_riftbound.py --deck nasus-curator-of-the-sands --url "https://..."
"""

from __future__ import annotations

import argparse
import concurrent.futures
import datetime
import html
import json
import math
import os
import re
import ssl
import sys
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
DECKS_JSON_PATH = ROOT_DIR / "src" / "app" / "core" / "data" / "riftbound-decks.json"
CARD_IMAGES_JSON_PATH = ROOT_DIR / "src" / "app" / "core" / "data" / "riftbound-card-images.json"
SOURCES_JSON_PATH = ROOT_DIR / "scripts" / "riftbound_sources.json"
POST_BAN_CUTOFF = "2026-11-23"

VALID_DOMAINS = {"Fury", "Calm", "Mind", "Body", "Chaos", "Order"}
VALID_TIERS = {"S", "A", "B"}
VALID_ARCHETYPES = {"Aggro", "Tempo", "Midrange", "Control", "Combo"}
VALID_DIFFICULTIES = {"favorable", "even", "unfavorable"}

# Banlist oficial de Riftbound TCG Estándar (efectiva 23 Nov 2026)
BANNED_STANDARD_KEYS = {
    # 15 cartas baneadas
    "rivenbrokenblade",
    "nocturnehorrifying",
    "zhonyashourglass",
    "stellacornherder",
    "rhasathesunderer",
    "brynhirthundersong",
    "dazzlingaurora",
    "aurora",
    "baitedhook",
    "ekkorecurrent",
    "stackeddeck",
    "stackdeck",
    "stealthypursuer",
    "calledshot",
    "dravenvanquisher",
    "fightorflight",
    "scrapheap",
    # 7 battlefields baneados
    "emperorsdais",
    "starspring",
    "thearenasgreatest",
    "aspirantsclimb",
    "thedreamingtree",
    "obeliskofpower",
    "reaversrow",
}

# Base de conocimiento táctica de cartas reales de Riftbound para construir
# planes IN/OUT coherentes cuando no hay tabla explícita en una guía web.
CARD_ROLES: dict[str, dict[str, Any]] = {
    # Anti-Gears / Artefactos
    "Adaptatron": {
        "tags": ["gear_hate", "midrange_value"],
        "reason_vs": {
            "gear": "Destruye los Gears clave del rival al conquistar battlefields mientras escala su Poder.",
            "default": "Aporta valor al conquistar y castiga objetos persistentes del rival.",
        },
    },
    "Akshan": {
        "tags": ["gear_hate", "tempo"],
        "reason_vs": {
            "gear": "Desmantela el motor de Gears y corta la ventaja económica rival.",
            "default": "Presión flexible y castigo contra equipos clave.",
        },
    },
    "Turn to Dust": {
        "tags": ["gear_hate", "removal"],
        "reason_vs": {
            "gear": "Elimina Gears clave y dispara sinergias de objetivo.",
            "default": "Interacción eficiente contra permanentes molestos.",
        },
    },
    "Salvage": {
        "tags": ["value", "gear_hate"],
        "reason_vs": {
            "control": "Mantiene el flujo de recursos y recicla piezas en partidas largas.",
            "default": "Aporta utilidad flexible y aguante en intercambios prolongados.",
        },
    },
    # Barridos / Anti-Aggro y Enjambres
    "Bellows Breath": {
        "tags": ["sweeper", "anti_aggro"],
        "reason_vs": {
            "aggro": "Barrido decisivo para limpiar tableros anchos antes de perder el control.",
            "default": "Limpia múltiples unidades a la vez recuperando la iniciativa.",
        },
    },
    "Imperial Decree": {
        "tags": ["sweeper", "anti_aggro", "anti_midrange"],
        "reason_vs": {
            "aggro": "Limpia mesas saturadas y frena la presión de enjambres.",
            "default": "Respuesta contundente contra mesas pobladas.",
        },
    },
    "Falling Star": {
        "tags": ["removal", "anti_aggro", "sweeper"],
        "reason_vs": {
            "aggro": "Elimina dos amenazas tempranas a la vez frenando el arranque rival.",
            "default": "Removal eficiente para despejar unidades clave y bloqueadores.",
        },
    },
    "The Ruination": {
        "tags": ["sweeper", "anti_midrange"],
        "reason_vs": {
            "aggro": "Botón de reinicio definitivo contra mesas explosivas.",
            "default": "Limpia por completo tableros saturados en juego medio-tardío.",
        },
    },
    "Rake": {
        "tags": ["sweeper", "anti_aggro"],
        "reason_vs": {
            "aggro": "Mantiene a raya expansiones rápidas de unidades y tokens.",
            "default": "Controla mesas anchas y frena estrategias de inundación.",
        },
    },
    "Cleave": {
        "tags": ["sweeper", "anti_aggro"],
        "reason_vs": {
            "aggro": "Barre fichas y unidades frágiles en un solo turno.",
            "default": "Limpia bloqueadores múltiples abriendo paso al ataque.",
        },
    },
    "Onslaught": {
        "tags": ["removal", "anti_aggro"],
        "reason_vs": {
            "aggro": "Elimina atacantes clave y frena la avalancha temprana.",
            "default": "Abre huecos en battlefields defendidos.",
        },
    },
    "Graves, Blasting Through": {
        "tags": ["sweeper", "midrange_value"],
        "reason_vs": {
            "aggro": "Barre todas las unidades enemigas del battlefield sin sufrir daño de vuelta.",
            "default": "Castiga severamente a rivales que acumulan múltiples bloqueadores.",
        },
    },
    # Contrahechizos / Protección contra Control y Combo
    "Defy": {
        "tags": ["counterspell", "protection"],
        "reason_vs": {
            "control": "Corta hechizos decisivos y protege tus jugadas clave en la pila.",
            "combo": "Interrumpe las piezas de combo en el turno crítico.",
            "default": "Protege tus unidades clave y frena los trucos de mayor impacto.",
        },
    },
    "Wind Wall": {
        "tags": ["counterspell", "anti_sweeper"],
        "reason_vs": {
            "control": "Bloquea barridos masivos y daño en área protegiendo tu mesa.",
            "default": "Anula hechizos de alto impacto en momentos clave.",
        },
    },
    "Hard Bargain": {
        "tags": ["counterspell", "anti_control"],
        "reason_vs": {
            "control": "Responde limpiamente a bombas y hechizos de alto coste sin targeting.",
            "combo": "Corta hechizos de cierre de coste alto como Time Warp o The Harrowing.",
            "default": "Respuesta plana contra los hechizos más peligrosos del rival.",
        },
    },
    "An Offer You Can't Refuse": {
        "tags": ["counterspell", "tempo_disrupt"],
        "reason_vs": {
            "control": "Disrupción barata para frenar turnos explosivos de control.",
            "combo": "Corta el giro de tempo o combo clave por coste mínimo.",
            "default": "Interrumpe los trucos y hechizos más importantes del rival.",
        },
    },
    "Not So Fast": {
        "tags": ["protection", "counterspell"],
        "reason_vs": {
            "tempo": "Neutraliza los trucos de combate del rival durante los showdowns.",
            "default": "Protege tus unidades clave frente a interacción instantánea.",
        },
    },
    # Interacción de Tempo / Combate
    "Rebuke": {
        "tags": ["tempo_disrupt", "anti_aggro"],
        "reason_vs": {
            "aggro": "Frena turnos explosivos de conquista y castiga atacantes pesados.",
            "default": "Corta el impulso rival y te devuelve el control del ritmo.",
        },
    },
    "Gust": {
        "tags": ["tempo_disrupt", "bounce"],
        "reason_vs": {
            "tempo": "Castiga la secuenciación y bufos del rival devolviendo su amenaza clave.",
            "default": "Desarma líneas de combate comprometidas y genera ventaja de tempo.",
        },
    },
    "Flash": {
        "tags": ["tempo_disrupt", "protection"],
        "reason_vs": {
            "tempo": "Permite esquivar interacción dirigida y responder a emboscadas.",
            "default": "Aporta velocidad instantánea para girar combates decisivos.",
        },
    },
    "Switcheroo": {
        "tags": ["tempo_disrupt", "anti_midrange"],
        "reason_vs": {
            "midrange": "Gira los combates cuando el rival invierte bufos o Gears en una sola unidad.",
            "default": "Castiga unidades grandes o sobrebufadas en pleno combate.",
        },
    },
    "Tricksy Tentacles": {
        "tags": ["tempo_disrupt", "anti_control"],
        "reason_vs": {
            "tempo": "Arrastra unidades móviles a combates desfavorables rompiendo su posicionamiento.",
            "default": "Descoloca a los defensores clave del rival.",
        },
    },
    "Stupefy": {
        "tags": ["removal", "anti_aggro", "tempo_disrupt"],
        "reason_vs": {
            "aggro": "Frena atacantes tempranos y corta cadenas de combate.",
            "default": "Interacción barata para mantener el control de los battlefields.",
        },
    },
    "Back Off": {
        "tags": ["bounce", "tempo_disrupt"],
        "reason_vs": {
            "aggro": "Rompe la matemática de ataque y protege tus battlefields retenidos.",
            "default": "Rebota amenazas clave en el momento de mayor compromiso.",
        },
    },
    "Charm": {
        "tags": ["tempo_disrupt"],
        "reason_vs": {
            "default": "Manipula bloqueos y posicionamiento para asegurar conquistas.",
        },
    },
    # Anti-Trash / Banish
    "Smite": {
        "tags": ["banish", "removal"],
        "reason_vs": {
            "combo": "Exilia (Banish) amenazas clave cortando recursión del Trash y Deathknell.",
            "default": "Eliminación definitiva contra unidades difíciles de matar.",
        },
    },
    "Last Rites": {
        "tags": ["value", "protection"],
        "reason_vs": {
            "control": "Aporta resiliencia extra frente a removal constante.",
            "default": "Mantiene tu presencia en mesa tras intercambios duros.",
        },
    },
    # Defensa / Combate / Escalado
    "Guardian Angel": {
        "tags": ["protection", "anti_removal"],
        "reason_vs": {
            "control": "Evita que el removal puntual saque a tu campeón clave de la mesa.",
            "default": "Asegura la supervivencia de tu unidad más importante en combate.",
        },
    },
    "Zhonya's Hourglass": {
        "tags": ["protection", "anti_removal"],
        "reason_vs": {
            "control": "Protección adicional frente a barridos y removal dirigido.",
            "default": "Salva tus piezas críticas durante turnos de alta presión.",
        },
    },
    "Cloth Armor": {
        "tags": ["anti_aggro", "combat"],
        "reason_vs": {
            "aggro": "Asegura intercambios favorables en los primeros turnos de combate.",
            "default": "Mantiene vivas tus unidades en showdowns cerrados.",
        },
    },
    "Riposte": {
        "tags": ["protection", "combat"],
        "reason_vs": {
            "default": "Protege tu inversión en combate y asegura intercambios ganados.",
        },
    },
    "Steel Paws": {
        "tags": ["anti_aggro", "blocker"],
        "reason_vs": {
            "aggro": "Bloqueador sólido temprano para frenar puntos en turnos 2-4.",
            "default": "Estabiliza la mesa temprana.",
        },
    },
    "Stellacorn Herder": {
        "tags": ["anti_aggro", "value"],
        "reason_vs": {
            "aggro": "Cuerpo resistente que bloquea bien y recarga mano.",
            "default": "Aporta presencia sólida y flujo de cartas en juego medio.",
        },
    },
    "Decree of Focus": {
        "tags": ["combat", "finisher"],
        "reason_vs": {
            "default": "Otorga +4 Might para romper bloqueadores pesados o cerrar la carrera.",
        },
    },
    "Decree of Unity": {
        "tags": ["combat", "midrange_value"],
        "reason_vs": {
            "default": "Mejora tus intercambios de combate en battlefields disputados.",
        },
    },
    "Decree of Rage": {
        "tags": ["finisher", "anti_control"],
        "reason_vs": {
            "control": "Empuja alcance agresivo para cerrar antes de que estabilicen.",
            "default": "Acelera el reloj en carreras apretadas.",
        },
    },
    "Deathgrip": {
        "tags": ["removal", "anti_midrange"],
        "reason_vs": {
            "default": "Removal limpio contra campeones y amenazas centrales.",
        },
    },
    "Hidden Blade": {
        "tags": ["removal", "anti_aggro"],
        "reason_vs": {
            "default": "Elimina atacantes clave antes de que generen ventaja.",
        },
    },
    "Thermo Beam": {
        "tags": ["removal", "anti_midrange"],
        "reason_vs": {
            "default": "Removal escalable para tumbar unidades grandes o equipadas.",
        },
    },
    "Siphoning Strike": {
        "tags": ["removal", "value"],
        "reason_vs": {
            "default": "Elimina campeones molestos mientras refuerza tu economía.",
        },
    },
    "Lacerate": {
        "tags": ["removal", "anti_aggro"],
        "reason_vs": {
            "aggro": "Elimina unidades agresivas tempranas antes de que hagan bola de nieve.",
            "default": "Interacción barata contra cuerpos clave.",
        },
    },
    "Pyke, Dockside Butcher": {
        "tags": ["removal", "proactive"],
        "reason_vs": {
            "default": "Presión agresiva con removal integrado contra criaturas clave.",
        },
    },
    "Sneaky Deckhand": {
        "tags": ["proactive", "anti_control"],
        "reason_vs": {
            "control": "Presión temprana para castigar salidas lentas y forzar respuestas.",
            "default": "Agrega presencia ágil para disputar battlefields desde el inicio.",
        },
    },
    "Ruin Runner": {
        "tags": ["proactive", "anti_control"],
        "reason_vs": {
            "control": "Amenaza persistente muy difícil de limpiar limpiamente.",
            "default": "Presión constante en el juego medio.",
        },
    },
    "Brynhir Thundersong": {
        "tags": ["finisher", "anti_control"],
        "reason_vs": {
            "default": "Músculo de cierre para romper líneas defensivas y mesas anchas.",
        },
    },
    "Baron Nashor": {
        "tags": ["finisher", "anti_control"],
        "reason_vs": {
            "control": "Pivote de juego tardío que supera el removal individual.",
            "default": "Amenaza colosal para definir partidas trabadas.",
        },
    },
    "Blitzcrank": {
        "tags": ["tempo_disrupt", "proactive"],
        "reason_vs": {
            "default": "Descoloca bloqueadores rivales para abrir conquistas limpias.",
        },
    },
    "Thousand-Tailed Watcher": {
        "tags": ["sweeper", "finisher"],
        "reason_vs": {
            "aggro": "Reduce el Might de toda la mesa rival anulando su turno de ataque.",
            "default": "Gira los combates masivos a tu favor en juego tardío.",
        },
    },
    "The Empyrean": {
        "tags": ["finisher", "anti_control"],
        "reason_vs": {
            "control": "Maximiza la ventaja de acciones y recursos en partidas largas.",
            "default": "Techo de poder superior para cerrar el juego tardío.",
        },
    },
    "Pickpocket": {
        "tags": ["anti_control", "value"],
        "reason_vs": {
            "control": "Genera valor recurrente frente a mazos cargados de hechizos.",
            "default": "Aporta ventaja de recursos en partidas de desgaste.",
        },
    },
    "Mindsplitter": {
        "tags": ["proactive", "anti_control"],
        "reason_vs": {
            "default": "Cierre proactivo para castigar estrategias pasivas.",
        },
    },
    "Angler Beast": {
        "tags": ["proactive", "midrange_value"],
        "reason_vs": {
            "default": "Cuerpo adicional para disputar battlefields.",
        },
    },
    "Chakram Dancer": {
        "tags": ["proactive", "finisher"],
        "reason_vs": {
            "default": "Alcance evasivo para rematar carreras ajustadas.",
        },
    },
    "B.F. Sword": {
        "tags": ["combat", "proactive"],
        "reason_vs": {
            "default": "Convierte cualquier unidad barata en una amenaza seria.",
        },
    },
    "Blood Rush": {
        "tags": ["combat", "finisher"],
        "reason_vs": {
            "default": "Daño extra para ganar combates críticos.",
        },
    },
    "Blood Money": {
        "tags": ["value", "anti_control"],
        "reason_vs": {
            "control": "Acelera recursos y sostiene partidas de desgaste.",
            "default": "Flexibilidad económica en juego medio.",
        },
    },
    "Acceptable Losses": {
        "tags": ["removal", "tempo_disrupt"],
        "reason_vs": {
            "default": "Interacción flexible adicional contra amenazas clave.",
        },
    },
    "Vex, Cheerless": {
        "tags": ["anti_control", "tempo_disrupt"],
        "reason_vs": {
            "control": "Frena el ritmo de hechizos rival y protege tus puntos.",
            "default": "Disrupción sólida de juego medio.",
        },
    },
    "Star-Crossed": {
        "tags": ["tempo_disrupt", "removal"],
        "reason_vs": {
            "default": "Mantiene el ritmo de presión y disrupción barata.",
        },
    },
    "Clockwork Keeper": {
        "tags": ["value", "anti_control"],
        "reason_vs": {
            "control": "Sostiene el motor de robo en partidas lentas.",
            "default": "Ventaja de cartas constante.",
        },
    },
    "Kha'Zix": {
        "tags": ["proactive", "finisher"],
        "reason_vs": {
            "default": "Presión letal contra unidades aisladas o mesas ligeras.",
        },
    },
}

GEAR_CHAMPIONS = {"Ornn", "Azir", "Lucian"}
GRAVE_CHAMPIONS = {"Kennen", "LeBlanc", "Ezreal"}
SWARM_CHAMPIONS = {"Lillia", "Azir", "Viktor", "Rek'Sai"}


def normalize_name(text: str) -> str:
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    return re.sub(r"[^a-z0-9]+", "", text.lower())


def invert_difficulty(diff: str) -> str:
    if diff == "favorable":
        return "unfavorable"
    if diff == "unfavorable":
        return "favorable"
    return "even"


def estimate_difficulty(me: dict[str, Any], opp: dict[str, Any]) -> str:
    """Heurística de dificultad por triángulo de arquetipos y Tier cuando no existe dato explícito."""
    if me["id"] == opp["id"]:
        return "even"

    a_me = me["archetypeType"]
    a_opp = opp["archetypeType"]
    tier_score = {"S": 2, "A": 1, "B": 0}
    delta = tier_score.get(me["tier"], 0) - tier_score.get(opp["tier"], 0)

    # Ventajas clásicas de arquetipo
    fav_matrix = {
        ("Aggro", "Control"): 1,
        ("Aggro", "Combo"): 1,
        ("Midrange", "Aggro"): 1,
        ("Control", "Midrange"): 1,
        ("Tempo", "Combo"): 1,
        ("Tempo", "Control"): 0,
        ("Combo", "Midrange"): 1,
        ("Combo", "Control"): 0,
    }
    score = fav_matrix.get((a_me, a_opp), 0) - fav_matrix.get((a_opp, a_me), 0)
    total = score + (1 if delta >= 2 else (-1 if delta <= -2 else 0))
    if total >= 1:
        return "favorable"
    if total <= -1:
        return "unfavorable"
    return "even"


def desired_tags_for_opponent(opp: dict[str, Any]) -> tuple[list[str], str]:
    """Devuelve etiquetas tácticas prioritarias y categoría del oponente."""
    champ = opp["champion"]
    arch = opp["archetypeType"]
    tags: list[str] = []
    category = "default"

    if champ in GEAR_CHAMPIONS:
        tags.extend(["gear_hate", "tempo_disrupt", "removal"])
        category = "gear"
    if champ in GRAVE_CHAMPIONS:
        tags.extend(["banish", "counterspell", "tempo_disrupt"])
        if category == "default":
            category = "combo"
    if champ in SWARM_CHAMPIONS or arch == "Aggro":
        tags.extend(["sweeper", "anti_aggro", "removal", "blocker", "tempo_disrupt", "combat"])
        if category == "default":
            category = "aggro"
    elif arch == "Control":
        tags.extend(["counterspell", "anti_control", "proactive", "finisher", "protection", "value"])
        if category == "default":
            category = "control"
    elif arch == "Combo":
        tags.extend(["counterspell", "banish", "tempo_disrupt", "proactive", "finisher"])
        if category == "default":
            category = "combo"
    elif arch == "Tempo":
        tags.extend(["tempo_disrupt", "removal", "protection", "bounce", "combat"])
        if category == "default":
            category = "tempo"
    else:  # Midrange
        tags.extend(["anti_midrange", "removal", "sweeper", "combat", "gear_hate", "finisher"])
        if category == "default":
            category = "midrange"

    return tags, category


def is_card_already_core(card: str, deck: dict[str, Any]) -> bool:
    norm = normalize_name(card)
    return any(normalize_name(k) == norm for k in deck.get("keyCards", [])[:2])


def build_synthetic_matchup(
    me: dict[str, Any],
    opp: dict[str, Any],
    difficulty: str | None = None,
) -> dict[str, Any]:
    """Construye un plan IN/OUT coherente usando el sideboard real del mazo y el perfil del rival."""
    is_mirror = me["id"] == opp["id"]
    diff = difficulty or estimate_difficulty(me, opp)
    tags, category = desired_tags_for_opponent(opp)

    # Candidatos a ENTRAR: primero sideboardCards, luego maybeboard
    sb_candidates: list[str] = []
    seen_sb: set[str] = set()
    for c in me.get("sideboardCards", []) + [m["name"] for m in me.get("maybeboard", [])]:
        n = normalize_name(c)
        if n not in seen_sb and not is_card_already_core(c, me):
            seen_sb.add(n)
            sb_candidates.append(c)

    def score_in_card(card: str) -> int:
        meta = CARD_ROLES.get(card, {})
        c_tags = meta.get("tags", [])
        score = 0
        for idx, t in enumerate(tags):
            if t in c_tags:
                score += max(1, 10 - idx)
        if is_mirror and ("tempo_disrupt" in c_tags or "protection" in c_tags or "value" in c_tags):
            score += 4
        return score

    ranked_in = sorted(sb_candidates, key=score_in_card, reverse=True)
    chosen_in_names = ranked_in[:2] if len(ranked_in) >= 2 else ranked_in

    in_cards = []
    total_in = 0
    for idx, cname in enumerate(chosen_in_names):
        qty = 2 if idx == 0 else (2 if total_in < 3 else 1)
        meta = CARD_ROLES.get(cname, {})
        reason_map = meta.get("reason_vs", {})
        reason = reason_map.get(category) or reason_map.get("default") or (
            f"Ajuste táctico clave contra el plan de {opp['champion']} ({opp['archetypeType']})."
        )
        in_cards.append({
            "cardName": cname,
            "quantity": qty,
            "role": "in",
            "reason": reason,
        })
        total_in += qty

    # Candidatos a SALIR: cartas de keyCards que NO son el campeón/leyenda ni están entrando
    in_norms = {normalize_name(c["cardName"]) for c in in_cards}
    out_candidates = [
        c for c in me.get("keyCards", [])[2:]
        if normalize_name(c) not in in_norms
    ]

    def score_out_card(card: str) -> int:
        """Mayor puntuación = mejor candidata a recortar en este matchup."""
        meta = CARD_ROLES.get(card, {})
        c_tags = meta.get("tags", [])
        score = 0
        if opp["archetypeType"] == "Control":
            if "anti_aggro" in c_tags or "sweeper" in c_tags or "blocker" in c_tags:
                score += 8
            if "removal" in c_tags:
                score += 4
        elif opp["archetypeType"] == "Aggro":
            if "anti_control" in c_tags or "finisher" in c_tags or "value" in c_tags:
                score += 7
            if "counterspell" in c_tags:
                score += 5
        elif opp["archetypeType"] == "Midrange":
            if "blocker" in c_tags:
                score += 5
        elif opp["archetypeType"] == "Combo":
            if "sweeper" in c_tags or "blocker" in c_tags:
                score += 7
        # Si la carta es buena para este rival, penalizar sacarla
        for t in tags[:3]:
            if t in c_tags:
                score -= 6
        return score

    ranked_out = sorted(out_candidates, key=score_out_card, reverse=True)
    out_cards = []
    remaining = total_in
    for cname in ranked_out:
        if remaining <= 0:
            break
        qty = min(2, remaining)
        if opp["archetypeType"] == "Aggro":
            reason = f"Demasiado lento o menos eficiente frente a la presión temprana de {opp['champion']}."
        elif opp["archetypeType"] == "Control":
            reason = f"Menor impacto en partidas largas orientadas a hechizos contra {opp['champion']}."
        elif opp["archetypeType"] == "Combo":
            reason = f"Priorizamos disrupción y velocidad para cortar el plan de {opp['champion']}."
        else:
            reason = f"Ajuste de curva e interacción para abrir hueco al banquillo vs {opp['champion']}."
        out_cards.append({
            "cardName": cname,
            "quantity": qty,
            "role": "out",
            "reason": reason,
        })
        remaining -= qty

    # Determinar rol
    if is_mirror:
        role = me["archetypeType"]
    elif me["archetypeType"] == "Aggro":
        role = "Aggro" if opp["archetypeType"] != "Aggro" else "Aggro / Tempo"
    elif me["archetypeType"] == "Control":
        role = "Control"
    elif opp["archetypeType"] == "Aggro":
        role = "Control / Midrange" if me["archetypeType"] != "Tempo" else "Tempo / Control"
    elif opp["archetypeType"] == "Control":
        role = f"{me['archetypeType']} / Aggro"
    else:
        role = me["archetypeType"]

    # Consejos tácticos personalizados con cartas reales del rival
    opp_threats = ", ".join(opp.get("keyCards", [])[:2])
    opp_domains = " / ".join(opp.get("domains", []))
    tips: list[str] = []

    if is_mirror:
        tips.append(
            f"En el mirror de {me['champion']}, la gestión de runas y el timing de la habilidad de Leyenda deciden el ritmo."
        )
        tips.append(
            f"Evita sobrecomprometer tus amenazas ({', '.join(me.get('keyCards', [])[:2])}) cuando el rival deje runas abiertas."
        )
    else:
        if opp["champion"] in GEAR_CHAMPIONS:
            tips.append(
                f"Prioriza frenar el motor de Gears de {opp['champion']} ({opp_threats}); no le dejes acumular valor gratis entre turnos."
            )
        elif opp["champion"] in GRAVE_CHAMPIONS:
            tips.append(
                f"Vigila el Trash y las ventanas de interacción de {opp['champion']} ({opp_domains}) antes de gastar todas tus runas."
            )
        elif opp["archetypeType"] == "Aggro":
            tips.append(
                f"Prioriza defender tus battlefields en los primeros 3 turnos frente a {opp_threats}; una vez frenado el empuje inicial, tu ventaja escala mejor."
            )
        elif opp["archetypeType"] == "Control":
            tips.append(
                f"Imprime presión sostenida sin sobreextenderte frente a los barridos de {opp['champion']} ({opp_threats})."
            )
        else:
            tips.append(
                f"Respeta las cartas clave de {opp['champion']} ({opp_threats}) y planifica tus conquistas alrededor de sus dominios ({opp_domains})."
            )

        if in_cards:
            tips.append(
                f"Post-banquillo, {in_cards[0]['cardName']} es una de tus piezas clave para inclinar los combates decisivos."
            )

    vs_label = (
        f"{opp['name']} (Mirror)"
        if is_mirror
        else f"{opp['champion']} ({' · '.join(opp['domains'])})"
    )

    return {
        "vsDeckName": vs_label,
        "difficulty": diff,
        "role": role,
        "inCards": in_cards,
        "outCards": out_cards,
        "gameplayTips": tips,
    }


def matchup_matches_champion(vs_name: str, champion: str) -> bool:
    norm_vs = normalize_name(vs_name)
    norm_champ = normalize_name(champion)
    return norm_champ in norm_vs


def enrich_matchup_matrix(decks: list[dict[str, Any]], min_matchups: int = 10) -> tuple[int, int]:
    """
    1. Sincroniza enfrentamientos recíprocos entre mazos existentes (respetando dificultad inversa).
    2. Garantiza que cada campeón tenga al menos `min_matchups` enfrentamientos contra el top del meta + mirror.
    Nunca sobrescribe enfrentamientos ya curados/scrapeados.
    """
    reciprocal_added = 0
    matrix_added = 0

    # Mapa rápido de dificultad conocida (deck_a_id, deck_b_id) -> difficulty de A vs B
    known_diff: dict[tuple[str, str], str] = {}
    for deck in decks:
        for m in deck.get("matchups", []):
            for other in decks:
                if matchup_matches_champion(m["vsDeckName"], other["champion"]):
                    if "(mirror)" in m["vsDeckName"].lower() and other["id"] != deck["id"]:
                        continue
                    known_diff[(deck["id"], other["id"])] = m["difficulty"]

    # Ordenar rivales objetivo por presencia en el meta (descendente)
    def meta_pct_val(d: dict[str, Any]) -> float:
        try:
            return float(d.get("metaPercentage", "0").replace("%", "").strip())
        except ValueError:
            return 0.0

    top_opponents = sorted(decks, key=meta_pct_val, reverse=True)

    # Paso 1: añadir recíprocos directos cuando B tiene matchup contra A pero A no contra B
    for deck in decks:
        existing = deck.setdefault("matchups", [])
        for other in top_opponents:
            if other["id"] == deck["id"]:
                continue
            if (other["id"], deck["id"]) in known_diff:
                already_has = any(
                    matchup_matches_champion(m["vsDeckName"], other["champion"])
                    for m in existing
                )
                if not already_has:
                    inv_diff = invert_difficulty(known_diff[(other["id"], deck["id"])])
                    existing.append(build_synthetic_matchup(deck, other, difficulty=inv_diff))
                    known_diff[(deck["id"], other["id"])] = inv_diff
                    reciprocal_added += 1

    # Paso 2: completar hasta min_matchups contra los pilares del metagame + mirror
    for deck in decks:
        existing = deck.setdefault("matchups", [])
        if len(existing) >= min_matchups:
            continue

        # Primero los top meta opponents que falten
        for opp in top_opponents:
            if len(existing) >= min_matchups:
                break
            if opp["id"] == deck["id"]:
                continue
            already_has = any(
                matchup_matches_champion(m["vsDeckName"], opp["champion"])
                for m in existing
            )
            if not already_has:
                existing.append(build_synthetic_matchup(deck, opp))
                matrix_added += 1

        # Añadir mirror si aún falta y no existe
        has_mirror = any(
            "mirror" in m["vsDeckName"].lower()
            or matchup_matches_champion(m["vsDeckName"], deck["champion"])
            for m in existing
        )
        if not has_mirror and len(existing) < min_matchups:
            existing.append(build_synthetic_matchup(deck, deck, difficulty="even"))
            matrix_added += 1

    return reciprocal_added, matrix_added


# ============================================================================
# WEB SCRAPER (sin dependencias externas, stdlib urllib + regex/HTML)
# ============================================================================

USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
)


def _build_ssl_context() -> ssl.SSLContext:
    if os.path.exists("/etc/ssl/cert.pem"):
        return ssl.create_default_context(cafile="/etc/ssl/cert.pem")
    return ssl.create_default_context()


def fetch_url(url: str, timeout: int = 15) -> str | None:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9,es;q=0.8",
        },
    )
    ctx = _build_ssl_context()
    try:
        with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
            raw = resp.read()
            return raw.decode("utf-8", errors="replace")
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        print(f"  [WARN] No se pudo descargar {url}: {exc}")
        return None


def strip_html(fragment: str) -> str:
    fragment = re.sub(r"<script[\s\S]*?</script>", " ", fragment, flags=re.IGNORECASE)
    fragment = re.sub(r"<style[\s\S]*?</style>", " ", fragment, flags=re.IGNORECASE)
    text = re.sub(r"<[^>]+>", " ", fragment)
    text = html.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def parse_card_list_string(raw: str, role: str) -> list[dict[str, Any]]:
    """Convierte cadenas tipo '2 Adaptatron || 1 Hard Bargain' o '+2 Defy, +1 Flash' en SideboardCardPlan."""
    items: list[dict[str, Any]] = []
    parts = re.split(r"\|\||,|;|\n", raw)
    for part in parts:
        part = part.strip()
        if not part:
            continue
        m = re.match(r"^[+\-−]?\s*(\d+)\s*x?\s+([A-Za-z0-9'\-,\.\s:!]+)$", part)
        if not m:
            continue
        qty = int(m.group(1))
        name = m.group(2).strip(" .:-")
        if 1 <= qty <= 4 and 2 <= len(name) <= 45:
            items.append({
                "cardName": name,
                "quantity": qty,
                "role": role,
                "reason": "Extraído automáticamente de guía web.",
            })
    return items


def parse_guide_html(
    html_text: str,
    known_champions: list[str],
) -> list[dict[str, Any]]:
    """
    Extrae bloques de enfrentamientos (Vs. <Rival>, In, Out, Tips) desde HTML de guías
    (CardsRealm data-name, RiftMana, blogs, etc.).
    """
    extracted: list[dict[str, Any]] = []
    seen_vs: set[str] = set()

    # Desescapar JSON embebido tipo \u003c (CardsRealm)
    normalized = html_text.replace("\\u003c", "<").replace("\\u003e", ">").replace("\\u0027", "'")

    chunks = re.split(r"(?:<h[2-4][^>]*>\s*)?(?:vs\.?|against)\s+", normalized, flags=re.IGNORECASE)
    for chunk in chunks[1:]:
        header_raw = re.split(r"</h[2-4]>|\n|<p", chunk, maxsplit=1)[0]
        header = strip_html(header_raw)
        header = re.sub(r"[^A-Za-z0-9'\s\-/()·&]", "", header).strip()
        if not header or len(header) > 45:
            continue

        # Verificar que el encabezado mencione algún campeón conocido o arquetipo válido
        matches_known = any(matchup_matches_champion(header, c) for c in known_champions)
        if not matches_known and "mirror" not in header.lower():
            continue

        norm_header = normalize_name(header)
        if norm_header in seen_vs:
            continue

        window = chunk[:2500]
        in_cards: list[dict[str, Any]] = []
        out_cards: list[dict[str, Any]] = []

        # Patrón 1: CardsRealm data-name="..."
        dnames = re.findall(r'data-name=\\?"([^"\\]+)\\?"', window)
        if len(dnames) >= 2:
            in_cards = parse_card_list_string(dnames[0], "in")
            out_cards = parse_card_list_string(dnames[1], "out")
        else:
            # Patrón 2: bloques texto "In:" / "Side In:" y "Out:" / "Side Out:"
            plain = strip_html(window)
            m_in = re.search(
                r"(?:Side\s*In|Bring\s*In|In)\s*[:\-]\s*(.+?)(?=(?:Side\s*Out|Cut|Out|Tips|Strategy|$))",
                plain,
                flags=re.IGNORECASE,
            )
            m_out = re.search(
                r"(?:Side\s*Out|Cut\s*Out|Out)\s*[:\-]\s*(.+?)(?=(?:Tips|Strategy|Gameplan|Notes|$))",
                plain,
                flags=re.IGNORECASE,
            )
            if m_in:
                in_cards = parse_card_list_string(m_in.group(1), "in")
            if m_out:
                out_cards = parse_card_list_string(m_out.group(1), "out")

        # Extraer dificultad aproximada y 1-2 frases de consejos del párrafo
        plain_intro = strip_html(window[:1200])
        lower_intro = plain_intro.lower()
        if any(w in lower_intro for w in ["favorable", "favored", "good matchup", "easy matchup", "great matchup"]):
            difficulty = "favorable"
        elif any(w in lower_intro for w in ["unfavorable", "unfavored", "tough matchup", "hard matchup", "bad matchup", "worst matchup"]):
            difficulty = "unfavorable"
        else:
            difficulty = "even"

        # Frases útiles como consejos
        sentences = [
            s.strip()
            for s in re.split(r"(?<=[.!?])\s+", plain_intro)
            if 35 <= len(s.strip()) <= 220 and not s.strip().lower().startswith(("in:", "out:", "side in", "side out"))
        ]
        tips = sentences[:2]

        if in_cards or out_cards or tips:
            seen_vs.add(norm_header)
            extracted.append({
                "vsDeckName": header,
                "difficulty": difficulty,
                "role": "Midrange",
                "inCards": in_cards,
                "outCards": out_cards,
                "gameplayTips": tips if tips else [f"Plan de banquillo importado para el cruce vs {header}."],
            })

    return extracted


def merge_scraped_matchups(
    deck: dict[str, Any],
    scraped: list[dict[str, Any]],
    overwrite: bool = False,
) -> int:
    added = 0
    existing = deck.setdefault("matchups", [])
    for m in scraped:
        idx = next(
            (i for i, e in enumerate(existing) if normalize_name(e["vsDeckName"]) == normalize_name(m["vsDeckName"])),
            None,
        )
        if idx is None:
            existing.append(m)
            added += 1
        elif overwrite:
            existing[idx] = m
            added += 1
    return added


def scrape_configured_sources(
    decks: list[dict[str, Any]],
    sources_path: Path,
    overwrite: bool = False,
) -> int:
    if not sources_path.exists():
        print(f"  [INFO] No se encontró {sources_path}; omitiendo scraping de fuentes configuradas.")
        return 0

    with sources_path.open("r", encoding="utf-8") as f:
        config = json.load(f)

    deck_by_slug = {d["slug"]: d for d in decks}
    known_champions = [d["champion"] for d in decks]
    jobs: list[tuple[str, str]] = []

    for slug, urls in config.get("deckUrls", {}).items():
        if slug not in deck_by_slug:
            continue
        for url in urls:
            jobs.append((slug, url))

    if not jobs:
        print("  [INFO] No hay URLs configuradas en riftbound_sources.json.")
        return 0

    total_added = 0
    print(f"Descargando {len(jobs)} guías configuradas en paralelo...")
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        future_map = {pool.submit(fetch_url, url): (slug, url) for slug, url in jobs}
        for future in concurrent.futures.as_completed(future_map):
            slug, url = future_map[future]
            body = future.result()
            if not body:
                continue
            parsed = parse_guide_html(body, known_champions)
            if parsed:
                count = merge_scraped_matchups(deck_by_slug[slug], parsed, overwrite=overwrite)
                total_added += count
                print(f"  [OK] {slug}: +{count} matchups extraídos de {url}")
            else:
                print(f"  [INFO] {slug}: sin tablas de matchups parseables en {url}")

    return total_added


# ============================================================================
# RIFTWATCH.GG SYNC (Alternativa abierta a RiftDecks, sin Cloudflare)
# ============================================================================

def champion_to_riftwatch_slug(champion: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", champion.lower().replace("'", "")).strip("-")


def fetch_dotgg_catalog() -> tuple[dict[str, str], set[str], dict[str, dict[str, str]]]:
    """
    Descarga el catálogo completo de cartas de Riftbound desde api.dotgg.gg (incluye Radiance RAD).
    Devuelve:
      - card_types: norm_name -> 'units' | 'spells' | 'gears' | 'battlefields' | 'runes' | 'legend'
      - banned_keys: set de norm_name marcados como baneados en la API
      - dotgg_images: norm_name -> {'name', 'url', 'orientation'}
    """
    raw = fetch_url("https://api.dotgg.gg/cgfw/getcards?game=riftbound", timeout=20)
    if not raw:
        return {}, set(), {}
    try:
        payload = json.loads(raw)
    except json.JSONDecodeError:
        return {}, set(), {}

    if not isinstance(payload, list):
        return {}, set(), {}

    card_types: dict[str, str] = {}
    banned_keys: set[str] = set()
    dotgg_images: dict[str, dict[str, str]] = {}

    type_map = {
        "unit": "units",
        "champion": "units",
        "spell": "spells",
        "gear": "gears",
        "battlefield": "battlefields",
        "rune": "runes",
        "legend": "legend",
    }

    for card in payload:
        if not isinstance(card, dict):
            continue
        raw_types = card.get("type") or []
        if isinstance(raw_types, str):
            raw_types = [raw_types]
        types_lower = [str(t).lower() for t in raw_types]

        mapped = None
        for tl in types_lower:
            if tl in type_map:
                mapped = type_map[tl]
                break

        is_banned = card.get("banned") in (True, 1, "1", "true", "True")
        img = str(card.get("image") or "")
        if img and not img.startswith("http"):
            img = f"https://static.dotgg.gg/riftbound/cards/{img.lstrip('/')}"
        orientation = "landscape" if "battlefield" in types_lower else "portrait"

        for cand in (card.get("name"), card.get("name_normal")):
            if not cand:
                continue
            norm = normalize_name(str(cand))
            if not norm:
                continue
            if mapped and norm not in card_types:
                card_types[norm] = mapped
            if is_banned:
                banned_keys.add(norm)
            if img and norm not in dotgg_images:
                dotgg_images[norm] = {
                    "name": str(card.get("name") or cand),
                    "url": img,
                    "orientation": orientation,
                }

    return card_types, banned_keys, dotgg_images


def fetch_riftwatch_tournaments() -> dict[str, dict[str, Any]]:
    """Extrae todos los torneos de https://riftwatch.gg/tournaments/ con fecha, tier y número de jugadores."""
    body = fetch_url("https://riftwatch.gg/tournaments/", timeout=20)
    if not body:
        return {}
    tournaments: dict[str, dict[str, Any]] = {}
    pattern = re.compile(
        r'data-tier="([^"]+)"[^>]*data-date="([^"]+)"[^>]*data-name="([^"]+)"[^>]*'
        r'data-count="([^"]+)"[^>]*><a[^>]*href="/tournaments/([^/]+)/"(.*?)</a>',
        re.S,
    )
    for m in pattern.finditer(body):
        tier, date_str, name, count_str, slug, inner = m.groups()
        pl_match = re.search(r"(\d+)\s*players", inner, re.I)
        players = int(pl_match.group(1)) if pl_match else 0
        tournaments[slug] = {
            "slug": slug,
            "name": html.unescape(name).strip(),
            "date": date_str.strip(),
            "tier": tier.strip(),
            "players": players,
            "lists": int(count_str) if count_str.isdigit() else 0,
        }
    return tournaments


def parse_riftwatch_champion_lists(
    body: str, tournaments_map: dict[str, dict[str, Any]]
) -> list[dict[str, Any]]:
    """
    Extrae las listas de torneo de https://riftwatch.gg/decks/<champ>/lists/
    enriquecidas con nombre de torneo, fecha, número de jugadores y posición (#rank).
    """
    entries: list[dict[str, Any]] = []
    seen_hrefs: set[str] = set()

    # Dividir por cabeceras de torneo: href="/tournaments/<slug>/"
    t_matches = list(re.finditer(r'href="/tournaments/([^/]+)/"[^>]*>(.*?)</a>', body, re.S))
    for i, tm in enumerate(t_matches):
        t_slug = tm.group(1)
        t_title = strip_html(tm.group(2))
        block_start = tm.end()
        block_end = t_matches[i + 1].start() if i + 1 < len(t_matches) else len(body)
        block = body[block_start:block_end]

        t_meta = tournaments_map.get(t_slug, {})
        date_m = re.search(r"(20\d\d-\d\d-\d\d)", t_slug)
        t_date = t_meta.get("date") or (date_m.group(1) if date_m else "")
        t_name = t_meta.get("name") or t_title or t_slug
        t_players = int(t_meta.get("players", 0))
        t_tier = t_meta.get("tier", "")

        for dm in re.finditer(r'<a[^>]*href="(/decks/[^"]+/)"[^>]*>(.*?)</a>', block, re.S):
            href = dm.group(1)
            if href in seen_hrefs:
                continue
            # Solo listas individuales de torneo (contienen fecha YYYY-MM-DD-rank)
            slug_m = re.search(r"-(20\d\d-\d\d-\d\d)-(\d+)/$", href)
            if not slug_m:
                continue
            seen_hrefs.add(href)
            entry_date = t_date or slug_m.group(1)
            rank = int(slug_m.group(2))
            inner_txt = strip_html(dm.group(2))
            # Extraer nombre de jugador y record si aparecen (ej. "#7 MCNUTT 6-2-0")
            rec_m = re.search(r"\b(\d+-\d+(?:-\d+)?)\b", inner_txt)
            record = rec_m.group(1) if rec_m else ""
            player = re.sub(r"#\d+", "", inner_txt)
            if record:
                player = player.replace(record, "")
            player = re.sub(r"\s+", " ", player).strip()

            entries.append(
                {
                    "href": href,
                    "url": f"https://riftwatch.gg{href}",
                    "txt_url": f"https://riftwatch.gg{href}deck.txt",
                    "tournament_slug": t_slug,
                    "tournament_name": t_name,
                    "tier": t_tier,
                    "date": entry_date,
                    "players": t_players,
                    "rank": rank,
                    "player": player,
                    "record": record,
                }
            )
    return entries


def score_riftwatch_entry(entry: dict[str, Any], min_date: str = POST_BAN_CUTOFF) -> float:
    """
    Puntúa una lista de torneo priorizando:
      1. Eventos post-banlist (>= 2026-11-23).
      2. Buen resultado / Top Cut (#1, Top 4, Top 8, Top 16, Top 32).
      3. Alto número de jugadores (500+ Showdowns / Regionales > 250+ > 150+),
         sin permitir que una mala posición (#100+) supere a un Top 8 de un evento de 200+ jugadores.
      4. Fecha reciente.
    """
    date_str = entry.get("date", "2026-01-01")
    players = int(entry.get("players", 0))
    rank = max(1, int(entry.get("rank", 999)))

    is_post_ban = date_str >= min_date
    score = 10000.0 if is_post_ban else 0.0

    # Resultado: factor principal junto al tamaño del torneo
    if rank == 1:
        score += 650.0
    elif rank == 2:
        score += 580.0
    elif rank <= 4:
        score += 510.0
    elif rank <= 8:
        score += 430.0
    elif rank <= 16:
        score += 320.0
    elif rank <= 32:
        score += 210.0
    elif rank <= 64:
        score += 90.0
    else:
        score -= min(250.0, (rank - 64) * 1.2)

    # Tamaño del torneo (escala logarítmica + extra por Top Cut en eventos masivos)
    if players > 0:
        score += math.log2(max(players, 16)) * 28.0
        if rank <= 32:
            if players >= 400:
                score += 110.0
            elif players >= 200:
                score += 60.0
            elif players >= 100:
                score += 30.0
        # Bonus por porcentaje de campo superado (top 5%, top 10%, etc.)
        pct_finish = 1.0 - min(1.0, (rank - 1) / max(players, 32))
        score += pct_finish * 140.0

    # Recencia relativa al corte post-ban
    try:
        d = datetime.date.fromisoformat(date_str)
        ref = datetime.date.fromisoformat(min_date)
        score += (d - ref).days * 6.0
    except ValueError:
        pass

    return score


def parse_riftwatch_deck_txt(
    raw_text: str,
    deck: dict[str, Any],
    card_types: dict[str, str],
    banned_keys: set[str],
) -> tuple[dict[str, Any] | None, list[str]]:
    """
    Parsea un archivo deck.txt de Riftwatch y clasifica MainDeck en units/spells/gears.
    Devuelve (decklist_dict, lista_de_cartas_baneadas_detectadas).
    """
    result: dict[str, Any] = {
        "legend": deck["name"],
        "champion": deck.get("decklist", {}).get("champion", deck["champion"]),
        "units": [],
        "spells": [],
        "gears": [],
        "battlefields": [],
        "runes": [],
        "sideboard": [],
    }
    section_map = {
        "legend": "legend",
        "champion": "champion",
        "maindeck": "maindeck",
        "main deck": "maindeck",
        "units": "units",
        "spells": "spells",
        "gear": "gears",
        "gears": "gears",
        "battlefields": "battlefields",
        "runes": "runes",
        "sideboard": "sideboard",
    }

    current_section = "maindeck"
    banned_found: list[str] = []
    all_banned = BANNED_STANDARD_KEYS | banned_keys

    for line in raw_text.splitlines():
        clean = line.strip()
        if not clean or clean.startswith("#"):
            continue
        header_key = re.sub(r"[\(\)\d\s:/]+$", "", clean.lower()).strip()
        if header_key in section_map:
            current_section = section_map[header_key]
            continue

        m = re.match(r"^(\d+)\s*x?\s+(.+)$", clean)
        if not m:
            continue
        qty = int(m.group(1))
        name = m.group(2).strip()
        norm = normalize_name(name)

        if norm in all_banned:
            banned_found.append(name)

        if current_section == "legend":
            result["legend"] = name
        elif current_section == "champion":
            result["champion"] = name
        elif current_section == "maindeck":
            bucket = card_types.get(norm, "units")
            if bucket not in ("units", "spells", "gears"):
                bucket = "units"
            result[bucket].append({"name": name, "quantity": qty})
        else:
            result[current_section].append({"name": name, "quantity": qty})

    main_total = sum(
        c["quantity"] for sec in ("units", "spells", "gears") for c in result[sec]
    )
    if main_total < 30 or len(result["battlefields"]) == 0 or len(result["runes"]) == 0:
        return None, banned_found

    return result, banned_found


def sync_riftwatch_decklists(
    decks: list[dict[str, Any]],
    target_slug: str | None = None,
    min_date: str = POST_BAN_CUTOFF,
) -> tuple[int, dict[str, dict[str, str]]]:
    """
    Sincroniza las listas de torneo recientes (post-banlist, sin cartas baneadas)
    desde https://riftwatch.gg/ priorizando eventos grandes y buenos resultados.
    """
    print("  [Riftwatch] Descargando catálogo de cartas (DotGG) y torneos...")
    card_types, dotgg_banned, dotgg_images = fetch_dotgg_catalog()
    tournaments_map = fetch_riftwatch_tournaments()
    print(
        f"  [Riftwatch] Catálogo: {len(card_types)} tipos de cartas, "
        f"{len(dotgg_banned)} baneadas en API, {len(tournaments_map)} torneos indexados."
    )

    targets = [d for d in decks if not target_slug or d["slug"] == target_slug]
    updated = 0

    def process_deck(deck: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any] | None, dict[str, Any] | None, str]:
        rw_slug = champion_to_riftwatch_slug(deck["champion"])
        lists_url = f"https://riftwatch.gg/decks/{rw_slug}/lists/"
        body = fetch_url(lists_url, timeout=20)
        if not body:
            return deck, None, None, f"no se pudo leer {lists_url}"

        entries = parse_riftwatch_champion_lists(body, tournaments_map)
        if not entries:
            return deck, None, None, "sin listas de torneo encontradas"

        # Ordenar por puntuación (post-ban, jugadores, posición, recencia)
        ranked = sorted(entries, key=lambda e: score_riftwatch_entry(e, min_date), reverse=True)

        # Probar los mejores candidatos hasta encontrar uno 100% legal sin cartas baneadas
        skipped_banned = 0
        for candidate in ranked[:12]:
            txt = fetch_url(candidate["txt_url"], timeout=15)
            if not txt:
                continue
            dl, banned_found = parse_riftwatch_deck_txt(txt, deck, card_types, dotgg_banned)
            if banned_found:
                skipped_banned += 1
                continue
            if dl is None:
                continue
            return deck, dl, candidate, f"OK (descartadas {skipped_banned} con baneadas)"

        return deck, None, None, f"ninguna lista legal entre top 12 ({skipped_banned} tenían baneadas)"

    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(process_deck, targets))

    for deck, dl, entry, status in results:
        if dl and entry:
            deck["decklist"] = dl
            deck["battlefields"] = [b["name"] for b in dl["battlefields"]]
            deck["runes"] = " · ".join(f"{r['quantity']} {r['name']}" for r in dl["runes"])
            deck["decklistUrl"] = entry["url"]
            deck["decklistSource"] = "Riftwatch"
            pl_part = f" ({entry['players']} jugadores)" if entry["players"] > 0 else ""
            player_part = f" · {entry['player']}" if entry["player"] else ""
            deck["decklistEvent"] = (
                f"{entry['tournament_name']}{pl_part} · #{entry['rank']}{player_part} · {entry['date']}"
            )
            updated += 1
            print(
                f"  [OK] {deck['champion']:<12} -> #{entry['rank']:<3} {entry['tournament_name']}"
                f"{pl_part} ({entry['date']}) [{status}]"
            )
        else:
            print(f"  [SKIP] {deck['champion']:<12} -> {status}")

    return updated, dotgg_images


def sync_card_images(
    decks: list[dict[str, Any]],
    dotgg_images: dict[str, dict[str, str]] | None = None,
) -> int:
    """
    Sincroniza src/app/core/data/riftbound-card-images.json combinando:
      1. api.riftcodex.com (CDN oficial de Riot cmsassets.rgpub.io, preferido por calidad WebP).
      2. api.dotgg.gg (static.dotgg.gg, cubre el set Radiance RAD y cartas nuevas).
    """
    existing: dict[str, dict[str, str]] = {}
    if CARD_IMAGES_JSON_PATH.exists():
        with CARD_IMAGES_JSON_PATH.open("r", encoding="utf-8") as f:
            existing = json.load(f)

    # Recolectar todos los nombres de cartas usados en decklists y matchups
    needed_names: dict[str, str] = {}
    for d in decks:
        dl = d.get("decklist")
        if dl:
            for nm in [dl.get("legend", ""), dl.get("champion", "")]:
                if nm:
                    needed_names[normalize_name(nm)] = nm
            for sec in ("units", "spells", "gears", "battlefields", "runes", "sideboard"):
                for c in dl.get(sec, []):
                    needed_names[normalize_name(c["name"])] = c["name"]
        for c in d.get("keyCards", []) + d.get("sideboardCards", []) + d.get("battlefields", []):
            needed_names[normalize_name(c)] = c

    missing_keys = [k for k in needed_names if k not in existing]
    if not missing_keys:
        print(f"  [Imágenes] Cobertura 100% ya presente ({len(existing)} cartas en caché).")
        return 0

    print(f"  [Imágenes] Buscando {len(missing_keys)} cartas nuevas en Riftcodex + DotGG...")
    if dotgg_images is None:
        _, _, dotgg_images = fetch_dotgg_catalog()

    # Consultar Riftcodex solo si faltan cartas
    riftcodex_images: dict[str, dict[str, str]] = {}
    page = 1
    while page <= 25:
        raw = fetch_url(f"https://api.riftcodex.com/cards?page={page}&size=100", timeout=15)
        if not raw:
            break
        try:
            data = json.loads(raw)
        except json.JSONDecodeError:
            break
        items = data.get("items", [])
        if not items:
            break
        for card in items:
            cname = card.get("name", "")
            media = card.get("media") or {}
            img_url = media.get("image_url", "")
            if not cname or not img_url:
                continue
            norm = normalize_name(cname)
            if norm not in riftcodex_images:
                sep = "&" if "?" in img_url else "?"
                opt_url = f"{img_url}{sep}w=372&fm=webp&q=80" if "cmsassets.rgpub.io" in img_url else img_url
                ctype = (card.get("classification") or {}).get("type", "").lower()
                riftcodex_images[norm] = {
                    "name": cname,
                    "url": opt_url,
                    "orientation": "landscape" if ctype == "battlefield" else "portrait",
                }
        if page >= int(data.get("pages", 1)):
            break
        page += 1

    added = 0
    still_missing: list[str] = []
    for k in missing_keys:
        if k in riftcodex_images:
            existing[k] = riftcodex_images[k]
            added += 1
        elif k in dotgg_images:
            existing[k] = dotgg_images[k]
            added += 1
        else:
            still_missing.append(needed_names[k])

    if added > 0:
        with CARD_IMAGES_JSON_PATH.open("w", encoding="utf-8") as f:
            json.dump(dict(sorted(existing.items())), f, indent=2, ensure_ascii=False)
            f.write("\n")
        print(f"  [Imágenes] +{added} imágenes guardadas en {CARD_IMAGES_JSON_PATH} (total: {len(existing)}).")
    if still_missing:
        print(f"  [WARN] {len(still_missing)} cartas sin imagen encontrada: {still_missing}")
    return added


# ============================================================================
# VALIDACIÓN Y REPORTE
# ============================================================================

def validate_decks(decks: list[dict[str, Any]]) -> list[str]:
    errors: list[str] = []
    seen_ids: set[str] = set()
    seen_slugs: set[str] = set()

    for i, d in enumerate(decks):
        prefix = f"Deck[{i}] ({d.get('id', '?')})"
        for req in ("id", "slug", "name", "champion", "tier", "metaPercentage", "imageUrl", "domains", "archetypeType", "legendAbility", "runes", "battlefields", "description", "keyCards", "sideboardCards", "matchups"):
            if req not in d:
                errors.append(f"{prefix}: falta campo obligatorio '{req}'")
        if d.get("id") in seen_ids:
            errors.append(f"{prefix}: id duplicado")
        seen_ids.add(d.get("id", ""))
        if d.get("slug") in seen_slugs:
            errors.append(f"{prefix}: slug duplicado")
        seen_slugs.add(d.get("slug", ""))

        if d.get("tier") not in VALID_TIERS:
            errors.append(f"{prefix}: tier inválido '{d.get('tier')}'")
        if d.get("archetypeType") not in VALID_ARCHETYPES:
            errors.append(f"{prefix}: archetypeType inválido '{d.get('archetypeType')}'")
        for dom in d.get("domains", []):
            if dom not in VALID_DOMAINS:
                errors.append(f"{prefix}: dominio inválido '{dom}'")
        for j, m in enumerate(d.get("matchups", [])):
            if m.get("difficulty") not in VALID_DIFFICULTIES:
                errors.append(f"{prefix}.matchups[{j}]: dificultad inválida '{m.get('difficulty')}'")
            for c in m.get("inCards", []):
                if c.get("role") != "in" or not isinstance(c.get("quantity"), int):
                    errors.append(f"{prefix}.matchups[{j}].inCards: formato inválido en {c}")
            for c in m.get("outCards", []):
                if c.get("role") != "out" or not isinstance(c.get("quantity"), int):
                    errors.append(f"{prefix}.matchups[{j}].outCards: formato inválido en {c}")

        dl = d.get("decklist")
        if dl is not None:
            for sec in ("units", "spells", "gears", "battlefields", "runes", "sideboard"):
                if not isinstance(dl.get(sec), list):
                    errors.append(f"{prefix}.decklist: sección '{sec}' inválida o ausente")
                else:
                    for card in dl[sec]:
                        if not isinstance(card.get("name"), str) or not isinstance(card.get("quantity"), int):
                            errors.append(f"{prefix}.decklist.{sec}: carta inválida {card}")
                        elif normalize_name(card["name"]) in BANNED_STANDARD_KEYS:
                            errors.append(f"{prefix}.decklist.{sec}: carta BANEADA detectada '{card['name']}'")

        for bf in d.get("battlefields", []):
            if normalize_name(bf) in BANNED_STANDARD_KEYS:
                errors.append(f"{prefix}.battlefields: battlefield BANEADO detectado '{bf}'")
        for kc in d.get("keyCards", []) + d.get("sideboardCards", []):
            if normalize_name(kc) in BANNED_STANDARD_KEYS:
                errors.append(f"{prefix}: carta BANEADA detectada '{kc}'")
    return errors


def parse_plaintext_decklist(raw_text: str, deck: dict[str, Any]) -> dict[str, Any]:
    """
    Parsea una lista en texto plano exportada desde RiftDecks / Piltover Archive / Mobalytics.
    Admite encabezados (Legend, Champion, Units, Spells, Gear, Battlefields, Runes, Sideboard)
    y líneas con formato '3 Defiant Dance' o '3x Defiant Dance'.
    """
    result: dict[str, Any] = {
        "legend": deck["name"],
        "champion": deck.get("keyCards", [deck["champion"]])[0],
        "units": [],
        "spells": [],
        "gears": [],
        "battlefields": [],
        "runes": [],
        "sideboard": [],
    }
    section_map = {
        "legend": "legend",
        "champion": "champion",
        "chosen champion": "champion",
        "units": "units",
        "unit": "units",
        "creatures": "units",
        "main deck": "units",
        "mainboard": "units",
        "spells": "spells",
        "spell": "spells",
        "gear": "gears",
        "gears": "gears",
        "equipment": "gears",
        "battlefields": "battlefields",
        "battlefield": "battlefields",
        "runes": "runes",
        "rune": "runes",
        "sideboard": "sideboard",
        "side deck": "sideboard",
    }

    current_section = "units"
    for line in raw_text.splitlines():
        clean = line.strip()
        if not clean or clean.startswith("#"):
            continue
        header_key = re.sub(r"[\(\)\d\s:/]+$", "", clean.lower()).strip()
        if header_key in section_map:
            current_section = section_map[header_key]
            continue

        m = re.match(r"^(\d+)\s*x?\s+(.+?)(?:\s*\([A-Z0-9\-]+\))?$", clean)
        if not m:
            continue
        qty = int(m.group(1))
        name = m.group(2).strip()
        if current_section == "legend":
            result["legend"] = name
        elif current_section == "champion":
            result["champion"] = name
        else:
            result[current_section].append({"name": name, "quantity": qty})

    if not result["battlefields"]:
        result["battlefields"] = [{"name": b, "quantity": 1} for b in deck.get("battlefields", [])]
    if not result["runes"]:
        for part in deck.get("runes", "").split("·"):
            m = re.match(r"^\s*(\d+)\s*x?\s+(.+)$", part.strip())
            if m:
                result["runes"].append({"name": m.group(2).strip(), "quantity": int(m.group(1))})

    return result


def print_report(decks: list[dict[str, Any]], min_target: int) -> None:
    print(f"\n{'CAMPEÓN':<28} {'TIER':<6} {'META':<7} {'DOMINIOS':<16} {'MATCHUPS':<10} ESTADO")
    print("-" * 82)
    total_m = 0
    under_target = 0
    for d in decks:
        m_count = len(d.get("matchups", []))
        total_m += m_count
        status = "OK" if m_count >= min_target else f"BAJO (<{min_target})"
        if m_count < min_target:
            under_target += 1
        doms = "/".join(d.get("domains", []))
        print(f"{d['name']:<28} {d['tier']:<6} {d['metaPercentage']:<7} {doms:<16} {m_count:<10} {status}")
    print("-" * 82)
    print(f"Total: {len(decks)} campeones · {total_m} enfrentamientos · {under_target} por debajo de {min_target}\n")


def main() -> int:
    parser = argparse.ArgumentParser(description="Actualizador automático de guías de Riftbound TCG")
    parser.add_argument("--report", action="store_true", help="Muestra tabla de cobertura de matchups por campeón")
    parser.add_argument("--validate", action="store_true", help="Valida el esquema JSON de todos los mazos")
    parser.add_argument("--scrape", action="store_true", help="Descarga y extrae guías de scripts/riftbound_sources.json")
    parser.add_argument("--sync-riftwatch", action="store_true", help="Sincroniza listas de torneos recientes (post-banlist) desde riftwatch.gg")
    parser.add_argument("--sync-card-images", action="store_true", help="Sincroniza imágenes de cartas nuevas desde Riftcodex y DotGG")
    parser.add_argument("--url", type=str, help="URL de una guía individual a importar")
    parser.add_argument("--import-decklist", type=str, help="Ruta a archivo .txt (o '-' para stdin/pbpaste) con la lista copiada de riftdecks.com")
    parser.add_argument("--deck", type=str, help="Slug del campeón destino para --url o --import-decklist (ej. irelia-blade-dancer)")
    parser.add_argument("--enrich-matrix", action="store_true", help="Sincroniza recíprocos y completa enfrentamientos contra el top del meta")
    parser.add_argument("--min-matchups", type=int, default=10, help="Mínimo de enfrentamientos objetivo por campeón (default: 10)")
    parser.add_argument("--overwrite", action="store_true", help="Permite sobrescribir matchups existentes al importar desde URL")
    parser.add_argument("--dry-run", action="store_true", help="Simula cambios sin escribir el archivo JSON")
    args = parser.parse_args()

    if not DECKS_JSON_PATH.exists():
        print(f"[ERROR] No existe {DECKS_JSON_PATH}", file=sys.stderr)
        return 1

    with DECKS_JSON_PATH.open("r", encoding="utf-8") as f:
        decks: list[dict[str, Any]] = json.load(f)

    modified = False

    if args.import_decklist:
        if not args.deck:
            print("[ERROR] Debes indicar --deck <slug> junto a --import-decklist", file=sys.stderr)
            return 2
        target = next((d for d in decks if d["slug"] == args.deck), None)
        if not target:
            print(f"[ERROR] No existe ningún campeón con slug '{args.deck}'", file=sys.stderr)
            return 2
        if args.import_decklist == "-":
            raw_list = sys.stdin.read()
        else:
            raw_list = Path(args.import_decklist).read_text(encoding="utf-8")
        target["decklist"] = parse_plaintext_decklist(raw_list, target)
        print(f"[OK] {args.deck}: decklist importada correctamente.")
        modified = True

    if args.url:
        if not args.deck:
            print("[ERROR] Debes indicar --deck <slug> junto a --url", file=sys.stderr)
            return 2
        target = next((d for d in decks if d["slug"] == args.deck), None)
        if not target:
            print(f"[ERROR] No existe ningún campeón con slug '{args.deck}'", file=sys.stderr)
            return 2
        body = fetch_url(args.url)
        if body:
            parsed = parse_guide_html(body, [d["champion"] for d in decks])
            added = merge_scraped_matchups(target, parsed, overwrite=args.overwrite)
            print(f"[OK] {args.deck}: +{added} matchups importados desde {args.url}")
            if added > 0:
                modified = True

    dotgg_images_cache: dict[str, dict[str, str]] | None = None
    if args.sync_riftwatch:
        synced, dotgg_images_cache = sync_riftwatch_decklists(decks, target_slug=args.deck)
        print(f"Sincronización Riftwatch finalizada: {synced} listas actualizadas.")
        if synced > 0:
            modified = True

    if args.sync_card_images or (args.sync_riftwatch and not args.dry_run):
        sync_card_images(decks, dotgg_images=dotgg_images_cache)

    if args.scrape:
        added = scrape_configured_sources(decks, SOURCES_JSON_PATH, overwrite=args.overwrite)
        print(f"Scraping finalizado: +{added} matchups nuevos.")
        if added > 0:
            modified = True

    if args.enrich_matrix:
        rec_added, mat_added = enrich_matchup_matrix(decks, min_matchups=args.min_matchups)
        print(
            f"Matriz enriquecida: +{rec_added} recíprocos sincronizados, "
            f"+{mat_added} enfrentamientos del top meta añadidos."
        )
        if rec_added + mat_added > 0:
            modified = True

    errors = validate_decks(decks)
    if errors:
        print("[ERROR] Validación de esquema fallida:", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1
    elif args.validate:
        print(f"[OK] Esquema válido para los {len(decks)} campeones.")

    if modified and not args.dry_run:
        with DECKS_JSON_PATH.open("w", encoding="utf-8") as f:
            json.dump(decks, f, indent=2, ensure_ascii=False)
            f.write("\n")
        print(f"[GUARDADO] Actualizado {DECKS_JSON_PATH}")
    elif modified and args.dry_run:
        print("[DRY-RUN] Cambios simulados correctamente (archivo no modificado).")

    if args.report or not any(
        [
            args.validate,
            args.scrape,
            args.enrich_matrix,
            args.url,
            args.import_decklist,
            args.sync_riftwatch,
            args.sync_card_images,
        ]
    ):
        print_report(decks, args.min_matchups)

    return 0


if __name__ == "__main__":
    sys.exit(main())
