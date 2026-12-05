import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHmac} from 'node:crypto';
import worker from '../src/index.js';
const base='https://crm.example.test',id='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
const secret='solo-prueba-sintetica',password='contrasena-ficticia';
const hmac=(s,m)=>createHmac('sha256',s).update(m).digest('hex');
const cookie=(exp=Date.now()+60000,p=password)=>'lp3d_session='+exp+'.'+hmac(hmac(secret,'admin-password:'+p),'admin-session-v2:'+exp);
const rutas=['/api/admin/clientes','/api/admin/clientes/'+id+'/interacciones','/api/admin/agenda-crm','/api/admin/indicadores-crm','/api/admin/exportar-clientes-crm','/api/admin/indicadores-crm?exportar=oportunidades'];
const env={ADMIN_PASSWORD:password,SESSION_SECRET:secret,QUIZ_DB:{prepare(){throw Error('No debe consultar D1 sin autorización');}}};
const pedir=(ruta,options={},e=env)=>worker.fetch(new Request(base+ruta,options),e,{waitUntil(){}});
test('Worker real rechaza CRM sin sesión, firma inválida, sesión vencida y contraseña rotada',async()=>{
 for(const ruta of rutas)for(const c of ['',cookie(Date.now()-60000),cookie(Date.now()+60000,'otra'),cookie()+'x']){
  const r=await pedir(ruta,{headers:{Cookie:c}});assert.equal(r.status,401,ruta);assert.equal(r.headers.get('cache-control'),'no-store');assert.match(r.headers.get('x-robots-tag'),/noindex/);assert.equal((await r.json()).error,'Acceso restringido');
 }
});
test('Worker rechaza mutaciones entre orígenes incluso con cookie válida',async()=>{
 for(const ruta of rutas.slice(0,3)){const r=await pedir(ruta,{method:'POST',headers:{Cookie:cookie(),Origin:'https://otro.example','Content-Type':'application/json'},body:'{}'});assert.equal(r.status,403,ruta);}
});
test('migraciones faltantes responden 503 en rutas CRM autenticadas',async()=>{
 const db={prepare(){return{first:async()=>null};}};
 for(const ruta of rutas){const r=await pedir(ruta,{headers:{Cookie:cookie()}},{...env,QUIZ_DB:db});assert.equal(r.status,503,ruta);assert.equal(r.headers.get('cache-control'),'no-store');}
});
test('cliente archivado no puede desvincular solicitud aun con sesión válida',async()=>{
 let consultas=0;const db={prepare(sql){consultas++;if(sql.includes('sqlite_master'))return{first:async()=>({name:'crm_clientes'})};if(sql.includes('SELECT * FROM crm_clientes'))return{bind:()=>({first:async()=>({id,estado:'archivado'})})};throw Error('No debe escribir');}};
 const r=await pedir('/api/admin/clientes/'+id+'/solicitudes',{method:'DELETE',headers:{Cookie:cookie(),Origin:base,'Content-Type':'application/json'},body:JSON.stringify({propuesta_id:'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb'})},{...env,QUIZ_DB:db});assert.equal(r.status,409);assert.equal(consultas,2);
});
test('interfaz desmonta y vuelve a montar CRM en cambio de sesión',()=>{
 const s=fs.readFileSync('public/js/admin-clientes.js','utf8');assert(s.includes('new MutationObserver(sincronizarSesion)'));assert(s.includes('sesion!==sesionCRM||panel.hidden'));assert(s.includes('if(panel.hidden)limpiar();else{montarAgenda();montarIndicadores();}'));assert(s.includes('if(c.estado==="activo")n.append(btn("Desvincular"'));
});
