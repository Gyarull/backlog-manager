const ids = [1145360,413150,620,292030,1086940,367520,646570,105600,250900,1794680,588650,504230,268910,311690,960090,1245620,814380,374320,570940,236390,4000,220,400,550,730,440,282070,239140,377160,489830,22380,8930,289070,435150,632470,322330,219740,881100,1966720,247080,262060,1150690,1172470,257510,391540,264710,108600,252490,251570,359550];
const body = { ids: ids.map(a=>({appid:a})), context:{language:'spanish',country_code:'AR'}, data_request:{include_tag_count:20,include_reviews:true,include_basic_info:false} };
const t0=Date.now();
const r = await fetch('https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json='+encodeURIComponent(JSON.stringify(body)));
const text = await r.text(); (await import('node:fs')).writeFileSync(new URL('../fixtures/steam/GetItems-batch50.json', import.meta.url), text); const j = JSON.parse(text); const items=j.response?.store_items??[];
console.log(r.status, Date.now()-t0,'ms', 'pedidos', ids.length, 'devueltos', items.length, 'con tags', items.filter(i=>i.tags?.length).length, 'sin success', items.filter(i=>i.success!==1).map(i=>i.appid));
