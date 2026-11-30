// Contrato privado v1: solicitud, no cotización aceptada.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const texto=(v,n)=>typeof v==='string'?v.slice(0,n):'';
const campos=['cantidad','tamano','diseno','colores','nfc','uso','material','resistencia','referencia','detalle','logo','destino_qr','contenido_existente'];
export function proyectarSolicitud(q){
 if(!q||!uuid.test(q.id)||typeof q.folio!=='string')throw Error('Solicitud inválida');
 const f=JSON.parse(q.ficha_json),a=Array.isArray(f.imagenes)?f.imagenes:[];
 return {formato:'lapaz-solicitud-cotizador',version:1,solicitud_id:q.id,folio:texto(q.folio,80),fecha:texto(q.fecha,40),estado:texto(q.estado,40),servicio_id:texto(q.servicio_id,40),contacto:{nombre:texto(q.nombre,100),proyecto:texto(q.proyecto,120),telefono:texto(q.telefono,20)},requisitos:{origen:texto(f.origen,80),servicio:texto(f.servicio,80),titulo:texto(f.titulo_servicio||f.recomendacion?.titulo,200),descripcion:texto(q.comentario||f.detalles,1200),presupuesto:texto(f.presupuesto||f.respuestas?.presupuesto,80),fecha_deseada:texto(f.fecha_deseada,30),fecha_prioritaria:texto(f.fecha_prioritaria,10),contexto:texto(f.contexto,40),tipo_trabajo_academico:texto(f.tipo_trabajo_academico,80),institucion_academica:texto(f.institucion_academica,120),campos:Object.fromEntries(campos.filter(k=>typeof f.campos?.[k]==='string').map(k=>[k,texto(f.campos[k],280)])),paquete:texto(f.paquete,120),tipo_pagina:texto(f.tipo_pagina,120),giro:texto(f.giro,120),funciones:Array.isArray(f.funciones)?f.funciones.filter(x=>typeof x==='string').slice(0,100).map(x=>texto(x,200)):[],complementos:Array.isArray(f.complementos)?f.complementos.filter(x=>typeof x==='string').slice(0,100).map(x=>texto(x,200)):[],respuestas:Object.fromEntries(['objetivo','situacion','contacto_actual','mejora_deseada','preparacion'].filter(k=>typeof f.respuestas?.[k]==='string').map(k=>[k,texto(f.respuestas[k],120)]))},referencias:a.slice(0,3).flatMap((x,i)=>x&&typeof x.clave==='string'&&x.clave.startsWith('solicitudes/'+q.id+'/')&&['image/png','image/jpeg','image/webp'].includes(x.tipo)?[{indice:i,nombre:texto(x.nombre,120),tipo:x.tipo,bytes:Number.isSafeInteger(x.tamano)&&x.tamano>=0?x.tamano:null}]:[])};
}
export async function exportarSolicitud(db,id,{json,error}){
 if(!uuid.test(id))return error('Identificador inválido',400);
 const q=await db.prepare("SELECT id,folio,fecha,estado,servicio_id,nombre,proyecto,telefono,comentario,ficha_json FROM quiz_propuestas WHERE id=?1").bind(id).first();
 if(!q)return error('Solicitud no encontrada',404);
 return json(proyectarSolicitud(q));
}
