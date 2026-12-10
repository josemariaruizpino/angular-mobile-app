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
import html
import json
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
SOURCES_JSON_PATH = ROOT_DIR / "scripts" / "riftbound_sources.json"

VALID_DOMAINS = {"Fury", "Calm", "Mind", "Body", "Chaos", "Order"}
VALID_TIERS = {"S", "A", "B"}
VALID_ARCHETYPES = {"Aggro", "Tempo", "Midrange", "Control", "Combo"}
VALID_DIFFICULTIES = {"favorable", "even", "unfavorable"}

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


def fetch_url(url: str, timeout: int = 12) -> str | None:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9,es;q=0.8",
        },
    )
    ctx = ssl.create_default_context()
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
    return errors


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
    parser.add_argument("--url", type=str, help="URL de una guía individual a importar")
    parser.add_argument("--deck", type=str, help="Slug del campeón destino para --url (ej. nasus-curator-of-the-sands)")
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

    if args.report or not any([args.validate, args.scrape, args.enrich_matrix, args.url]):
        print_report(decks, args.min_matchups)

    return 0


if __name__ == "__main__":
    sys.exit(main())
