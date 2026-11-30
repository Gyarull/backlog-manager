// Spike Etapa 0: endpoints públicos de Steam (sin API key).
// Graba cada respuesta en fixtures/steam/ e imprime solo un resumen.
import { mkdir, writeFile } from 'node:fs/promises';

const OUT = new URL('../fixtures/steam/', import.meta.url);
await mkdir(OUT, { recursive: true });
const APPID = Number(process.argv[2] ?? 1145360); // Hades

async function probe(name, url, summarize) {
  const t0 = Date.now();
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'backlog-manager-spike' } });
    const text = await res.text();
    await writeFile(new URL(`${name}.json`, OUT), text);
    let json; try { json = JSON.parse(text); } catch { json = null; }
    const summary = json ? summarize(json) : `no-JSON: ${text.slice(0, 80)}`;
    console.log(`[${res.status}] ${name} (${Date.now() - t0} ms, ${text.length} B) -> ${summary}`);
  } catch (e) {
    console.log(`[ERR] ${name}: ${e.message}`);
  }
}

const q = (o) => encodeURIComponent(JSON.stringify(o));

await probe('appdetails', `https://store.steampowered.com/api/appdetails?appids=${APPID}&cc=ar&l=spanish`, (j) => {
  const d = j[APPID]?.data; if (!d) return JSON.stringify(j).slice(0, 80);
  return `name=${d.name}; genres=${d.genres?.map((g) => g.description)}; categories=${d.categories?.length}; price=${d.price_overview?.final_formatted ?? 'free/none'}; release=${d.release_date?.date}`;
});

await probe('appreviews-legacy', `https://store.steampowered.com/appreviews/${APPID}?json=1&num_per_page=0&language=all&purchase_type=all`, (j) => {
  const s = j.query_summary; return s ? `pos=${s.total_positive} neg=${s.total_negative} desc=${s.review_score_desc}` : JSON.stringify(j).slice(0, 80);
});

await probe('IUserReviewsService-GetAppReviews', `https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/?appid=${APPID}`, (j) => JSON.stringify(j).slice(0, 120));

await probe('IStoreBrowseService-GetItems', `https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${q({
  ids: [{ appid: APPID }],
  context: { language: 'spanish', country_code: 'AR' },
  data_request: { include_tag_count: 20, include_basic_info: true, include_reviews: true, include_platforms: true, include_release: true },
})}`, (j) => {
  const it = j.response?.store_items?.[0]; if (!it) return JSON.stringify(j).slice(0, 120);
  return `name=${it.name}; tags=${it.tags?.length} (first: ${JSON.stringify(it.tags?.slice(0, 3))}); reviews=${JSON.stringify(it.reviews?.summary_filtered ?? {}).slice(0, 80)}; deck=${it.platforms?.steam_deck_compat_category}`;
});

await probe('IStoreService-GetTagList', `https://api.steampowered.com/IStoreService/GetTagList/v1/?language=spanish`, (j) => {
  const t = j.response?.tags; return t ? `tags=${t.length} e.g. ${JSON.stringify(t.slice(0, 2))}` : JSON.stringify(j).slice(0, 120);
});

await probe('steamspy-appdetails', `https://steamspy.com/api.php?request=appdetails&appid=${APPID}`, (j) => `tags=${Object.keys(j.tags ?? {}).slice(0, 5)}; owners=${j.owners}`);
