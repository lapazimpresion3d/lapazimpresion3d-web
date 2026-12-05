// Integración aislada: bundle de Wrangler + runtime workerd de Miniflare.
// Nunca utiliza identificadores, credenciales, servicios ni persistencia de producción.
import assert from 'node:assert/strict';
import {createHmac,randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFileSync,readdirSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
const root=resolve('.');
const tools=process.env.CRM_RUNTIME_TOOLS;
assert(tools,'Define CRM_RUNTIME_TOOLS como directorio aislado de dependencias');
const require=createRequire(join(resolve(tools),'package.json'));
const {unstable_dev}=require('wrangler');
const temp=mkdtempSync(join(tmpdir(),'lp-crm-runtime-'));
const config=JSON.parse(readFileSync('wrangler.json','utf8'));
const local={name:'lp-crm-runtime-test',main:join(root,config.main),compatibility_date:config.compatibility_date,
 assets:{directory:join(root,config.assets.directory),binding:'ASSETS',run_worker_first:['/api/*']},
 d1_databases:[{binding:'QUIZ_DB',database_name:'crm-local-test',database_id:'00000000-0000-4000-8000-000000000001'}],
 r2_buckets:[{binding:'COTIZACIONES_R2',bucket_name:'crm-local-test'}]};
const cfg=join(temp,'wrangler.json');
writeFileSync(cfg,JSON.stringify(local));
let mf;
try {
 const wrangler=join(resolve(tools),'node_modules','.bin','wrangler');
 const env={...process.env,WRANGLER_SEND_METRICS:'false'};
 for(const k of Object.keys(env))if(/^(CLOUDFLARE_|CF_API_|CF_ACCOUNT_ID|WRANGLER_API_)/.test(k))delete env[k];
 const run=spawnSync(wrangler,['deploy','--dry-run','--config',cfg,'--outdir',join(temp,'bundle')],{cwd:root,env,stdio:'inherit'});
 assert.equal(run.status,0,'Wrangler dry-run falló');
 const bundle=join(temp,'bundle','index.js');
 assert(readFileSync(bundle).length>0,'Bundle vacío');
 console.log('OK: compilación Wrangler dry-run con configuración aislada');
 const password='sintetica-crm',secret='secreto-sintetico-crm';
 let base;
 // Un único runtime: el wrapper temporal prepara fixtures usando los mismos bindings.
 const persist=join(temp,'state'),fixtureToken=randomUUID();
 const wrapper=join(temp,'fixture-worker.mjs');
 writeFileSync(wrapper,`import real from ${JSON.stringify(local.main)};
 export {IntegracionComercial} from ${JSON.stringify(local.main)};
 export default {async fetch(request,env,ctx){
  if(new URL(request.url).pathname!=='/__fixture')return real.fetch(request,env,ctx);
  if(request.method!=='POST'||request.headers.get('x-fixture-token')!==env.FIXTURE_TOKEN)return new Response(null,{status:404});
  const d=await request.json();
  if(d.op==='sql'){await env.QUIZ_DB.prepare(d.sql).bind(...d.args).run();}
  else if(d.op==='put'){await env.COTIZACIONES_R2.put(d.key,Uint8Array.from(atob(d.value),c=>c.charCodeAt(0)));}
  else if(d.op==='delete'){await env.COTIZACIONES_R2.delete(d.key);}
  else return new Response(null,{status:400});
  return new Response('ok');
 }};`);
 writeFileSync(cfg,JSON.stringify({...local,main:wrapper,assets:{...local.assets,run_worker_first:['/api/*','/__fixture']},vars:{ADMIN_PASSWORD:password,SESSION_SECRET:secret,ADMIN_TURNSTILE:'false',INTEGRACION_COMERCIAL_HABILITADA:'no',FIXTURE_TOKEN:fixtureToken}}));
 mf=await unstable_dev(wrapper,{config:cfg,local:true,persistTo:persist,ip:'127.0.0.1',port:0,experimental:{disableExperimentalWarning:true}});
 base='http://'+mf.address+':'+mf.port;
 const fixture=async d=>{
  const res=await mf.fetch(base+'/__fixture',{method:'POST',headers:{'Content-Type':'application/json','x-fixture-token':fixtureToken},body:JSON.stringify(d)});
  assert.equal(res.status,200,'Fixture '+d.op+': '+(await res.text()).slice(0,500));
 };
 const db={prepare:sql=>({run:()=>fixture({op:'sql',sql,args:[]}),bind:(...args)=>({run:()=>fixture({op:'sql',sql,args})})})};
 const bucket={put:(key,value)=>fixture({op:'put',key,value:value.toString('base64')}),delete:key=>fixture({op:'delete',key})};
 // SQLite completa sentencias, incluidos triggers; no dividir ingenuamente por punto y coma.
 const parse=spawnSync('python3',['-c',[
  'import sqlite3,json,pathlib',
  'out=[]',
  'for p in sorted(pathlib.Path("migrations").glob("*.sql")):',
  ' s=""; stmts=[]',
  ' for c in p.read_text(encoding="utf-8-sig"):',
  '  s+=c',
  '  if c==";" and sqlite3.complete_statement(s):',
  '   stmts.append(s); s=""',
  ' if any(x.strip() and not x.strip().startswith("--") for x in s.splitlines()): raise ValueError(str(p)+": sentencia incompleta")',
  ' out.append([p.name,stmts])',
  'print(json.dumps(out))'].join('\n')],{encoding:'utf8',maxBuffer:8*1024*1024});
 assert.equal(parse.status,0,parse.stderr);
 const migrations=JSON.parse(parse.stdout);
 assert.equal(migrations.length,35);
 const apply=async ([name,stmts])=>{for(const sql of stmts)await db.prepare(sql).run();console.log('OK D1 local:',name)};
 for(const m of migrations.slice(0,-1))await apply(m);
 const hmac=(k,v)=>createHmac('sha256',k).update(v).digest('hex');
 const exp=Date.now()+3600000,cookie='lp3d_session='+exp+'.'+hmac(hmac(secret,'admin-password:'+password),'admin-session-v2:'+exp);
 const req=async(path,status,{method='GET',body,auth=true,origin=base}={})=>{
  const headers={Origin:origin};if(auth)headers.Cookie=cookie;if(body!==undefined)headers['Content-Type']='application/json';
  const resp=await mf.fetch(base+path,{method,headers,...(body===undefined?{}:{body:JSON.stringify(body)})});
  const raw=await resp.text();
  assert.equal(resp.status,status,method+' '+path+' '+raw.slice(0,200));
  assert.equal(resp.headers.get('cache-control'),'no-store');
  return {data:resp.headers.get('content-type')?.includes('application/json')?JSON.parse(raw):raw,headers:resp.headers};
 };
 const clients='/api/admin/clientes',agenda='/api/admin/agenda-crm',ind='/api/admin/indicadores-crm',csv='/api/admin/exportar-clientes-crm';
 for(const p of [clients,agenda,ind,csv])await req(p,401,{auth:false});
 await req(agenda,503);
 await apply(migrations.at(-1));
 const a=randomUUID(),b=randomUUID(),p=randomUUID(),q=randomUUID(),t=randomUUID(),i=randomUUID(),j=randomUUID();
 const date='2026-11-01',phone='0000000000',key='solicitudes/'+p+'/prueba.png';
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jX1sAAAAASUVORK5CYII=','base64');
 await bucket.put(key,png);
 for(const [id,folio,ficha] of [[p,'TEST-A',{imagenes:[{clave:key,tipo:'image/png'}]}],[q,'TEST-B',{imagenes:[{clave:key,tipo:'image/png'}]}]])
  await db.prepare('INSERT INTO quiz_propuestas(id,folio,fecha,nombre,telefono,servicio_id,ficha_json) VALUES (?,?,?,?,?,?,?)').bind(id,folio,date,'Prueba',phone,'web',JSON.stringify(ficha)).run();
 const ficha=(id,nombre,propuesta_id)=>({id,nombre,negocio:'Prueba',telefono:phone,correo:'sintetico@example.test',notas:'privado-sintetico',estado:'activo',version:0,propuesta_id});
 const fa=ficha(a,'Cliente A',p),fb=ficha(b,'Cliente B',q);
 await req(clients,403,{method:'POST',body:fa,origin:'https://otro.example'});
 await req(clients,201,{method:'POST',body:fa});await req(clients,201,{method:'POST',body:fb});
 assert.equal((await req(clients,200)).data.items.length,2);
 await req(clients+'/'+b+'/solicitudes',409,{method:'POST',body:{propuesta_id:p}});
 assert.equal((await req(clients+'/'+a,200)).data.items[0].id,p);
 const contacto={id:i,fecha:date,canal:'telefono',direccion:'saliente',resultado:'contactado',asunto:'Contacto',detalle:'Prueba aislada',folio:'TEST-A',corrige_id:null,motivo_correccion:''};
 await req(clients+'/'+b+'/interacciones',409,{method:'POST',body:contacto});
 await req(clients+'/'+a+'/interacciones',201,{method:'POST',body:contacto});
 await req(clients+'/'+a+'/interacciones',201,{method:'POST',body:{...contacto,id:j,corrige_id:i,motivo_correccion:'Corrección de prueba'}});
 assert.equal((await req(clients+'/'+a+'/interacciones',200)).data.items.length,1);
 const tarea={id:t,cliente_id:a,tipo:'llamada',asunto:'Seguimiento',notas:'',fecha:date,hora:'09:00',estado:'pendiente',version:0};
 await req(agenda,201,{method:'POST',body:tarea});
 assert.equal((await req(agenda,200,{method:'POST',body:tarea})).data.repetido,true);
 assert.equal((await req(agenda+'?cliente='+b+'&filtro=todos',200)).data.items.length,0);
 await req(agenda,409,{method:'PUT',body:{...tarea,cliente_id:b,version:1}});
 await req(agenda,200,{method:'PUT',body:{...tarea,fecha:'2026-12-01',version:1}});
 await req(agenda,409,{method:'PUT',body:{...tarea,version:1}});
 await req(agenda,200,{method:'PUT',body:{...tarea,estado:'completada',version:2}});
 await req(clients+'/'+a,200,{method:'PUT',body:{...fa,estado:'archivado',version:1}});
 await req(clients+'/'+a+'/solicitudes',409,{method:'DELETE',body:{propuesta_id:p}});
 await req(agenda,409,{method:'POST',body:{...tarea,id:randomUUID()}});
 await req(clients+'/'+a,200,{method:'PUT',body:{...fa,version:2}});
 const resumen=(await req(ind+'?etapa=todos',200)).data.resumen;
 assert.equal(resumen.total,2);assert.equal(resumen.aceptadas,0);
 for(const path of [ind+'?exportar=resumen',ind+'?exportar=oportunidades&etapa=todos',csv+'?estado=todos']){
  const x=await req(path,200);assert.match(x.headers.get('content-type'),/text\/csv/);
  assert(!x.data.includes(phone)&&!x.data.includes('privado-sintetico')&&!x.data.includes('sintetico@example.test'));
 }
 const img='/api/admin/propuestas/'+p+'/imagen/0';
 await req(img,401,{auth:false});
 const response=await mf.fetch(base+img,{headers:{Cookie:cookie}});
 assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'image/png');
 assert.deepEqual(Buffer.from(await response.arrayBuffer()),png);
 await req('/api/admin/propuestas/'+q+'/imagen/0',404);
 await bucket.delete(key);await req(img,404);
 console.log('OK: Worker/D1/R2 locales, CRM, concurrencia, interacciones, CSV y acceso privado a imagen');
 if(process.env.CRM_BROWSER==='1'){
  const {chromium}=require('playwright');
  const {probarNavegador}=await import('./probar-crm-navegador.mjs');
  await probarNavegador({chromium,base,password,cookie});
 }
}finally{if(mf)await mf.stop();rmSync(temp,{recursive:true,force:true});}
