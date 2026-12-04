// Formulario de reseña de la página de un juego en la tienda de Steam.
// - Mantiene al día la lista de reseñas: si el formulario viene precargado, el juego ya tiene reseña.
// - Si el juego tiene nota y todavía no tiene reseña, ofrece rellenar el formulario con la nota (o lo hace solo si
//   se llegó con #bm-review desde "Pasar a reseña de Steam").
// Nunca toca los pulgares ni el botón de publicar: eso lo hace siempre el usuario.
import { browserLanguage, resolveLang, translator } from '@/lib/i18n';
import { reviewsItem, settingsItem, trackingItem } from '@/lib/storage';

export const REVIEW_HASH = '#bm-review';

export async function setupReviewForm(appid: number): Promise<void> {
  const area = document.querySelector<HTMLTextAreaElement>('#review_container textarea#game_recommendation');
  if (!area) return; // sin sesión, juego de la familia o Steam cambió la página
  const existing = area.value.trim().length > 0;
  await rememberReview(appid, existing);

  const note = (await trackingItem.getValue())[appid]?.notas;
  if (existing || !note) return;
  const { language } = await settingsItem.getValue();
  const { t } = translator(resolveLang(language, browserLanguage()));

  const bar = document.createElement('div');
  bar.className = 'bm-review-bar';
  bar.style.cssText = 'margin:0 0 8px;font-size:12px;color:#66c0f4;display:flex;align-items:center;gap:10px;flex-wrap:wrap';
  // Arriba del formulario (avatar + texto); si Steam cambia la estructura, justo antes del cuadro de texto.
  const avatar = area.closest('#review_create')?.querySelector(':scope > .avatar_block');
  if (avatar?.parentElement) avatar.parentElement.insertBefore(bar, avatar);
  else area.parentElement?.insertBefore(bar, area);

  const fill = () => {
    if (area.value.trim()) return; // nunca pisa lo que ya escribió
    area.value = note;
    area.dispatchEvent(new Event('input', { bubbles: true }));
    area.dispatchEvent(new Event('change', { bubbles: true }));
    bar.textContent = `✓ ${t('store.review.filled')}`;
    area.scrollIntoView({ behavior: 'smooth', block: 'center' });
    area.focus();
    area.setSelectionRange(0, 0);
  };

  if (location.hash === REVIEW_HASH) {
    history.replaceState(null, '', location.pathname + location.search); // recargar no vuelve a rellenar
    fill();
    return;
  }
  const btn = document.createElement('a');
  btn.href = '#';
  btn.className = 'btnv6_blue_hoverfade btn_small_thin';
  const label = document.createElement('span');
  label.textContent = `⤓ ${t('store.review.use')}`;
  btn.append(label);
  btn.addEventListener('click', (e) => { e.preventDefault(); fill(); });
  bar.append(btn);
  // Si empieza a escribir a mano, el botón ya no hace falta.
  area.addEventListener('input', () => { if (area.value.trim() && bar.contains(btn)) btn.remove(); });
}

/** Actualiza la lista de reseñas con lo que muestra la página (sin esperar a la próxima sincronización). */
async function rememberReview(appid: number, existing: boolean): Promise<void> {
  const cache = await reviewsItem.getValue();
  if (!cache) return; // todavía no se leyó la lista: lo hará la sincronización
  const had = cache.byApp[appid];
  if (existing) {
    const up = document.querySelector('#VoteUpBtn')?.classList.contains('btn_active');
    const down = document.querySelector('#VoteDownBtn')?.classList.contains('btn_active');
    if (!up && !down) return;
    if (had?.up === !!up) return;
    await reviewsItem.setValue({ ...cache, byApp: { ...cache.byApp, [appid]: { up: !!up } } });
  } else if (had) {
    const { [appid]: _gone, ...rest } = cache.byApp;
    await reviewsItem.setValue({ ...cache, byApp: rest });
  }
}
