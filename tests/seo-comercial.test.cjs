const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const root='https://lapazimpresion3d.com';
const read=p=>fs.readFileSync(p,'utf8');
const nombres=["index","llaveros-personalizados","soportes-qr","paginas-web","impresion-resina","impresion-3d-a-medida","guia-nfc","paquetes-web","ejemplos","cotizacion-web","cotizar-impresion","aviso-privacidad"];
const ruta=n=>n==='index'?'/':'/'+n;
test('sitemap contiene las 11 URLs comerciales canónicas y no incluye rutas privadas',()=>{
 const urls=[...read('public/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>x[1]);
 assert.deepEqual(urls,nombres.filter(n=>n!=='aviso-privacidad').map(n=>root+ruta(n)));
 assert.equal(new Set(urls).size,11);
 const w=JSON.parse(read('wrangler.json'));assert.ok(!w.assets.html_handling||w.assets.html_handling==='auto-trailing-slash');
});
test('metadatos y entidades coherentes en páginas públicas',()=>{
 const titulos=new Set();
 for(const n of nombres){const s=read('public/'+n+'.html'),u=root+ruta(n);
  assert.equal((s.match(/rel="canonical"/g)||[]).length,1,n);
  assert.ok(s.includes('rel="canonical" href="'+u+'"'),n);
  assert.ok(s.includes('property="og:url" content="'+u+'"'),n);
  assert.ok(s.includes('name="twitter:card"'),n);
  assert.ok(s.includes('name="description"'),n);
  const t=s.match(/<title>([^<]+)<\/title>/)[1];assert.ok(!titulos.has(t));titulos.add(t);
  const ld=JSON.parse(s.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.ok(ld['@graph'].some(x=>x.url===u&&x['@id']===u+'#pagina'));
  assert.ok(ld['@graph'].some(x=>x['@id']===root+'/#negocio'));
  assert.equal((s.match(/<h1(?:\s|>)/gi)||[]).length,1,n);
 }
});
test('inicio enlaza servicios y cotizadores con URLs canónicas',()=>{const s=read('public/index.html');for(const n of ['llaveros-personalizados','soportes-qr','paginas-web','impresion-resina','impresion-3d-a-medida','paquetes-web','cotizacion-web','cotizar-impresion'])assert.ok(s.includes('href="/'+n+'"'),n);});
