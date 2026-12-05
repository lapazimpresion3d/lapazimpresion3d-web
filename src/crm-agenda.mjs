// Administrador autenticado únicamente; el Worker valida origen antes de invocar.
const tipos=new Set(['llamada','visita','seguimiento','cotizacion','otro']);
const filtros=new Set(['pendiente','vencida','hoy','proximas','completada','cancelada','todos']);
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x);
export function fechaAgendaValida(f){
 if(typeof f!=='string'||!/^(20\d{2})-\d{2}-\d{2}$/.test(f))return false;
 const d=new Date(f+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===f;
}
export function relojAgenda(ahora=new Date()){
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mazatlan',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(ahora).map(x=>[x.type,x.value]));
 const hoy=p.year+'-'+p.month+'-'+p.day,mas=new Date(hoy+'T00:00:00Z');mas.setUTCDate(mas.getUTCDate()+7);
 return {hoy,hora:p.hour+':'+p.minute,limite:mas.toISOString().slice(0,10)};
}
export function tareaValida(d,creacion){
 return !!d&&typeof d==='object'&&!Array.isArray(d)&&uuid(d.id)&&uuid(d.cliente_id)&&tipos.has(d.tipo)&&typeof d.asunto==='string'&&d.asunto.trim().length>=3&&d.asunto.trim().length<=160&&typeof d.notas==='string'&&d.notas.length<=2000&&fechaAgendaValida(d.fecha)&&typeof d.hora==='string'&&(d.hora===''||/^([01]\d|2[0-3]):[0-5]\d$/.test(d.hora))&&Number.isSafeInteger(d.version)&&(creacion?d.version===0&&d.estado==='pendiente':d.version>=1&&d.version<=1000000&&['pendiente','completada','cancelada'].includes(d.estado));
}
export async function manejarAgenda(request,db,{json,error,leerJson,ahora=new Date()}){
 const tabla=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='crm_agenda'").first();
 if(!tabla)return error('Aplica la migración 0035 para habilitar Agenda CRM.',503);
 if(request.method==='GET'){
  const q=new URL(request.url).searchParams,cliente=q.get('cliente')||'',filtro=q.get('filtro')||'pendiente',p=q.get('pagina')||'1';
  if((cliente&&!uuid(cliente))||!filtros.has(filtro)||!/^[1-9]\d{0,3}$/.test(p))return error('Filtro de agenda inválido',400);
  const {hoy,hora,limite}=relojAgenda(ahora);
  const r=await db.prepare("SELECT a.id,a.cliente_id,a.tipo,a.asunto,a.notas,a.fecha,a.hora,a.estado,a.version,a.cerrada_en,c.nombre AS cliente_nombre,c.estado AS cliente_estado,CASE WHEN a.estado='pendiente' AND (a.fecha<?3 OR (a.fecha=?3 AND a.hora<>'' AND a.hora<?4)) THEN 1 ELSE 0 END AS vencida FROM crm_agenda a JOIN crm_clientes c ON c.id=a.cliente_id WHERE (?1='' OR a.cliente_id=?1) AND (?2='todos' OR a.estado=?2 OR (a.estado='pendiente' AND ((?2='vencida' AND (a.fecha<?3 OR (a.fecha=?3 AND a.hora<>'' AND a.hora<?4))) OR (?2='hoy' AND a.fecha=?3) OR (?2='proximas' AND a.fecha>?3 AND a.fecha<=?5)))) ORDER BY CASE WHEN a.estado='pendiente' THEN 0 ELSE 1 END,a.fecha,a.hora,a.id LIMIT 51 OFFSET ?6").bind(cliente,filtro,hoy,hora,limite,(Number(p)-1)*50).all();
  return json({items:r.results.slice(0,50),pagina:Number(p),hay_mas:r.results.length>50,hoy,hora});
 }
 if(!['POST','PUT'].includes(request.method))return error('Método no permitido',405);
 const crear=request.method==='POST',d=await leerJson(request,12000);
 if(!tareaValida(d,crear))return error('Revisa fecha, hora, asunto, tipo y versión.',400);
 const fecha=ahora.toISOString();
 if(crear){
  const r=await db.prepare("INSERT INTO crm_agenda(id,cliente_id,tipo,asunto,notas,fecha,hora,creada_en,actualizada_en) SELECT ?1,c.id,?3,?4,?5,?6,?7,?8,?8 FROM crm_clientes c WHERE c.id=?2 AND c.estado='activo' ON CONFLICT(id) DO NOTHING").bind(d.id,d.cliente_id,d.tipo,d.asunto.trim(),d.notas.trim(),d.fecha,d.hora,fecha).run();
  if(r.meta.changes)return json({ok:true,id:d.id},201);
  const previo=await db.prepare("SELECT tipo,asunto,notas,fecha,hora,estado,version FROM crm_agenda WHERE id=?1 AND cliente_id=?2").bind(d.id,d.cliente_id).first();
  if(previo&&previo.version===1&&previo.estado==='pendiente'&&['tipo','fecha','hora'].every(k=>previo[k]===d[k])&&previo.asunto===d.asunto.trim()&&previo.notas===d.notas.trim())return json({ok:true,id:d.id,repetido:true});
 }else{
  const r=await db.prepare("UPDATE crm_agenda SET tipo=?3,asunto=?4,notas=?5,fecha=?6,hora=?7,estado=?8,actualizada_en=?9,cerrada_en=CASE WHEN ?8='pendiente' THEN NULL ELSE ?9 END,version=version+1 WHERE id=?1 AND cliente_id=?2 AND version=?10 AND estado='pendiente' AND EXISTS(SELECT 1 FROM crm_clientes c WHERE c.id=?2 AND c.estado='activo')").bind(d.id,d.cliente_id,d.tipo,d.asunto.trim(),d.notas.trim(),d.fecha,d.hora,d.estado,fecha,d.version).run();
  if(r.meta.changes)return json({ok:true,id:d.id,version:d.version+1});
 }
 return error('No se pudo guardar: ficha archivada, tarea cerrada o modificada. Actualiza la agenda.',409);
}
