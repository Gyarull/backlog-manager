// Spike Etapa 0: ¿un modelo local traduce bien pedidos en español a tool calls?
// Requiere Ollama corriendo (http://localhost:11434) y los modelos descargados.
// Uso: node spike/llm-tools.mjs qwen3:8b llama3.1:8b
const OLLAMA = process.env.OLLAMA_URL ?? 'http://localhost:11434';
const models = process.argv.slice(2);
if (!models.length) { console.error('Pasá al menos un modelo: node spike/llm-tools.mjs qwen3:8b'); process.exit(1); }

const fn = (name, description, properties, required = []) =>
  ({ type: 'function', function: { name, description, parameters: { type: 'object', properties, required } } });
const tools = [
  fn('buscar_para_ahora', 'Recomienda juegos de la biblioteca propia para jugar ahora', {
    rol: { type: 'string', enum: ['Principal', 'Filler', 'Con Amigos'] },
    minutos_disponibles: { type: 'integer' },
    energia: { type: 'string', enum: ['baja', 'media', 'alta'] },
    excluir_tags: { type: 'array', items: { type: 'string' } },
  }),
  fn('similares_a', 'Busca en la biblioteca propia juegos parecidos a un juego dado (p.ej. antes de comprarlo)', {
    juego: { type: 'string' },
  }, ['juego']),
  fn('agregar_exclusion', 'Excluye temporal o permanentemente un tag, saga o juego de las recomendaciones', {
    objetivo: { type: 'string' }, tipo: { type: 'string', enum: ['tag', 'saga', 'juego'] }, dias: { type: 'integer' },
  }, ['objetivo', 'tipo']),
  fn('ajustar_peso', 'Cambia la importancia de un factor del puntaje', {
    factor: { type: 'string', enum: ['calidad', 'afinidad', 'encaje', 'empujon', 'duracion_corta'] },
    direccion: { type: 'string', enum: ['subir', 'bajar'] },
  }, ['factor', 'direccion']),
];

// [pedido, tool esperada, chequeo de argumentos]
const cases = [
  ['tengo una hora, algo tranqui, nada de historia', 'buscar_para_ahora', (a) => a.minutos_disponibles === 60 && a.energia === 'baja'],
  ['estoy por comprar Hollow Knight Silksong, ¿tengo algo parecido?', 'similares_a', (a) => /silksong/i.test(a.juego ?? '')],
  ['no me recomiendes soulslike por un mes', 'agregar_exclusion', (a) => /souls/i.test(a.objetivo ?? '') && a.tipo === 'tag'],
  ['dale más importancia a los juegos cortos', 'ajustar_peso', (a) => a.factor === 'duracion_corta' && a.direccion === 'subir'],
  ['quiero algo para jugar con mis amigos esta noche', 'buscar_para_ahora', (a) => a.rol === 'Con Amigos'],
  ['busco un juego denso para el finde, tengo energía', 'buscar_para_ahora', (a) => a.rol === 'Principal' && a.energia === 'alta'],
];

const system = 'Sos el asistente de una app de backlog de juegos. Respondé SIEMPRE llamando a una herramienta. Nunca inventes juegos.';

for (const model of models) {
  let ok = 0, toolOk = 0, totalMs = 0;
  for (const [prompt, expected, check] of cases) {
    const t0 = Date.now();
    const res = await fetch(`${OLLAMA}/api/chat`, {
      method: 'POST',
      body: JSON.stringify({ model, stream: false, tools, think: false, options: { temperature: 0 },
        messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }] }),
    }).then((r) => r.json()).catch((e) => ({ error: e.message }));
    const ms = Date.now() - t0; totalMs += ms;
    const call = res.message?.tool_calls?.[0]?.function;
    const toolHit = call?.name === expected;
    const argsHit = toolHit && check(call.arguments ?? {});
    toolOk += toolHit; ok += argsHit;
    console.log(`${model} | ${argsHit ? 'OK ' : toolHit ? 'ARG' : 'NO '} | ${ms} ms | ${prompt} -> ${call ? `${call.name} ${JSON.stringify(call.arguments)}` : res.error ?? 'sin tool call'}`);
  }
  console.log(`== ${model}: tool correcta ${toolOk}/${cases.length}, args correctos ${ok}/${cases.length}, promedio ${Math.round(totalMs / cases.length)} ms\n`);
}
