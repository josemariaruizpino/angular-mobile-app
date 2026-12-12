#!/usr/bin/env python3
"""
Pokémon TCG Standard Meta & Limitless TCG Decklist Sync
=======================================================

Sincroniza los principales arquetipos del metagame Standard de Pokémon TCG desde
https://limitlesstcg.com/decks, descarga la mejor lista reciente de torneo (/decks/list/<id>)
y guarda las 60 cartas exactas (Pokémon, Trainer, Energy) con sus imágenes oficiales
de alta resolución (_SM.png) en el CDN de Limitless.

Uso:
  python3 scripts/update_pokemon.py --sync --validate --report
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
DECKS_JSON_PATH = ROOT_DIR / "src" / "app" / "core" / "data" / "pokemon-decks.json"
IMAGES_JSON_PATH = ROOT_DIR / "src" / "app" / "core" / "data" / "pokemon-card-images.json"

USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)

# Metadata estratégica en español para los arquetipos top de Limitless TCG
ARCHETYPE_META: dict[str, dict[str, Any]] = {
    "dragapult": {
        "types": ["Dragon", "Psychic"],
        "archetypeType": "Midrange",
        "gameplan": "Repartir contadores de daño con Phantom Dive de Dragapult ex para tomar múltiples premios en un solo turno mientras Budew/Munkidori frenan al rival.",
        "description": "El rey indiscutible del formato Standard. Dragapult ex combina robo constante con Drakloak, presión de contadores de daño a la Banca y turnos de 4 premios que castigan cualquier evolución en preparación.",
        "proTips": [
            "Prioriza evolucionar 2-3 Drakloak en banca antes de atacar para asegurar motor de robo durante toda la partida.",
            "Distribuye los 6 contadores de daño de Phantom Dive pensando en futuros turnos de múltiples premios.",
            "Usa a Budew en los primeros turnos para frenar los Objetos del rival mientras montas tu mesa.",
            "Combina Munkidori con energía Siniestra para mover daño y completar KOs exactos."
        ],
    },
    "basicbox": {
        "types": ["Psychic", "Colorless"],
        "archetypeType": "Aggro",
        "gameplan": "Atacantes Básicos de respuesta rápida capaces de explotar debilidades y tomar premios desde el turno 1-2.",
        "description": "Un arquetipo caja de herramientas (Toolbox) lleno de atacantes Básicos flexibles que golpean rápido, explotan debilidades del formato y castigan mesas lentas de Fase 2.",
        "proTips": [
            "Identifica en el turno 1 qué atacante Básico ofrece el mejor intercambio de premios contra el mazo rival.",
            "Presiona desde el primer turno de ataque para impedir que mazos de evolución consoliden su banca.",
            "Administra bien tus recursos de cambio y recuperación de energía para encadenar KOs consecutivos.",
            "Evita llenar la banca con Pokémon ex de 2 premios innecesarios que faciliten la remontada rival."
        ],
    },
    "slowking": {
        "types": ["Psychic", "Water"],
        "archetypeType": "Combo",
        "gameplan": "Usar Seek Inspiration de Slowking para copiar ataques devastadores desde el tope de la baraja con solo 1 Premio en juego.",
        "description": "Mazo de 1 solo Premio basado en Slowking (Seek Inspiration). Manipula el tope de la baraja para desencadenar ataques masivos por coste mínimo y ganar el intercambio de premios contra mazos ex.",
        "proTips": [
            "Prepara siempre tu secuencia de ordenación del mazo antes de declarar Seek Inspiration.",
            "Como atacante de 1 Premio, obliga al oponente a gastar 6 turnos de ataque mientras tú tomas premios de 2 en 2.",
            "Protege tus Slowpoke en banca frente a daño en banca (Dragapult ex).",
            "Elige el ataque copiado según la mesa: daño masivo a banca contra evoluciones o KO directo a activos grandes."
        ],
    },
    "nszoroark": {
        "types": ["Darkness"],
        "archetypeType": "Midrange",
        "gameplan": "Motor de robo Trade de N's Zoroark ex combinado con ataques versátiles de los Pokémon de N para dominar cualquier fase de la partida.",
        "description": "La versatilidad hecha mazo. N's Zoroark ex ofrece uno de los mejores motores de robo del formato mientras copia ataques de la banca para adaptarse tanto a rivales rápidos como a control.",
        "proTips": [
            "Establece al menos dos N's Zoroark ex para robar cartas extra cada turno con Trade.",
            "Selecciona el atacante de N adecuado en banca según los PS y debilidades del Pokémon Activo rival.",
            "Mantén una gestión limpia de tus Energías Siniestras para no perder turnos de ataque.",
            "En partidas largas, tu consistencia superior te permite encontrar las cartas clave de cierre (Boss's Orders)."
        ],
    },
    "megaexcadrill": {
        "types": ["Fighting", "Metal"],
        "archetypeType": "Aggro",
        "gameplan": "Presión física contundente con Mega Excadrill ex, aceleración de energía Lucha y KOs directos sobre Pokémon ex.",
        "description": "Potencia bruta de tipo Lucha. Mega Excadrill ex impone una carrera de daño altísima desde los primeros turnos y castiga duramente a atacantes débiles a Lucha.",
        "proTips": [
            "Acelera energía de forma agresiva en los turnos 1-2 para presionar con Mega Excadrill ex cuanto antes.",
            "Mide bien cuándo arriesgar un Pokémon de 3 premios frente a atacantes de 1 premio.",
            "Aprovecha el daño alto para eliminar las amenazas principales antes de que el rival monte su combo.",
            "Guarda tus cartas de cambio y Gust (Boss's Orders) para rematar los últimos premios."
        ],
    },
    "hydrapple": {
        "types": ["Grass"],
        "archetypeType": "Midrange",
        "gameplan": "Acelerar Energías Planta en mesa para escalar exponencialmente el daño de Hydrapple ex y derribar cualquier amenaza de un golpe.",
        "description": "Escalado imparable de tipo Planta. Hydrapple ex acumula Energías Planta en juego para alcanzar cifras de daño capaces de hacer One-Hit KO a cualquier Pokémon ex o Mega del formato.",
        "proTips": [
            "Prioriza poblar la mesa con aceleradores de Energía Planta desde el turno 1.",
            "Calcula cuántas energías necesitas en juego para alcanzar el número mágico de KO sobre el rival.",
            "Cura daño estratégicamente para negar KOs en dos golpes de mazos midrange.",
            "Protege tus piezas de soporte en banca contra efectos de Gust."
        ],
    },
    "crustle": {
        "types": ["Grass", "Fighting"],
        "archetypeType": "Control",
        "gameplan": "Bloquear ataques de Pokémon ex mediante Mysterious Rock Inn de Crustle y ganar por desgaste o lock de mesa.",
        "description": "El muro anti-meta por excelencia. Crustle (Mysterious Rock Inn) neutraliza a los atacantes ex más populares del formato, forzando al rival a buscar respuestas específicas mientras agotas sus recursos.",
        "proTips": [
            "Identifica desde el turno 1 si el rival tiene atacantes de 1 Premio capaces de atravesar tu muro.",
            "Mantén tus Crustle sanos y con energía suficiente para castigar cada intento de rodeo.",
            "Gestiona tus cartas de disrupción de mano y estadio para privar al rival de sus salidas.",
            "Ten paciencia: el tiempo y el agotamiento de recursos juegan siempre a tu favor."
        ],
    },
    "alakazam": {
        "types": ["Psychic"],
        "archetypeType": "Combo",
        "gameplan": "Acumular una mano gigante para que Powerful Hand de Alakazam genere daño masivo desde un atacante de 1 solo Premio.",
        "description": "Un arquetipo de 1 Premio con techo de daño casi ilimitado. Alakazam (Powerful Hand) convierte el tamaño de tu mano en KOs de un golpe sobre los mayores Pokémon ex del formato.",
        "proTips": [
            "Prioriza cartas de robo que aumenten el tamaño neto de tu mano antes de atacar.",
            "Juega alrededor de cartas de disrupción de mano (Iono / Judge) manteniendo motores de robo en mesa.",
            "Saca partido de ser un atacante de 1 Premio forzando al rival a tomar 6 KOs.",
            "Cuida tu banca frente a daño residual de Dragapult ex."
        ],
    },
    "festivallead": {
        "types": ["Grass"],
        "archetypeType": "Aggro",
        "gameplan": "Atacar dos veces por turno con Festival Lead bajo el estadio Festival Grounds y buscar cualquier carta con Thwackey.",
        "description": "Velocidad, consistencia y dobles ataques por turno. Con Festival Grounds en juego y Thwackey buscando exactamente lo que necesitas cada turno, Festival Lead arrasa mesas con atacantes de 1 Premio.",
        "proTips": [
            "Mantén siempre copias de reserva de Festival Grounds para contrarrestar los estadios del rival.",
            "Usa la habilidad Boom Boom Groove de Thwackey para encadenar exactamente la pieza de combo que necesitas.",
            "Explota el doble ataque para eliminar dos objetivos de banca o derribar un Pokémon ex grande.",
            "Presiona el intercambio de premios aprovechando tu coste de 1 Premio."
        ],
    },
    "megarayquaza": {
        "types": ["Dragon", "Colorless"],
        "archetypeType": "Aggro",
        "gameplan": "Explosión de daño masivo con Mega Rayquaza ex aprovechando banca llena y aceleración de energía.",
        "description": "Uno de los atacantes más explosivos del formato. Mega Rayquaza ex convierte una banca completa en daño letal capaz de barrer cualquier Pokémon del rival desde el juego temprano.",
        "proTips": [
            "Maximiza tu banca rápidamente en los primeros turnos para desbloquear el techo de daño de Mega Rayquaza ex.",
            "Cuidado con los estadios que reducen el tamaño de banca: guarda siempre una respuesta.",
            "Asegura un flujo constante de aceleración de energía para no perder ritmo tras un KO.",
            "Cierra rápido antes de que mazos de 1 Premio ganen la carrera de premios."
        ],
    },
    "megalucario": {
        "types": ["Fighting"],
        "archetypeType": "Tempo",
        "gameplan": "Ataques ultraeficientes de tipo Lucha con Mega Lucario ex para dominar el tempo y castigar debilidades clave.",
        "description": "Velocidad y contundencia en tipo Lucha. Mega Lucario ex presiona con costes de energía reducidos y gran consistencia en el medio juego.",
        "proTips": [
            "Aprovecha el bajo coste de ataque de Mega Lucario ex para mantener presión constante.",
            "Usa Gust en el momento justo para castigar Pokémon de soporte en banca.",
            "Vigila tu debilidad Psíquica contra Dragapult ex y Alakazam.",
            "Mantén opciones de recuperación para encadenar atacantes."
        ],
    },
    "dhelmise": {
        "types": ["Grass", "Psychic"],
        "archetypeType": "Tempo",
        "gameplan": "Golpes evasivos y control de ritmo con Dhelmise (Hide n' Sneak) para descolocar los turnos del rival.",
        "description": "Un arquetipo técnico de 1 Premio que aprovecha Dhelmise (Hide n' Sneak) para atacar y castigar al oponente sin conceder premios fáciles.",
        "proTips": [
            "Secuencia tus cambios y ataques para dejar al rival sin objetivos rentables en el puesto activo.",
            "Explota tu ventaja de 1 Premio contra mazos dependientes de Pokémon ex.",
            "Mantén presión constante sobre las piezas de soporte rivales.",
            "Gestiona bien tus energías para no perder ningún turno de ataque."
        ],
    },
    "rocketshonchkrow": {
        "types": ["Darkness", "Colorless"],
        "archetypeType": "Tempo",
        "gameplan": "Sinergias del Team Rocket con Honchkrow y Porygon2 para controlar el ritmo y castigar la mano/mesa rival.",
        "description": "El regreso del Team Rocket al competitivo. Combina la disrupción de Rocket's Honchkrow con la consistencia de Porygon2 para generar ventaja táctica turno tras turno.",
        "proTips": [
            "Establece tu motor de soporte temprano para maximizar las sinergias del Team Rocket.",
            "Castiga manos grandes y bancas vulnerables en el momento oportuno.",
            "Alterna presión de premios con disrupción para desarmar el plan rival.",
            "Prioriza eliminar el motor de robo del oponente con Gust."
        ],
    },
    "megasharpedo": {
        "types": ["Darkness"],
        "archetypeType": "Aggro",
        "gameplan": "Presión agresiva de tipo Siniestro con Mega Sharpedo ex para cerrar partidas a toda velocidad.",
        "description": "Un depredador puro de tipo Siniestro. Mega Sharpedo ex ataca rápido, castiga debilidades Psíquicas y obliga al rival a defenderse desde el turno 2.",
        "proTips": [
            "Aprovecha tu ventaja de tipo contra mazos Psíquicos del meta.",
            "Acelera Energías Siniestras desde el inicio para mantener un ritmo imparable.",
            "No dejes respirar a mazos de evolución: usa Gust agresivamente.",
            "Cierra los últimos premios antes de que el rival recupere el control."
        ],
    },
}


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
            "Accept": "text/html,application/xhtml+xml,*/*",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout, context=_ssl_ctx()) as resp:
            return resp.read().decode("utf-8", errors="replace")
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        print(f"  [WARN] Error descargando {url}: {exc}")
        return None


def parse_limitless_meta(limit: int = 14) -> list[dict[str, Any]]:
    """Extrae el top del metagame Standard desde https://limitlesstcg.com/decks."""
    body = fetch_url("https://limitlesstcg.com/decks", timeout=20)
    if not body:
        raise RuntimeError("No se pudo descargar https://limitlesstcg.com/decks")

    archetypes: list[dict[str, Any]] = []
    seen_ids: set[str] = set()

    # Cada fila de tabla tiene href="/decks/<id>", nombre, puntos y porcentaje
    for m in re.finditer(r'<tr>(.*?)</tr>', body, re.S):
        row = m.group(1)
        id_m = re.search(r'href="/decks/(\d+)"[^>]*>(.*?)</a>', row, re.S)
        if not id_m:
            continue
        deck_id = id_m.group(1)
        if deck_id in seen_ids:
            continue
        seen_ids.add(deck_id)

        raw_name = html.unescape(re.sub(r"<[^>]+>", " ", id_m.group(2)))
        name = re.sub(r"\s+", " ", raw_name).strip()
        pct_m = re.search(r"(\d+\.\d+%)", row)
        pts_m = re.search(r"<td[^>]*>(\d+)</td>\s*<td[^>]*>\d+\.\d+%", row)

        pct = pct_m.group(1) if pct_m else "1.0%"
        pts = int(pts_m.group(1)) if pts_m else 100

        archetypes.append(
            {
                "limitless_id": deck_id,
                "name": name,
                "metaPercentage": pct,
                "metaCount": pts,
                "archetype_url": f"https://limitlesstcg.com/decks/{deck_id}",
            }
        )
        if len(archetypes) >= limit:
            break

    return archetypes


def upgrade_limitless_img(url: str) -> str:
    """Actualiza _XS.png a _SM.png (367x512) para una vista nítida en hover y Modo Visual."""
    return re.sub(r"_XS\.png$", "_SM.png", url)


def fetch_best_tournament_list(arch: dict[str, Any]) -> dict[str, Any] | None:
    """Descarga la página del arquetipo en Limitless y extrae la primera lista de torneo de 60 cartas."""
    arch_html = fetch_url(arch["archetype_url"], timeout=20)
    if not arch_html:
        return None

    list_ids = list(dict.fromkeys(re.findall(r'href="/decks/list/(\d+)"', arch_html)))
    if not list_ids:
        return None

    # Probar las primeras 3 listas de torneo hasta obtener una lista completa de 60 cartas
    for lid in list_ids[:3]:
        list_url = f"https://limitlesstcg.com/decks/list/{lid}"
        lpage = fetch_url(list_url, timeout=20)
        if not lpage:
            continue

        title_m = re.search(r"<title>(.*?)</title>", lpage, re.S)
        page_title = html.unescape(title_m.group(1)).strip() if title_m else arch["name"]
        # Ejemplo: "Dragapult by Rafael Masuko – Limitless"
        player_m = re.search(r"\bby\s+([^–\-|]+)", page_title)
        player_name = player_m.group(1).strip() if player_m else ""

        # Extraer evento si aparece en el enlace /tournaments/
        ev_m = re.search(r'href="/tournaments/\d+"[^>]*>(.*?)</a>', lpage, re.S)
        event_name = html.unescape(re.sub(r"<[^>]+>", "", ev_m.group(1))).strip() if ev_m else "Limitless Standard"

        pokemon: list[dict[str, Any]] = []
        trainers: list[dict[str, Any]] = []
        energy: list[dict[str, Any]] = []
        card_images: dict[str, dict[str, str]] = {}

        card_pat = re.compile(
            r'<div class="decklist-card"[^>]*'
            r'data-set="([^"]*)"[^>]*data-number="([^"]*)"[^>]*'
            r'data-type="([^"]+)"[^>]*data-name="([^"]+)"[^>]*'
            r'data-image="([^"]+)"[^>]*>.*?'
            r'<span class="card-count">(\d+)</span>',
            re.S,
        )

        # Agrupar por nombre (sumando copias si un mazo usa 2 artes distintos de la misma carta)
        grouped: dict[str, dict[str, dict[str, Any]]] = {
            "pokemon": {},
            "trainer": {},
            "energy": {},
        }

        for cm in card_pat.finditer(lpage):
            set_code, num, ctype, raw_cname, img_url, qty_s = cm.groups()
            cname = html.unescape(raw_cname).strip()
            qty = int(qty_s)
            bucket = ctype.lower()
            if bucket not in grouped:
                bucket = "trainer"

            norm = normalize_name(cname)
            sm_img = upgrade_limitless_img(img_url)
            if norm not in card_images:
                card_images[norm] = {
                    "name": cname,
                    "url": sm_img,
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
            continue

        # Imagen hero: el Pokémon estrella (preferir ex/Mega o el Pokémon más representativo)
        hero_img = ""
        for p in pokemon:
            if any(k in p["name"].lower() for k in ("ex", "mega", "slowking", "crustle", "alakazam", "dhelmise", "honchkrow")):
                hero_img = card_images[normalize_name(p["name"])]["url"]
                break
        if not hero_img and pokemon:
            hero_img = card_images[normalize_name(pokemon[0]["name"])]["url"]

        badge = f"{event_name} · {player_name}" if player_name else event_name
        return {
            "list_url": list_url,
            "eventBadge": badge,
            "hero_img": hero_img,
            "pokemon": pokemon,
            "trainers": trainers,
            "energy": energy,
            "card_images": card_images,
        }

    return None


def match_meta_profile(name: str) -> dict[str, Any]:
    norm = normalize_name(name)
    for key, profile in ARCHETYPE_META.items():
        if key in norm:
            return profile
    return {
        "types": ["Colorless"],
        "archetypeType": "Midrange",
        "gameplan": f"Estrategia competitiva de Standard centrada en {name} para optimizar el intercambio de 6 Premios.",
        "description": f"Arquetipo competitivo del metagame Standard de Pokémon TCG basado en {name}, con lista verificada de torneos en Limitless TCG.",
        "proTips": [
            "Establece tu motor de robo y búsqueda de Pokémon en los turnos 1-2.",
            "Planifica tu mapa de 6 Premios desde el inicio de la partida.",
            "Usa Boss's Orders / Counter Catcher para castigar piezas de soporte en banca.",
            "Gestiona tus energías y recuperaciones pensando en los últimos 2 premios."
        ],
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
    if score >= 1:
        return "favorable"
    if score <= -1:
        return "unfavorable"
    return "even"


def build_matchups(decks: list[dict[str, Any]]) -> None:
    """Construye planes de emparejamiento (Setup Prioritario y Objetivos Clave) para cada arquetipo."""
    for deck in decks:
        dl = deck["decklist"]
        key_pokes = dl["pokemon"][:3]
        key_trainers = [
            t for t in dl["trainers"]
            if any(k in t["name"].lower() for k in ("boss", "iono", "buddy", "nest", "ultra", "catcher", "arven", "lillie", "crispin"))
        ][:2] or dl["trainers"][:2]

        matchups: list[dict[str, Any]] = []
        for opp in decks[:12]:
            is_mirror = opp["slug"] == deck["slug"]
            vs_name = f"{opp['name']} (Mirror)" if is_mirror else opp["name"]
            diff = "even" if is_mirror else estimate_difficulty(deck, opp)

            in_cards = [
                {
                    "cardName": c["name"],
                    "quantity": c["quantity"],
                    "role": "in",
                    "reason": f"Pieza central de setup y presión frente a {opp['name']}.",
                }
                for c in (key_pokes[:2] + key_trainers[:1])
            ]
            out_cards = [
                {
                    "cardName": c["name"],
                    "quantity": c["quantity"],
                    "role": "out",
                    "reason": f"Carta táctica clave para girar el intercambio de premios contra {opp['name']}.",
                }
                for c in key_trainers[:2]
            ]

            role_label = (
                "Mirror técnico"
                if is_mirror
                else ("Presión de Premios" if deck["archetypeType"] in ("Aggro", "Tempo") else "Setup / Control")
            )
            tips = [
                f"Traza tu ruta de 6 Premios frente a {opp['name']} ({'/'.join(opp['types'])}) antes de bajar Pokémon ex vulnerables a la banca.",
                (
                    "Presiona desde el turno 2 para castigar su fase de evolución."
                    if deck["archetypeType"] in ("Aggro", "Tempo")
                    else "Asegura tu motor de robo en banca y prepara turnos decisivos de múltiples premios."
                ),
                f"Prioriza encontrar {in_cards[0]['cardName']} en los primeros turnos para estabilizar el cruce."
                if in_cards
                else "Cuida la secuenciación de tus Partidarios desde turno 1.",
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
        dl = d["decklist"]
        total = sum(c["quantity"] for s in ("pokemon", "trainers", "energy") for c in dl[s])
        if total != 60:
            errors.append(f"{d['slug']}: debe tener exactamente 60 cartas (tiene {total})")
        for s in ("pokemon", "trainers", "energy"):
            for c in dl[s]:
                if normalize_name(c["name"]) not in images:
                    errors.append(f"{d['slug']}: falta imagen para '{c['name']}'")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description="Sincronizador de datos de Pokémon TCG (Limitless TCG)")
    parser.add_argument("--sync", action="store_true", help="Descarga top decks Standard e imágenes desde limitlesstcg.com")
    parser.add_argument("--validate", action="store_true", help="Valida 60 cartas exactas y 100% de imágenes")
    parser.add_argument("--report", action="store_true", help="Muestra resumen del metagame")
    args = parser.parse_args()

    if args.sync:
        print("[Pokémon] Descargando metagame Standard desde https://limitlesstcg.com/decks ...")
        meta_archs = parse_limitless_meta(limit=14)
        print(f"[Pokémon] Encontrados {len(meta_archs)} arquetipos top. Descargando listas de torneo...")

        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
            fetched_lists = list(pool.map(fetch_best_tournament_list, meta_archs))

        decks: list[dict[str, Any]] = []
        all_images: dict[str, dict[str, str]] = {}

        for idx, (arch, tlist) in enumerate(zip(meta_archs, fetched_lists)):
            if not tlist:
                print(f"  [SKIP] {arch['name']}: sin lista de 60 cartas encontrada")
                continue
            profile = match_meta_profile(arch["name"])
            slug = re.sub(r"[^a-z0-9]+", "-", arch["name"].lower().replace("'", "")).strip("-")
            tier = "S" if idx < 4 else ("A" if idx < 9 else "B")

            all_images.update(tlist["card_images"])
            key_cards = [c["name"] for c in tlist["pokemon"][:4]] + [c["name"] for c in tlist["trainers"][:2]]

            decks.append(
                {
                    "id": slug,
                    "slug": slug,
                    "name": arch["name"],
                    "tier": tier,
                    "metaPercentage": arch["metaPercentage"],
                    "metaCount": arch["metaCount"],
                    "imageUrl": tlist["hero_img"],
                    "types": profile["types"],
                    "archetypeType": profile["archetypeType"],
                    "eventBadge": tlist["eventBadge"],
                    "gameplan": profile["gameplan"],
                    "description": profile["description"],
                    "decklistUrl": tlist["list_url"],
                    "decklistSource": "Limitless TCG",
                    "keyCards": key_cards[:6],
                    "decklist": {
                        "pokemon": tlist["pokemon"],
                        "trainers": tlist["trainers"],
                        "energy": tlist["energy"],
                    },
                    "maybeboard": [
                        {
                            "name": c["name"],
                            "note": "Carta técnica flexible en el formato Standard; ajusta copias según la presencia de Dragapult ex o mazos de 1 Premio.",
                        }
                        for c in (tlist["trainers"][:2] + tlist["pokemon"][-2:])[:4]
                    ],
                    "proTips": profile["proTips"],
                    "matchups": [],
                }
            )

        build_matchups(decks)
        all_images = dict(sorted(all_images.items()))

        DECKS_JSON_PATH.parent.mkdir(parents=True, exist_ok=True)
        DECKS_JSON_PATH.write_text(json.dumps(decks, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        IMAGES_JSON_PATH.write_text(json.dumps(all_images, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"[GUARDADO] {len(decks)} arquetipos en {DECKS_JSON_PATH}")
        print(f"[GUARDADO] {len(all_images)} imágenes oficiales en {IMAGES_JSON_PATH}")
    else:
        decks = json.loads(DECKS_JSON_PATH.read_text(encoding="utf-8"))
        all_images = json.loads(IMAGES_JSON_PATH.read_text(encoding="utf-8"))

    if args.validate:
        errors = validate_decks(decks, all_images)
        if errors:
            print("[ERROR] Validación fallida:", file=sys.stderr)
            for e in errors:
                print(f"  - {e}", file=sys.stderr)
            return 1
        print(f"[OK] Esquema, 60 cartas exactas y 100% de imágenes válidos para {len(decks)} mazos de Pokémon TCG.")

    if args.report or not (args.sync or args.validate):
        print(f"\n{'ARQUETIPO':<30} {'TIER':<5} {'META':<8} {'PKM':<4} {'TRN':<4} {'ENE':<4} {'TOTAL'}")
        print("-" * 68)
        for d in decks:
            dl = d["decklist"]
            p = sum(c["quantity"] for c in dl["pokemon"])
            t = sum(c["quantity"] for c in dl["trainers"])
            e = sum(c["quantity"] for c in dl["energy"])
            print(f"{d['name']:<30} {d['tier']:<5} {d['metaPercentage']:<8} {p:<4} {t:<4} {e:<4} {p+t+e}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
