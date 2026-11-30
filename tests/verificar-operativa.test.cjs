const test=require('node:test'),assert=require('node:assert/strict');
const {ORIGEN,casos,comprobar,ejecutar}=require('../scripts/verificar-operativa.cjs');
const headers={'content-type':'application/json','cache-control':'no-store','x-robots-tag':'noindex, nofollow','x-content-type-options':'nosniff'};
const respuesta=(data,status=200,h=headers)=>new Response(JSON.stringify(data),{status,headers:h});
const caso=t=>casos.find(c=>c.tipo===t);
test('solo GET, sin credenciales ni redirecciones, y sin publicar datos',async()=>{
 const logs=[];
 const r=await ejecutar(async(url,opts)=>{
  assert.equal(new URL(url).origin,ORIGEN);assert.equal(opts.method,'GET');assert.equal(opts.redirect,'manual');assert.equal(opts.headers,undefined);assert.equal(opts.body,undefined);
  const c=casos.find(x=>ORIGEN+x.ruta===url);
  if(c.tipo==='html')return new Response('<html></html>',{headers:{'content-type':'text/html','x-content-type-options':'nosniff'}});
  if(c.tipo==='privada')return respuesta({error:'detalle privado que no se imprime'},401);
  if(c.tipo==='login')return respuesta({turnstile:true});
  return respuesta({publicacion:null});
 },s=>logs.push(s));
 assert.deepEqual(r,{total:23,errores:0,avisos:1});assert.ok(!logs.join(' ').includes('detalle privado'));
});
test('rechaza acceso privado exitoso, redirección y cabeceras inseguras',async()=>{
 await assert.rejects(comprobar(caso('privada'),async()=>respuesta({error:'x'},200)),/HTTP 200/);
 await assert.rejects(comprobar(caso('html'),async()=>new Response('',{status:302})),/HTTP 302/);
 await assert.rejects(comprobar(caso('privada'),async()=>respuesta({error:'x'},401,{'content-type':'application/json'})),/Falta no-store/);
 await assert.rejects(comprobar(caso('privada'),async()=>respuesta({error:'x',registros:[]},401)),/Respuesta privada inesperada/);
});
test('distingue tarifas ausentes, publicadas y exposición de borrador',async()=>{
 assert.match(await comprobar(caso('tarifas'),async()=>respuesta({publicacion:null})),/^SIN PUBLICACIÓN/);
 assert.match(await comprobar(caso('tarifas'),async()=>respuesta({publicacion:{version:2,config:{}}})),/^Publicación/);
 await assert.rejects(comprobar(caso('tarifas'),async()=>respuesta({publicacion:null,borrador:{}})),/Proyección/);
 await assert.rejects(comprobar(caso('login'),async()=>respuesta({turnstile:false})),/Turnstile/);
});
