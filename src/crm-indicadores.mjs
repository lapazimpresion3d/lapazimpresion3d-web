// Lectura comercial: no modifica solicitudes ni usa Analytics.
import {MAX_EXPORTACION,exportarIndicadores} from './crm-exportaciones.mjs';
export const ETAPAS=Object.freeze(['nueva','en_revision','contactado','cotizado','aceptada','cerrada_sin_aceptar']);
const ABIERTAS=ETAPAS.slice(0,4);
export function parametrosIndicadores(url,ahora=new Date()){
 const q=new URL(url).searchParams,periodo=q.get('periodo')||'todos',etapa=q.get('etapa')||'abiertas',servicio=q.get('servicio')||'',buscar=(q.get('buscar')||'').trim(),pagina=q.get('pagina')||'1';
 if(!['todos','30','90'].includes(periodo)||!['todos','abiertas',...ETAPAS].includes(etapa)||servicio.length>80||buscar.length>120||!/^[1-9]\d{0,3}$/.test(pagina))return null;
 let desde='';if(periodo!=='todos'){const d=new Date(ahora);d.setUTCDate(d.getUTCDate()-Number(periodo)+1);desde=d.toISOString().slice(0,10);}
 return {periodo,desde,etapa,servicio,buscar,pagina:Number(pagina),offset:(Number(pagina)-1)*50};
}
export function resumirIndicadores(filas){
 const etapas=Object.fromEntries(ETAPAS.map(e=>[e,{solicitudes:0,sin_cliente:0,con_importe:0,inicial:0,mensual:0}]));
 for(const f of filas)if(Object.hasOwn(etapas,f.etapa)){const {etapa,...v}=f;etapas[etapa]=v;}
 const total=Object.values(etapas).reduce((a,e)=>a+e.solicitudes,0),abiertas=ABIERTAS.reduce((a,e)=>a+etapas[e].solicitudes,0),aceptadas=etapas.aceptada.solicitudes;
 return {etapas,total,abiertas,aceptadas,cerradas_sin_aceptar:etapas.cerrada_sin_aceptar.solicitudes,sin_cliente:Object.values(etapas).reduce((a,e)=>a+e.sin_cliente,0),aceptacion_sobre_solicitudes:total?aceptadas/total:null,
 potencial_inicial:ABIERTAS.reduce((a,e)=>a+etapas[e].inicial,0),potencial_mensual:ABIERTAS.reduce((a,e)=>a+etapas[e].mensual,0),abiertas_con_importe:ABIERTAS.reduce((a,e)=>a+etapas[e].con_importe,0),aceptado_inicial:etapas.aceptada.inicial,aceptado_mensual:etapas.aceptada.mensual};
}
export async function manejarIndicadores(request,db,{json,error,ahora=new Date()}){
 if(request.method!=='GET')return error('Método no permitido',405);
 const p=parametrosIndicadores(request.url,ahora);if(!p)return error('Filtro de indicadores inválido',400);
 const formato=new URL(request.url).searchParams.get('exportar')||'';
 if(!['','resumen','oportunidades'].includes(formato))return error('Exportación inválida',400);
 const t=await db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('crm_clientes','crm_cliente_solicitudes','crm_interacciones','propuestas_economicas')").first();
 if(t?.n!==4)return error('Aplica las migraciones de CRM 0033 y 0034 y control económico para habilitar indicadores.',503);
 const [r,l,s]=await db.batch([
 db.prepare("WITH base AS (SELECT CASE WHEN e.fecha_aceptacion IS NOT NULL THEN 'aceptada' WHEN q.estado='cerrado' THEN 'cerrada_sin_aceptar' ELSE q.estado END AS etapa,e.total_inicial,e.total_mensual,e.propuesta_id AS economica,v.cliente_id FROM quiz_propuestas q LEFT JOIN propuestas_economicas e ON e.propuesta_id=q.id LEFT JOIN crm_cliente_solicitudes v ON v.propuesta_id=q.id WHERE (?1='' OR date(q.fecha)>=?1) AND (?2='' OR q.servicio_id=?2)) SELECT etapa,COUNT(*) AS solicitudes,SUM(CASE WHEN cliente_id IS NULL THEN 1 ELSE 0 END) AS sin_cliente,COUNT(economica) AS con_importe,COALESCE(SUM(total_inicial),0) AS inicial,COALESCE(SUM(total_mensual),0) AS mensual FROM base GROUP BY etapa").bind(p.desde,p.servicio),
 db.prepare("WITH base AS (SELECT q.id,q.folio,q.fecha,q.proyecto,q.servicio_id,v.cliente_id,c.nombre AS cliente_nombre,c.estado AS cliente_estado,CASE WHEN e.fecha_aceptacion IS NOT NULL THEN 'aceptada' WHEN q.estado='cerrado' THEN 'cerrada_sin_aceptar' ELSE q.estado END AS etapa,e.total_inicial,e.total_mensual,(SELECT MAX(i.fecha) FROM crm_interacciones i WHERE i.cliente_id=v.cliente_id AND i.propuesta_id=q.id AND NOT EXISTS(SELECT 1 FROM crm_interacciones j WHERE j.corrige_id=i.id)) AS ultimo_contacto_vinculado FROM quiz_propuestas q LEFT JOIN propuestas_economicas e ON e.propuesta_id=q.id LEFT JOIN crm_cliente_solicitudes v ON v.propuesta_id=q.id LEFT JOIN crm_clientes c ON c.id=v.cliente_id WHERE (?1='' OR date(q.fecha)>=?1) AND (?2='' OR q.servicio_id=?2)) SELECT * FROM base WHERE (?3='todos' OR etapa=?3 OR (?3='abiertas' AND etapa IN ('nueva','en_revision','contactado','cotizado'))) AND (?4='' OR instr(lower(folio),lower(?4))>0 OR instr(lower(proyecto),lower(?4))>0 OR instr(lower(COALESCE(cliente_nombre,'')),lower(?4))>0) ORDER BY CASE WHEN etapa IN ('aceptada','cerrada_sin_aceptar') THEN 1 ELSE 0 END,fecha ASC,id LIMIT ?6 OFFSET ?5").bind(p.desde,p.servicio,p.etapa,p.buscar,formato==='oportunidades'?0:p.offset,formato==='oportunidades'?MAX_EXPORTACION+1:51),
 db.prepare("SELECT DISTINCT servicio_id FROM quiz_propuestas ORDER BY servicio_id LIMIT 100")
 ]);
 if(formato)return exportarIndicadores(formato,p,resumirIndicadores(r.results),l.results,error);
 return json({resumen:resumirIndicadores(r.results),items:l.results.slice(0,50),pagina:p.pagina,hay_mas:l.results.length>50,desde:p.desde||null,servicios:s.results.map(x=>x.servicio_id)});
}
