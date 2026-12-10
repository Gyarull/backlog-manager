/** Estado o Rol: nombre libre definido por el usuario ('' = sin clasificar). */
export type Estado = string;
export type Rol = string;

export interface EstadoDef {
  name: string;
  /** "Recomendar": entra en las sugerencias por mood y en los parecidos del panel de la tienda. */
  pendiente: boolean;
  /** "Ocultar": fuera de la vista Todos y de las recomendaciones; solo se ve filtrando por este estado. */
  oculto?: boolean;
}

/** Opciones de los juegos sin estado ('' ). Por defecto se recomiendan y no se ocultan. */
export interface UnclassifiedDef {
  pendiente: boolean;
  oculto: boolean;
}

export interface RolDef {
  name: string;
  /** Texto corto que se muestra como tooltip. */
  desc: string;
}

export interface Taxonomy {
  estados: EstadoDef[];
  roles: RolDef[];
  /** Si falta: { pendiente: true, oculto: false }. */
  sinClasificar?: UnclassifiedDef;
}

/**
 * Estados y roles iniciales en español. También es el valor por defecto de quien instaló antes de que
 * existiera el inglés: sus juegos ya usan estos nombres, así que no cambia según el idioma.
 */
export const DEFAULT_TAXONOMY: Taxonomy = {
  estados: [
    { name: 'Backlog', pendiente: true },
    { name: 'En curso', pendiente: true },
    { name: 'Pausado', pendiente: true },
    { name: 'Jugado', pendiente: false },
    { name: 'Abandonado', pendiente: false },
    { name: 'Colección', pendiente: false },
  ],
  roles: [
    { name: 'Principal', desc: 'El juego denso: historia fuerte o sistemas complejos. Para cuando hay tiempo y energía.' },
    { name: 'Filler', desc: 'Bajo compromiso: sin trama que seguir ni sistemas que estudiar. Ideal para sesiones cortas; puede tener adrenalina.' },
    { name: 'Con Amigos', desc: 'Para jugar en grupo. No compite con Principal ni Filler.' },
  ],
};

/** Estados y roles iniciales en inglés: se guardan al instalar si el idioma es inglés. */
export const DEFAULT_TAXONOMY_EN: Taxonomy = {
  estados: [
    { name: 'Backlog', pendiente: true },
    { name: 'In progress', pendiente: true },
    { name: 'Paused', pendiente: true },
    { name: 'Played', pendiente: false },
    { name: 'Dropped', pendiente: false },
    { name: 'Collection', pendiente: false },
  ],
  roles: [
    { name: 'Main', desc: 'The heavy one: strong story or complex systems. For when you have time and energy.' },
    { name: 'Filler', desc: 'Low commitment: no plot to follow or systems to study. Great for short sessions; can still be intense.' },
    { name: 'With friends', desc: 'To play with others. Does not compete with Main or Filler.' },
  ],
};

/** Tipo de item de la tienda (EStoreAppType). */
export const APP_TYPE = { unknown: -1, game: 0, demo: 1, dlc: 4, software: 6, music: 11, tool: 13 } as const;

/** Metadatos de un juego (compartidos, vienen de la tienda). */
export interface GameMeta {
  appid: number;
  name: string;
  /** EStoreAppType: 0 juego, 4 DLC, 11 música, etc. */
  type: number;
  /** tagid -> peso (votos de la comunidad). */
  tags: Record<number, number>;
  reviewCount: number;
  percentPositive: number;
  reviewLabel: string;
  /** 0 desconocido, 1 no soportado, 2 jugable, 3 verificado. */
  deck: number;
  /** content_descriptorids de la tienda (3 y 4: contenido sexual). Falta en metadatos viejos: se vuelven a pedir. */
  descriptors?: number[];
  /** Gratis (free-to-play). */
  free?: boolean;
  /** Solo se juega con casco VR (vr_support.vrhmd_only). Los de VR opcional no cuentan. Falta en metadatos viejos: se vuelven a pedir. */
  vrOnly?: boolean;
  /** Hash del ícono de la comunidad ('' si no tiene). Falta en metadatos viejos: se vuelven a pedir. */
  icon?: string;
  fetchedAt: number;
}

/**
 * propio: lo tenés vos · familia: lo comparte alguien del grupo familiar
 * otro: aparece con horas pero no está en tu biblioteca (demo, fin de semana gratis, reembolsado).
 */
export type Origin = 'propio' | 'familia' | 'otro';

export interface Playtime {
  appid: number;
  minutes: number;
  /** epoch en segundos, 0 si nunca. */
  lastPlayed: number;
  /** Primera vez que el usuario lo jugó (epoch en segundos). Solo llega con la sesión de Steam. */
  firstPlayed?: number;
  /** Nombre de respaldo cuando la tienda no devuelve metadatos (juego retirado, etc.). */
  name?: string;
}

/** Copia en la biblioteca del usuario (viene de Steam). */
export interface LibraryEntry extends Playtime {
  origin: Origin;
  /** Cuándo entró a la biblioteca según Steam (epoch en segundos). Solo llega con grupo familiar. */
  acquired?: number;
  /**
   * La fecha es aproximada porque el juego lo tienen varios del grupo familiar y Steam da la del último que lo compró:
   * firstPlay = se usa la primera vez que lo jugaste (lo compraste ese día o antes);
   * family = nunca lo jugaste, se usa la de Steam aunque pueda ser la compra de otro miembro.
   */
  acquiredGuess?: 'firstPlay' | 'family';
  /** Cuándo apareció por primera vez en una sincronización (epoch ms). Falta en lo que ya estaba al instalar. */
  firstSeen?: number;
}

/** Seguimiento: lo decide el usuario, nunca el sistema. */
/** Largo máximo de una nota: el mismo que una reseña de Steam. En la nube, si no entra, se recortan las más largas. */
export const NOTE_MAX = 8000;

export interface Tracking {
  estado: Estado;
  /** Un juego puede tener varios roles (p.ej. Filler y Con Amigos). */
  roles: Rol[];
  personalScore?: number;
  notas?: string;
  updatedAt: number;
}

export interface Settings {
  /** API key opcional: permite sincronizar sin sesión iniciada (sin biblioteca familiar). */
  apiKey?: string;
  /** Perfil a sincronizar en modo API key: SteamID64, URL del perfil o nombre personalizado. */
  profile?: string;
  /** Respaldo en la cuenta del navegador (storage.sync). Activado salvo que sea false. */
  cloudBackup?: boolean;
  /** Idioma de la interfaz: automático (el del navegador) salvo que se elija uno. */
  language?: 'auto' | 'es' | 'en';
  /** Ocultar juegos +18 (contenido sexual) en las recomendaciones. Activado salvo que sea false. */
  hideAdult?: boolean;
  /** "No tengo VR": oculta los juegos que solo se juegan con casco (biblioteca y recomendaciones). Desactivado salvo que sea true. */
  hideVr?: boolean;
  /** "¿Qué juego hoy?": chat con IA (Pollinations.ai). Apagado salvo que sea true (sin elegir = se ofrece con un aviso). */
  aiChat?: boolean;
  /** "¿Qué juego hoy?": cartas boca abajo para revelar. Activado salvo que sea false. */
  cardGame?: boolean;
  /** Recordatorios de estado en la biblioteca. Activados salvo que sea false. */
  reminders?: boolean;
  /** Estado que significa "jugando" (si falta, se detecta por nombre). */
  playingEstado?: string;
}

export interface SimilarGame {
  appid: number;
  name: string;
  score: number;
  sharedTags: string[];
  minutes: number;
  estado: Estado;
  roles: Rol[];
  origin: Origin;
  /** Puntaje personal (1 a 5), si lo tiene. Nunca se mezcla con score (automático). */
  personalScore?: number;
  notas?: string;
}

export interface SimilarResult {
  /** owned: lo podés jugar (propio o de la familia). origin distingue cuál de los dos. */
  target: { appid: number; name: string; owned: boolean; origin?: Origin; minutes?: number; estado?: Estado };
  similar: SimilarGame[];
  /** Parecidos +18 que se ocultaron por la configuración. */
  hiddenAdult?: number;
}

export interface SyncResult {
  total: number;
  byOrigin: Record<Origin, number>;
  newGames: number;
  playtimeSource: 'token' | 'apiKey' | 'none';
  family: 'ok' | 'sin-grupo' | 'no-disponible';
  metadataFetched: number;
}
