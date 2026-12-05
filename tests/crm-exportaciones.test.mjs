import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {celdaCsv,crearCsv,importeMx,exportarIndicadores,manejarExportacionClientes} from '../src/crm-exportaciones.mjs';
import {resumirIndicadores} from '../src/crm-indicadores.mjs';
test('CSV UTF-8, comillas, saltos y protección de fórmulas',()=>{
 assert.equal(celdaCsv('a,b'),'\"a,b\"');assert.equal(celdaCsv('a\"b'),'\"a\"\"b\"');assert.equal(celdaCsv('=1+1'),'\"\'=1+1\"');assert.equal(celdaCsv(' \t@SUM(A1)'),'\"\' \t@SUM(A1)\"');assert.equal(celdaCsv(-12),'-12');assert.equal(celdaCsv(null),'\"\"');
 const s=crearCsv(['Nombre'],[['José'],['dos\nlíneas']]);assert(s.startsWith('\uFEFF'));assert(s.includes('José'));assert(s.endsWith('\r\n'));assert.throws(()=>crearCsv(['x'],Array.from({length:2001},()=>['x'])));
 assert.equal(importeMx(14999),149.99);assert.equal(importeMx(null),null);
});
test('resumen y oportunidades conservan significado y limitan datos',async()=>{
 const p={periodo:'todos',desde:'',servicio:''},r=resumirIndicadores([]),err=(error,status)=>({error,status});
 const respuesta=exportarIndicadores('resumen',p,r,[],err);assert.equal(respuesta.headers.get('content-disposition'),'attachment; filename="crm-resumen-comercial.csv"');assert.match(await respuesta.text(),/TOTAL_SOLICITUDES/);
 assert.equal(exportarIndicadores('oportunidades',p,r,Array(2001).fill({}),err).status,422);
 const a=exportarIndicadores('oportunidades',p,r,[{folio:'F1',fecha:'2026-11-01',proyecto:'=1+1',telefono:'PRIVADO',correo:'PRIVADO',notas:'PRIVADO',total_inicial:null,total_mensual:14900}],err);
 const texto=await a.text();assert(!texto.includes('PRIVADO'));assert(texto.includes("'=1+1"));assert(texto.includes('149'));
});
test('exportación de clientes rechaza método, filtros y dependencias; ruta privada',async()=>{
 const error=(error,status)=>({error,status}),url='https://example.com/api/admin/exportar-clientes-crm',db={prepare:()=>({first:async()=>({n:0})})};
 assert.equal((await manejarExportacionClientes(new Request(url,{method:'POST'}),db,{error})).status,405);assert.equal((await manejarExportacionClientes(new Request(url+'?estado=otro'),db,{error})).status,400);assert.equal((await manejarExportacionClientes(new Request(url),db,{error})).status,503);
 const s=fs.readFileSync('src/index.js','utf8');assert(s.indexOf('if(path==="/api/admin/exportar-clientes-crm")')>s.indexOf('if(!await autorizado(request,env))'));
});
