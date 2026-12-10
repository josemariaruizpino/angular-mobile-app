import { Injectable, computed, signal } from '@angular/core';
import { RiftboundDeck, RiftboundDomain } from '../models/riftbound.model';

@Injectable({
  providedIn: 'root'
})
export class RiftboundService {
  private readonly _decks = signal<RiftboundDeck[]>([
    {
      id: 'irelia-blade-dancer',
      slug: 'irelia-blade-dancer',
      name: 'Irelia, Blade Dancer',
      champion: 'Irelia',
      tier: 'A',
      metaPercentage: '13.2%',
      metaCount: 248,
      imageUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Irelia_0.jpg',
      domains: ['Calm', 'Chaos'],
      archetypeType: 'Tempo',
      legendAbility: 'Al elegir una unidad aliada, puedes agotar a Irelia y pagar 1 Runa (Calm o Chaos) para enderezar (Ready) esa unidad.',
      runes: '6x Calm Rune · 6x Chaos Rune',
      battlefields: ['Obelisk of Power', 'Sunken Temple', 'The Dreaming Tree'],
      author: 'RiftMana / Mobalytics',
      decklistUrl: 'https://riftmana.com',
      decklistSource: 'RiftMana',
      description: 'Arquetipo Tempo / "Protect the Queen" de altísimo techo de habilidad. Combina trucos de combate baratos, movilidad entre battlefields y efectos de Ready mediante la habilidad de Leyenda para dominar los combates con Irelia, Fervent.',
      keyCards: [
        'Irelia, Fervent',
        'Defiant Dance',
        'En Garde',
        'Discipline',
        'Ride the Wind',
        'Not So Fast',
        'Tideturner',
        'Stellacorn Herder',
        'Draven, Audacious',
        'Guardian Angel',
        'Boots of Swiftness'
      ],
      sideboardCards: [
        'Adaptatron',
        'Hard Bargain',
        'Rebuke',
        'Defy',
        'Wind Wall',
        'Flash',
        'Sneaky Deckhand',
        'Stellacorn Herder'
      ],
      maybeboard: [
        { name: "Zhonya's Hourglass", note: 'Protección extra frente a removal masivo cuando Guardian Angel se queda corto.' },
        { name: 'Wind Wall', note: 'Contrahechizo clave si el metagame local abusa de hechizos de daño y barridos de alto coste.' },
        { name: 'Navori Scout', note: 'Presión temprana adicional contra control lento como Kai\'Sa o Ornn.' },
        { name: "An Offer You Can't Refuse", note: 'Disrupción barata para cortar turnos explosivos de Kennen o combo.' },
        { name: 'The Syren', note: 'Gear de movilidad que abre ángulos de conquista sorpresa en partidas trabadas.' }
      ],
      proTips: [
        'No hagas over-sideboard: Irelia funciona como un motor de precisión. Cambia como máximo entre 3 y 5 cartas por emparejamiento sin recortar nunca tu núcleo de trucos y movilidad (Defiant Dance, Discipline, Ride the Wind).',
        'Juega siempre con runas abiertas: Dejar 1-2 runas Calm/Chaos disponibles en el turno rival obliga al oponente a respetar Not So Fast, Defy y tu habilidad de Leyenda antes de comprometer removal.',
        'Maximiza el timing de Ready: Usa la habilidad de Irelia en medio de los combates (showdowns) para atacar, forzar malos bloqueos y volver a enderezar la unidad para defender o amenazar una doble conquista.',
        'Evalúa si el rival hace objetivo (Target): Contra mazos de control con hechizos que no hacen objetivo directo a tus unidades, saca copias de protección reactiva (Defy / Not So Fast) y mete respuestas planas como Hard Bargain.',
        'Respeta el orden Play/Draw: Saliendo primero puedes dictar el ritmo con Irelia, Fervent y Tideturner; saliendo segundo prioriza manos con interacción barata y Lonely Poro para no ceder battlefields gratis.',
        'Protege tus Gears clave: Boots of Swiftness y Guardian Angel multiplican el techo del mazo; no los bajes en mesa sin plan frente a rivales con Adaptatron o hate de gears.'
      ],
      matchups: [
        {
          vsDeckName: 'Draven (Glorious Executioner)',
          difficulty: 'even',
          role: 'Tempo',
          inCards: [
            { cardName: 'Rebuke', quantity: 2, role: 'in', reason: 'Frena sus turnos explosivos de conquista y castiga amenazas pesadas como Ferrous Forerunner.' },
            { cardName: 'Flash', quantity: 1, role: 'in', reason: 'Permite esquivar sus trucos de combate, Spinning Axe y Rebuke rivales.' },
            { cardName: 'Stellacorn Herder', quantity: 1, role: 'in', reason: 'Cuerpo sólido que bloquea bien y estabiliza la mesa media.' }
          ],
          outCards: [
            { cardName: 'Lonely Poro', quantity: 2, role: 'out', reason: 'Draven saca ventaja gratuita robando carta al ganar combates fáciles contra Lonely Poro.' },
            { cardName: 'Defy', quantity: 1, role: 'out', reason: 'Menos objetivos críticos que frente a control puro.' },
            { cardName: 'Gust', quantity: 1, role: 'out', reason: 'Menor impacto frente a sus unidades agresivas con prisa.' }
          ],
          gameplayTips: [
            'Nunca regales combates favorables a Draven: cada combate que gana le roba una carta por su habilidad de Leyenda.',
            'Usa Ride the Wind y Fight or Flight para esquivar sus unidades fuertes y conquistar los battlefields vacíos.',
            'Guarda Rebuke para sus turnos de presión con Ferrous Forerunner o Darius, Trifarian.'
          ]
        },
        {
          vsDeckName: "Kai'Sa (Fury · Mind)",
          difficulty: 'even',
          role: 'Tempo / Aggro',
          inCards: [
            { cardName: 'Hard Bargain', quantity: 1, role: 'in', reason: 'Responde a hechizos de alto coste que no hacen objetivo directo, como Time Warp o barridos.' },
            { cardName: 'Defy', quantity: 1, role: 'in', reason: 'Refuerza la línea de contrahechizos frente a su cadena de removal e Icathian Rain.' },
            { cardName: 'Sneaky Deckhand', quantity: 2, role: 'in', reason: 'Añade presión proactiva para cerrar antes de sus turnos de Time Warp.' }
          ],
          outCards: [
            { cardName: 'Lonely Poro', quantity: 2, role: 'out', reason: 'Demasiado lento y vulnerable a daño dividido de Icathian Rain.' },
            { cardName: 'Rebuke', quantity: 1, role: 'out', reason: 'Kai\'Sa juega orientado a hechizos más que a mesas masivas tempranas.' },
            { cardName: 'Charm', quantity: 1, role: 'out', reason: 'Recorte menor para dar entrada a disrupción.' }
          ],
          gameplayTips: [
            'No te metas en una guerra de desgaste larga: su habilidad de Leyenda le da economía infinita en hechizos.',
            'Presiona dos battlefields en paralelo usando movilidad para rodear The Dreaming Tree.',
            'Guarda siempre una respuesta (Defy o Hard Bargain) para cortar el turno de Time Warp o proteger a Irelia de Icathian Rain.'
          ]
        },
        {
          vsDeckName: 'Ornn (Mind · Calm)',
          difficulty: 'even',
          role: 'Aggro / Tempo',
          inCards: [
            { cardName: 'Adaptatron', quantity: 2, role: 'in', reason: 'MVP del emparejamiento: al conquistar destruye sus Gears clave (Sprite Fountain, Seal of Focus, Brutalizer) mientras se bufa.' },
            { cardName: 'Defy', quantity: 1, role: 'in', reason: 'Corta sus hechizos defensivos y de escalado en juego medio.' },
            { cardName: 'Hard Bargain', quantity: 1, role: 'in', reason: 'Detiene sus jugadas de alto impacto sin targeting.' }
          ],
          outCards: [
            { cardName: 'Lonely Poro', quantity: 2, role: 'out', reason: 'Irrelevante contra unidades equipadas de alto Poder (Might).' },
            { cardName: 'Fight or Flight', quantity: 1, role: 'out', reason: 'Menor valor frente a tableros con múltiples unidades enderezadas como Pit Crew.' },
            { cardName: 'Gust', quantity: 1, role: 'out', reason: 'Devolver unidades que generan valor al entrar o con Gear suele favorecer a Ornn.' }
          ],
          gameplayTips: [
            'Ornn te supera si la partida se alarga; imprime un reloj rápido desde turno 2.',
            'Prioriza conquistar con Adaptatron para desmantelar Sprite Fountain o Seal of Focus cuanto antes.',
            'Cuenta siempre el Power libre de la Leyenda de Ornn antes de entrar en combate, ya que puede equipar trucos a coste reducido.'
          ]
        },
        {
          vsDeckName: 'Kennen (Order · Chaos)',
          difficulty: 'unfavorable',
          role: 'Tempo / Control',
          inCards: [
            { cardName: 'Defy', quantity: 1, role: 'in', reason: 'Corta Lightning Rush, Last Rites o hechizos de tempo clave.' },
            { cardName: 'Flash', quantity: 1, role: 'in', reason: 'Permite responder a sus emboscadas desde fuera de la mano y Gust.' },
            { cardName: 'Rebuke', quantity: 1, role: 'in', reason: 'Detiene turnos explosivos con Rhasa the Sunderer o Nocturne, Horrifying.' },
            { cardName: 'Hard Bargain', quantity: 1, role: 'in', reason: 'Respuestas a sus bombas de cierre como The Harrowing.' }
          ],
          outCards: [
            { cardName: 'Stellacorn Herder', quantity: 2, role: 'out', reason: 'Demasiado lento frente a los giros de tempo de Kennen.' },
            { cardName: 'Boots of Swiftness', quantity: 1, role: 'out', reason: 'Lento de equipar bajo presión constante de Gust y Assault 2.' },
            { cardName: 'Lonely Poro', quantity: 1, role: 'out', reason: 'Ajuste para maximizar interacción barata.' }
          ],
          gameplayTips: [
            'Emparejamiento exigente: vigila constantemente su pila de descarte (Trash) para anticipar cuándo Rhasa the Sunderer entra barato.',
            'Respeta Assault 2 de su Leyenda cuando juegue cartas desde fuera de la mano (Lightning Rush, cartas boca abajo).',
            'Evita bajar a Irelia sin respaldo de Not So Fast o Flash: un Gust bien tirado te destruye el ritmo.'
          ]
        },
        {
          vsDeckName: 'Vex (Calm · Chaos)',
          difficulty: 'even',
          role: 'Tempo / Midrange',
          inCards: [
            { cardName: 'Hard Bargain', quantity: 1, role: 'in', reason: 'Contrarresta sus barridos y hechizos de control de alto coste.' },
            { cardName: 'Defy', quantity: 1, role: 'in', reason: 'Corta Back Off y Switcheroo cuando intentas romper un battlefield retenido.' },
            { cardName: 'Sneaky Deckhand', quantity: 2, role: 'in', reason: 'Ayuda a disputar los battlefields temprano antes de que Vex active su motor de Holding.' }
          ],
          outCards: [
            { cardName: 'Rebuke', quantity: 1, role: 'out', reason: 'Vex juega defensivo y rara vez sobreextiende agresivamente.' },
            { cardName: 'Fight or Flight', quantity: 1, role: 'out', reason: 'Sus trucos como Back Off castigan movimientos telegrafiados.' },
            { cardName: 'Draven, Audacious', quantity: 1, role: 'out', reason: 'Lento frente a su densidad de bounces y control.' },
            { cardName: 'Lonely Poro', quantity: 1, role: 'out', reason: 'Ajuste de curva.' }
          ],
          gameplayTips: [
            'No dejes que Vex mantenga (Hold) un battlefield sin oposición en turnos 2-3 o su ventaja de cartas será inalcanzable.',
            'Juega alrededor de Back Off conservando Defy o Not So Fast para el turno en que fuerces la ruptura.',
            'Guardian Angel es oro puro aquí para mantener presencia en mesa sin regalar 2x1.'
          ]
        },
        {
          vsDeckName: 'Azir / Mazos de Gears',
          difficulty: 'favorable',
          role: 'Tempo',
          inCards: [
            { cardName: 'Adaptatron', quantity: 2, role: 'in', reason: 'Limpia sus gears y motores de valor al conquistar mientras escala su propio cuerpo.' },
            { cardName: 'Sneaky Deckhand', quantity: 2, role: 'in', reason: 'Presiona los battlefields antes de que monten su tablero ancho.' }
          ],
          outCards: [
            { cardName: 'Defy', quantity: 2, role: 'out', reason: 'Poca densidad de hechizos críticos que necesiten contrahechizo.' },
            { cardName: 'Gust', quantity: 1, role: 'out', reason: 'Débil frente a tokens y unidades baratas.' },
            { cardName: 'Rebuke', quantity: 1, role: 'out', reason: 'Ajuste de eficiencia.' }
          ],
          gameplayTips: [
            'Adaptatron es la pieza central post-banquillo: busca manos agresivas para conquistar cuanto antes y destruir sus gears.',
            'Usa el Ready de Irelia para limpiar fichas y seguir presionando el marcador sin perder la iniciativa.'
          ]
        },
        {
          vsDeckName: 'Lillia (Hyper-Aggro Sprites)',
          difficulty: 'even',
          role: 'Control / Tempo',
          inCards: [
            { cardName: 'Rebuke', quantity: 2, role: 'in', reason: 'Frena sus oleadas de Sprites y evita que puntúe 2 puntos por turno.' },
            { cardName: 'Stellacorn Herder', quantity: 1, role: 'in', reason: 'Bloqueador sólido que sobrevive a sus trucos baratos.' },
            { cardName: 'Flash', quantity: 1, role: 'in', reason: 'Emboscada instantánea para castigar ataques confiados.' }
          ],
          outCards: [
            { cardName: 'Hard Bargain', quantity: 1, role: 'out', reason: 'Demasiado lento contra su curva ultrabaja.' },
            { cardName: 'Draven, Audacious', quantity: 1, role: 'out', reason: 'Lento si estás a la defensiva en turnos 1-3.' },
            { cardName: 'Boots of Swiftness', quantity: 1, role: 'out', reason: 'Priorizamos cuerpos e interacción inmediata.' },
            { cardName: 'Defy', quantity: 1, role: 'out', reason: 'Recorte menor contra mazo centrado en unidades.' }
          ],
          gameplayTips: [
            'Tu rol cambia a control en los primeros 3 turnos: impide que Lillia alcance 6 puntos rápido.',
            'En Garde y Defiant Dance te dan intercambios muy favorables contra sus tokens de Sprite.',
            'Una vez frenado el empuje inicial, tus cartas individuales superan por mucho a las suyas.'
          ]
        },
        {
          vsDeckName: 'Irelia, Blade Dancer (Mirror)',
          difficulty: 'even',
          role: 'Tempo',
          inCards: [
            { cardName: 'Flash', quantity: 1, role: 'in', reason: 'Rompe la simetría en los combates y te da iniciativa sorpresa.' },
            { cardName: 'Defy', quantity: 1, role: 'in', reason: 'Ganar la guerra de pila en el turno clave decide el mirror.' },
            { cardName: 'Sneaky Deckhand', quantity: 1, role: 'in', reason: 'Presión temprana para forzar al rival a gastar sus runas defensivas.' }
          ],
          outCards: [
            { cardName: 'Lonely Poro', quantity: 2, role: 'out', reason: 'Bajo impacto en un duelo decidido por trucos y tempo.' },
            { cardName: 'The Syren', quantity: 1, role: 'out', reason: 'Demasiado lento cuando ambos jugadores pelean por cada runa.' }
          ],
          gameplayTips: [
            'El mirror lo gana quien mejor gestione las runas abiertas: el primer jugador en gastar todo su maná suele ser castigado.',
            'Nunca dejes a tu Irelia, Fervent en un battlefield sin protección frente a Fight or Flight o Gust.',
            'Responde siempre al último truco en la pila en vez de apresurarte a disparar tu habilidad de Leyenda.'
          ]
        }
      ]
    },
    {
      id: 'kaisa-daughter-of-the-void',
      slug: 'kaisa-daughter-of-the-void',
      name: "Kai'Sa, Daughter of the Void",
      champion: "Kai'Sa",
      tier: 'S',
      metaPercentage: '14.8%',
      metaCount: 278,
      imageUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Kaisa_0.jpg',
      domains: ['Fury', 'Mind'],
      archetypeType: 'Control',
      legendAbility: 'Reacción: Agota a Kai\'Sa para añadir 1 Power de cualquier dominio, usable exclusivamente para jugar hechizos.',
      runes: '6x Fury Rune · 6x Mind Rune',
      battlefields: ['The Dreaming Tree', 'Obelisk of Power', 'Targon’s Peak'],
      author: 'Riftbound.gg / Decklab',
      decklistUrl: 'https://riftbound.gg',
      decklistSource: 'Riftbound.gg',
      description: 'Pilar absoluto del formato S-Tier. Control-tempo basado en cadenas de hechizos subvencionadas por su habilidad de Leyenda, limpieza de mesa con Icathian Rain y turnos encadenados explosivos con Time Warp.',
      keyCards: [
        "Kai'Sa, Survivor",
        "Kai'Sa, Evolutionary",
        'Time Warp',
        'Icathian Rain',
        'The Empyrean',
        'Falling Star',
        'Stupefy',
        'Legion Rearguard'
      ],
      sideboardCards: [
        'Stupefy',
        'Falling Star',
        'Thermo Beam',
        'Defy',
        'Imperial Decree',
        'The Empyrean'
      ],
      maybeboard: [
        { name: 'Thermo Beam', note: 'Removal escalable ideal para limpiar amenazas gigantes de Ornn o Draven.' },
        { name: 'Imperial Decree', note: 'Cierre de control definitivo contra mesas muy pobladas.' },
        { name: 'Void Seeker', note: 'Flexibilidad de daño directo y robo en listas más orientadas a combo.' }
      ],
      proTips: [
        'Optimiza la economía de Leyenda: Recuerda que el Power gratis de Kai\'Sa solo sirve para hechizos. Usa tus runas naturales para bajar unidades y guarda la habilidad de Leyenda estrictamente para hechizos y reacciones.',
        'Juega defensivo al principio: No te precipites a conquistar battlefields en turnos 1-2 si no puedes defender tu unidad; estabiliza primero con removal eficiente.',
        'Secuencia de The Empyrean + Time Warp: Planifica tus acciones con precisión para encadenar turnos extra y cerrar la partida desde 3-4 puntos de golpe sin ventana de respuesta rival.',
        'Icathian Rain como remate y barrido: No lo malgastes en un solo cuerpo menor si el rival aún tiene mano llena; úsalo para barrer dos amenazas o rematar el último punto.'
      ],
      matchups: [
        {
          vsDeckName: 'Irelia, Blade Dancer',
          difficulty: 'even',
          role: 'Control',
          inCards: [
            { cardName: 'Stupefy', quantity: 2, role: 'in', reason: 'Interacción barata para cortar sus cadenas de combate y proteger tus battlefields.' },
            { cardName: 'Thermo Beam', quantity: 2, role: 'in', reason: 'Elimina a Irelia, Fervent incluso si intenta bufarse con Discipline.' }
          ],
          outCards: [
            { cardName: 'The Empyrean', quantity: 1, role: 'out', reason: 'Lento si Irelia presiona con doble conquista temprana.' },
            { cardName: 'Imperial Decree', quantity: 1, role: 'out', reason: 'Vulnerable a Hard Bargain y Defy.' },
            { cardName: 'Legion Rearguard', quantity: 2, role: 'out', reason: 'Superado por sus trucos de combate.' }
          ],
          gameplayTips: [
            'Fuerza sus Defy y Not So Fast con removal barato antes de lanzar Icathian Rain o Time Warp.',
            'Utiliza The Dreaming Tree para castigar sus movimientos y obligarla a sobrecomprometer runas.'
          ]
        },
        {
          vsDeckName: 'Ornn (Mind · Calm)',
          difficulty: 'even',
          role: 'Control / Combo',
          inCards: [
            { cardName: 'Thermo Beam', quantity: 2, role: 'in', reason: 'Elimina Pit Crew o unidades bufadas con Brutalizer y Sterak\'s Gage.' },
            { cardName: 'Imperial Decree', quantity: 2, role: 'in', reason: 'Limpia su mesa resiliente de Sprites y unidades equipadas.' }
          ],
          outCards: [
            { cardName: 'Stupefy', quantity: 2, role: 'out', reason: 'Poco impacto contra amenazas con alto Might y gears.' },
            { cardName: 'Legion Rearguard', quantity: 2, role: 'out', reason: 'Bloqueado fácilmente por Sprite Fountain.' }
          ],
          gameplayTips: [
            'No intentes ganar un intercambio de recursos a base de unidades contra Ornn: apunta al combo de Time Warp.',
            'Limpia sus unidades clave antes de que acumule múltiples Gears sobre un solo cuerpo.'
          ]
        },
        {
          vsDeckName: 'Draven (Aggro / Midrange)',
          difficulty: 'favorable',
          role: 'Control',
          inCards: [
            { cardName: 'Stupefy', quantity: 2, role: 'in', reason: 'Niega su robo de Leyenda evitando que gane combates.' },
            { cardName: 'Falling Star', quantity: 2, role: 'in', reason: 'Limpia sus criaturas agresivas tempranas en un 2x1 limpio.' }
          ],
          outCards: [
            { cardName: 'The Empyrean', quantity: 2, role: 'out', reason: 'Demasiado lento bajo presión de Draven.' },
            { cardName: 'Time Warp', quantity: 1, role: 'out', reason: 'Recorte menor para priorizar supervivencia temprana.' }
          ],
          gameplayTips: [
            'Haz mulligan agresivo buscando removal de turno 1-2; sin criaturas vivas en combate, Draven se queda sin mano.',
            'Una vez estabilizado en turno 4, Icathian Rain cierra la partida de inmediato.'
          ]
        },
        {
          vsDeckName: 'Kennen (Order · Chaos)',
          difficulty: 'even',
          role: 'Control',
          inCards: [
            { cardName: 'Falling Star', quantity: 2, role: 'in', reason: 'Elimina temprano sus motores como Fizz, Trickster y Nocturne.' },
            { cardName: 'Imperial Decree', quantity: 1, role: 'in', reason: 'Respuesta limpia contra Rhasa y tableros tras The Harrowing.' }
          ],
          outCards: [
            { cardName: 'Legion Rearguard', quantity: 2, role: 'out', reason: 'Tradea mal frente a Assault 2.' },
            { cardName: 'Stupefy', quantity: 1, role: 'out', reason: 'Ajuste de curva.' }
          ],
          gameplayTips: [
            'Guarda Icathian Rain para castigar el turno en que Kennen despliegue múltiples amenazas desde el Trash.',
            'Controla sus ventanas de Empower antes de comprometer tus runas en tu propio turno.'
          ]
        },
        {
          vsDeckName: "Kai'Sa (Mirror)",
          difficulty: 'even',
          role: 'Control / Combo',
          inCards: [
            { cardName: 'The Empyrean', quantity: 1, role: 'in', reason: 'Maximiza el techo de ventaja de cartas y turnos extra.' },
            { cardName: 'Thermo Beam', quantity: 1, role: 'in', reason: 'Elimina su Kai\'Sa, Evolutionary antes de que recicle hechizos del Trash.' }
          ],
          outCards: [
            { cardName: 'Legion Rearguard', quantity: 2, role: 'out', reason: 'Bajo impacto en partidas lentas de hechizos.' }
          ],
          gameplayTips: [
            'No sobreextiendas unidades frente a Icathian Rain.',
            'Quien resuelva primero una cadena protegida de Time Warp gana el mirror.'
          ]
        }
      ]
    },
    {
      id: 'kennen-heart-of-the-tempest',
      slug: 'kennen-heart-of-the-tempest',
      name: 'Kennen, Heart of the Tempest',
      champion: 'Kennen',
      tier: 'S',
      metaPercentage: '12.4%',
      metaCount: 233,
      imageUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Kennen_0.jpg',
      domains: ['Order', 'Chaos'],
      archetypeType: 'Combo',
      legendAbility: 'Se potencia al jugar cartas desde zonas fuera de la mano (Trash, tope del mazo, boca abajo o Zona de Campeón) para otorgar Assault 2 a tus atacantes.',
      runes: '9x Chaos Rune · 3x Order Rune',
      battlefields: ['Zaun Warrens', 'Minefield', 'Shadow Temple'],
      author: 'Hextech Analytics / ShonenTCG',
      decklistUrl: 'https://riftbound.gg',
      decklistSource: 'Riftbound.gg',
      description: 'Potencia S-Tier de Chaos/Order. Abusa de cartas jugadas desde el Trash y el tope de la biblioteca (Lightning Rush, Nocturne, Rhasa the Sunderer) para generar ráfagas masivas de Assault 2 y giros explosivos.',
      keyCards: [
        'Kennen, Storm of Shuriken',
        'Nocturne, Horrifying',
        'Lightning Rush',
        'Rhasa the Sunderer',
        'Tail-Cloaked Matriarch',
        'Fizz, Trickster',
        'Seal of Discord',
        'Last Rites',
        'The Harrowing',
        'Gust'
      ],
      sideboardCards: [
        'Imperial Decree',
        'Lacerate',
        'Decree of Unity',
        "An Offer You Can't Refuse",
        'Star-Crossed',
        'Gust'
      ],
      maybeboard: [
        { name: 'The Harrowing', note: 'Bomba de juego tardío que llena el tablero desde el Trash tras llenar con Lightning Rush.' },
        { name: 'Switcheroo', note: 'Truco de tempo brutal para castigar unidades gigantes o protegidas.' },
        { name: 'Item/Gear Removal Tech', note: 'Imprescindible cuando Ornn domina el torneo local.' }
      ],
      proTips: [
        'No desperdicies recursos en potenciar tu Leyenda si está agotada y no vas a ganar un combate inmediato o presionar un battlefield.',
        'Alimenta el Trash de forma inteligente: Lightning Rush filtra el tope del mazo, dispara Nocturne y abarata a Rhasa the Sunderer en un solo movimiento.',
        'Juega alrededor de hate de cementerio / Banish (como Smite): no pongas todos tus recursos en un único turno de The Harrowing si el rival tiene cartas abiertas.',
        'En juego medio, combina Fizz, Trickster y Tail-Cloaked Matriarch para mantener presión constante sin vaciar tu mano.'
      ],
      matchups: [
        {
          vsDeckName: 'Ornn (Mind · Calm)',
          difficulty: 'unfavorable',
          role: 'Tempo / Combo',
          inCards: [
            { cardName: 'Imperial Decree', quantity: 2, role: 'in', reason: 'Limpia su mesa ancha de Pit Crew y tokens de Sprite Fountain.' },
            { cardName: 'Decree of Unity', quantity: 1, role: 'in', reason: 'Interrumpe su motor de eficiencia de Gears.' },
            { cardName: "An Offer You Can't Refuse", quantity: 2, role: 'in', reason: 'Corta sus hechizos de escalado y protege tus turnos de cierre.' }
          ],
          outCards: [
            { cardName: 'Lacerate', quantity: 2, role: 'out', reason: 'Insuficiente contra unidades equipadas con Brutalizer o Sterak\'s Gage.' },
            { cardName: 'Tail-Cloaked Matriarch', quantity: 2, role: 'out', reason: 'Demasiado lento frente a su ritmo de gears.' },
            { cardName: 'Star-Crossed', quantity: 1, role: 'out', reason: 'Ajuste de curva.' }
          ],
          gameplayTips: [
            'Es tu emparejamiento más duro (Ornn dominó regionales frente a Kennen). Debes presionar antes de que encadene Seal of Focus + Sprite Fountain.',
            'Elimina sus piezas de Gear en cuanto tengas oportunidad; si le dejas acumular Power gratis, te enterrará en valor.'
          ]
        },
        {
          vsDeckName: 'Irelia, Blade Dancer',
          difficulty: 'favorable',
          role: 'Tempo / Aggro',
          inCards: [
            { cardName: 'Gust', quantity: 2, role: 'in', reason: 'Castiga severamente la secuenciación de Irelia y sus Gears.' },
            { cardName: "An Offer You Can't Refuse", quantity: 1, role: 'in', reason: 'Corta sus trucos de combate o protecciones clave.' },
            { cardName: 'Lacerate', quantity: 1, role: 'in', reason: 'Elimina unidades tempranas antes de que se bufen.' }
          ],
          outCards: [
            { cardName: 'The Harrowing', quantity: 2, role: 'out', reason: 'Lento y vulnerable a Hard Bargain o Defy.' },
            { cardName: 'Last Rites', quantity: 2, role: 'out', reason: 'Ajuste para bajar la curva.' }
          ],
          gameplayTips: [
            'Presiona desde los primeros turnos con Nocturne y Assault 2 para obligar a Irelia a gastar sus trucos a la defensiva.',
            'Guarda Gust para el momento exacto en que Irelia comprometa runas en un combate.'
          ]
        },
        {
          vsDeckName: "Kai'Sa (Fury · Mind)",
          difficulty: 'even',
          role: 'Aggro / Combo',
          inCards: [
            { cardName: "An Offer You Can't Refuse", quantity: 2, role: 'in', reason: 'Frena Time Warp e Icathian Rain en el momento decisivo.' },
            { cardName: 'Star-Crossed', quantity: 1, role: 'in', reason: 'Mantiene el ritmo de presión y disrupción.' }
          ],
          outCards: [
            { cardName: 'Lacerate', quantity: 2, role: 'out', reason: 'Pocos objetivos prioritarios.' },
            { cardName: 'Imperial Decree', quantity: 1, role: 'out', reason: 'Kai\'Sa juega pocas unidades simultáneas.' }
          ],
          gameplayTips: [
            'Acelera tu reloj con Rhasa the Sunderer para cerrar antes de que pueda encadenar Time Warps.',
            'Reparte tus amenazas entre varios battlefields para minimizar el impacto de Icathian Rain.'
          ]
        },
        {
          vsDeckName: 'Draven (Aggro / Midrange)',
          difficulty: 'favorable',
          role: 'Midrange / Combo',
          inCards: [
            { cardName: 'Lacerate', quantity: 2, role: 'in', reason: 'Elimina Overzealous Fan y Treasure Hunter antes de que roben carta.' },
            { cardName: 'Gust', quantity: 1, role: 'in', reason: 'Desmonta sus ataques con Darius o Ferrous Forerunner.' }
          ],
          outCards: [
            { cardName: 'The Harrowing', quantity: 1, role: 'out', reason: 'Demasiado lento contra agresión pura.' },
            { cardName: "An Offer You Can't Refuse", quantity: 2, role: 'out', reason: 'Menos útil frente a presión de criaturas.' }
          ],
          gameplayTips: [
            'Usa Assault 2 para ganar los combates y cortar de raíz la habilidad de robo de Draven.',
            'Rhasa the Sunderer estabiliza la mesa de forma definitiva en turno 4.'
          ]
        }
      ]
    },
    {
      id: 'ornn-fire-below-the-mountain',
      slug: 'ornn-fire-below-the-mountain',
      name: 'Ornn, Fire Below the Mountain',
      champion: 'Ornn',
      tier: 'S',
      metaPercentage: '11.1%',
      metaCount: 209,
      imageUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Ornn_0.jpg',
      domains: ['Calm', 'Mind'],
      archetypeType: 'Midrange',
      legendAbility: 'Agota a Ornn para generar 1 Wild Power exclusivo para jugar cartas de Gear o activar habilidades de Gear.',
      runes: '6x Calm Rune · 6x Mind Rune',
      battlefields: ['The Dreaming Tree', 'Sunken Temple', 'Targon’s Peak'],
      author: 'Campeón Regional Barcelona & Budapest',
      decklistUrl: 'https://riftboundguide.com',
      decklistSource: 'RiftboundGuide',
      description: 'Ganador de los Regionales de Barcelona y Budapest. Motor imparable de Gears que convierte el Wild Power gratuito de Ornn en mesas ultra-resilientes con Seal of Focus, Pit Crew y Sprite Fountain.',
      keyCards: [
        'Ornn, Blacksmith',
        'Seal of Focus',
        'Pit Crew',
        'Sprite Fountain',
        'Brutalizer',
        'Guardian Angel',
        "Sterak's Gage",
        'Cloth Armor',
        'Poro Snax',
        'Clockwork Keeper',
        'Scuttle Crab'
      ],
      sideboardCards: [
        'Decree of Focus',
        'Defy',
        'Wind Wall',
        'Cloth Armor',
        'Guardian Angel',
        'Clockwork Keeper'
      ],
      maybeboard: [
        { name: 'Decree of Focus', note: 'Aporta +4 Might para romper bloqueos pesados o cerrar carreras contra control.' },
        { name: 'Not So Fast', note: 'Protección extra si esperas mucho hate de Gears (Adaptatron).' },
        { name: 'Zhonya\'s Hourglass', note: 'Resiliencia adicional frente a removal masivo como Imperial Decree.' }
      ],
      proTips: [
        'Motor Seal of Focus: Cuesta 0 energía + 1 Calm Power que pagas gratis con la habilidad de Ornn, convirtiéndose al instante en una fuente de poder universal para el resto de la partida.',
        'Explosividad con Pit Crew: Cada vez que bajas un Gear, Pit Crew se endereza (Ready) automáticamente, permitiéndole atacar en el mismo turno en que entra en juego.',
        'Resiliencia de Sprite Fountain: Despliega un Sprite 3-Might listo para actuar, cuenta como Gear para disparar Pit Crew y deja otro Sprite al morir; es la pesadilla de los mazos de removal.',
        'Presión en combate: Guarda activaciones de Gear para los showdowns, convirtiendo bloqueos aparentemente desfavorables en intercambios aplastantes.'
      ],
      matchups: [
        {
          vsDeckName: 'Kennen (Order · Chaos)',
          difficulty: 'favorable',
          role: 'Midrange',
          inCards: [
            { cardName: 'Decree of Focus', quantity: 2, role: 'in', reason: 'Permite superar en combate a Rhasa y cerrar la partida antes de The Harrowing.' },
            { cardName: 'Guardian Angel', quantity: 1, role: 'in', reason: 'Protege tus unidades equipadas contra removal puntual y Gust.' }
          ],
          outCards: [
            { cardName: 'Poro Snax', quantity: 2, role: 'out', reason: 'Demasiado lento si necesitas ganar la carrera de mesa.' },
            { cardName: 'Scuttle Crab', quantity: 1, role: 'out', reason: 'Ajuste de curva.' }
          ],
          gameplayTips: [
            'Tu emparejamiento estrella: Sprite Fountain y Pit Crew saturan la mesa mucho más rápido de lo que Kennen puede agotar.',
            'Asegura Seal of Focus en turnos 1-2 para snowballing inmediato de Gears.'
          ]
        },
        {
          vsDeckName: 'Irelia, Blade Dancer',
          difficulty: 'even',
          role: 'Midrange / Control',
          inCards: [
            { cardName: 'Defy', quantity: 2, role: 'in', reason: 'Frena sus trucos de combate clave y movimientos sorpresa.' },
            { cardName: 'Cloth Armor', quantity: 1, role: 'in', reason: 'Mantiene vivas tus unidades en los showdowns.' }
          ],
          outCards: [
            { cardName: 'Poro Snax', quantity: 2, role: 'out', reason: 'Lento contra el ritmo de Irelia.' },
            { cardName: 'Clockwork Keeper', quantity: 1, role: 'out', reason: 'Ajuste para entrar interacción.' }
          ],
          gameplayTips: [
            'Post-sideboard Irelia meterá Adaptatron para destruir tus Gears: prioriza defender los battlefields para que no conquiste con él.',
            'En partida larga tus unidades con Brutalizer y Sterak\'s Gage son imposibles de bloquear.'
          ]
        },
        {
          vsDeckName: "Kai'Sa (Fury · Mind)",
          difficulty: 'even',
          role: 'Midrange / Aggro',
          inCards: [
            { cardName: 'Decree of Focus', quantity: 2, role: 'in', reason: 'Acelera el reloj para cerrar antes de su cadena de Time Warp.' },
            { cardName: 'Wind Wall', quantity: 2, role: 'in', reason: 'Protege toda tu mesa contra Icathian Rain e Imperial Decree.' }
          ],
          outCards: [
            { cardName: 'Scuttle Crab', quantity: 2, role: 'out', reason: 'Muere fácil ante daño dividido.' },
            { cardName: 'Cloth Armor', quantity: 2, role: 'out', reason: 'Menos útil frente a control basado en hechizos.' }
          ],
          gameplayTips: [
            'Aplica presión constante con Pit Crew + Sprite Fountain desde turno 2.',
            'No sobreextiendas toda tu mano si no tienes Wind Wall para responder a Icathian Rain.'
          ]
        },
        {
          vsDeckName: 'Draven (Aggro / Midrange)',
          difficulty: 'favorable',
          role: 'Midrange',
          inCards: [
            { cardName: 'Cloth Armor', quantity: 2, role: 'in', reason: 'Te garantiza ganar los combates y cortar el motor de robo de Draven.' },
            { cardName: 'Guardian Angel', quantity: 1, role: 'in', reason: 'Asegura que tus bloqueadores aguanten sus trucos de Fury.' }
          ],
          outCards: [
            { cardName: 'Poro Snax', quantity: 2, role: 'out', reason: 'Lento frente a agresión directa.' },
            { cardName: 'Clockwork Keeper', quantity: 1, role: 'out', reason: 'Ajuste de curva temprana.' }
          ],
          gameplayTips: [
            'Tus unidades equipadas con Sterak\'s Gage y Brutalizer dominan físicamente a las criaturas de Draven.',
            'Fuerza combates desfavorables para que Draven gaste sus Spinning Axe sin llevarse la victoria.'
          ]
        }
      ]
    },
    {
      id: 'draven-glorious-executioner',
      slug: 'draven-glorious-executioner',
      name: 'Draven, Glorious Executioner',
      champion: 'Draven',
      tier: 'A',
      metaPercentage: '9.5%',
      metaCount: 179,
      imageUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Draven_0.jpg',
      domains: ['Fury', 'Chaos'],
      archetypeType: 'Aggro',
      legendAbility: 'Siempre que ganes un combate en un battlefield (quedando solo tus unidades), robas 1 carta.',
      runes: '6x Fury Rune · 6x Chaos Rune',
      battlefields: ['Reaver’s Row', 'Targon’s Peak', 'Zaun Warrens'],
      author: 'Piltover Archive / Mobalytics',
      decklistUrl: 'https://mobalytics.gg',
      decklistSource: 'Mobalytics',
      description: 'Aggro-Midrange explosivo de Fury/Chaos. Busca forzar combates constantes apoyado en Spinning Axe y amenazas de alto impacto como Darius, Trifarian y Kai\'Sa, Survivor para rellenar la mano sin parar.',
      keyCards: [
        'Draven, Vanquisher',
        'Spinning Axe',
        'Overzealous Fan',
        'Treasure Hunter',
        "Kai'Sa, Survivor",
        'Darius, Trifarian',
        'Ferrous Forerunner',
        'Fight or Flight',
        'Ride the Wind',
        'Blood Rush',
        'Rebuke'
      ],
      sideboardCards: [
        'Brynhir Thundersong',
        'Switcheroo',
        'Last Rites',
        'Vex, Cheerless',
        'Falling Star',
        'Rebuke'
      ],
      maybeboard: [
        { name: 'Rengar, Pouncing', note: 'Alternativa a Ferrous Forerunner para castigar listas con menos bloqueadores.' },
        { name: 'Stack Deck', note: 'Consistencia extra para encontrar Spinning Axe o cierres en partidas largas.' },
        { name: 'Pouty Poro', note: 'Presión temprana que fuerza bloqueos incómodos en turno 1-2.' }
      ],
      proTips: [
        'Fuerza combates favorables: Tu ventaja de cartas viene de ganar showdowns. Usa Fight or Flight para obligar al rival a pelear donde tú tienes Spinning Axe listo.',
        'Spinning Axe es reactivo: Baja Spinning Axe en mitad del combate para romper los cálculos del oponente y asegurar tanto el intercambio como el robo de Leyenda.',
        'No pongas todos los huevos en el mismo battlefield: Reparte tu presión entre dos nodos para que un Rebuke o barrido no te arruine toda la mesa.',
        'Darius y Kai\'Sa, Survivor en curva son tus mejores herramientas para cerrar el juego antes de que control estabilice.'
      ],
      matchups: [
        {
          vsDeckName: 'Irelia, Blade Dancer',
          difficulty: 'even',
          role: 'Aggro',
          inCards: [
            { cardName: 'Switcheroo', quantity: 2, role: 'in', reason: 'Castiga a Irelia cuando invierte múltiples trucos sobre una sola unidad.' },
            { cardName: 'Rebuke', quantity: 1, role: 'in', reason: 'Corta sus jugadas de movilidad y doble conquista.' }
          ],
          outCards: [
            { cardName: 'Pouty Poro', quantity: 2, role: 'out', reason: 'Fácilmente superado por sus trucos baratos.' },
            { cardName: 'Blood Rush', quantity: 1, role: 'out', reason: 'Arriesgado ante Defy y Not So Fast.' }
          ],
          gameplayTips: [
            'Presiona desde el turno 1 para obligar a Irelia a gastar sus runas defensivas en tu turno.',
            'Ataca a sus unidades pequeñas (Lonely Poro) para farmear robos de cartas con tu Leyenda.'
          ]
        },
        {
          vsDeckName: 'Lillia / Enjambres (Azir)',
          difficulty: 'favorable',
          role: 'Aggro / Midrange',
          inCards: [
            { cardName: 'Brynhir Thundersong', quantity: 2, role: 'in', reason: 'Aplasta mesas anchas y aporta disrupción física.' },
            { cardName: 'Falling Star', quantity: 2, role: 'in', reason: 'Limpia múltiples Sprites o tokens a la vez.' }
          ],
          outCards: [
            { cardName: 'Switcheroo', quantity: 2, role: 'out', reason: 'Poco útil contra unidades pequeñas.' },
            { cardName: 'Ride the Wind', quantity: 2, role: 'out', reason: 'Prefieres pelear directamente en mesa.' }
          ],
          gameplayTips: [
            'Cada combate contra sus tokens es prácticamente un robo de carta asegurado para Draven.',
            'Mantén presión constante con Darius, Trifarian y Brynhir Thundersong.'
          ]
        },
        {
          vsDeckName: "Kai'Sa (Fury · Mind)",
          difficulty: 'unfavorable',
          role: 'Aggro',
          inCards: [
            { cardName: 'Last Rites', quantity: 2, role: 'in', reason: 'Aporta resiliencia frente a su densidad de removal puntual.' },
            { cardName: 'Vex, Cheerless', quantity: 2, role: 'in', reason: 'Frena su ritmo de hechizos y protege tus puntos.' }
          ],
          outCards: [
            { cardName: 'Falling Star', quantity: 2, role: 'out', reason: 'Pocos objetivos tempranos.' },
            { cardName: 'Rebuke', quantity: 2, role: 'out', reason: 'Menos relevante contra listas de control puro.' }
          ],
          gameplayTips: [
            'Necesitas cerrar rápido antes de que llegue a turnos de Time Warp.',
            'No sobreextiendas unidades pequeñas en rango de Icathian Rain.'
          ]
        },
        {
          vsDeckName: 'Ornn (Mind · Calm)',
          difficulty: 'unfavorable',
          role: 'Aggro',
          inCards: [
            { cardName: 'Switcheroo', quantity: 2, role: 'in', reason: 'Gira los combates cuando Ornn invierte varios Gears en una sola unidad.' },
            { cardName: 'Rebuke', quantity: 1, role: 'in', reason: 'Retrasa sus turnos de Pit Crew.' }
          ],
          outCards: [
            { cardName: 'Overzealous Fan', quantity: 2, role: 'out', reason: 'Se estampa contra Sprite Fountain.' },
            { cardName: 'Falling Star', quantity: 1, role: 'out', reason: 'Sus unidades escalan rápido por encima del daño.' }
          ],
          gameplayTips: [
            'Usa Fight or Flight y Ride the Wind para rodear a sus defensores más grandes.',
            'Cierra la partida antes de que monte su motor completo de Gears.'
          ]
        }
      ]
    },
    {
      id: 'vex-the-gloomist',
      slug: 'vex-the-gloomist',
      name: 'Vex, The Gloomist',
      champion: 'Vex',
      tier: 'A',
      metaPercentage: '8.6%',
      metaCount: 162,
      imageUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Vex_0.jpg',
      domains: ['Calm', 'Chaos'],
      archetypeType: 'Control',
      legendAbility: 'Genera ventaja de cartas sostenida mediante la mecánica de Holding, recompensando mantener battlefields y castigando a los rivales que intentan arrebatártelos.',
      runes: '6x Calm Rune · 6x Chaos Rune',
      battlefields: ['Targon’s Peak', 'The Dreaming Tree', 'Sunken Temple'],
      author: 'Mobalytics / CardsRealm',
      decklistUrl: 'https://mobalytics.gg',
      decklistSource: 'Mobalytics',
      description: 'Control-tempo defensivo de Calm/Chaos centrado en conquistar temprano un battlefield con drops de coste 2, asentarse en él (Holding) y ahogar al rival con bounces como Back Off, Switcheroo y Charm.',
      keyCards: [
        'Vex, Cheerless',
        'Back Off',
        'Switcheroo',
        'Ki Burst',
        'Charm',
        'Scuttle Crab',
        'Evelynn',
        'Bedeviling Stranger',
        "Bandle Scouts' Academy"
      ],
      sideboardCards: [
        'Rake',
        'Tricksy Tentacles',
        'The Ruination',
        'Defy',
        'Not So Fast',
        'Back Off'
      ],
      maybeboard: [
        { name: 'Rake', note: 'Obligatorio en el banquillo actual contra listas de expansión rápida y mesas agresivas.' },
        { name: 'Tricksy Tentacles', note: 'Excelente en el mirror de Vex y contra mazos con mucha movilidad como Irelia.' },
        { name: 'The Ruination', note: 'Botón de reinicio definitivo contra midrange explosivos como Riven o Ornn.' }
      ],
      proTips: [
        'Tu curva de coste 2 lo es todo: Juega entre 8 y 10 drops de coste 2 para garantizar siempre presencia en turno 1-2 y empezar a puntuar Holding cuanto antes.',
        'Back Off es tu mejor arma táctica: Úsalo en respuesta a trucos o bufos del oponente para destruir su matemática de combate y retener el battlefield.',
        'Versatilidad de Evelynn: Úsala como cuerpo defensivo temprano contra aggro o guárdala como pieza de removal escalable en juego tardío contra midrange.',
        'Contra mazos lentos o de combo, aprovecha tu ventaja pasiva de cartas para mantener siempre respuestas abiertas en la mano.'
      ],
      matchups: [
        {
          vsDeckName: 'Irelia, Blade Dancer',
          difficulty: 'even',
          role: 'Control',
          inCards: [
            { cardName: 'Tricksy Tentacles', quantity: 2, role: 'in', reason: 'Arrastra a Irelia, Fervent a combates desfavorables rompiendo su posicionamiento.' },
            { cardName: 'Not So Fast', quantity: 2, role: 'in', reason: 'Corta sus trucos clave en la pelea por tu battlefield.' }
          ],
          outCards: [
            { cardName: 'The Ruination', quantity: 1, role: 'out', reason: 'Demasiado lento y vulnerable a Hard Bargain.' },
            { cardName: "Bandle Scouts' Academy", quantity: 2, role: 'out', reason: 'Lento bajo presión de tempo.' },
            { cardName: 'Ki Burst', quantity: 1, role: 'out', reason: 'Ajuste de curva.' }
          ],
          gameplayTips: [
            'Asienta tu primer battlefield en turno 2 y defiéndelo con Back Off y Switcheroo.',
            'Castiga los intentos de Irelia de usar Ready obligándola a gastar cartas en tu terreno.'
          ]
        },
        {
          vsDeckName: 'Draven / Lillia (Hyper-Aggro)',
          difficulty: 'unfavorable',
          role: 'Control',
          inCards: [
            { cardName: 'Rake', quantity: 2, role: 'in', reason: 'Controla mesas explosivas y detiene avalanchas tempranas.' },
            { cardName: 'The Ruination', quantity: 2, role: 'in', reason: 'Limpia por completo mesas saturadas si logras llegar al turno 5.' }
          ],
          outCards: [
            { cardName: 'Defy', quantity: 2, role: 'out', reason: 'Menos objetivos críticos que contra control.' },
            { cardName: 'Tricksy Tentacles', quantity: 2, role: 'out', reason: 'Poco impacto contra oleadas anchas.' }
          ],
          gameplayTips: [
            'Haz mulligan agresivo por drops de coste 2 + Back Off para no perder el control del tablero en turnos 1-3.',
            'Estabilizar tus battlefields a tiempo te garantiza ganar por puro desgaste de mano.'
          ]
        },
        {
          vsDeckName: 'Azir / Midrange lentos',
          difficulty: 'favorable',
          role: 'Control / Tempo',
          inCards: [
            { cardName: 'Rake', quantity: 2, role: 'in', reason: 'Desmonta sus motores de tablero ancho.' },
            { cardName: 'Defy', quantity: 1, role: 'in', reason: 'Protege tu ventaja frente a sus hechizos clave.' }
          ],
          outCards: [
            { cardName: 'Ki Burst', quantity: 2, role: 'out', reason: 'Menor impacto frente a múltiples cuerpos.' },
            { cardName: 'Switcheroo', quantity: 1, role: 'out', reason: 'Ajuste de densidad.' }
          ],
          gameplayTips: [
            'Emparejamiento muy favorable: tus herramientas de Holding y control ahogan su preparación antes de que despeguen.'
          ]
        },
        {
          vsDeckName: 'Vex (Mirror)',
          difficulty: 'even',
          role: 'Control',
          inCards: [
            { cardName: 'Tricksy Tentacles', quantity: 2, role: 'in', reason: 'Carta estrella del mirror para descolocar unidades enemigas de sus battlefields.' },
            { cardName: 'Defy', quantity: 2, role: 'in', reason: 'Gana las batallas de pila alrededor de Back Off.' }
          ],
          outCards: [
            { cardName: 'Rake', quantity: 2, role: 'out', reason: 'Bajo impacto en partidas de pocas unidades.' },
            { cardName: 'Ki Burst', quantity: 2, role: 'out', reason: 'Sustituido por interacción directa.' }
          ],
          gameplayTips: [
            'Quien logre consolidar el primer Holding estable obliga al rival a gastar sus recursos atacando cuesta arriba.',
            'Usa Tricksy Tentacles para romper su postura defensiva en el momento decisivo.'
          ]
        }
      ]
    },
    {
      id: 'riven-the-exile',
      slug: 'riven-the-exile',
      name: 'Riven, The Exile',
      champion: 'Riven',
      tier: 'A',
      metaPercentage: '7.4%',
      metaCount: 139,
      imageUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Riven_0.jpg',
      domains: ['Calm', 'Chaos'],
      archetypeType: 'Midrange',
      legendAbility: 'Potencia el juego midrange alrededor de Blade of the Exile y mecánicas de Ganking, amenazando dobles conquistas repentinas con unidades que entran listas.',
      runes: '6x Calm Rune · 6x Chaos Rune',
      battlefields: ['Obelisk of Power', 'Sunken Temple', 'The Dreaming Tree'],
      author: 'Riftwatch / CardsRealm',
      decklistUrl: 'https://riftwatch.gg',
      decklistSource: 'Riftwatch',
      description: 'Midrange-Tempo de enorme flexibilidad en Calm/Chaos. Combina el motor de robo y reducción de Astral Heron con Blade of the Exile (Ganking) y trucos ocultos para castigar cualquier descuido del oponente.',
      keyCards: [
        'Riven, Broken Blade',
        'Blade of the Exile',
        'Astral Heron',
        'Tideturner',
        'Defy',
        "Zhonya's Hourglass",
        'Switcheroo',
        'Bedeviling Stranger'
      ],
      sideboardCards: [
        'Smite',
        'Defy',
        'Adaptatron',
        'Blitzcrank',
        'Baron Nashor',
        "Zhonya's Hourglass"
      ],
      maybeboard: [
        { name: 'Smite', note: 'Herramienta obligatoria para exiliar (Banish) amenazas con Deathknell o recursión del Trash.' },
        { name: 'Baron Nashor', note: 'Pivote de juego tardío demoledor contra control lento.' },
        { name: 'Blitzcrank', note: 'Descoloca unidades defensivas rivales para abrir dobles conquistas.' }
      ],
      proTips: [
        'Astral Heron es el corazón del mazo: siempre 3 copias; reduce costes, acelera el flujo de cartas y habilita turnos explosivos.',
        'Amenaza constante de doble conquista: Blade of the Exile otorgando Ganking te permite castigar de golpe cualquier battlefield mal defendido.',
        'Juega con información oculta: Zhonya\'s Hourglass y Switcheroo fuerzan al rival a jugar con miedo en cada showdown.',
        'Adapta tu rol post-sideboard: contra control pivota a amenazas pesadas (Baron Nashor / Blitzcrank); contra combo/cementerio prioriza Smite y Defy.'
      ],
      matchups: [
        {
          vsDeckName: 'Kennen / Mazos de Trash',
          difficulty: 'even',
          role: 'Midrange',
          inCards: [
            { cardName: 'Smite', quantity: 3, role: 'in', reason: 'Exilia amenazas clave y corta sus disparadores de muerte y recursión.' },
            { cardName: 'Defy', quantity: 1, role: 'in', reason: 'Detiene Lightning Rush o The Harrowing.' }
          ],
          outCards: [
            { cardName: 'Bedeviling Stranger', quantity: 2, role: 'out', reason: 'Lento frente al ritmo de Kennen.' },
            { cardName: "Zhonya's Hourglass", quantity: 2, role: 'out', reason: 'Priorizamos respuestas proactivas.' }
          ],
          gameplayTips: [
            'Guarda Smite para sus unidades de mayor valor antes de que puedan reciclarlas desde el Trash.',
            'Presiona con Blade of the Exile para forzar a Kennen a bloquear en lugar de atacar con Assault 2.'
          ]
        },
        {
          vsDeckName: "Kai'Sa / Control",
          difficulty: 'even',
          role: 'Midrange / Aggro',
          inCards: [
            { cardName: 'Baron Nashor', quantity: 1, role: 'in', reason: 'Amenaza pesada que supera sus removals individuales en partida larga.' },
            { cardName: 'Defy', quantity: 2, role: 'in', reason: 'Protege tus turnos clave y corta Time Warp.' },
            { cardName: 'Blitzcrank', quantity: 1, role: 'in', reason: 'Cierra huecos contra líneas defensivas.' }
          ],
          outCards: [
            { cardName: 'Switcheroo', quantity: 2, role: 'out', reason: 'Pocas unidades rivales con las que intercambiar valor.' },
            { cardName: 'Tideturner', quantity: 2, role: 'out', reason: 'Vulnerable a daño dividido.' }
          ],
          gameplayTips: [
            'Mantén presión moderada sin regalar toda tu mesa a Icathian Rain.',
            'Astral Heron te permite desplegar amenazas dejando siempre maná para Defy.'
          ]
        },
        {
          vsDeckName: 'Ornn (Mind · Calm)',
          difficulty: 'even',
          role: 'Midrange',
          inCards: [
            { cardName: 'Adaptatron', quantity: 2, role: 'in', reason: 'Destruye Sprite Fountain y Gears clave al conquistar.' },
            { cardName: 'Blitzcrank', quantity: 1, role: 'in', reason: 'Desmonta sus bloques defensivos.' }
          ],
          outCards: [
            { cardName: 'Smite', quantity: 2, role: 'out', reason: 'Menor utilidad que hate directo de Gears.' },
            { cardName: 'Bedeviling Stranger', quantity: 1, role: 'out', reason: 'Ajuste de curva.' }
          ],
          gameplayTips: [
            'Usa Blade of the Exile para golpear el battlefield donde no tenga bloqueadores equipados.',
            'Adaptatron inclina la balanza de recursos a tu favor en juegos 2 y 3.'
          ]
        }
      ]
    },
    {
      id: 'lillia-bashful-bloom',
      slug: 'lillia-bashful-bloom',
      name: 'Lillia, Bashful Bloom',
      champion: 'Lillia',
      tier: 'A',
      metaPercentage: '6.2%',
      metaCount: 117,
      imageUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Lillia_0.jpg',
      domains: ['Calm', 'Mind'],
      archetypeType: 'Aggro',
      legendAbility: 'Impulsa una ofensiva hiper-agresiva basada en generación constante de Sprites y presión temprana sobre ambos battlefields.',
      runes: '7x Calm Rune · 5x Mind Rune',
      battlefields: ['Obelisk of Power', 'The Dreaming Tree', 'Sunken Temple'],
      author: 'CardsRealm / RiftMana',
      decklistUrl: 'https://riftmana.com',
      decklistSource: 'RiftMana',
      description: 'Una de las estrategias más rápidas del formato post-baneos ("Calm-Mind Lillia"). Inunda el tablero con oleadas incesantes de fichas Sprite para anotar 2 puntos por turno y cerrar antes de que control pueda respirar.',
      keyCards: [
        'Lillia, Fae Fawn',
        'Sprite Fountain',
        'Discipline',
        'En Garde',
        'Not So Fast',
        'Scuttle Crab',
        'Poro Snax',
        'Defy'
      ],
      sideboardCards: [
        'Defy',
        'Not So Fast',
        'Wind Wall',
        'Adaptatron',
        'Decree of Focus',
        'Stupefy'
      ],
      maybeboard: [
        { name: 'Wind Wall', note: 'Salva toda tu oleada de Sprites frente a Icathian Rain o The Ruination.' },
        { name: 'Decree of Focus', note: 'Alcance extra (+4 Might) para rematar el último punto a través de bloqueadores grandes.' }
      ],
      proTips: [
        'Tu objetivo es puntuar 2 puntos por turno: llegar a 6 puntos en turno 3-4 obliga a cualquier rival a jugar a la desesperada.',
        'Usa tus hechizos verdes de doble función (generadores + trucos de combate) para limpiar bloqueadores sin perder ritmo.',
        'Contra control (Vex, Kai\'Sa), guarda siempre 1 copia de Defy o Wind Wall para proteger el turno letal frente a barridos.',
        'Haz mulligan agresivo por manos con salida de turno 1; una salida lenta pierde tu mayor ventaja competitiva.'
      ],
      matchups: [
        {
          vsDeckName: "Kai'Sa (Fury · Mind)",
          difficulty: 'favorable',
          role: 'Aggro',
          inCards: [
            { cardName: 'Wind Wall', quantity: 2, role: 'in', reason: 'Anula Icathian Rain e Imperial Decree protegiendo tu enjambre de Sprites.' },
            { cardName: 'Defy', quantity: 2, role: 'in', reason: 'Corta su removal clave en los turnos decisivos.' }
          ],
          outCards: [
            { cardName: 'Stupefy', quantity: 2, role: 'out', reason: 'Priorizamos velocidad y protección frente a hechizos.' },
            { cardName: 'Poro Snax', quantity: 2, role: 'out', reason: 'Demasiado lento para la carrera.' }
          ],
          gameplayTips: [
            'Presiona ambos battlefields desde turno 1; Kai\'Sa sufre enormemente si no consigue frenar tu salida.',
            'Guarda Wind Wall para el turno 4-5 cuando intente limpiar la mesa con Icathian Rain.'
          ]
        },
        {
          vsDeckName: 'Vex (Calm · Chaos)',
          difficulty: 'favorable',
          role: 'Aggro',
          inCards: [
            { cardName: 'Defy', quantity: 2, role: 'in', reason: 'Corta Back Off y The Ruination.' },
            { cardName: 'Decree of Focus', quantity: 2, role: 'in', reason: 'Rompe sus bloqueadores de coste 2 para impedir su Holding.' }
          ],
          outCards: [
            { cardName: 'Poro Snax', quantity: 2, role: 'out', reason: 'Lento.' },
            { cardName: 'Stupefy', quantity: 2, role: 'out', reason: 'Ajuste ofensivo.' }
          ],
          gameplayTips: [
            'Deslízate por debajo de su curva antes de que pueda estabilizar un battlefield con Holding.',
            'Respeta Rake post-sideboard manteniendo una segunda oleada en mano.'
          ]
        },
        {
          vsDeckName: 'Draven (Aggro / Midrange)',
          difficulty: 'unfavorable',
          role: 'Aggro / Tempo',
          inCards: [
            { cardName: 'Stupefy', quantity: 2, role: 'in', reason: 'Corta los combates donde Draven busca robar cartas gratis.' },
            { cardName: 'Decree of Focus', quantity: 2, role: 'in', reason: 'Permite a tus Sprites superar en combate a sus atacantes.' }
          ],
          outCards: [
            { cardName: 'Defy', quantity: 2, role: 'out', reason: 'Menos objetivos críticos que contra control.' },
            { cardName: 'Wind Wall', quantity: 2, role: 'out', reason: 'Draven presiona con unidades, no con barridos grandes.' }
          ],
          gameplayTips: [
            'Evita regalar Sprites 1 a 1 en combates donde Draven robe carta por su habilidad de Leyenda.',
            'Usa En Garde y Decree of Focus para girar el combate clave y mantener la delantera en puntos.'
          ]
        },
        {
          vsDeckName: 'Ornn (Mind · Calm)',
          difficulty: 'even',
          role: 'Aggro',
          inCards: [
            { cardName: 'Adaptatron', quantity: 2, role: 'in', reason: 'Destruye su Sprite Fountain o Seal of Focus al conquistar.' },
            { cardName: 'Decree of Focus', quantity: 2, role: 'in', reason: 'Atraviesa sus unidades equipadas para cerrar antes del juego tardío.' }
          ],
          outCards: [
            { cardName: 'Not So Fast', quantity: 2, role: 'out', reason: 'Menor impacto frente a Gears.' },
            { cardName: 'Poro Snax', quantity: 2, role: 'out', reason: 'Velocidad máxima.' }
          ],
          gameplayTips: [
            'Tu ventana para ganar es en los primeros 4 turnos antes de que Ornn encadene Pit Crew + Brutalizer.',
            'Conquista con Adaptatron en cuanto tengas hueco para frenar su economía.'
          ]
        }
      ]
    }
  ]);

  readonly searchQuery = signal<string>('');
  readonly filterArchetype = signal<string>('all');
  readonly filterDomain = signal<RiftboundDomain | 'all'>('all');

  readonly decks = this._decks.asReadonly();

  readonly filteredDecks = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const type = this.filterArchetype();
    const domain = this.filterDomain();

    return this._decks().filter((deck) => {
      const matchesType = type === 'all' || deck.archetypeType.toLowerCase() === type.toLowerCase();
      const matchesDomain = domain === 'all' || deck.domains.includes(domain);
      const matchesQuery =
        !query ||
        deck.name.toLowerCase().includes(query) ||
        deck.champion.toLowerCase().includes(query) ||
        deck.description.toLowerCase().includes(query) ||
        deck.domains.some((d) => d.toLowerCase().includes(query)) ||
        deck.keyCards.some((k) => k.toLowerCase().includes(query)) ||
        deck.battlefields.some((b) => b.toLowerCase().includes(query));

      return matchesType && matchesDomain && matchesQuery;
    });
  });

  getDeckBySlug(slug: string): RiftboundDeck | undefined {
    return this._decks().find((deck) => deck.slug === slug);
  }

  setSearch(query: string): void {
    this.searchQuery.set(query);
  }

  setFilter(type: string): void {
    this.filterArchetype.set(type);
  }

  setDomain(domain: RiftboundDomain | 'all'): void {
    this.filterDomain.set(domain);
  }
}
