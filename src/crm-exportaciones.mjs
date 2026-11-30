// CSV privado: campos explícitos y protección contra fórmulas de hojas de cálculo.
export const MAX_EXPORTACION=2000;
export function celdaCsv(v){
 if(v===null||v===undefined)return '""';
 if(typeof v==='number'){if(!Number.isFinite(v))throw Error('Número inválido');return String(v);}
 let s=String(v).replace(/\u0000/g,'');
 // Prefijo de texto ante operadores y controles iniciales, incluso tras espacios.
 if(/^[\s\uFEFF]*[=+\-@]/u.test(s)||/^[\t\r\n]/.test(s))s="'"+s;
 return '"'+s.replace(/"/g,'""')+'"';
}
export function crearCsv(cabeceras,filas){
 if(filas.length>MAX_EXPORTACION)throw Error('Límite de exportación');
 return '\uFEFF'+[cabeceras,...filas].map(f=>f.map(celdaCsv).join(',')).join('\r\n')+'\r\n';
}
export function importeMx(v){if(v===null||v===undefined)return null;if(!Number.isSafeInteger(v))throw Error('Importe inválido');return v/100;}
export function respuestaCsv(nombre,cabeceras,filas){
 if(!/^[a-z0-9-]+\.csv$/.test(nombre))throw Error('Nombre inválido');
 return new Response(crearCsv(cabeceras,filas),{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="'+nombre+'"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'}});
}
export function exportarIndicadores(tipo,p,r,filas,error){
 const meta=[p.periodo,p.desde||'todas',p.servicio||'todos'];
 if(tipo==='resumen'){
  const items=Object.entries(r.etapas).map(([k,x])=>[...meta,k,x.solicitudes,x.sin_cliente,x.con_importe,importeMx(x.inicial),importeMx(x.mensual),null]);
  items.push([...meta,'TOTAL_SOLICITUDES',r.total,r.sin_cliente,Object.values(r.etapas).reduce((a,x)=>a+x.con_importe,0),null,null,r.aceptacion_sobre_solicitudes===null?null:r.aceptacion_sobre_solicitudes*100]);
  return respuestaCsv('crm-resumen-comercial.csv',['periodo','desde_utc','servicio','etapa','solicitudes','sin_cliente','con_importe','inicial_mxn_con_iva','mensual_mxn_con_iva','aceptacion_pct'],items);
 }
 if(filas.length>MAX_EXPORTACION)return error('Más de 2000 oportunidades. Reduce el período, servicio, etapa o búsqueda antes de exportar.',422);
 return respuestaCsv('crm-oportunidades.csv',['folio','fecha_registro_utc','proyecto','servicio','etapa','cliente','estado_cliente','inicial_mxn_con_iva','mensual_mxn_con_iva','ultima_interaccion_vinculada'],filas.map(x=>[x.folio,x.fecha,x.proyecto,x.servicio_id,x.etapa,x.cliente_nombre,x.cliente_estado,importeMx(x.total_inicial),importeMx(x.total_mensual),x.ultimo_contacto_vinculado]));
}
export async function manejarExportacionClientes(request,db,{error}){
 if(request.method!=='GET')return error('Método no permitido',405);
 const estado=new URL(request.url).searchParams.get('estado')||'activo';
 if(!['activo','archivado','todos'].includes(estado))return error('Estado de clientes inválido',400);
 const t=await db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('crm_clientes','crm_cliente_solicitudes','propuestas_economicas','pagos_propuesta','suscripciones_cliente','pagos_mensualidad')").first();
 if(t?.n!==6)return error('Aplica las migraciones del directorio y control económico.',503);
 const r=await db.prepare("WITH inicial AS (SELECT propuesta_id,SUM(importe) AS total FROM pagos_propuesta GROUP BY propuesta_id), mensual AS (SELECT propuesta_id,SUM(importe) AS total FROM pagos_mensualidad GROUP BY propuesta_id), totales AS (SELECT v.cliente_id,COUNT(*) AS solicitudes,SUM(CASE WHEN e.fecha_aceptacion IS NOT NULL THEN 1 ELSE 0 END) AS aceptadas,SUM(CASE WHEN e.fecha_aceptacion IS NOT NULL THEN e.total_inicial ELSE 0 END) AS aceptado_inicial,SUM(COALESCE(i.total,0)) AS cobrado_inicial,SUM(COALESCE(m.total,0)) AS cobrado_mensual,SUM(CASE WHEN s.estado='activo' THEN s.total_mensual ELSE 0 END) AS mensual_activo FROM crm_cliente_solicitudes v LEFT JOIN propuestas_economicas e ON e.propuesta_id=v.propuesta_id LEFT JOIN inicial i ON i.propuesta_id=v.propuesta_id LEFT JOIN mensual m ON m.propuesta_id=v.propuesta_id LEFT JOIN suscripciones_cliente s ON s.propuesta_id=v.propuesta_id GROUP BY v.cliente_id) SELECT c.nombre,c.negocio,c.estado,COALESCE(t.solicitudes,0) AS solicitudes,COALESCE(t.aceptadas,0) AS aceptadas,COALESCE(t.aceptado_inicial,0) AS aceptado_inicial,COALESCE(t.cobrado_inicial,0) AS cobrado_inicial,COALESCE(t.cobrado_mensual,0) AS cobrado_mensual,COALESCE(t.mensual_activo,0) AS mensual_activo FROM crm_clientes c LEFT JOIN totales t ON t.cliente_id=c.id WHERE (?1='todos' OR c.estado=?1) ORDER BY c.nombre COLLATE NOCASE,c.id LIMIT ?2").bind(estado,MAX_EXPORTACION+1).all();
 if(r.results.length>MAX_EXPORTACION)return error('Más de 2000 clientes. Selecciona un estado más específico.',422);
 return respuestaCsv('crm-clientes.csv',['cliente','negocio','estado','solicitudes','aceptadas','aceptado_inicial_mxn_con_iva','cobrado_inicial_mxn','cobrado_mensual_mxn','mensualidad_activa_mxn_con_iva'],r.results.map(x=>[x.nombre,x.negocio,x.estado,x.solicitudes,x.aceptadas,importeMx(x.aceptado_inicial),importeMx(x.cobrado_inicial),importeMx(x.cobrado_mensual),importeMx(x.mensual_activo)]));
}
