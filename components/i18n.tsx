// Idioma en React: proveedor, hook y textos con formato. Lo usan la biblioteca y el panel de la tienda.
import { createContext, Fragment, useContext, useEffect, useState, type ReactNode } from 'react';
import { settingsItem } from '@/lib/storage';
import {
  browserLanguage, resolveLang, translator, type LangSetting, type MessageKey, type Params, type Translator,
} from '@/lib/i18n';

type Slots = Record<string, (children: ReactNode) => ReactNode>;

export interface I18n extends Translator {
  /** Texto con formato: <b>, <i> y <code> se aplican solos; otras etiquetas, con `slots` (p. ej. links). */
  rich: (key: MessageKey, params?: Params, slots?: Slots) => ReactNode;
  /** Lo elegido en ⚙ (auto = idioma del navegador). */
  setting: LangSetting;
}

function make(setting: LangSetting): I18n {
  const tr = translator(resolveLang(setting, browserLanguage()));
  return { ...tr, setting, rich: (key, params, slots) => renderRich(tr.t(key, params), slots) };
}

const BUILTIN: Slots = {
  b: (c) => <b>{c}</b>,
  i: (c) => <i>{c}</i>,
  code: (c) => <code>{c}</code>,
};

/** "<b>hola</b> y <link>esto</link>" → nodos de React. Etiquetas sin anidar, nunca HTML real. */
export function renderRich(text: string, slots: Slots = {}): ReactNode {
  const out: ReactNode[] = [];
  const re = /<(\w+)>(.*?)<\/\1>/gs;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const render = slots[m[1]!] ?? BUILTIN[m[1]!];
    out.push(<Fragment key={m.index}>{render ? render(m[2]) : m[0]}</Fragment>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

const Ctx = createContext<I18n>(make('auto'));

/**
 * Lee el idioma elegido en ⚙ y lo actualiza en vivo. No dibuja nada hasta saberlo, para no mostrar
 * un instante el idioma equivocado. `setDocumentLang` solo en páginas propias (no en la tienda de Steam).
 */
export function I18nProvider({ children, setDocumentLang = false }: { children: ReactNode; setDocumentLang?: boolean }) {
  const [setting, setSetting] = useState<LangSetting | null>(null);
  useEffect(() => {
    settingsItem.getValue().then((s) => setSetting(s.language ?? 'auto'));
    return settingsItem.watch((s) => setSetting(s?.language ?? 'auto'));
  }, []);
  const value = setting ? make(setting) : null;
  useEffect(() => {
    if (value && setDocumentLang) document.documentElement.lang = value.lang;
  }, [value?.lang, setDocumentLang]);
  return value ? <Ctx.Provider value={value}>{children}</Ctx.Provider> : null;
}

export const useI18n = () => useContext(Ctx);
