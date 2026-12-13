// Asistente de "¿Qué juego hoy?" sin IA: entiende lo que escribís con diccionarios (es + en) y las etiquetas de tu
// biblioteca, y lo traduce a un Mood para el motor de siempre (lib/mood.ts). Lógica pura: devuelve datos, nunca texto.
import { DEFAULT_MOODS, type Mood, type Pick, type TimeSlot } from './mood';
import { buildIdf, strongTags } from './similarity';
import type { GameMeta, LibraryEntry } from './types';

export type ConceptId =
  | 'relax' | 'story' | 'action' | 'challenge' | 'think' | 'friends' | 'couch' | 'solo' | 'competitive'
  | 'funny' | 'scary' | 'cute' | 'beautiful' | 'explore' | 'farming' | 'building' | 'racing' | 'sports' | 'cards'
  | 'roguelike' | 'rpg' | 'shooter' | 'puzzle' | 'strategy' | 'platformer' | 'survival' | 'scifi' | 'fantasy'
  | 'anime' | 'retro' | 'mystery' | 'fighting' | 'stealth' | 'rhythm' | 'violent' | 'zombies' | 'casual'
  | 'filler' | 'flight' | 'war' | 'naval' | 'trains' | 'trucks' | 'management' | 'colony' | 'automation' | 'cooking'
  | 'fishing' | 'hunting' | 'animals' | 'pirates' | 'ninja' | 'dinosaurs' | 'robots' | 'myth' | 'postapoc' | 'lovecraft'
  | 'visualnovel' | 'dating' | 'hackslash' | 'battleroyale' | 'moba' | 'mmo' | 'walking' | 'hidden' | 'party' | 'idle'
  | 'towerdefense' | 'superheroes' | 'vampires' | 'escape' | 'loot';

interface Concept {
  id: ConceptId;
  emoji: string;
  /** Palabras normalizadas (sin acentos). "x*" = empieza con x; con espacios = frase. */
  words: string[];
  plus: Record<number, number>;
  /** Lo que se evita al pedirlo (p.ej. "solo" resta cooperativos). */
  minus?: Record<number, number>;
  /** Modifica el pedido en vez de reemplazarlo ("con amigos", "solo"). */
  modifier?: boolean;
  /** Fija el tiempo si no se dijo otro ("filler" = de un rato). */
  time?: TimeSlot;
}

const base = (id: string) => DEFAULT_MOODS.find((m) => m.id === id)!;

// Tag IDs verificados contra IStoreService/GetTagList (fixture; el test lo controla).
export const CONCEPTS: Concept[] = [
  { id: 'relax', emoji: '🌿', plus: base('relajado').plus, minus: base('relajado').minus,
    words: ['tranqui*', 'relaj*', 'despej*', 'descans*', 'cansad*', 'chill*', 'calm*', 'paz', 'zen', 'cozy', 'acogedor*', 'unwind*', 'relax*', 'liviano*', 'suave*', 'sin estres', 'desconect*', 'easy going', 'laid back'] },
  { id: 'story', emoji: '📖', plus: base('historia').plus, minus: base('historia').minus,
    words: ['historia*', 'trama*', 'narrativ*', 'argumento*', 'story', 'stories', 'plot', 'lore', 'guion', 'personajes', 'characters'] },
  { id: 'action', emoji: '⚡', plus: base('adrenalina').plus, minus: base('adrenalina').minus,
    words: ['accion', 'adrenalin*', 'romper', 'rompa', 'destruir', 'frenetic*', 'intens*', 'action', 'fast paced', 'ritmo rapido', 'machac*', 'reventar', 'combate', 'combat', 'smash*', 'mucha accion', 'explosion*'] },
  { id: 'challenge', emoji: '💀', plus: base('desafio').plus, minus: base('desafio').minus,
    words: ['dificil*', 'desafi*', 'reto', 'retos', 'sufrir', 'exigente*', 'challeng*', 'hard', 'difficult', 'souls', 'soulslike', 'castigador*', 'punishing', 'morir mucho'] },
  { id: 'think', emoji: '🧠', plus: base('pensar').plus, minus: base('pensar').minus,
    words: ['pensar', 'piense', 'cerebr*', 'mental', 'think*', 'brain*', 'usar la cabeza', 'razonar'] },
  { id: 'friends', emoji: '🎮', plus: base('amigos').plus, minus: base('amigos').minus, modifier: true,
    words: ['amigo*', 'amiga*', 'coop*', 'multijugador', 'multiplayer', 'online', 'en linea', 'pareja', 'novia', 'novio', 'friend*', 'together', 'juntos', 'con alguien', 'acompanad*', 'party'] },
  { id: 'couch', emoji: '🛋️', plus: { 3841: 3, 7368: 3, 10816: 2 }, modifier: true,
    words: ['sillon', 'misma pc', 'mismo sillon', 'pantalla dividida', 'split screen', 'couch', 'local coop', 'cooperativo local', 'en casa con'] },
  { id: 'solo', emoji: '🧍', plus: { 4182: 3 }, minus: { 1685: 2, 3843: 2, 1775: 2 }, modifier: true,
    words: ['jugar solo', 'juego solo', 'estoy solo', 'estoy sola', 'para mi solo', 'solo yo', 'solito', 'solita', 'un jugador', 'single player', 'singleplayer', 'alone', 'by myself', 'para uno'] },
  { id: 'competitive', emoji: '🏆', plus: { 1775: 3, 3878: 3 },
    words: ['competitiv*', 'compet*', 'pvp', 'jcj', 'ranked', 'versus', 'ganarle'] },
  { id: 'funny', emoji: '😂', plus: { 4136: 3, 1719: 3 },
    words: ['gracios*', 'reir*', 'reirme', 'risa*', 'humor*', 'comedia', 'funny', 'laugh*', 'divertid*', 'absurd*', 'comedy'] },
  { id: 'scary', emoji: '👻', plus: { 1667: 3, 1721: 2, 3978: 2 },
    words: ['terror', 'miedo', 'horror', 'scary', 'asustar*', 'susto*', 'aterrador*', 'creepy', 'spooky', 'tenebros*', 'sustos'] },
  { id: 'cute', emoji: '🐱', plus: { 4726: 3, 4305: 2, 4562: 1 },
    words: ['tierno*', 'tierna*', 'adorable*', 'cute', 'lindo*', 'linda*', 'colorid*', 'colorful', 'wholesome', 'kawaii'] },
  { id: 'beautiful', emoji: '🌅', plus: { 5411: 3, 4166: 2, 6815: 1 },
    words: ['hermos*', 'precios*', 'bonit*', 'beautiful', 'pretty', 'atmosfer*', 'atmospheric', 'contemplativ*', 'visualmente'] },
  { id: 'explore', emoji: '🧭', plus: { 1695: 3, 3834: 3 },
    words: ['explor*', 'mundo abierto', 'open world', 'recorrer', 'descubrir', 'perderme', 'wander*'] },
  { id: 'farming', emoji: '🌾', plus: { 87918: 3, 22602: 2, 10235: 2 },
    words: ['granja*', 'cultiv*', 'agricult*', 'sembrar', 'farm*', 'cosech*'] },
  { id: 'building', emoji: '🏗️', plus: { 1643: 3, 3810: 2, 4328: 2, 7332: 2 },
    words: ['constru*', 'edific*', 'build*', 'sandbox', 'crear cosas', 'ciudad*', 'city builder', 'base building'] },
  { id: 'racing', emoji: '🏎️', plus: { 699: 3, 1644: 2 },
    words: ['carrera*', 'autos', 'coches', 'manejar', 'conducir', 'racing', 'race', 'races', 'driving', 'cars'] },
  { id: 'sports', emoji: '⚽', plus: { 701: 3 },
    words: ['deporte*', 'futbol', 'basquet', 'tenis', 'sport*', 'football', 'soccer', 'basketball'] },
  { id: 'cards', emoji: '🃏', plus: { 1666: 3, 32322: 3, 791774: 2 },
    words: ['carta*', 'mazo*', 'baraja*', 'card*', 'deckbuilder*', 'deckbuilding'] },
  { id: 'roguelike', emoji: '🔁', plus: { 1716: 3, 3959: 3, 42804: 2 },
    words: ['roguelike*', 'roguelite*', 'rogue*', 'runs', 'partidas cortas', 'rejugable*', 'replayable'] },
  { id: 'rpg', emoji: '🗡️', plus: { 122: 3, 4231: 2, 4434: 1 },
    words: ['rol', 'rpg', 'rpgs', 'jrpg', 'role playing', 'subir de nivel', 'level up'] },
  { id: 'shooter', emoji: '🔫', plus: { 1774: 3, 3814: 2 },
    words: ['disparo*', 'disparar', 'tiros', 'tiroteo*', 'shooter*', 'shoot*', 'fps', 'armas', 'guns'] },
  { id: 'puzzle', emoji: '🧩', plus: { 1664: 3, 6129: 2, 5537: 1 },
    words: ['puzzle*', 'puzle*', 'acertijo*', 'rompecabeza*', 'logica', 'logic', 'riddle*'] },
  { id: 'strategy', emoji: '♟️', plus: { 9: 3, 1741: 2, 1708: 2 },
    words: ['estrategi*', 'tactic*', 'strateg*', 'por turnos', 'turn based', 'turnos', 'planificar'] },
  { id: 'platformer', emoji: '🍄', plus: { 1625: 3, 5379: 2, 3877: 1 },
    words: ['plataforma*', 'platform*', 'saltar', 'saltos'] },
  { id: 'survival', emoji: '🏕️', plus: { 1662: 3, 1100689: 2 },
    words: ['supervivencia', 'sobrevivir', 'survival', 'survive', 'crafteo', 'crafting'] },
  { id: 'scifi', emoji: '🚀', plus: { 3942: 3, 1755: 2 },
    words: ['ciencia ficcion', 'scifi', 'sci fi', 'espacio', 'espacial*', 'space', 'futurist*', 'naves', 'aliens', 'cyberpunk'] },
  { id: 'fantasy', emoji: '🐉', plus: { 1684: 3, 4604: 1 },
    words: ['fantasia*', 'fantasy', 'magia', 'magic', 'dragon*', 'medieval*', 'espadas'] },
  { id: 'anime', emoji: '🌸', plus: { 4085: 3, 4434: 1 },
    words: ['anime', 'manga', 'japones*', 'japanese'] },
  { id: 'retro', emoji: '👾', plus: { 4004: 3, 3964: 2, 1773: 1 },
    words: ['retro', 'pixel*', 'arcade', 'clasico*', 'viejito*', 'old school', 'oldschool', '8 bits', '16 bits'] },
  { id: 'mystery', emoji: '🔍', plus: { 5716: 3, 5613: 2 },
    words: ['misterio*', 'detective*', 'investig*', 'mystery', 'resolver un caso', 'crimen*', 'crime'] },
  { id: 'fighting', emoji: '🥊', plus: { 1743: 3, 4736: 1 },
    words: ['pelea*', 'pelear', 'lucha', 'luchar', 'fighting', 'fight', 'pinas', 'trompadas', 'combos'] },
  { id: 'stealth', emoji: '🥷', plus: { 1687: 3 },
    words: ['sigilo*', 'stealth', 'escondid*', 'sneak*', 'infiltr*'] },
  { id: 'rhythm', emoji: '🎵', plus: { 1752: 3 },
    words: ['de ritmo', 'musica*', 'musical*', 'rhythm', 'music', 'bailar', 'dance'] },
  { id: 'violent', emoji: '🩸', plus: { 4667: 3, 4345: 2 },
    words: ['violen*', 'gore', 'sangr*', 'brutal*', 'bloody', 'violence'] },
  { id: 'zombies', emoji: '🧟', plus: { 1659: 3 },
    words: ['zombi*', 'zombie*'] },
  { id: 'casual', emoji: '☕', plus: { 597: 3 },
    words: ['casual*', 'sencill*', 'simple', 'facil*', 'easy', 'sin complicaciones', 'no pensar', 'sin pensar', 'sin pensar mucho'] },
  { id: 'filler', emoji: '⏱️', plus: { 4234: 3, 597: 2, 1773: 1, 8093: 1 }, time: 'corto',
    words: ['filler*', 'relleno', 'rellenar', 'entre juegos', 'entre juego y juego', 'para picar', 'picar algo', 'picoteo', 'algo rapido', 'pasar el rato', 'matar el tiempo', 'kill time', 'pick up and play', 'short game', 'short games', 'juego corto', 'juegos cortos'] },
  { id: 'flight', emoji: '✈️', plus: { 15045: 3, 37799: 2 },
    words: ['avion*', 'avioneta*', 'volar', 'vuelo*', 'pilot*', 'aviacion', 'aereo*', 'aerea*', 'helicoptero*', 'flight*', 'fly', 'flying', 'plane', 'planes', 'airplane*', 'aircraft', 'jet', 'jets', 'dogfight*'] },
  { id: 'war', emoji: '🪖', plus: { 4684: 3, 4168: 3, 4150: 2, 13276: 1 },
    words: ['guerra*', 'belic*', 'militar*', 'soldado*', 'ejercito*', 'tanque*', 'ww2', 'ww1', 'wwii', 'war', 'wars', 'warfare', 'military', 'soldier*', 'army', 'tank', 'tanks'] },
  { id: 'naval', emoji: '⚓', plus: { 6910: 3, 4994: 3, 13577: 2, 19780: 1 },
    words: ['barco*', 'naval*', 'navegar', 'navegacion', 'marino*', 'maritim*', 'oceano*', 'submarino*', 'buque*', 'velero*', 'boat*', 'ship', 'ships', 'sailing', 'submarine*', 'ocean'] },
  { id: 'trains', emoji: '🚂', plus: { 1616: 3 },
    words: ['tren', 'trenes', 'ferrocarril*', 'ferroviari*', 'train', 'trains', 'railway*', 'railroad*'] },
  { id: 'trucks', emoji: '🚚', plus: { 1100687: 3, 1644: 2 },
    words: ['camion*', 'camionero*', 'tractor*', 'colectivo*', 'autobus*', 'truck*', 'bus', 'buses', 'simulador de manejo', 'driving sim*'] },
  { id: 'management', emoji: '📊', plus: { 12472: 3, 8945: 2, 91114: 2, 4695: 1, 4202: 1 },
    words: ['gestion*', 'gestionar', 'administr*', 'tycoon*', 'magnate*', 'empresa*', 'negocio*', 'economi*', 'comercio', 'management', 'manage*', 'business*', 'economy', 'trading'] },
  { id: 'colony', emoji: '🏘️', plus: { 220585: 3, 8945: 1 },
    words: ['colonia*', 'colony', 'colonies', 'asentamiento*', 'settlement*', 'aldea*', 'pueblo*'] },
  { id: 'automation', emoji: '🏭', plus: { 255534: 3, 8945: 1 },
    words: ['automatiz*', 'fabrica*', 'factory', 'factories', 'automation', 'industri*', 'logistic*', 'cintas transportadoras', 'conveyor*'] },
  { id: 'cooking', emoji: '🍳', plus: { 3920: 3 },
    words: ['cocin*', 'comida*', 'restaurant*', 'chef', 'cook*', 'food'] },
  { id: 'fishing', emoji: '🎣', plus: { 15564: 3 },
    words: ['pesca*', 'pescar', 'peces', 'fishing', 'fish'] },
  { id: 'hunting', emoji: '🦌', plus: { 9564: 3 },
    words: ['cazar', 'caza', 'cacer*', 'cazador*', 'hunting', 'hunt', 'hunter*'] },
  { id: 'animals', emoji: '🐾', plus: { 9626: 3, 1637: 1, 17894: 1, 6041: 1 },
    words: ['animal*', 'mascota*', 'perro*', 'perrito*', 'gato*', 'gatito*', 'caballo*', 'pet', 'pets', 'dog', 'dogs', 'cat', 'cats', 'horse*', 'puppy', 'kitten*'] },
  { id: 'pirates', emoji: '🏴‍☠️', plus: { 1681: 3, 6910: 1 },
    words: ['pirata*', 'pirate*', 'corsario*', 'bucanero*'] },
  { id: 'ninja', emoji: '⛩️', plus: { 1688: 3, 6915: 2 },
    words: ['ninja*', 'samurai*', 'artes marciales', 'martial arts', 'kung fu', 'karate'] },
  { id: 'dinosaurs', emoji: '🦖', plus: { 5160: 3 },
    words: ['dinosaurio*', 'dino', 'dinos', 'dinosaur*', 'jurasic*', 'jurassic'] },
  { id: 'robots', emoji: '🤖', plus: { 5752: 3, 4821: 3 },
    words: ['robot*', 'mecha', 'mechas', 'mech', 'mechs', 'androide*', 'android*'] },
  { id: 'myth', emoji: '🪓', plus: { 11634: 3, 16094: 3, 3854: 2 },
    words: ['vikingo*', 'viking*', 'nordic*', 'mitolog*', 'mythology', 'mitos', 'leyendas', 'myths', 'dioses', 'gods', 'griego*', 'greek'] },
  { id: 'postapoc', emoji: '☢️', plus: { 3835: 3, 1662: 1 },
    words: ['posapocalip*', 'postapocalip*', 'apocalip*', 'post apocalyptic', 'apocalypse', 'fin del mundo', 'nuclear*', 'radiacion', 'wasteland'] },
  { id: 'lovecraft', emoji: '🐙', plus: { 7432: 3, 5186: 1 },
    words: ['lovecraft*', 'cthulhu', 'horror cosmico', 'terror cosmico', 'cosmic horror', 'eldritch'] },
  { id: 'visualnovel', emoji: '📚', plus: { 3799: 3, 11014: 2, 6426: 1 },
    words: ['novela visual', 'novelas visuales', 'visual novel*', 'ficcion interactiva', 'interactive fiction', 'decisiones', 'elecciones', 'choices matter', 'leer'] },
  { id: 'dating', emoji: '💘', plus: { 9551: 3 },
    words: ['citas', 'cita', 'romance*', 'romantic*', 'romantico*', 'dating', 'enamor*', 'otome', 'ligar'] },
  { id: 'hackslash', emoji: '⚔️', plus: { 1646: 3, 6915: 1 },
    words: ['hack and slash', 'hack n slash', 'hack slash', 'hackandslash', 'beat em up', 'beat them up', 'brawler*', 'yo contra el barrio', 'espadazos'] },
  { id: 'battleroyale', emoji: '🪂', plus: { 176981: 3 },
    words: ['battle royale', 'battle royal', 'battleroyale'] },
  { id: 'moba', emoji: '🏟️', plus: { 1718: 3 },
    words: ['moba', 'mobas'] },
  { id: 'mmo', emoji: '🌐', plus: { 1754: 3 },
    words: ['mmo', 'mmos', 'mmorpg*', 'masivo*', 'massively'] },
  { id: 'walking', emoji: '🚶', plus: { 5900: 3, 4166: 1 },
    words: ['simulador de caminar', 'walking sim*', 'caminar', 'pasear', 'paseo', 'walking'] },
  { id: 'hidden', emoji: '🔎', plus: { 1738: 3 },
    words: ['objetos ocultos', 'hidden object', 'hidden objects', 'buscar objetos', 'encontrar objetos'] },
  { id: 'party', emoji: '🎉', plus: { 7178: 3, 745697: 2, 8093: 2, 10437: 1 },
    words: ['fiesta*', 'party game*', 'juegos de fiesta', 'minijuego*', 'minigame*', 'trivia', 'deduccion social', 'impostor*', 'social deduction'] },
  { id: 'idle', emoji: '🖱️', plus: { 379975: 3, 560542: 3 },
    words: ['idle', 'clicker*', 'incremental*', 'afk', 'que se juegue solo', 'sin hacer nada'] },
  { id: 'towerdefense', emoji: '🗼', plus: { 1645: 3 },
    words: ['tower defense', 'defensa de torres', 'torres', 'towers'] },
  { id: 'superheroes', emoji: '🦸', plus: { 1671: 3 },
    words: ['superheroe*', 'superhero*', 'super heroes', 'super heroe', 'superpoder*', 'superpower*'] },
  { id: 'vampires', emoji: '🧛', plus: { 12686: 3 },
    words: ['vampir*'] },
  { id: 'escape', emoji: '🔐', plus: { 769306: 3, 1664: 1 },
    words: ['escape room', 'escape rooms', 'sala de escape', 'habitacion de escape', 'escapar de una habitacion'] },
  { id: 'loot', emoji: '💰', plus: { 4236: 3, 353880: 2 },
    words: ['loot*', 'botin', 'looter*', 'farmear', 'equipo y botin'] },
];

const CONCEPT_BY_ID = new Map(CONCEPTS.map((c) => [c.id, c]));

/** Lo que el asistente entendió (la interfaz lo cuenta con sus palabras). */
export type Term = { kind: 'concept'; id: ConceptId } | { kind: 'tag'; id: number; name: string };

export interface Understood {
  plus: Term[];
  minus: Term[];
  similarTo?: { appid: number; name: string };
  time?: TimeSlot;
  timeChange?: 'shorter' | 'longer';
}

/** Pedido armado por el asistente (lo que queda para seguir refinando). */
export interface ChatRequest {
  mood: Mood;
  time?: TimeSlot;
  exclude: number[];
  understood: Understood;
}

export type BotResult =
  | { kind: 'request'; request: ChatRequest; refined: boolean }
  | { kind: 'again' }
  | { kind: 'surprise' }
  | { kind: 'hello' }
  | { kind: 'thanks' }
  | { kind: 'bye' }
  /** "Ayudame a elegir": el chat hace unas preguntas con botones. */
  | { kind: 'quiz' }
  /** No entendió: `words` son las palabras que no reconoció (para decirlas). */
  | { kind: 'unknown'; words: string[] };

export interface BotContext {
  library: Record<number, LibraryEntry>;
  games: Record<number, GameMeta>;
  tagNames: Record<number, string>;
}

export const BOT_LIMITS = { text: 300, plus: 12, minus: 8 };

// ---- Texto ----

/** Minúsculas, sin acentos ni signos. Las comas y los "pero" cortan el alcance de una negación ('|'). */
export function normalize(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\p{M}/gu, '').replace(/['’`]/g, '')
    .replace(/[.,;:!?¡¿()]+/g, ' | ')
    .replace(/[^a-z0-9|ñ ]+/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

const NUMBERS: Record<string, string> = {
  un: '1', una: '1', uno: '1', one: '1', an: '1', a: '1', dos: '2', two: '2', tres: '3', three: '3', cuatro: '4', four: '4',
  cinco: '5', five: '5', diez: '10', ten: '10', quince: '15', fifteen: '15', veinte: '20', twenty: '20',
  treinta: '30', thirty: '30', cuarenta: '40', forty: '40', cincuenta: '50', fifty: '50', sesenta: '60', sixty: '60', noventa: '90',
};

const NEGATORS = new Set(['no', 'sin', 'ni', 'nada', 'evitar', 'evita', 'evitemos', 'odio', 'menos', 'cero', 'without', 'not', 'avoid', 'hate', 'dont', 'don', 'nothing', 'none', 'except', 'excepto', 'salvo', 'tampoco', 'basta', 'harto', 'harta']);
const SCOPE_BREAK = new Set(['|', 'pero', 'but', 'aunque', 'though', 'sino', 'y', 'and', 'con', 'with']);
const REFINE_START = ['y', 'pero', 'mas', 'menos', 'sin', 'que sea', 'tambien', 'and', 'but', 'more', 'less', 'without', 'also', 'con', 'with'];
const SIMILAR = ['parecido a', 'parecidos a', 'parecida a', 'similar a', 'similares a', 'como el', 'como', 'tipo', 'estilo', 'al estilo de', 'onda', 'like', 'similar to', 'such as', 'something like', 'algo como'];
const AGAIN = /^(otr[ao]s?|dame otr[ao]s?|mas opciones|otras opciones|mostrame otr[ao]s?|siguientes?|renova(r|lo|las)?|refresh|another|others|other ones|more|more options|show me more|next|reroll|de nuevo|otra vez)$/;
const QUIZ = ['ayudame a elegir', 'ayudame a decidir', 'ayudame', 'ayuda', 'preguntame', 'hace preguntas', 'hazme preguntas', 'cuestionario', 'help me choose', 'help me pick', 'help me decide', 'help', 'ask me', 'quiz'];
/** Palabras que no son un pedido: no se cuentan como "no entendí X". */
const FILLER_WORDS = new Set(('quiero querria quisiera queres tengo tenes tiene juego juegos jugar juegue algo alguno alguna algun un una uno unos unas el la los las de del al en que para por con me mi mis te se lo le les es sea ser estar estoy hay muy mas menos bien ganas tipo onda estilo hoy ahora porfa favor dame mostrame recomendame recomenda busco buscame necesito gustaria podria puede puedo voy hacer este esta esto eso ese otro otra cosa cosas rato '
  + 'i im want wanna would like to play the some something any game games of for with my me please give show find need looking today now that this one really very just maybe kind sort').split(' '));
const SURPRISE = ['sorprend*', 'sorpresa', 'cualquiera', 'cualquier cosa', 'lo que sea', 'random', 'al azar', 'whatever', 'surprise*', 'anything', 'no se', 'ni idea', 'no tengo idea', 'elegi vos', 'decidi vos', 'you pick', 'you choose', 'dont know', 'me aburro', 'aburrid*', 'bored', 'boring', 'que juego', 'que juego hoy', 'what should i play', 'recomendame algo', 'recomenda algo', 'recommend something'];
const HELLO = ['hola', 'holis', 'buenas', 'buen dia', 'buenos dias', 'buenas tardes', 'buenas noches', 'hey', 'hi', 'hello', 'que tal', 'como va', 'como estas'];
const THANKS = ['gracias', 'grax', 'genial', 'buenisimo', 'perfecto', 'joya', 'excelente', 'barbaro', 'ideal', 'thanks', 'thank you', 'thx', 'great', 'perfect', 'awesome', 'nice', 'me gusta', 'listo'];
const BYE = ['chau', 'chao', 'adios', 'nos vemos', 'hasta luego', 'bye', 'goodbye', 'see you', 'me voy'];

/** Distancia de edición 1 como máximo (errores de tipeo en palabras largas). */
function nearlyEqual(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 5) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (a.length < b.length) j++;
    else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

/** Índices (en palabras) donde aparece el patrón. */
function findPattern(tokens: string[], pattern: string): number[] {
  const out: number[] = [];
  if (pattern.includes(' ')) {
    const parts = pattern.split(' ');
    for (let i = 0; i + parts.length <= tokens.length; i++) {
      if (parts.every((p, k) => tokens[i + k] === p)) out.push(i + parts.length - 1);
    }
    return out;
  }
  const prefix = pattern.endsWith('*');
  const p = prefix ? pattern.slice(0, -1) : pattern;
  tokens.forEach((t, i) => {
    if (t === '|') return;
    if (prefix ? t.startsWith(p) || (p.length >= 6 && t.length >= p.length && nearlyEqual(t.slice(0, p.length), p)) : nearlyEqual(t, p)) out.push(i);
  });
  return out;
}

const has = (tokens: string[], patterns: string[]) => patterns.some((p) => findPattern(tokens, p).length > 0);

/** ¿Lo niega alguna de las 4 palabras anteriores (sin cruzar una coma o un "pero")? */
function negated(tokens: string[], at: number, len = 1): boolean {
  for (let k = at - len, n = 0; k >= 0 && n < 4; k--, n++) {
    const t = tokens[k]!;
    if (NEGATORS.has(t)) return true;
    if (SCOPE_BREAK.has(t)) return false;
  }
  return false;
}

// ---- Tiempo ----

const TIME_ORDER: TimeSlot[] = ['corto', 'sesion', 'largo'];

function parseTime(tokens: string[], norm: string): { time?: TimeSlot; change?: 'shorter' | 'longer' } {
  if (/\b(mas|bien|algo) (corto|cortito|rapido)\b|\b(shorter|quicker)\b|\bmenos (largo|tiempo)\b/.test(norm)) return { change: 'shorter' };
  if (/\bmas largo\b|\blonger\b|\bmas tiempo\b|\bmas horas\b/.test(norm)) return { change: 'longer' };
  if (/\bno (muy |tan |demasiado )?larg[oa]s?\b|\bno tengo (mucho )?tiempo\b|\bnot (too |very |that )?long\b|\bdont have (much )?time\b|\bpoquito\b/.test(norm)) return { time: 'corto' };
  const digits = tokens.map((t) => NUMBERS[t] ?? t).join(' ');
  const min = /\b(\d+) ?(m|min|mins|minuto|minutos|minute|minutes)\b/.exec(digits);
  if (min) return { time: +min[1]! <= 60 ? 'corto' : +min[1]! <= 150 ? 'sesion' : 'largo' };
  if (/\bmedia hora\b|\bhalf (an )?hour\b|\b(algo|juego|partida|partidas|cartas|unas?) rapid[oa]s?\b|\bquick (game|one|match)\b/.test(norm)) return { time: 'corto' };
  const hrs = /\b(\d+) ?(h|hs|hr|hrs|hora|horas|hour|hours)\b/.exec(digits);
  if (hrs) return { time: +hrs[1]! <= 2 ? 'sesion' : 'largo' };
  if (has(tokens, ['un rato', 'ratito', 'rapidito', 'quick', 'poco tiempo', 'little time', 'pausa', 'break', 'corto', 'cortito', 'short', 'antes de dormir', 'before bed', 'mientras espero', 'un toque'])) return { time: 'corto' };
  if (has(tokens, ['par de horas', 'couple of hours', 'una hora', 'an hour', 'sesion', 'session', 'tarde', 'evening'])) {
    if (has(tokens, ['toda la tarde', 'toda la noche', 'all evening'])) return { time: 'largo' };
    return { time: 'sesion' };
  }
  if (has(tokens, ['finde', 'fin de semana', 'weekend', 'toda la noche', 'todo el dia', 'horas y horas', 'all day', 'all night', 'largo', 'larga', 'long', 'maraton', 'marathon', 'vacaciones', 'holidays', 'muchas horas', 'tengo tiempo', 'mucho tiempo', 'lots of time'])) return { time: 'largo' };
  return {};
}

// ---- Juegos de la biblioteca ----

/** "Parecido a X": el juego de la biblioteca cuyo nombre aparece en el texto (el más largo gana). */
function findGame(norm: string, ctx: BotContext): { g: GameMeta; name: string } | undefined {
  const hay = ` ${norm.replace(/\|/g, ' ').replace(/\s+/g, ' ')} `;
  const trigger = SIMILAR.some((s) => hay.includes(` ${s} `));
  let best: { g: GameMeta; name: string } | undefined;
  for (const e of Object.values(ctx.library)) {
    const g = ctx.games[e.appid];
    if (!g || g.type !== 0) continue;
    const n = normalize(g.name).replace(/\|/g, ' ').replace(/\s+/g, ' ').trim();
    if (n.length < 4) continue;
    // Un nombre de una sola palabra corta ("Inside", "Portal") solo cuenta si se pidió "parecido a…".
    if (!trigger && !n.includes(' ') && n.length < 8) continue;
    if (hay.includes(` ${n} `) && (!best || n.length > best.name.length)) best = { g, name: n };
  }
  return best;
}

/** Etiquetas de la biblioteca nombradas tal cual ("metroidvania", "pixelados"). */
function libraryTags(ctx: BotContext): Map<string, number> {
  const count = new Map<number, number>();
  for (const e of Object.values(ctx.library)) {
    const g = ctx.games[e.appid];
    if (!g || g.type !== 0) continue;
    for (const t of Object.keys(g.tags)) count.set(+t, (count.get(+t) ?? 0) + 1);
  }
  const out = new Map<string, number>();
  for (const id of count.keys()) {
    const name = ctx.tagNames[id];
    if (!name) continue;
    const n = normalize(name).replace(/\|/g, ' ').replace(/\s+/g, ' ').trim();
    if (n.length < 4 || STOP_TAGS.has(n)) continue;
    out.set(n, id);
    // Una sola palabra: también en singular ("oscuro" → Oscuros, "pixelado" → Pixelados).
    if (!n.includes(' ')) for (const s of [n.replace(/es$/, ''), n.replace(/s$/, '')]) if (s.length >= 4 && s !== n && !out.has(s)) out.set(s, id);
  }
  return out;
}

const STOP_TAGS = new Set(['indie', 'juegos', 'games', 'game', 'gran', 'para', 'tipo', 'cortos', 'corto', 'largos', 'largo']);

// ---- Intérprete ----

const add = (rec: Record<number, number>, tags: Record<number, number>, scale = 1) => {
  for (const [t, w] of Object.entries(tags)) rec[+t] = Math.min(3, Math.max(rec[+t] ?? 0, Math.max(1, Math.round(w * scale))));
};

const cap = (rec: Record<number, number>, n: number) =>
  Object.fromEntries(Object.entries(rec).sort((a, b) => b[1] - a[1]).slice(0, n)) as Record<number, number>;

const sameTerm = (a: Term, b: Term) => a.kind === b.kind && a.id === b.id;

/** Pedidos que se pisan: pedir uno saca al otro ("solo" ↔ "con amigos"). */
const CONFLICTS: Partial<Record<ConceptId, ConceptId[]>> = {
  solo: ['friends', 'couch', 'competitive'], friends: ['solo'], couch: ['solo'], competitive: ['solo'],
  relax: ['challenge', 'action'], challenge: ['relax', 'casual'], casual: ['challenge'], action: ['relax'],
};
const conflicts = (a: Term, b: Term) => a.kind === 'concept' && b.kind === 'concept' && !!CONFLICTS[a.id]?.includes(b.id);

/** Lo entendido → Mood. Lo que se pidió evitar gana sobre lo que trae un concepto de rebote. */
export function buildMood(u: Understood, ctx: BotContext, emoji: string): Mood {
  const plus: Record<number, number> = {}, minus: Record<number, number> = {}, avoid: Record<number, number> = {};
  for (const x of u.plus) {
    if (x.kind === 'tag') { plus[x.id] = Math.max(plus[x.id] ?? 0, 2); continue; }
    const c = CONCEPT_BY_ID.get(x.id)!;
    add(plus, c.plus);
    if (c.minus) add(minus, c.minus, 0.67);
  }
  const sim = u.similarTo && ctx.games[u.similarTo.appid];
  if (sim) {
    // Las etiquetas que más distinguen al juego dentro de tu biblioteca ("Indie" o "Un jugador" casi no cuentan).
    const idf = buildIdf(Object.values(ctx.library).map((e) => ctx.games[e.appid]).filter((g): g is GameMeta => !!g && g.type === 0));
    const max = Math.max(1, ...Object.values(sim.tags));
    strongTags(sim.tags).map(([t, w]) => [t, (w / max) * (idf.get(t) ?? 0)] as [number, number])
      .sort((a, b) => b[1] - a[1]).slice(0, 6)
      .forEach(([t], n) => { plus[t] = Math.max(plus[t] ?? 0, n < 2 ? 3 : n < 4 ? 2 : 1); });
  }
  for (const x of u.minus) {
    if (x.kind === 'tag') avoid[x.id] = 3;
    else add(avoid, CONCEPT_BY_ID.get(x.id)!.plus);
  }
  for (const t of Object.keys(avoid)) delete plus[+t];
  for (const t of Object.keys(plus)) delete minus[+t];
  add(minus, avoid);
  return { id: 'chat', emoji, plus: cap(plus, BOT_LIMITS.plus), minus: cap(minus, BOT_LIMITS.minus) };
}

const moodEmoji = (u: Understood) => {
  if (u.similarTo) return '🎯';
  const c = u.plus.find((x) => x.kind === 'concept');
  return c?.kind === 'concept' ? CONCEPT_BY_ID.get(c.id)!.emoji : '💬';
};

/** Palabras comunes que nunca se corrigen como error de tipeo ("gracias" no es "gracioso"). */
const NO_FUZZY = new Set(['shorter', 'longer', 'short', 'sport', 'gracias', 'juegos', 'jugar', 'tengo', 'quiero', 'tiempo', 'tenes', 'puede', 'pueda', 'games', 'something']);

/**
 * Interpreta un mensaje. `prev` es el pedido vigente (para refinar: "más corto", "sin terror", "con amigos").
 */
export function interpret(text: string, prev: ChatRequest | null, ctx: BotContext): BotResult {
  const norm = normalize(text.slice(0, BOT_LIMITS.text));
  const tokens = norm.split(' ').filter(Boolean);
  if (!tokens.some((t) => t !== '|')) return { kind: 'unknown', words: [] };
  const bare = norm.replace(/\|/g, ' ').replace(/\s+/g, ' ').trim();

  if (AGAIN.test(bare)) return { kind: 'again' };
  if (QUIZ.some((q) => bare === q || bare.startsWith(`${q} `) || bare.endsWith(` ${q}`))) return { kind: 'quiz' };

  const plusT: Term[] = [], minusT: Term[] = [];
  const used = new Set<number>();
  let replaces = false;

  // "Parecido a X" primero: las palabras del nombre no cuentan como pedido ("Farming Simulator" no es pedir granjas).
  const found = findGame(norm, ctx);
  const similar = found?.g;
  if (found) {
    const parts = found.name.split(' ');
    for (let i = 0; i + parts.length <= tokens.length; i++) {
      if (parts.every((p, k) => tokens[i + k] === p)) for (let k = 0; k < parts.length; k++) used.add(i + k);
    }
    replaces = true;
  }

  for (const c of CONCEPTS) {
    let pos = false, neg = false;
    for (const w of c.words) {
      const len = w.split(' ').length;
      for (const at of findPattern(tokens, w)) {
        if (used.has(at) || (len === 1 && NO_FUZZY.has(tokens[at]!))) continue;
        // "sin pensar" / "no pensar" son frases de 'casual', no una negación de 'think'.
        if (c.id === 'think' && at > 0 && ['sin', 'no'].includes(tokens[at - 1]!)) continue;
        if (negated(tokens, at, len)) neg = true; else pos = true;
        for (let k = at - len + 1; k <= at; k++) used.add(k);
      }
    }
    if (neg) minusT.push({ kind: 'concept', id: c.id });
    else if (pos) { plusT.push({ kind: 'concept', id: c.id }); if (!c.modifier) replaces = true; }
  }

  // Etiquetas nombradas tal cual, que no haya cubierto un concepto.
  const tokenStr = ` ${tokens.join(' ')} `;
  for (const [name, id] of libraryTags(ctx)) {
    const idx = tokenStr.indexOf(` ${name} `);
    if (idx < 0) continue;
    const len = name.split(' ').length;
    const at = tokenStr.slice(0, idx).trim().split(' ').filter(Boolean).length + len - 1;
    if ([...Array(len).keys()].some((k) => used.has(at - k))) continue;
    for (let k = 0; k < len; k++) used.add(at - k);
    const term: Term = { kind: 'tag', id, name: ctx.tagNames[id]! };
    if ([...plusT, ...minusT].some((x) => sameTerm(x, term))) continue;
    if (negated(tokens, at, len)) minusT.push(term);
    else { plusT.push(term); replaces = true; }
  }
  // Una palabra que comparte la raíz con una etiqueta de una sola palabra ("medieval" → Medievales).
  const singles = [...libraryTags(ctx)].filter(([name]) => !name.includes(' '));
  tokens.forEach((tok, at) => {
    if (tok === '|' || used.has(at) || tok.length < 5 || FILLER_WORDS.has(tok) || NO_FUZZY.has(tok)) return;
    const hit = singles.find(([name]) => sharesRoot(tok, name));
    if (!hit) return;
    const term: Term = { kind: 'tag', id: hit[1], name: ctx.tagNames[hit[1]]! };
    used.add(at);
    if ([...plusT, ...minusT].some((x) => sameTerm(x, term))) return;
    if (negated(tokens, at)) minusT.push(term);
    else { plusT.push(term); replaces = true; }
  });

  const parsed = parseTime(tokens, bare);
  const change = parsed.change;
  // Un concepto que trae su tiempo ("filler") lo fija si no se dijo otro.
  const time = parsed.time ?? (change ? undefined : plusT.map((x) => (x.kind === 'concept' ? CONCEPT_BY_ID.get(x.id)!.time : undefined)).find(Boolean));
  if (!plusT.length && !minusT.length && !similar && !time && !change) {
    if (has(tokens, SURPRISE)) return { kind: 'surprise' };
    if (has(tokens, THANKS)) return { kind: 'thanks' };
    if (has(tokens, BYE)) return { kind: 'bye' };
    if (has(tokens, HELLO)) return { kind: 'hello' };
    if (prev && /^(mas|more|otra cosa|algo distinto|something else|different)$/.test(bare)) return { kind: 'again' };
    const words = [...new Set(tokens.filter((t) => t !== '|' && t.length >= 3 && !/^\d+$/.test(t) && !FILLER_WORDS.has(t) && !NEGATORS.has(t)))].slice(0, 3);
    return { kind: 'unknown', words };
  }

  const startsRefine = REFINE_START.some((w) => bare === w || bare.startsWith(`${w} `));
  const refined = !!prev && (startsRefine || !replaces);
  const similarTo = similar ? { appid: similar.appid, name: similar.name } : undefined;

  let understood: Understood, exclude: number[];
  if (refined) {
    const p = prev!.understood;
    const keep = (x: Term) => ![...plusT, ...minusT].some((n) => sameTerm(n, x) || conflicts(n, x));
    understood = {
      plus: [...p.plus.filter(keep), ...plusT],
      minus: [...p.minus.filter(keep), ...minusT],
      ...(similarTo ?? p.similarTo ? { similarTo: similarTo ?? p.similarTo } : {}),
    };
    exclude = similar ? [...new Set([...prev!.exclude, similar.appid])] : prev!.exclude;
    const t = change ? step(prev!.time ?? 'sesion', change) : time ?? prev!.time;
    if (t) understood.time = t;
    if (change) understood.timeChange = change;
  } else {
    understood = { plus: plusT, minus: minusT, ...(similarTo ? { similarTo } : {}) };
    exclude = similar ? [similar.appid] : [];
    const t = change ? step('sesion', change) : time;
    if (t) understood.time = t;
  }
  const mood = buildMood(understood, ctx, refined ? prev!.mood.emoji : moodEmoji(understood));
  return { kind: 'request', refined, request: { mood, ...(understood.time ? { time: understood.time } : {}), exclude, understood } };
}

/** Misma raíz: comparten al menos 5 letras del principio y difieren poco al final ("medieval" ~ "medievales"). */
function sharesRoot(a: string, b: string): boolean {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i >= 5 && i >= Math.min(a.length, b.length) - 2;
}

function step(t: TimeSlot, change: 'shorter' | 'longer'): TimeSlot {
  const i = TIME_ORDER.indexOf(t) + (change === 'shorter' ? -1 : 1);
  return TIME_ORDER[Math.max(0, Math.min(TIME_ORDER.length - 1, i))]!;
}

export const conceptEmoji = (id: ConceptId) => CONCEPT_BY_ID.get(id)!.emoji;
/** El tiempo que ya trae un concepto ("filler" = de un rato), para no decirlo dos veces. */
export const conceptTime = (id: ConceptId) => CONCEPT_BY_ID.get(id)!.time;

// ---- Lo que salió en las cartas ----

/** Lo que el chat cuenta de las cartas que salieron: el juego que mejor encaja y por qué. La interfaz arma el texto. */
export type Found =
  | { kind: 'none' }
  | { kind: 'top'; appid: number; name: string; tags: string[]; extra?: { kind: 'new' } | { kind: 'state'; estado: string }; others: string[] };

export function foundSummary(picks: Pick[]): Found {
  if (!picks.length) return { kind: 'none' };
  const best = [...picks].sort((a, b) => b.score - a.score)[0]!;
  const tags = best.reasons.flatMap((r) => (r.kind === 'moodTags' ? r.tags : []));
  const state = best.reasons.find((r) => r.kind === 'inState');
  const extra = state?.kind === 'inState' ? { kind: 'state' as const, estado: state.estado }
    : best.reasons.some((r) => r.kind === 'neverStarted') ? { kind: 'new' as const } : undefined;
  return { kind: 'top', appid: best.appid, name: best.name, tags, ...(extra ? { extra } : {}), others: picks.filter((p) => p !== best).map((p) => p.name) };
}
