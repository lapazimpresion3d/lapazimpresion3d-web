import {manejarExportacionClientes} from "./crm-exportaciones.mjs";
import {manejarIndicadores} from "./crm-indicadores.mjs";
import {manejarAgenda} from "./crm-agenda.mjs";
import catalogoComercial from "../public/js/orientacion-web.js";
import preciosModulares from "../public/js/precios-modulares.js";
import {clasificarReconciliacion} from "./reconciliacion-respaldos.mjs";
import {evaluarRetencion} from "./retencion-copias.mjs";
import {mesInformeValido,informeValido,datosInforme} from "./informes-mantenimiento.mjs";
import {novedadValida} from "./novedades.mjs";
import {correccionCostoValida} from "./correcciones-costos.mjs";
import {situacionGarantia,decisionPosventaValida} from "./posventa.mjs";
import {calcularRentabilidad,resumirRentabilidad} from "./rentabilidad.mjs";
import {respaldosHabilitados,ejecutarRespaldos} from "./respaldos-programados.mjs";
import {sitioPermitido,ejecutarMonitoreo} from "./monitoreo-programado.mjs";
import {guardarEvidencia,tablaEvidencias,uuidEvidencia,proyectarEvidencia,valoresEvidencia} from "./evidencias-soporte.mjs";
// Lapazimpresion3d: sitio estático + recepción de diagnósticos + panel privado.
// Requiere D1 (QUIZ_DB) y secreto ADMIN_PASSWORD; no publica listas sin autenticación.
const CAMPOS = {
  objetivo: ["dar_a_conocer","mejorar_experiencia","celebracion","automatizar","destacar","pieza_funcional","figura_detallada"],
  situacion: ["comenzando","negocio_existente","organizando_evento","regalo_detalle","explorando","pieza_reproducir","modelo_fabricar"],
  contacto_actual: ["en_persona","internet","reservas_pedidos","fecha_fija","sin_canal","uso_funcional","pieza_visual"],
  mejora_deseada: ["recuerdo_fisico","acceso_inmediato","menos_mensajes","producto_personalizado","organizar_trabajo","ajuste_resistencia","detalle_acabado"],
  preparacion: ["logo_diseno","fotos_referencias","presencia_existente","ayuda_desde_cero","cotizando","medidas_modelo","referencia_figura"]
};
const TITULOS = Object.freeze({
  R1:"Llaveros y artículos personalizados en 3D",
  R2:"Soportes QR/NFC personalizados",
  R3:"Página web, menú o catálogo digital",
  R4:"Sistema web personalizado",
  R5:"Proyecto combinado: impresión 3D y soluciones digitales",
  R6:"Piezas funcionales y prototipos en impresión 3D",
  R7:"Figuras y piezas detalladas en resina 3D"
});
// Recalcular la recomendación en el servidor: el navegador es editable por el visitante.
// Las reglas reproducen las prioridades funcionales del cuestionario v3.
function recomendacionEsperada(r) {
  const puntos = {R1:0,R2:0,R3:0,R4:0,R5:0};
  const tabla = {
    objetivo:{dar_a_conocer:{R1:2,R3:2,R2:1},mejorar_experiencia:{R2:1,R3:2,R4:1},celebracion:{R1:5},automatizar:{R4:6},destacar:{R1:2,R2:1,R5:1}},
    situacion:{comenzando:{R1:1,R3:1},negocio_existente:{R2:1,R3:1,R4:1},organizando_evento:{R1:5},regalo_detalle:{R1:5},explorando:{R3:1}},
    contacto_actual:{en_persona:{R1:1,R2:3},internet:{R3:3},reservas_pedidos:{R4:4},fecha_fija:{R1:4},sin_canal:{R3:1}},
    mejora_deseada:{recuerdo_fisico:{R1:5},acceso_inmediato:{R2:3,R3:4},menos_mensajes:{R4:6},producto_personalizado:{R1:5},organizar_trabajo:{R4:6}},
    preparacion:{logo_diseno:{R1:1,R2:1},fotos_referencias:{R1:1,R3:1},presencia_existente:{R3:1,R4:1},ayuda_desde_cero:{R3:1},cotizando:{}}
  };
  for (const [campo, opciones] of Object.entries(tabla)) {
    const peso = campo === "contacto_actual" || campo === "mejora_deseada" ? 2 : 1;
    for (const [id, valor] of Object.entries(opciones[r[campo]] || {})) puntos[id] += valor*peso;
  }
  const evento = r.objetivo === "celebracion" || ["organizando_evento","regalo_detalle"].includes(r.situacion);
  const fisicoExplicito = ["recuerdo_fisico","producto_personalizado"].includes(r.mejora_deseada);
  const operativo = r.objetivo === "automatizar" || ["menos_mensajes","organizar_trabajo"].includes(r.mejora_deseada);
  const info = r.mejora_deseada === "acceso_inmediato";
  const presencial = r.contacto_actual === "en_persona";
  const contextoMecanico = r.situacion === "pieza_reproducir"
    || (r.situacion === "modelo_fabricar" && [r.preparacion === "medidas_modelo", r.contacto_actual === "uso_funcional", r.mejora_deseada === "ajuste_resistencia"].some(Boolean))
    || (r.contacto_actual === "uso_funcional" && (r.mejora_deseada === "ajuste_resistencia" || r.preparacion === "medidas_modelo"))
    || (r.mejora_deseada === "ajuste_resistencia" && r.preparacion === "medidas_modelo");
  const contextoFigura = (r.situacion === "modelo_fabricar" && (r.preparacion === "referencia_figura" || r.contacto_actual === "pieza_visual" || r.mejora_deseada === "detalle_acabado"))
    || (r.contacto_actual === "pieza_visual" && (r.mejora_deseada === "detalle_acabado" || r.preparacion === "referencia_figura"))
    || (r.mejora_deseada === "detalle_acabado" && r.preparacion === "referencia_figura");
  const funcional = r.objetivo === "pieza_funcional" || (!evento && !operativo && contextoMecanico);
  const figura = r.objetivo === "figura_detallada" || (!evento && !operativo && contextoFigura);
  let id;
  if(funcional) id="R6";
  else if(figura) id="R7";
  else if(operativo) id="R4";
  else if(evento && (fisicoExplicito || r.contacto_actual === "fecha_fija" || !info)) id="R1";
  else if(fisicoExplicito) id="R1";
  else if(info && presencial) id="R2";
  else if(info || r.contacto_actual === "internet") id="R3";
  else if(r.contacto_actual === "reservas_pedidos") id="R4";
  else id=["R1","R3","R2","R4"].reduce((best,candidate)=>puntos[candidate]>puntos[best]?candidate:best);
  const fisico = fisicoExplicito || (evento && r.contacto_actual === "fecha_fija");
  const digital = info || operativo || (r.objetivo === "mejorar_experiencia" && r.contacto_actual === "internet");
  if(fisico && digital && !operativo && !evento && !funcional && !figura) id="R5";
  return id;
}
function recomendacionEsperadaV3(r) {
  const puntos = {R1:0,R2:0,R3:0,R4:0,R5:0};
  const tabla = {
    objetivo:{dar_a_conocer:{R1:2,R3:2,R2:1},mejorar_experiencia:{R2:1,R3:2,R4:1},celebracion:{R1:5},automatizar:{R4:6},destacar:{R1:2,R2:1,R5:1}},
    situacion:{comenzando:{R1:1,R3:1},negocio_existente:{R2:1,R3:1,R4:1},organizando_evento:{R1:5},regalo_detalle:{R1:5},explorando:{R3:1}},
    contacto_actual:{en_persona:{R1:1,R2:3},internet:{R3:3},reservas_pedidos:{R4:4},fecha_fija:{R1:4},sin_canal:{R3:1}},
    mejora_deseada:{recuerdo_fisico:{R1:5},acceso_inmediato:{R2:3,R3:4},menos_mensajes:{R4:6},producto_personalizado:{R1:5},organizar_trabajo:{R4:6}},
    preparacion:{logo_diseno:{R1:1,R2:1},fotos_referencias:{R1:1,R3:1},presencia_existente:{R3:1,R4:1},ayuda_desde_cero:{R3:1},cotizando:{}}
  };
  for (const [campo, opciones] of Object.entries(tabla)) {
    const peso = campo === "contacto_actual" || campo === "mejora_deseada" ? 2 : 1;
    for (const [id, valor] of Object.entries(opciones[r[campo]] || {})) puntos[id] += valor*peso;
  }
  const evento = r.objetivo === "celebracion" || ["organizando_evento","regalo_detalle"].includes(r.situacion);
  const fisicoExplicito = ["recuerdo_fisico","producto_personalizado"].includes(r.mejora_deseada);
  const operativo = r.objetivo === "automatizar" || ["menos_mensajes","organizar_trabajo"].includes(r.mejora_deseada);
  const info = r.mejora_deseada === "acceso_inmediato";
  const presencial = r.contacto_actual === "en_persona";
  let id;
  if(operativo) id="R4";
  else if(evento && (fisicoExplicito || r.contacto_actual === "fecha_fija" || !info)) id="R1";
  else if(fisicoExplicito) id="R1";
  else if(info && presencial) id="R2";
  else if(info || r.contacto_actual === "internet") id="R3";
  else if(r.contacto_actual === "reservas_pedidos") id="R4";
  else id=["R1","R3","R2","R4"].reduce((best,candidate)=>puntos[candidate]>puntos[best]?candidate:best);
  const fisico = fisicoExplicito || (evento && r.contacto_actual === "fecha_fija");
  const digital = info || operativo || (r.objetivo === "mejorar_experiencia" && r.contacto_actual === "internet");
  if(fisico && digital && !operativo && !evento) id="R5";
  return id;
}

const CAMPOS_V3 = {
  objetivo: CAMPOS.objetivo.slice(0,5), situacion: CAMPOS.situacion.slice(0,5), contacto_actual: CAMPOS.contacto_actual.slice(0,5), mejora_deseada: CAMPOS.mejora_deseada.slice(0,5), preparacion: CAMPOS.preparacion.slice(0,5)
};
const ID_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const IDS = new Set(Object.keys(TITULOS));
const enc = new TextEncoder();
function json(data, status=200, extra={}) { return new Response(JSON.stringify(data), { status, headers: {"content-type":"application/json; charset=utf-8", "cache-control":"no-store", "x-content-type-options":"nosniff", ...extra} }); }
function error(message, status) { return json({error:message}, status); }
function sameOrigin(request) {
  const origin = request.headers.get("Origin");
  return origin === new URL(request.url).origin;
}
async function firma(secret, message) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), {name:"HMAC",hash:"SHA-256"}, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC",key,enc.encode(message)));
  return Array.from(mac, x=>x.toString(16).padStart(2,"0")).join("");
}
function constante(a,b) { if (a.length!==b.length) return false; let v=0; for(let i=0;i<a.length;i++)v|=a.charCodeAt(i)^b.charCodeAt(i); return v===0; }
async function autorizado(request,env) {
  if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) return false;
  const cookies = request.headers.get("Cookie")||"";
  const value = cookies.split(";").map(x=>x.trim()).find(x=>x.startsWith("lp3d_session="))?.slice(13);
  if(!value) return false;
  const [exp, sig, extra] = value.split(".");
  if (extra || !/^\d{10,13}$/.test(exp) || !/^[0-9a-f]{64}$/.test(sig||"")) return false;
  if(Number(exp) < Date.now() || Number(exp)>Date.now()+86400000) return false;
  return constante(sig, await firmaSesion(env,exp));
}
// Vincula la sesión a la contraseña vigente: una rotación invalida las cookies anteriores.
async function firmaSesion(env,exp){
  const clave=await firma(env.SESSION_SECRET,"admin-password:"+env.ADMIN_PASSWORD);
  return firma(clave,"admin-session-v2:"+exp);
}
// Tokens de proyecto de 256 bits: solo se guarda SHA-256 en D1.
function tokenCliente() {
  const bytes=crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
async function hashTokenCliente(token) {
  const buffer=await crypto.subtle.digest("SHA-256",enc.encode(token));
  return Array.from(new Uint8Array(buffer),b=>b.toString(16).padStart(2,"0")).join("");
}
const SECCIONES_CLIENTE=["datos_negocio","servicios_productos","horarios_contacto","indicaciones"];
// Importes en centavos de MXN; nunca usar coma flotante para persistir dinero.
const PAQUETES_ECONOMICOS=new Set(["solo_fisico","presencia-digital","negocio-interactivo","gestion-comercial","gestion-profesional","a-medida"]);
const CAMPOS_IMPORTE=["implementacion","fabricacion","extras","mensualidad"];
function importeValido(n){return Number.isSafeInteger(n)&&n>=0&&n<=100000000;}
function calcularDescuentoPropuesta(d){
 const campos=["implementacion","fabricacion","extras","mensualidad"];
 if(!d||!campos.every(k=>Number.isSafeInteger(d[k])&&d[k]>=0&&d[k]<=100000000))throw Error("Importes inválidos.");
 const bruto=Object.fromEntries(campos.map(k=>[k,d[k]])),v=d.descuento??{inicial:0,mensual:0,motivo:""};
 if(!v||typeof v!=="object"||Array.isArray(v)||!Number.isInteger(v.inicial)||v.inicial<0||v.inicial>10000||!Number.isInteger(v.mensual)||v.mensual<0||v.mensual>=10000||typeof v.motivo!=="string"||v.motivo.length>240)throw Error("Descuento inválido. Mensualidad inferior al 100%.");
 const suma=bruto.implementacion+bruto.fabricacion+bruto.extras;
 if((v.inicial&&!suma)||(v.mensual&&!bruto.mensualidad)||((v.inicial||v.mensual)&&!v.motivo.trim()))throw Error("Indica un importe base y el motivo del descuento.");
 const redondear=(n,p)=>Math.floor((n*p+5000)/10000);
 const neto={};let acumulado=0,anterior=0;
 for(const k of campos.slice(0,3)){acumulado+=bruto[k];const rebaja=redondear(acumulado,v.inicial);neto[k]=bruto[k]-(rebaja-anterior);anterior=rebaja;}
 neto.mensualidad=bruto.mensualidad-redondear(bruto.mensualidad,v.mensual);
 if(bruto.mensualidad&&!neto.mensualidad)throw Error("La mensualidad neta debe ser mayor que cero.");
 if(!campos.some(k=>neto[k]>0))throw Error("La propuesta debe conservar un importe positivo.");
 const detalle=v.inicial||v.mensual?{version:1,bruto,inicial:v.inicial,mensual:v.mensual,motivo:v.motivo.trim()}:null;
 return {neto,detalle,rebajaInicial:suma-neto.implementacion-neto.fabricacion-neto.extras,rebajaMensual:bruto.mensualidad-neto.mensualidad};
}
function totalesEconomicos(d){
 const inicial=d.implementacion+d.fabricacion+d.extras;
 const iva=n=>Math.floor((n*16+50)/100);
 return {subtotal_inicial:inicial,iva_inicial:iva(inicial),total_inicial:inicial+iva(inicial),iva_mensual:iva(d.mensualidad),total_mensual:d.mensualidad+iva(d.mensualidad)};
}
const ORIGEN_SOLICITUD_MANUAL=new Set(["whatsapp","presencial","instagram","facebook","telefono","correo","otro"]);
const SERVICIO_MANUAL={llaveros:"LLA",soporte_qr:"QR",fdm_medida:"FDM",resina:"RES",web:"WEB",combinado:"COM",otro:"OTR"};
function solicitudManualValida(d){
 return !!d&&typeof d.id==="string"&&ID_UUID.test(d.id)&&ORIGEN_SOLICITUD_MANUAL.has(d.origen)&&Object.hasOwn(SERVICIO_MANUAL,d.servicio)&&textoWeb(d.nombre,2,100)&&textoWeb(d.proyecto,2,120)&&typeof d.telefono==="string"&&/^\d{10}$/.test(d.telefono)&&textoWeb(d.detalles,3,1200)&&typeof d.privacidad==="boolean"&&typeof d.aceptada==="boolean"&&(!d.aceptada||(propuestaEconomicaValida(d.economica)&&d.economica.version===0&&fechaEconomicaValida(d.fecha_aceptacion)&&d.fecha_aceptacion<=hoyMensualidad()&&(!Object.hasOwn(TIPOS_FISICOS,d.servicio)||d.economica.paquete==="solo_fisico")&&(!["web","combinado"].includes(d.servicio)||d.economica.paquete!=="solo_fisico")));
}
function propuestaEconomicaValida(d){
 try{calcularDescuentoPropuesta(d);}catch{return false;}
 return !!d&&PAQUETES_ECONOMICOS.has(d.paquete)&&typeof d.alcance==="string"&&d.alcance.trim().length>=3&&d.alcance.length<=4000&&CAMPOS_IMPORTE.every(k=>importeValido(d[k]))&&Number.isSafeInteger(d.version)&&d.version>=0&&d.version<=1000000&&(d.paquete!=="solo_fisico"||(!d.implementacion&&!d.mensualidad))&&CAMPOS_IMPORTE.some(k=>d[k]>0);
}
function fechaEconomicaValida(v){
 if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
 const n=new Date(v+"T00:00:00Z");
 return Number.isFinite(n.getTime())&&n.toISOString().slice(0,10)===v&&v<=(new Date()).toISOString().slice(0,10)&&v>="2000-01-01";
}
function pagoEconomicoValido(d){return !!d&&typeof d.id==="string"&&ID_UUID.test(d.id)&&Number.isSafeInteger(d.importe)&&d.importe>0&&d.importe<=348000000&&fechaEconomicaValida(d.fecha)&&["efectivo","transferencia","otro"].includes(d.metodo)&&typeof d.referencia==="string"&&d.referencia.length<=160;}
// Calendario comercial de La Paz: fin exclusivo, sin cargos automáticos.
function hoyMensualidad(now=new Date()){
 const p=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Mazatlan",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
 const v=Object.fromEntries(p.map(x=>[x.type,x.value]));return v.year+"-"+v.month+"-"+v.day;
}
function fechaMensualidad(v){
 if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v)||v<"2000-01-01"||v>"2099-12-31")return false;
 const d=new Date(v+"T00:00:00Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;
}
function finMensualidad(inicio,ancla){
 if(!fechaMensualidad(inicio)||!Number.isInteger(ancla)||ancla<1||ancla>31)throw Error("Periodo inválido");
 const [y,m]=inicio.split("-").map(Number);const ultimo=new Date(Date.UTC(y,m+1,0)).getUTCDate();
 return new Date(Date.UTC(y,m,Math.min(ancla,ultimo))).toISOString().slice(0,10);
}
const SOPORTE_TIPOS=["incidencia","mantenimiento","cambio_menor","adicional"],SOPORTE_PRIORIDADES=["baja","normal","alta","critica"],SOPORTE_ESTADOS=["abierto","en_proceso","espera_cliente","resuelto","cancelado"],SOPORTE_ORIGENES=["whatsapp","correo","telefono","presencial","interno","otro"],SOPORTE_CLASES=["soporte","mantenimiento","bolsa","adicional","sin_cargo"];
function soporteNuevoValido(d){return !!d&&ID_UUID.test(d.id||"")&&textoEntrega(d.titulo,3,120)&&textoEntrega(d.descripcion,3,2000)&&SOPORTE_TIPOS.includes(d.tipo)&&SOPORTE_PRIORIDADES.includes(d.prioridad)&&SOPORTE_ORIGENES.includes(d.origen);}
function intervencionValida(d,hoy){return !!d&&ID_UUID.test(d.id||"")&&textoEntrega(d.descripcion,3,2000)&&Number.isInteger(d.minutos)&&d.minutos>=0&&d.minutos<=1440&&fechaMensualidad(d.fecha_trabajo)&&d.fecha_trabajo<=hoy&&SOPORTE_CLASES.includes(d.clasificacion)&&textoEntrega(d.autorizacion,d.clasificacion==="adicional"?3:0,500);}
function vinculoNegocioValido(d){
 return !!d&&typeof d.id==="string"&&ID_UUID.test(d.id)&&typeof d.plataforma==="string"&&/^[a-z0-9][a-z0-9_-]{0,79}$/.test(d.plataforma)&&typeof d.negocio_externo==="string"&&/^[a-z0-9][a-z0-9._:-]{0,127}$/.test(d.negocio_externo)&&d.confirmar===true;
}
function estadoMensualidad(q,ultimo,hoy){
 if(!q.inicio)return {situacion:"sin_iniciar",proxima:null,dia_ancla:null};
 const proxima=ultimo?.fin||q.inicio,ancla=ultimo?.dia_ancla||Number(q.inicio.slice(-2));
 const situacion=q.estado==="cancelado"?"cancelado":q.estado==="suspendido"?"suspendido":proxima<=hoy?(ultimo?"vencido":"pendiente"):"al_corriente";
 return {situacion,proxima,dia_ancla:ancla};
}
function pagoMensualidadValido(d,hoy){
 return !!d&&typeof d.id==="string"&&ID_UUID.test(d.id)&&fechaMensualidad(d.fecha)&&d.fecha<=hoy&&fechaMensualidad(d.esperada)&&["continuar","reiniciar"].includes(d.modo)&&["efectivo","transferencia","otro"].includes(d.metodo)&&typeof d.referencia==="string"&&d.referencia.length<=160;
}
function periodoMensualidad(q,ultimo,d,hoy){
 const e=estadoMensualidad(q,ultimo,hoy);
 if(q.estado!=="activo"||d.esperada!==e.proxima)return null;
 if(d.modo==="reiniciar"&&e.proxima>=hoy)return null;
 // Solo la renovación solicitada: reiniciar desde hoy no crea cuotas por el intervalo vencido.
 const inicio=d.modo==="reiniciar"?hoy:e.proxima;
 const ancla=d.modo==="reiniciar"?Number(hoy.slice(-2)):e.dia_ancla;
 return {inicio,fin:finMensualidad(inicio,ancla),dia_ancla:ancla};
}

// Aprobación de la versión registrada; no despliega ni modifica dominios.
function urlEntrega(v){
 if(typeof v!=="string"||v.length>500||!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(?::443)?(?:\/[^\s\\?#]*)?$/i.test(v))return false;
 try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password&&!u.search&&!u.hash&&!u.hostname.endsWith(".local");}catch{return false;}
}
function textoEntrega(v,min,max){return typeof v==="string"&&v.trim().length>=min&&v.length<=max;}
function normalizarSitioMonitoreo(v){
 try{const u=new URL(v);if(u.protocol!=="https:"||u.username||u.password||u.port||u.search||u.hash||!u.hostname.includes(".")||u.href.length>500)return null;return u.href;}catch{return null;}
}
function comprobacionMonitoreoValida(d,ahora){
 if(!d||typeof d.id!=="string"||!ID_UUID.test(d.id)||typeof d.fecha_comprobacion!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(d.fecha_comprobacion))return false;
 const ts=Date.parse(d.fecha_comprobacion);
 if(!Number.isFinite(ts)||new Date(ts).toISOString()!==d.fecha_comprobacion||ts>Date.parse(ahora))return false;
 if(!["disponible","degradado","no_disponible"].includes(d.estado)||!(d.codigo_http===null||Number.isSafeInteger(d.codigo_http)&&d.codigo_http>=100&&d.codigo_http<=599)||!(d.tiempo_ms===null||Number.isSafeInteger(d.tiempo_ms)&&d.tiempo_ms>=0&&d.tiempo_ms<=120000)||!textoEntrega(d.observaciones,0,1000))return false;
 if(d.estado==="disponible"&&(d.codigo_http!==null&&(d.codigo_http<200||d.codigo_http>=400)))return false;
 return d.estado==="disponible"||textoEntrega(d.observaciones,3,1000);
}
async function historialRevisiones(db,id){
 const existe=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='proyecto_revisiones'").first();
 if(!existe)return {historial_disponible:false,revisiones:[]};
 const r=await db.prepare("SELECT version,modalidad,revision,vista_previa,notas_revision,decision,comentario,fecha_decision,origen_decision,fecha_archivo FROM proyecto_revisiones WHERE proyecto_id=?1 ORDER BY version DESC LIMIT 200").bind(id).all();
 return {historial_disponible:true,revisiones:r.results};
}
function revisionEntregaValida(d){return !!d&&["web","fisica","combinada"].includes(d.modalidad)&&textoEntrega(d.revision,1,120)&&textoEntrega(d.notas_revision,3,2000)&&Number.isSafeInteger(d.version)&&d.version>=0&&(d.modalidad==="fisica"?d.vista_previa==="":urlEntrega(d.vista_previa));}
function decisionEntregaValida(d){return !!d&&["aprobado","requiere_cambios"].includes(d.decision)&&textoEntrega(d.comentario,d.decision==="requiere_cambios"?3:0,1000)&&Number.isSafeInteger(d.version)&&d.version>0;}
function entregaFinalValida(d,q,hoy){
 if(!d||!q||q.decision!=="aprobado"||q.fecha_entrega||!q.fecha_decision||d.version!==q.version||!fechaMensualidad(d.fecha_entrega)||d.fecha_entrega>hoy||d.fecha_entrega<q.fecha_decision)return false;
 if(q.modalidad==="fisica")return d.tipo_dominio==="no_aplica"&&d.url_final===""&&d.fecha_publicacion==="";
 return ["propio","subdominio"].includes(d.tipo_dominio)&&urlEntrega(d.url_final)&&fechaMensualidad(d.fecha_publicacion)&&d.fecha_publicacion>=q.fecha_decision&&d.fecha_publicacion<=d.fecha_entrega;
}
function garantiaEntrega(fecha){const d=new Date(fecha+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+60);return d.toISOString().slice(0,10);}

// Alertas calculadas, no obligaciones ni cobros. Los umbrales son orientativos.
function desplazarDiaAlerta(fecha,n){const d=new Date(fecha+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function estadoPoliticaRespaldo(p,hoy){
 const proxima=p.ultimo_correcto?desplazarDiaAlerta(p.ultimo_correcto,p.frecuencia_dias):p.inicio;
 const estado=!p.habilitada?"pausada":hoy<p.inicio?"programada":p.ultimo_resultado&&p.ultimo_resultado!=="correcto"?"incidencia":hoy>=proxima?"pendiente":"al_corriente";
 return {proxima,estado};
}
const TIPOS_ALERTA=Object.freeze({
 nueva:["Nueva solicitud","alta","solicitudes"],
 seguimiento:["Solicitud por dar seguimiento","normal","solicitudes"],
 cotizacion:["Cotización pendiente de respuesta","normal","solicitudes"],
 materiales:["Materiales aún no recibidos","normal","proyectos"],
 revisar_materiales:["Materiales recibidos por revisar","normal","proyectos"],
 corregir_materiales:["Materiales requieren corrección","normal","proyectos"],
 aprobar:["Revisión pendiente de aprobación","normal","proyectos"],
 cambios:["Cliente solicita cambios","alta","proyectos"],
 entrega:["Revisión aprobada, entrega por registrar","normal","proyectos"],
 inicio:["Servicio entregado, inicio mensual por registrar","normal","mensualidades"],
 primer_pago:["Primer periodo pendiente","alta","mensualidades"],
 renovacion:["Renovación pendiente","alta","mensualidades"],
 vence:["Renovación en los próximos 7 días","normal","mensualidades"],
 garantia:["Garantía de desarrollo termina en los próximos 7 días","normal","proyectos"],
 monitoreo_fallo:["Última comprobación: sitio no disponible","alta","mensualidades"],
 monitoreo_degradado:["Última comprobación: sitio degradado","normal","mensualidades"],
 respaldo_pendiente:["Respaldo programado pendiente de registro","alta","mensualidades"],
 respaldo_incidencia:["Último respaldo parcial o fallido","alta","mensualidades"]
});
async function alertasComerciales(env,hoy=hoyMensualidad()){
 const db=env.QUIZ_DB,items=[],avisos=[];
 const pronto=desplazarDiaAlerta(hoy,7),seguimiento=desplazarDiaAlerta(hoy,-3);
 // Consultas separadas para que una migración pendiente no inutilice todo el panel.
 const grupos=[
 ["Solicitudes",[
 ["nueva","SELECT q.folio,q.nombre,q.proyecto,q.telefono,q.ficha_json,q.fecha AS fecha FROM quiz_propuestas q WHERE q.estado='nueva' ORDER BY q.fecha ASC LIMIT 101",[]],
 ["seguimiento","SELECT q.folio,q.nombre,q.proyecto,q.telefono,q.ficha_json,q.fecha AS fecha FROM quiz_propuestas q WHERE q.estado IN ('en_revision','contactado') AND substr(q.fecha,1,10)<=?1 AND NOT EXISTS(SELECT 1 FROM proyectos_cliente p WHERE p.propuesta_id=q.id) ORDER BY q.fecha ASC LIMIT 101",[seguimiento]]
 ]],
 ["Cotizaciones",[
 ["cotizacion","SELECT q.folio,q.nombre,q.proyecto,q.telefono,q.ficha_json,COALESCE(e.fecha_actualizacion,q.fecha) AS fecha FROM quiz_propuestas q LEFT JOIN propuestas_economicas e ON e.propuesta_id=q.id WHERE q.estado='cotizado' AND e.fecha_aceptacion IS NULL AND NOT EXISTS(SELECT 1 FROM proyectos_cliente p WHERE p.propuesta_id=q.id) ORDER BY fecha ASC LIMIT 101",[]]
 ]],
 ["Materiales",[
 ["materiales","SELECT q.folio,q.nombre,q.proyecto,q.telefono,q.ficha_json,p.fecha_creacion AS fecha FROM proyectos_cliente p JOIN quiz_propuestas q ON q.id=p.propuesta_id WHERE p.estado='recabando_materiales' AND NOT EXISTS(SELECT 1 FROM proyecto_secciones s WHERE s.proyecto_id=p.id AND trim(s.contenido)<>'') AND NOT EXISTS(SELECT 1 FROM proyecto_archivos a WHERE a.proyecto_id=p.id) ORDER BY fecha ASC LIMIT 101",[]],
 ["revisar_materiales","SELECT q.folio,q.nombre,q.proyecto,q.telefono,q.ficha_json,p.fecha_actualizacion AS fecha FROM proyectos_cliente p JOIN quiz_propuestas q ON q.id=p.propuesta_id WHERE p.estado NOT IN ('finalizado','cancelado') AND (EXISTS(SELECT 1 FROM proyecto_secciones s WHERE s.proyecto_id=p.id AND s.estado='recibido' AND trim(s.contenido)<>'') OR EXISTS(SELECT 1 FROM proyecto_archivos a WHERE a.proyecto_id=p.id AND a.estado='recibido')) ORDER BY fecha ASC LIMIT 101",[]],
 ["corregir_materiales","SELECT q.folio,q.nombre,q.proyecto,q.telefono,q.ficha_json,p.fecha_actualizacion AS fecha FROM proyectos_cliente p JOIN quiz_propuestas q ON q.id=p.propuesta_id WHERE p.estado NOT IN ('finalizado','cancelado') AND (EXISTS(SELECT 1 FROM proyecto_secciones s WHERE s.proyecto_id=p.id AND s.estado='requiere_correccion') OR EXISTS(SELECT 1 FROM proyecto_archivos a WHERE a.proyecto_id=p.id AND a.estado='requiere_correccion')) ORDER BY fecha ASC LIMIT 101",[]]
 ]],
 ["Entregas",[
 ["aprobar","SELECT q.folio,q.nombre,q.proyecto,q.telefono,q.ficha_json,e.fecha_actualizacion AS fecha FROM proyecto_entregas e JOIN proyectos_cliente p ON p.id=e.proyecto_id JOIN quiz_propuestas q ON q.id=p.propuesta_id WHERE p.estado NOT IN ('finalizado','cancelado') AND e.decision='pendiente' AND e.fecha_entrega IS NULL ORDER BY fecha ASC LIMIT 101",[]],
 ["cambios","SELECT q.folio,q.nombre,q.proyecto,q.telefono,q.ficha_json,e.fecha_decision AS fecha FROM proyecto_entregas e JOIN proyectos_cliente p ON p.id=e.proyecto_id JOIN quiz_propuestas q ON q.id=p.propuesta_id WHERE p.estado NOT IN ('finalizado','cancelado') AND e.decision='requiere_cambios' AND e.fecha_entrega IS NULL ORDER BY fecha ASC LIMIT 101",[]],
 ["entrega","SELECT q.folio,q.nombre,q.proyecto,q.telefono,q.ficha_json,e.fecha_decision AS fecha FROM proyecto_entregas e JOIN proyectos_cliente p ON p.id=e.proyecto_id JOIN quiz_propuestas q ON q.id=p.propuesta_id WHERE p.estado NOT IN ('finalizado','cancelado') AND e.decision='aprobado' AND e.fecha_entrega IS NULL ORDER BY fecha ASC LIMIT 101",[]],
 ["garantia","SELECT q.folio,q.nombre,q.proyecto,q.telefono,q.ficha_json,e.garantia_hasta AS fecha FROM proyecto_entregas e JOIN proyectos_cliente p ON p.id=e.proyecto_id JOIN quiz_propuestas q ON q.id=p.propuesta_id WHERE p.estado<>'cancelado' AND e.garantia_hasta BETWEEN ?1 AND ?2 ORDER BY fecha ASC LIMIT 101",[hoy,pronto]]
 ]],
 ["Mensualidades",[
 ["inicio","SELECT q.folio,q.nombre,q.proyecto,q.telefono,q.ficha_json,d.fecha_entrega AS fecha FROM proyecto_entregas d JOIN proyectos_cliente p ON p.id=d.proyecto_id JOIN quiz_propuestas q ON q.id=p.propuesta_id JOIN propuestas_economicas e ON e.propuesta_id=q.id WHERE p.estado<>'cancelado' AND d.fecha_entrega IS NOT NULL AND e.fecha_aceptacion IS NOT NULL AND e.mensualidad>0 AND e.paquete<>'solo_fisico' AND NOT EXISTS(SELECT 1 FROM suscripciones_cliente s WHERE s.propuesta_id=q.id) ORDER BY fecha ASC LIMIT 101",[]],
 ["primer_pago","SELECT q.folio,q.nombre,q.proyecto,q.telefono,q.ficha_json,s.inicio AS fecha FROM suscripciones_cliente s JOIN quiz_propuestas q ON q.id=s.propuesta_id WHERE s.estado='activo' AND s.inicio<=?1 AND NOT EXISTS(SELECT 1 FROM pagos_mensualidad m WHERE m.propuesta_id=q.id) ORDER BY fecha ASC LIMIT 101",[hoy]],
 ["renovacion","SELECT q.folio,q.nombre,q.proyecto,q.telefono,q.ficha_json,MAX(m.fin) AS fecha FROM suscripciones_cliente s JOIN quiz_propuestas q ON q.id=s.propuesta_id JOIN pagos_mensualidad m ON m.propuesta_id=q.id WHERE s.estado='activo' GROUP BY q.id HAVING MAX(m.fin)<=?1 ORDER BY fecha ASC LIMIT 101",[hoy]],
 ["vence","SELECT q.folio,q.nombre,q.proyecto,q.telefono,q.ficha_json,MAX(m.fin) AS fecha FROM suscripciones_cliente s JOIN quiz_propuestas q ON q.id=s.propuesta_id JOIN pagos_mensualidad m ON m.propuesta_id=q.id WHERE s.estado='activo' GROUP BY q.id HAVING MAX(m.fin)>?1 AND MAX(m.fin)<=?2 ORDER BY fecha ASC LIMIT 101",[hoy,pronto]]
 ]]
 ];
 for(const [grupo,consultas] of grupos){
  for(const [tipo,sql,args] of consultas){
   try{let st=db.prepare(sql);if(args.length)st=st.bind(...args);const d=await st.all();
    if(d.results.length>100)avisos.push("Más de 100 alertas de "+TIPOS_ALERTA[tipo][0]+". Se muestran las primeras 100.");
    for(const q of d.results.slice(0,100)){
     const [titulo,prioridad,seccion]=TIPOS_ALERTA[tipo];
     const {ficha_json,...datos}=q;
     let servicio="";
     try{
      const f=JSON.parse(ficha_json||"{}");
      if(f.tipo_documento==="solicitud_servicio")servicio=f.titulo_servicio||(Object.hasOwn(TIPOS_FISICOS,f.servicio)?TIPOS_FISICOS[f.servicio]:"Impresión 3D");
      else if(f.tipo_documento==="solicitud_web")servicio=f.paquete||f.tipo_pagina||"Proyecto web a medida";
      else servicio=f.recomendacion?.titulo||"Cuestionario de orientación";
     }catch{}
     items.push({...datos,tipo,titulo,servicio:typeof servicio==="string"?servicio.slice(0,160):"",prioridad,seccion,fecha:String(q.fecha||"").slice(0,10)});
    }
   }catch{avisos.push(grupo+": no se pudo consultar "+TIPOS_ALERTA[tipo][0]+". Comprueba las migraciones y D1.");}
  }
 }
 // Policies calculate administrative deadlines from observed successful backups only.
 try{
  const existe=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='servicio_politicas_respaldos'").first();
  if(existe){
   const rows=await db.prepare("SELECT p.*,q.folio,q.nombre,q.proyecto,(SELECT MAX(r.fecha_respaldo) FROM servicio_respaldos r WHERE r.propuesta_id=p.propuesta_id AND r.alcance=p.alcance AND r.resultado='correcto' AND r.fecha_respaldo>=p.inicio AND r.fecha_respaldo<=?1) AS ultimo_correcto,(SELECT r.resultado FROM servicio_respaldos r WHERE r.propuesta_id=p.propuesta_id AND r.alcance=p.alcance AND r.fecha_respaldo>=p.inicio AND r.fecha_respaldo<=?1 ORDER BY r.fecha_respaldo DESC,r.fecha_registro DESC,r.id DESC LIMIT 1) AS ultimo_resultado,(SELECT r.id FROM servicio_respaldos r WHERE r.propuesta_id=p.propuesta_id AND r.alcance=p.alcance AND r.fecha_respaldo>=p.inicio AND r.fecha_respaldo<=?1 ORDER BY r.fecha_respaldo DESC,r.fecha_registro DESC,r.id DESC LIMIT 1) AS ultimo_id FROM servicio_politicas_respaldos p JOIN quiz_propuestas q ON q.id=p.propuesta_id JOIN propuestas_economicas e ON e.propuesta_id=p.propuesta_id WHERE p.habilitada=1 AND p.inicio<=?1 AND e.fecha_aceptacion IS NOT NULL AND e.mensualidad>0 AND e.paquete<>'solo_fisico' ORDER BY p.propuesta_id,p.alcance LIMIT 501").bind(hoy).all();
   if(rows.results.length>500)avisos.push("Respaldos: consulta limitada a 500 políticas.");
   for(const p of rows.results.slice(0,500)){const s=estadoPoliticaRespaldo(p,hoy);if(!["pendiente","incidencia"].includes(s.estado))continue;const tipo=s.estado==="incidencia"?"respaldo_incidencia":"respaldo_pendiente",[titulo,prioridad,seccion]=TIPOS_ALERTA[tipo];items.push({folio:p.folio,nombre:p.nombre,proyecto:p.proyecto,tipo,titulo,prioridad,seccion,servicio:"Respaldo · "+p.alcance,fecha:s.proxima,evento_id:p.alcance+":"+p.version+":"+(p.ultimo_id||"sin-registro")});}
  }
 }catch{avisos.push("Políticas de respaldos: consulta no disponible. Comprueba D1 y migraciones.");}
 // Only report the most recent recorded observation for the current registered URL.
 try{
  const existe=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='servicio_monitoreo'").first();
  if(existe){
   const rows=await db.prepare("SELECT q.id,q.folio,q.nombre,q.proyecto,p.estado,d.url_final FROM proyecto_entregas d JOIN proyectos_cliente p ON p.id=d.proyecto_id JOIN quiz_propuestas q ON q.id=p.propuesta_id JOIN propuestas_economicas e ON e.propuesta_id=q.id WHERE d.fecha_entrega IS NOT NULL AND p.estado<>'cancelado' AND e.fecha_aceptacion IS NOT NULL AND e.mensualidad>0 AND e.paquete<>'solo_fisico' AND EXISTS(SELECT 1 FROM servicio_monitoreo m WHERE m.propuesta_id=q.id) ORDER BY q.id LIMIT 501").all();
   if(rows.results.length>500)avisos.push("Monitoreo: consulta limitada a 500 servicios con registros.");
   // Batch bounded queries, no outbound network requests.
   const servicios=rows.results.slice(0,500).map(q=>({...q,sitio:normalizarSitioMonitoreo(q.url_final)})).filter(q=>q.sitio);
   for(let i=0;i<servicios.length;i+=25){
    const grupo=servicios.slice(i,i+25);
    const ultimos=await db.batch(grupo.map(q=>db.prepare("SELECT estado,fecha_comprobacion,id FROM servicio_monitoreo WHERE propuesta_id=?1 AND sitio=?2 ORDER BY fecha_comprobacion DESC,fecha_registro DESC,id DESC LIMIT 1").bind(q.id,q.sitio)));
    for(let k=0;k<grupo.length;k++){const q=grupo[k],m=ultimos[k].results[0];if(!m||m.estado==="disponible")continue;const tipo=m.estado==="no_disponible"?"monitoreo_fallo":"monitoreo_degradado",[titulo,prioridad,seccion]=TIPOS_ALERTA[tipo];items.push({folio:q.folio,nombre:q.nombre,proyecto:q.proyecto,tipo,titulo,prioridad,seccion,servicio:"Monitoreo manual",fecha:m.fecha_comprobacion.slice(0,10),evento_id:m.id});}
   }
  }
 }catch{avisos.push("Monitoreo: consulta no disponible. Comprueba D1 y migraciones.");}
 items.sort((a,b)=>(a.prioridad==="alta"?0:1)-(b.prioridad==="alta"?0:1)||a.fecha.localeCompare(b.fecha)||a.folio.localeCompare(b.folio));
 return {hoy,items,avisos};
}
function resumenAlertas(d){
 const lineas=["Pendientes comerciales · "+d.hoy,"Total de alertas mostradas: "+d.items.length,""];
 for(const [tipo,[titulo]] of Object.entries(TIPOS_ALERTA)){
  const filas=d.items.filter(x=>x.tipo===tipo);if(!filas.length)continue;
  lineas.push(titulo+" ("+filas.length+")",...filas.slice(0,20).map(x=>x.folio+" · "+x.fecha),...(filas.length>20?["Consulta el resto en el panel."]:[]),"");
 }
 if(d.avisos.length)lineas.push("Consulta parcial:",...d.avisos,"");
 lineas.push("https://lapazimpresion3d.com/admin/#titulo-alertas","Resumen administrativo. No es un aviso de deuda ni genera cargos.");
 return lineas.join("\n");
}

const ESTADOS_REVISION_MATERIAL = new Set(["recibido","requiere_correccion","aprobado"]);
function revisionMaterialValida(data,esTexto) {
  return !!data && ESTADOS_REVISION_MATERIAL.has(data.estado) && (!esTexto || (typeof data.version==="string" && data.version.length<=35 && Number.isFinite(Date.parse(data.version))));
}
// Formato versionado dentro de la columna TEXT existente; conserva las notas anteriores.
const PREFIJO_INDICACIONES="LP_INDICACIONES_V1:";
const COLORES_INDICACIONES=new Set(["rojo","amarillo","verde","azul"]);
function indicacionesValidas(items){
 return Array.isArray(items)&&items.length<=10&&items.every(x=>x&&typeof x==="object"&&COLORES_INDICACIONES.has(x.color)&&typeof x.texto==="string"&&x.texto.trim().length>0&&x.texto.length<=2000)&&items.reduce((n,x)=>n+x.texto.length,0)<=10000;
}
function leerIndicaciones(valor){
 if(typeof valor!=="string"||!valor.trim())return [];
 if(valor.startsWith(PREFIJO_INDICACIONES)){
  try{const items=JSON.parse(valor.slice(PREFIJO_INDICACIONES.length));if(indicacionesValidas(items))return items;}catch{}
 }
 return [{color:"rojo",texto:valor}];
}
function datosIndicaciones(valor){
 const indicaciones=leerIndicaciones(valor);
 return {indicaciones,instrucciones:indicaciones.map(x=>x.texto).join("\n\n")};
}

// Seguimiento publicado: separado del estado general y de las decisiones de entrega.
const ETAPAS_SEGUIMIENTO={fisica:6,web:7,combinada:9};
const ORIGEN_MATERIALES=new Set(["portal","whatsapp","correo","personal","cotizacion","mixto","ninguno"]);
function formatoSeguimiento(d){return d.formato||"detallado";}
function recepcionValida(r){return !!r&&ORIGEN_MATERIALES.has(r.origen)&&typeof r.observaciones==="string"&&r.observaciones.trim().length>0&&r.observaciones.length<=1000;}
function corregirMensajeAvance(s,d,ahora){
 const i=s.version-d.avance,h=s.historial[i];
 if(!h||h.fecha!==d.fecha_original||(h.revision_mensaje||0)!==d.revision_mensaje)return null;
 const mensaje=d.mensaje.trim();
 if(mensaje===h.mensaje)return s;
 const historial=s.historial.slice();historial[i]={...h,mensaje,fecha_edicion_mensaje:ahora,revision_mensaje:(h.revision_mensaje||0)+1};
 return {...s,historial};
}
function corregirRecepcion(s,r,ahora){
 const recepcion={...s.recepcion,origen:r.origen,observaciones:r.observaciones.trim(),fecha_edicion:ahora,revision_edicion:(s.recepcion.revision_edicion||0)+1};
 return {...s,recepcion,historial:s.historial.map(h=>h.recepcion?{...h,recepcion}:h)};
}
function aplicarRecepcion(s,r,ahora){
 const completadas=[...new Set([...s.completadas,0])].sort((a,b)=>a-b);
 const actual=s.actual===0||s.actual===null?(completadas.includes(1)?null:1):s.actual;
 return {...s,actual,completadas,recepcion:{origen:r.origen,observaciones:r.observaciones.trim(),fecha:ahora}};
}
function modalidadSeguimiento(p){
 let f={};try{f=JSON.parse(p.ficha_json||"{}");}catch{}
 if(f.servicio==="combinado")return "combinada";
 return ["llaveros","soporte_qr","fdm_medida","resina"].includes(f.servicio)||
 (f.tipo_documento==="ficha_quiz"&&["R1","R2","R6","R7"].includes(f.recomendacion?.id))?"fisica":"web";
}
function seguimientoVacio(p){return {modalidad:modalidadSeguimiento(p),formato:"detallado",actual:null,completadas:[],fecha_estimada:"",historial:[],version:0};}
function seguimientoValido(d){
 if(!d||!Object.hasOwn(ETAPAS_SEGUIMIENTO,d.modalidad)||!Number.isSafeInteger(d.version)||d.version<0)return false;
 if(!["detallado","simplificado"].includes(formatoSeguimiento(d)))return false;
 const n=formatoSeguimiento(d)==="simplificado"?4:ETAPAS_SEGUIMIENTO[d.modalidad],indice=i=>Number.isInteger(i)&&i>=0&&i<n;
 return (d.actual===null||indice(d.actual))&&Array.isArray(d.completadas)&&d.completadas.length<=n&&d.completadas.every(indice)&&new Set(d.completadas).size===d.completadas.length&&!d.completadas.includes(d.actual)&&
 typeof d.fecha_estimada==="string"&&(d.fecha_estimada===""||fechaMensualidad(d.fecha_estimada))&&typeof d.mensaje==="string"&&d.mensaje.length<=2000;
}
async function leerSeguimiento(db,p){
 // SELECT * permite distinguir una migración aún no autorizada sin afectar otros módulos.
 const row=await db.prepare("SELECT * FROM proyectos_cliente WHERE id=?1").bind(p.id).first();
 if(!row||!Object.hasOwn(row,"seguimiento_json"))return null;
 return {raw:row.seguimiento_json,estado:row.estado,data:row.seguimiento_json?JSON.parse(row.seguimiento_json):seguimientoVacio(p)};
}


async function tablaAvances(db){
 return !!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='proyecto_avances_fotos'").first();
}
async function fotosAvances(db,id){
 return (await db.prepare("SELECT id,version_avance,descripcion,fecha_subida FROM proyecto_avances_fotos WHERE proyecto_id=?1 ORDER BY fecha_subida DESC,id").bind(id).all()).results;
}
async function imagenAvance(env,id,foto){
 if(!env.COTIZACIONES_R2)return error("Almacenamiento no configurado",503);
 const a=await env.QUIZ_DB.prepare("SELECT tipo_mime FROM proyecto_avances_fotos WHERE proyecto_id=?1 AND id=?2").bind(id,foto).first();
 if(!a)return error("Imagen no encontrada",404);
 const obj=await env.COTIZACIONES_R2.get("avances/"+id+"/"+foto);
 if(!obj)return error("Imagen no encontrada",404);
 return new Response(obj.body,{headers:{"Content-Type":a.tipo_mime,"Content-Disposition":"inline","Cache-Control":"private,no-store","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; sandbox","X-Frame-Options":"DENY"}});
}

async function proyectoDeCliente(request,env,tokenExplicito) {
  const cookie=(request.headers.get("Cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("lp3d_cliente="));
  const token=tokenExplicito||cookie?.slice("lp3d_cliente=".length);
  if(!token || !/^[A-Za-z0-9_-]{43}$/.test(token))return null;
  const hash=await hashTokenCliente(token);
  return await env.QUIZ_DB.prepare(
    "SELECT p.id,p.estado,p.propuesta_id,p.instrucciones,q.folio,q.nombre,q.proyecto,q.servicio_id,q.ficha_json FROM proyectos_cliente p JOIN quiz_propuestas q ON q.id=p.propuesta_id WHERE p.acceso_token_hash=?1 AND p.acceso_revocado=0 AND p.acceso_expira>?2 AND p.estado<>'cancelado'"
  ).bind(hash,new Date().toISOString()).first();
}
async function leerJson(request, max=6000) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return null;
  const length=Number(request.headers.get("content-length")||0);
  if(length>max) return null;
  const body=await request.text();
  if(body.length>max) return null;
  try { return JSON.parse(body); } catch { return null; }
}
// Límite por ventana de tiempo, basado en un HMAC efímero de la IP y un secreto.
// No se persisten direcciones IP ni el identificador de la persona.
async function verificarLimite(request,env,accion,maximo,ventanaSegundos) {
  if (!env.RATE_LIMIT_SECRET) return false; // sin secreto, no habilitar recepción en producción
  const ip = request.headers.get("CF-Connecting-IP") || "ip-desconocida";
  const ventana = Math.floor(Date.now() / (ventanaSegundos*1000));
  const clave = await firma(env.RATE_LIMIT_SECRET,`${accion}:${ventana}:${ip}`);
  await env.QUIZ_DB.prepare("INSERT INTO quiz_limites (clave,accion,contador,caduca) VALUES (?1,?2,1,?3) ON CONFLICT(clave) DO UPDATE SET contador=contador+1")
    .bind(clave,accion,(ventana+1)*ventanaSegundos).run();
  const fila = await env.QUIZ_DB.prepare("SELECT contador FROM quiz_limites WHERE clave=?1").bind(clave).first();
  return (fila?.contador || 0) <= maximo;
}
function fichaValida(data) {
  if(!data || data.tipo_documento!=="ficha_quiz" || !["3.0","4.0","5.0"].includes(data.version_esquema)) return false;
  const permitidos=data.version_esquema==="3.0"?CAMPOS_V3:CAMPOS;
  if(!data.respuestas || typeof data.respuestas!=="object" || Array.isArray(data.respuestas) || Object.keys(CAMPOS).some(k=>!permitidos[k].includes(data.respuestas[k]))) return false;
  if(data.version_esquema==="5.0" && (!presupuestoQuizValido(data.respuestas.presupuesto,recomendacionEsperada(data.respuestas)) || !data.respuestas.presupuesto)) return false;
  if(!IDS.has(data.recomendacion?.id) || data.recomendacion.titulo!==TITULOS[data.recomendacion.id]) return false;
  return data.recomendacion.id===(data.version_esquema!=="3.0"?recomendacionEsperada(data.respuestas):recomendacionEsperadaV3(data.respuestas));
}
function normalizarFicha(data,id) {
  return {tipo_documento:"ficha_quiz",version_esquema:data.version_esquema,id_diagnostico:id,id_proyecto:null,origen:"lapazimpresion3d_web",fecha_generacion:new Date().toISOString(),respuestas:{...Object.fromEntries(Object.keys(CAMPOS).map(k=>[k,data.respuestas[k]])),...(data.version_esquema==="5.0"?{presupuesto:data.respuestas.presupuesto}:{})},recomendacion:{id:data.recomendacion.id,titulo:data.recomendacion.titulo,estado:"orientativa",complemento_sugerido:typeof data.recomendacion.complemento_sugerido==="string"?data.recomendacion.complemento_sugerido.slice(0,350):null}};
}
function contactoValido(c) {
 return c && typeof c==="object" && !Array.isArray(c) && typeof c.nombre==="string" && c.nombre.trim().length>=2 && c.nombre.trim().length<=100 && typeof c.proyecto==="string" && c.proyecto.length<=120 && typeof c.telefono==="string" && /^\d{10}$/.test(c.telefono) && typeof c.comentario==="string" && c.comentario.length<=800;
}

// Solicitudes directas de la sección «Cotiza tu página web».
// Reutiliza quiz_propuestas sin cambiar el esquema D1 ni alterar la ruta del cuestionario.
const WEB_PAQUETES = new Set(["Presencia digital","Negocio interactivo","Gestión comercial","Gestión profesional"]);
const WEB_TIPOS = new Set(["Página de contacto digital", "Página web para mi negocio", "Menú digital para restaurantes", "Catálogo de productos para comercios"]);
const WEB_FUNCIONES = new Set(["Página bilingüe","Gestión de pasajeros y manifiestos básicos","Listas de espera y control de ocupación","Calendario básico de actividades","Calendario avanzado y conflictos externos","Alertas operativas turísticas","Almacenes, traspasos y compras","Recetas e insumos","Página bilingüe para otros giros","Gestión de recursos y listas de espera para otros giros","Boletos QR y asistencia para eventos o academias","Rentabilidad por servicio e intermediarios","Personal, sucursales y permisos específicos","Sincronización con Google Calendar","Integración WhatsApp Business","Notificaciones automáticas por correo","Google Analytics y Meta Pixel","Mapas e integraciones de reservación","Integraciones contables, APIs y webhooks","Desarrollo y personalización especial","Página turística bilingüe","Catálogo de experiencias turísticas","Boletos digitales con QR","Gestión de salidas y recursos turísticos","Control de asistencia y abordaje con QR","Anticipos, saldos y caja turística","Reportes turísticos","Rentabilidad, comisiones y promociones turísticas","Cotizaciones y órdenes de servicio","Carrito y pedidos desde la página","Pedidos por WhatsApp","Efectivo y transferencias con registro manual","Cotizar integración de pagos en línea con tarjeta","Pedidos para recoger o a domicilio","Pedidos desde las mesas","Reservaciones y agenda","Reservaciones de tours y pases turísticos","Panel privado","Pantalla de cocina y comandas","Seguimiento de pedidos","Reportes de pedidos y cobros","Punto de venta y caja","Inventario básico","Tickets","Inventario avanzado","Costos y proveedores","Fidelización","Administración avanzada","Automatizaciones","Reportes avanzados","Página comercial personalizada","Información de contacto y horarios","Menú digital","Catálogo de productos","Catálogo de productos y servicios","Panel privado de administración","Gestión de clientes","Gestión de participantes y pasajeros","Registro manual de pagos","Punto de venta","Gestión de caja","Tickets y comprobantes","Gestión de recursos y salidas","Anticipos, saldos y devoluciones","Reportes operativos y financieros","Costos y rentabilidad","Intermediarios y comisiones","Promociones y fidelización","Alertas y automatizaciones","Personal, sucursales y permisos"]);
const WEB_COMPLEMENTOS = new Set(["Código QR para la página","Soportes QR o llaveros con NFC opcional","Carga inicial de productos, precios y fotografías","Configuración SEO básica","Configuración para compartir en redes (Open Graph)","Integración del aviso de privacidad proporcionado por el cliente","Capacitación inicial de 30 minutos","Capacitación adicional por hora","Configuración de Google Analytics","Google Search Console","Meta Pixel","Configuración de Mercado Pago","Configuración de dominio propio","Traducción de contenidos","Edición avanzada de fotografías","Actualización de contenido por encargo","Configuración inicial para buscadores y aviso de privacidad","Capacitación para administrar la página"]);
function textoWeb(v,min,max) {return typeof v==='string' && v.trim().length>=min && v.trim().length<=max;}
function listaWeb(v,permitidos) {return Array.isArray(v) && v.length<=permitidos.size && v.every(x=>typeof x==='string' && permitidos.has(x)) && new Set(v).size===v.length;}
const WEB_DOMINIO_ESTADOS = new Set(["subdominio", "necesito_dominio", "tengo_dominio", "orientacion"]);
function dominioWebValido(d) {
  // Compatible con solicitudes abiertas antes de esta actualización.
  if (d.situacion_dominio == null) return true;
  return WEB_DOMINIO_ESTADOS.has(d.situacion_dominio) &&
    (d.dominio_actual == null || (typeof d.dominio_actual === "string" && d.dominio_actual.length <= 120 && !/[<>\r\n]/.test(d.dominio_actual))) &&
    (d.situacion_dominio === "tengo_dominio" || !d.dominio_actual);
}
// Las tarifas publicadas son referencias, nunca modifican propuestas aceptadas.
async function leerTarifasModulares(db){
 try{
  const r=await db.prepare("SELECT version,borrador_json,publicada_version,publicada_json,fecha_actualizacion FROM tarifas_modulares WHERE id=1").first();
  if(!r)return {disponible:false,version:0,borrador:preciosModulares.vacia(),publicacion:null};
  const borrador=JSON.parse(r.borrador_json),config=JSON.parse(r.publicada_json);
  if(!preciosModulares.validar(catalogoComercial,borrador)||r.publicada_version&&!preciosModulares.validar(catalogoComercial,config,true))throw Error("Tarifas inválidas");
  return {disponible:true,version:r.version,borrador,publicacion:r.publicada_version?{version:r.publicada_version,config}:null,fecha_actualizacion:r.fecha_actualizacion};
 }catch(e){console.error("Tarifas modulares no disponibles",e.message);return {disponible:false,version:0,borrador:preciosModulares.vacia(),publicacion:null};}
}
function estimacionSolicitudWeb(d,publicacion){
 const base=Object.keys(catalogoComercial.planes).find(k=>catalogoComercial.planes[k].nombre===(d.paquete_base??d.paquete))||"a-medida";
 const giro=catalogoComercial.giroDesdeTexto(d.giro);
 return preciosModulares.estimar(catalogoComercial,publicacion,base,giro,d.funciones,d.complementos,d.cantidades_complementos);
}

// CRM: identidad explícita, sin alterar datos históricos de las solicitudes.
const CRM_CANALES=new Set(["whatsapp","presencial","telefono","correo","instagram","facebook","otro"]);
const CRM_DIRECCIONES=new Set(["entrante","saliente","mutua","interna"]);
const CRM_RESULTADOS=new Set(["sin_respuesta","contactado","interesado","cotizacion_enviada","negociacion","acuerdo","no_interesado","seguimiento","otro"]);
function interaccionCRMValida(d){
 return !!d&&typeof d==="object"&&!Array.isArray(d)&&typeof d.id==="string"&&ID_UUID.test(d.id)&&fechaEconomicaValida(d.fecha)&&d.fecha<=hoyMensualidad()&&CRM_CANALES.has(d.canal)&&CRM_DIRECCIONES.has(d.direccion)&&CRM_RESULTADOS.has(d.resultado)&&textoWeb(d.asunto,3,160)&&textoWeb(d.detalle,3,3000)&&typeof d.folio==="string"&&d.folio.length<=40&&(d.corrige_id===null||typeof d.corrige_id==="string"&&ID_UUID.test(d.corrige_id)&&d.corrige_id!==d.id)&&typeof d.motivo_correccion==="string"&&(d.corrige_id?textoWeb(d.motivo_correccion,3,500):d.motivo_correccion==="");
}

function clienteCRMValido(d){
 return !!d&&typeof d==="object"&&!Array.isArray(d)&&textoWeb(d.nombre,2,100)&&typeof d.negocio==="string"&&d.negocio.length<=120&&typeof d.telefono==="string"&&/^(?:\d{10})?$/.test(d.telefono)&&typeof d.correo==="string"&&d.correo.length<=160&&(!d.correo||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.correo))&&typeof d.notas==="string"&&d.notas.length<=2000&&["activo","archivado"].includes(d.estado)&&Number.isSafeInteger(d.version)&&d.version>=0&&d.version<=1000000;
}
function paginacionCRM(url){
 const pagina=url.searchParams.get("pagina")||"1",buscar=(url.searchParams.get("buscar")||"").trim();
 if(!/^\d{1,5}$/.test(pagina)||Number(pagina)<1||Number(pagina)>10000||buscar.length>120)return null;
 return {buscar,offset:(Number(pagina)-1)*50,pagina:Number(pagina)};
}

function solicitudWebValida(d) {
 return d && typeof d==='object' && !Array.isArray(d) &&
   textoWeb(d.nombre,2,100) && textoWeb(d.negocio,2,100) && textoWeb(d.giro,2,80) &&
   typeof d.telefono==='string' && /^\d{10}$/.test(d.telefono) &&
   (d.paquete == null || d.paquete === '' || WEB_PAQUETES.has(d.paquete)) &&
   (d.paquete_base == null || d.paquete_base === '' || WEB_PAQUETES.has(d.paquete_base)) &&
   (d.tarifa_version == null || (Number.isSafeInteger(d.tarifa_version) && d.tarifa_version>=0)) &&
   (d.tipo_pagina == null || d.tipo_pagina === "" || WEB_TIPOS.has(d.tipo_pagina)) && listaWeb(d.funciones,WEB_FUNCIONES) &&
   listaWeb(d.complementos,WEB_COMPLEMENTOS) && preciosModulares.cantidadesValidas(d.complementos,d.cantidades_complementos) && textoWeb(d.detalles,5,500) && presupuestoWebValido(d.presupuesto??"") &&
   dominioWebValido(d) && d.acepta_privacidad===true;
}

// Servicio físico: formulario único con campos específicos, registro en quiz_propuestas.
const TIPOS_FISICOS = Object.freeze({llaveros:"Llaveros personalizados",fdm_medida:"Impresión 3D a medida",resina:"Figuras y miniaturas en resina",soporte_qr:"Soportes QR/NFC"});
const CAMPOS_FISICOS = Object.freeze({
 llaveros:["cantidad","tamano","diseno","colores","nfc","uso"],
 fdm_medida:["cantidad","tamano","uso","material","resistencia","referencia"],
 resina:["cantidad","tamano","uso","detalle","referencia"],
 soporte_qr:["cantidad","tamano","uso","logo","destino_qr","contenido_existente","nfc"]
});
const TIPOS_TRABAJO_ACADEMICO=new Set(["proyecto_escolar","prototipo","maqueta","investigacion","otro"]);
// Mantener rangos anteriores para solicitudes/formularios ya abiertos en el navegador.
const PRESUPUESTOS = new Set(["menos_500","500_1500","1500_3500","3500_8000","8000_15000","mas_15000","prefiero_no_indicar","sin_definir","1500_3000","3000_6000","mas_6000",""]);
function presupuestoValido(v) {return typeof v==="string"&&PRESUPUESTOS.has(v);}
// Preferencias web separadas: no ampliar valores permitidos en impresión o cuestionario.
const PREFERENCIAS_WEB = Object.freeze({"web_precios_publicados":"Los precios publicados se ajustan a mi presupuesto","web_ajustar_alcance":"Quiero ajustar el alcance a mi presupuesto","web_presupuesto_propio":"Tengo otro presupuesto (lo indicaré en los detalles)"});
function presupuestoWebValido(v) {return presupuestoValido(v)||(typeof v==="string"&&Object.hasOwn(PREFERENCIAS_WEB,v));}
const INVERSIONES_QUIZ_WEB=Object.freeze({"quiz_web_p1":"Presencia digital — implementación desde $750 MXN · $149 MXN al mes + IVA","quiz_web_p2":"Negocio interactivo — implementación desde $1,500 MXN · $249 MXN al mes + IVA","quiz_web_p3":"Gestión comercial — implementación desde $2,500 MXN · $349 MXN al mes + IVA","quiz_web_p4":"Gestión profesional — implementación desde $3,500 MXN · $499 MXN al mes + IVA","quiz_web_medida":"Necesito una solución digital a medida; quiero conocer los costos","quiz_web_combinado":"Proyecto combinado: cotizar fabricación 3D y servicio digital por separado"});
// Rangos totales del cuestionario, separados de los históricos y de los formularios directos.
const RANGOS_QUIZ_TOTAL=Object.freeze({"quiz_total_hasta_500":"Hasta $500 MXN","quiz_total_500_1500":"De $500 a $1,500 MXN","quiz_total_1500_3500":"De $1,500 a $3,500 MXN","quiz_total_3500_7000":"De $3,500 a $7,000 MXN","quiz_total_7000_10000":"De $7,000 a $10,000 MXN","quiz_total_10000_15000":"De $10,000 a $15,000 MXN","quiz_total_mas_15000":"Más de $15,000 MXN"});
function presupuestoQuizValido(v,id){return presupuestoValido(v)||(typeof v==="string"&&(Object.hasOwn(INVERSIONES_QUIZ_WEB,v)||Object.hasOwn(RANGOS_QUIZ_TOTAL,v)));}
function solicitudFisicaValida(d){
 if(!d||typeof d!=="object"||Array.isArray(d)||!Object.hasOwn(TIPOS_FISICOS,d.servicio)||!textoWeb(d.nombre,2,100)||!/^\d{10}$/.test(d.telefono||"")||!textoWeb(d.detalles,5,1200)||d.acepta_privacidad!==true||!presupuestoValido(d.presupuesto))return false;
 if(!["","negocio","evento","personal","academico"].includes(d.contexto||""))return false;
 if(d.contexto==="academico"){
   if(!TIPOS_TRABAJO_ACADEMICO.has(d.tipo_trabajo_academico))return false;
   if(typeof d.institucion_academica!=="string"||d.institucion_academica.length>120)return false;
 }else if((d.tipo_trabajo_academico||"")!==""||(d.institucion_academica||"")!=="")return false;
 if(!["","si","no","no_se"].includes(d.fecha_prioritaria||""))return false;
 if(typeof d.proyecto!=="string"||d.proyecto.length>120 ||typeof d.fecha_deseada!=="string"||d.fecha_deseada.length>30)return false;
 const claves=CAMPOS_FISICOS[d.servicio];
 if(!d.campos||typeof d.campos!=="object"||Array.isArray(d.campos)||Object.keys(d.campos).some(k=>!claves.includes(k)))return false;
 return claves.every(k=>typeof d.campos[k]==="string"&&d.campos[k].length<=280);
}
// Resumen de la solicitud para el correo administrativo. Las imágenes permanecen privadas en R2.
function etiquetaCorreo(k) {
  const especiales={nombre:"Nombre",telefono:"WhatsApp",proyecto:"Proyecto",negocio:"Negocio",presupuesto:"Presupuesto",detalles:"Descripción",comentario:"Comentarios",servicio:"Servicio",tipo_pagina:"Tipo de página",situacion_dominio:"Dominio",dominio_actual:"Dominio existente",contexto:"Tipo de solicitud",institucion_academica:"Institución educativa",tipo_trabajo_academico:"Trabajo académico",fecha_deseada:"Fecha deseada",fecha_prioritaria:"Urgencia",cantidad:"Cantidad",tamano:"Tamaño",diseno:"Diseño",colores:"Colores",nfc:"NFC",destino_qr:"Destino QR",material:"Material",giro:"Giro del negocio",funciones:"Funciones",complementos:"Complementos",objetivo:"Objetivo",situacion:"Situación",contacto_actual:"Contacto actual",mejora_deseada:"Mejora deseada",preparacion:"Material disponible"};
  return especiales[k] || k.replace(/_/g," ").replace(/^./,x=>x.toUpperCase());
}
function valorCorreo(v) {
  if(v==null || v==="") return "No indicado";
  if(Array.isArray(v)) return v.length?v.map(valorCorreo).join(", "):"Ninguno";
  if(typeof v==="boolean") return v?"Sí":"No";
  if(typeof v==="object") return Object.entries(v).filter(([k])=>!['clave','id_solicitud','id_diagnostico','fecha_generacion','estado','precio_final_pendiente'].includes(k)).map(([k,x])=>`${etiquetaCorreo(k)}: ${valorCorreo(x)}`).join("; ");
  return String(v).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g," ").slice(0,1600);
}
function resumenCorreo(info) {
  const filas=[];
  const agregar=(nombre,valor)=>{if(valor!==undefined&&valor!==null&&valor!=="")filas.push(`${nombre}: ${valorCorreo(valor)}`);};
  agregar("Folio",info.folio);
  agregar("Servicio",info.servicio);
  agregar("Cliente",info.nombre);
  agregar("WhatsApp",info.telefono);
  agregar("Negocio o proyecto",info.proyecto);
  if(typeof info.presupuesto==="string"&&Object.hasOwn(PREFERENCIAS_WEB,info.presupuesto)) agregar("Preferencia de inversión",PREFERENCIAS_WEB[info.presupuesto]);
  else if(typeof info.presupuesto==="string"&&Object.hasOwn(RANGOS_QUIZ_TOTAL,info.presupuesto)) agregar("Presupuesto total de referencia (12 meses para servicios digitales)",RANGOS_QUIZ_TOTAL[info.presupuesto]);
  else if(typeof info.presupuesto==="string"&&Object.hasOwn(INVERSIONES_QUIZ_WEB,info.presupuesto)) agregar("Inversión digital de referencia",INVERSIONES_QUIZ_WEB[info.presupuesto]);
  else agregar("Presupuesto",info.presupuesto);
  agregar("Tipo de solicitud",info.contexto);
  if(info.paquete) agregar("Paquete de interés",info.paquete);
  if(info.tipo_pagina) agregar("Tipo de página",info.tipo_pagina);
  if(info.giro) agregar("Giro",info.giro);
  if(info.dominio) agregar("Dominio",info.dominio);
  if(info.funciones) agregar("Funciones",info.funciones);
  if(info.complementos) agregar("Complementos",info.complementos);
  if(info.academico) agregar("Datos académicos",info.academico);
  if(info.campos) {filas.push("", "CARACTERÍSTICAS DEL PROYECTO");for(const [k,v] of Object.entries(info.campos))agregar(etiquetaCorreo(k),v);}
  if(info.respuestas) {filas.push("", "RESPUESTAS DEL CUESTIONARIO");for(const [k,v] of Object.entries(info.respuestas))agregar(etiquetaCorreo(k),k==="presupuesto"?(Object.hasOwn(RANGOS_QUIZ_TOTAL,v)?RANGOS_QUIZ_TOTAL[v]:Object.hasOwn(INVERSIONES_QUIZ_WEB,v)?INVERSIONES_QUIZ_WEB[v]:v):v);}
  if(info.recomendacion) agregar("Recomendación",info.recomendacion);
  agregar("Descripción",info.detalles);
  agregar("Comentarios",info.comentario);
  if(info.imagenes?.length)agregar("Imágenes adjuntas",`${info.imagenes.length} (disponibles únicamente en el panel privado)`);
  filas.push("", "Consulta y administra la solicitud en:","https://lapazimpresion3d.com/admin/", "", "Correo administrativo confidencial. No reenviar a terceros.");
  return filas.join("\n").slice(0,14000);
}
async function notificarPropuesta(env,info) {
  if(!env.RESEND_API_KEY || !env.NOTIFY_EMAIL || !env.EMAIL_FROM) return;
  const folio=info.folio;
  const res=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":`Bearer ${env.RESEND_API_KEY}`,"Content-Type":"application/json","Idempotency-Key":`quiz-${folio}`},body:JSON.stringify({from:env.EMAIL_FROM,to:[env.NOTIFY_EMAIL],subject:`Nueva cotización ${info.servicio||"Lapazimpresion3d"} · ${folio}`,text:resumenCorreo(info)})});
  if(!res.ok) console.error("No se envió el aviso de propuesta",res.status);
}
// Adjuntos opcionales: solo imágenes seguras, privadas, por solicitud.
const IMG_MIME={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"};
const IMG_MAX=4*1024*1024;
async function idReferenciaProyecto(id,i){const b=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode("referencia-proyecto:"+id+":"+i)));b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;const h=Array.from(b.slice(0,16),n=>n.toString(16).padStart(2,"0")).join("");return h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20);}
function imagenReal(bytes,mime){
 if(mime==='image/jpeg')return bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 if(mime==='image/png')return [137,80,78,71,13,10,26,10].every((x,i)=>bytes[i]===x);
 if(mime==='image/webp')return String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';
 return false;
}
async function limpiarImagenes(env,imagenes){if(!env.COTIZACIONES_R2)return;await Promise.allSettled((imagenes||[]).map(a=>env.COTIZACIONES_R2.delete(a.clave)));}
// Validar antes de procesar el cuerpo, almacenar archivos o registrar solicitudes.
async function verificarTurnstile(request,env,action){
  if(!env.TURNSTILE_SECRET)return error("Verificación de seguridad no disponible. Intenta más tarde.",503);
  const token=request.headers.get("X-Turnstile-Token");
  if(!token||token.length>2048)return error("Completa la verificación de seguridad.",400);
  try{
    const body=new URLSearchParams({secret:env.TURNSTILE_SECRET,response:token});
    const ip=request.headers.get("CF-Connecting-IP");if(ip)body.set("remoteip",ip);
    const response=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",body,signal:AbortSignal.timeout(10000)});
    if(!response.ok)return error("Verificación de seguridad no disponible. Intenta nuevamente.",503);
    const result=await response.json();
    if(result.success!==true||result.action!==action||!["lapazimpresion3d.com","www.lapazimpresion3d.com"].includes(result.hostname)||result.hostname!==new URL(request.url).hostname)return error("Verificación de seguridad inválida o vencida. Intenta nuevamente.",403);
    return null;
  }catch{return error("No se pudo comprobar la verificación de seguridad. Intenta nuevamente.",503);}
}
async function api(request,env,ctx) {
  const url=new URL(request.url), path=url.pathname;
  if(!env.QUIZ_DB) return error("Base de datos no configurada",503);
  if(path==="/api/servicios/propuestas" && request.method==="POST") {
    if(!sameOrigin(request)) return error("Origen no autorizado",403);
    if(!await verificarLimite(request,env,"propuesta_servicio",6,3600)) return error("Demasiadas solicitudes. Intenta más tarde.",429);
    const rechazoTurnstile=await verificarTurnstile(request,env,"cotizacion_impresion");
    if(rechazoTurnstile)return rechazoTurnstile;
    const largo=Number(request.headers.get('content-length')||0);
    if(largo>13*1024*1024) return error("Los archivos superan el límite permitido.",413);
    if(!request.headers.get('content-type')?.toLowerCase().startsWith('multipart/form-data')) return error("Formato de solicitud inválido.",415);
    let form;
    try {form=await request.formData();}catch{return error("No se pudieron leer los archivos.",400);}
    const datos=form.get('solicitud');
    if(typeof datos!=='string'||datos.length>6500)return error("Datos de solicitud inválidos.",400);
    let d;try{d=JSON.parse(datos);}catch{return error("Datos de solicitud inválidos.",400);}
    if(!solicitudFisicaValida(d)) return error("Revisa los campos y acepta el aviso de privacidad.",400);
    const fotos=form.getAll('imagenes');
    if(fotos.length>3||fotos.some(f=>!(f instanceof File)||!Object.hasOwn(IMG_MIME,f.type)||f.size>IMG_MAX||f.size===0))return error("Adjunta máximo 3 imágenes JPG, PNG o WebP de hasta 4 MB cada una.",400);
    if(fotos.length&&!env.COTIZACIONES_R2)return error("La recepción de imágenes aún no está habilitada. Envía tu solicitud sin imágenes.",503);
    const id=crypto.randomUUID(), fecha=new Date().toISOString();
    const imagenes=[];
    try{
      for(const f of fotos){
        const bytes=new Uint8Array(await f.arrayBuffer());
        if(!imagenReal(bytes,f.type))throw new Error('El formato de una imagen no es válido.');
        const clave=`solicitudes/${id}/${crypto.randomUUID()}.${IMG_MIME[f.type]}`;
        await env.COTIZACIONES_R2.put(clave,bytes,{httpMetadata:{contentType:f.type}});
        imagenes.push({clave,nombre:f.name.slice(0,120),tipo:f.type,tamano:f.size});
      }
    }catch(e){await limpiarImagenes(env,imagenes);return error(e?.message||"No se pudieron guardar las imágenes.",400);}
    const prefijo={llaveros:"LLA",fdm_medida:"FDM",resina:"RES",soporte_qr:"QR"}[d.servicio];
    const folio=`${prefijo}-${id.replace(/-/g,"").slice(0,10).toUpperCase()}`;
    const ficha={tipo_documento:"solicitud_servicio",version_esquema:"1.0",id_solicitud:id,origen:"formulario_directo",fecha_generacion:fecha,
      servicio:d.servicio,titulo_servicio:TIPOS_FISICOS[d.servicio],presupuesto:d.presupuesto,fecha_deseada:d.fecha_deseada,
      contexto:d.contexto||"",tipo_trabajo_academico:d.contexto==="academico"?d.tipo_trabajo_academico:"",institucion_academica:d.contexto==="academico"?d.institucion_academica:"",descuento_academico:{solicitado:d.contexto==="academico",porcentaje_sugerido:d.contexto==="academico"?5:0,estado:"pendiente_de_verificacion",aplicado_automaticamente:false},fecha_prioritaria:d.fecha_prioritaria||"",campos:d.campos,detalles:d.detalles,imagenes};
    let result;
    try{result=await env.QUIZ_DB.prepare("INSERT INTO quiz_propuestas (id,folio,fecha,nombre,proyecto,telefono,comentario,servicio_id,ficha_json,estado,privacidad_aceptada) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,'nueva',1)")
      .bind(id,folio,fecha,d.nombre.trim(),(d.proyecto||TIPOS_FISICOS[d.servicio]).trim(),d.telefono,d.detalles.trim(),prefijo,JSON.stringify(ficha)).run();}
    catch(e){await limpiarImagenes(env,imagenes);throw e;}
    if(result.meta.changes!==1){await limpiarImagenes(env,imagenes);return error("No se pudo registrar la solicitud",500);}
    if(ctx?.waitUntil)ctx.waitUntil(notificarPropuesta(env,{folio,servicio:TIPOS_FISICOS[d.servicio],nombre:d.nombre,telefono:d.telefono,proyecto:d.proyecto,presupuesto:d.presupuesto,contexto:d.contexto,academico:d.contexto==="academico"?{tipo_trabajo:d.tipo_trabajo_academico,institucion:d.institucion_academica}:null,campos:d.campos,detalles:d.detalles,imagenes}).catch(e=>console.error("Aviso",e)));
    return json({ok:true,folio},201);
  }
  if(path==="/api/web/tarifas-modulares" && request.method==="GET"){
    const t=await leerTarifasModulares(env.QUIZ_DB);
    return json({publicacion:t.publicacion});
  }
  if(path==="/api/web/propuestas" && request.method==="POST") {
    if(!sameOrigin(request)) return error("Origen no autorizado",403);
    if(!await verificarLimite(request,env,"propuesta_web",6,3600)) return error("Demasiadas solicitudes. Intenta más tarde.",429);
    const rechazoTurnstile=await verificarTurnstile(request,env,"cotizacion_web");
    if(rechazoTurnstile)return rechazoTurnstile;
    const d=await leerJson(request,6000);
    if(!solicitudWebValida(d)) return error("Revisa los datos del formulario y acepta el aviso de privacidad.",400);
    const id=crypto.randomUUID(), fecha=new Date().toISOString();
    const folio=`WEB-${id.replace(/-/g,"").slice(0,10).toUpperCase()}`;
    const tarifas=await leerTarifasModulares(env.QUIZ_DB),estimacion=estimacionSolicitudWeb(d,tarifas.publicacion);
    const ficha={
      tipo_documento:"solicitud_web",version_esquema:"1.0",id_solicitud:id,
      origen:"cotiza_pagina_web",fecha_generacion:fecha,
      paquete:d.paquete||"",paquete_base:d.paquete_base??d.paquete??"",tipo_pagina:d.tipo_pagina||"",funciones:d.funciones,complementos:d.complementos,cantidades_complementos:d.cantidades_complementos??null,
      giro:d.giro,detalles:d.detalles,presupuesto:d.presupuesto||"",estado:"orientativa",estimacion_modular:estimacion,
      dominio:{situacion:d.situacion_dominio||"no_indicado",actual:d.dominio_actual||"",precio_anual_referencia_mxn:700,precio_final_pendiente:true},
      renovacion_anual:{dominio:"segun_propuesta",operacion_y_soporte:"segun_propuesta"}
    };
    const result=await env.QUIZ_DB.prepare("INSERT INTO quiz_propuestas (id,folio,fecha,nombre,proyecto,telefono,comentario,servicio_id,ficha_json,estado,privacidad_aceptada) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,'nueva',1)")
      .bind(id,folio,fecha,d.nombre.trim(),d.negocio.trim(),d.telefono,d.detalles.trim(),"WEB",JSON.stringify(ficha)).run();
    if(result.meta.changes!==1) return error("No se pudo registrar la solicitud",500);
    if(ctx?.waitUntil) ctx.waitUntil(notificarPropuesta(env,{folio,servicio:"Página web / servicios digitales",nombre:d.nombre,telefono:d.telefono,proyecto:d.negocio,presupuesto:d.presupuesto,paquete:d.paquete||"",tipo_pagina:d.tipo_pagina||"",giro:d.giro,dominio:{situacion:d.situacion_dominio||"No indicada",actual:d.dominio_actual||""},funciones:d.funciones,complementos:d.complementos,detalles:d.detalles}).catch(e=>console.error("Aviso por correo",e)));
    return json({ok:true,folio,tarifa_actualizada:Number.isSafeInteger(d.tarifa_version)&&d.tarifa_version!==estimacion.version},201);
  }
  if(path==="/api/quiz/propuestas" && request.method==="POST") {
    if(!sameOrigin(request))return error("Origen no autorizado",403);
    if(!await verificarLimite(request,env,"propuesta",6,3600))return error("Demasiadas solicitudes. Intenta más tarde.",429);
    const rechazoTurnstile=await verificarTurnstile(request,env,"cotizacion_quiz");
    if(rechazoTurnstile)return rechazoTurnstile;
    const tipo=request.headers.get("content-type")?.toLowerCase()||"";
    let data, fotos=[];
    if(tipo.startsWith("multipart/form-data")){
      const largo=Number(request.headers.get("content-length")||0);
      if(largo>13*1024*1024)return error("Los archivos superan el límite permitido.",413);
      let form;
      try{form=await request.formData();}catch{return error("No se pudieron leer los archivos.",400);}
      const solicitud=form.get("solicitud");
      if(typeof solicitud!=="string"||solicitud.length>8500)return error("Datos de solicitud inválidos.",400);
      try{data=JSON.parse(solicitud);}catch{return error("Datos de solicitud inválidos.",400);}
      fotos=form.getAll("imagenes");
    }else{
      // Mantener compatibilidad con formularios antiguos que aún envían JSON.
      data=await leerJson(request,8500);
    }
    if(!data || !fichaValida(data.ficha))return error("Diagnóstico inválido",400);
    if(!contactoValido(data.contacto))return error("Datos de contacto inválidos",400);
    if(data.acepta_privacidad!==true)return error("Debes aceptar el aviso de privacidad",400);
    if(fotos.length>3 || fotos.some(f=>!(f instanceof File)||!Object.hasOwn(IMG_MIME,f.type)||f.size===0||f.size>IMG_MAX))
      return error("Adjunta máximo 3 imágenes JPG, PNG o WebP de hasta 4 MB cada una.",400);
    if(fotos.length&&!env.COTIZACIONES_R2)return error("La recepción de imágenes no está disponible.",503);
    const id=ID_UUID.test(data.ficha.id_diagnostico||"")?data.ficha.id_diagnostico:crypto.randomUUID();
    const c=data.contacto;
    const nombre=c.nombre.trim(),proyecto=c.proyecto.trim(),telefono=c.telefono,comentario=c.comentario.trim();
    const folio=`LP-${id.replace(/-/g,"").slice(0,10).toUpperCase()}`;
    // No sobrescribir ni adjuntar archivos si ya existe una solicitud con este identificador.
    const existente=await env.QUIZ_DB.prepare("SELECT telefono FROM quiz_propuestas WHERE id=?1").bind(id).first();
    if(existente){
      if(existente.telefono!==telefono)return error("Referencia repetida; vuelve a iniciar la solicitud",409);
      return json({ok:true,folio},200);
    }
    const ficha=normalizarFicha(data.ficha,id);
    const imagenes=[];
    try{
      for(const f of fotos){
        const bytes=new Uint8Array(await f.arrayBuffer());
        if(!imagenReal(bytes,f.type))throw new Error("Una imagen no tiene un formato válido.");
        const clave=`solicitudes/${id}/${crypto.randomUUID()}.${IMG_MIME[f.type]}`;
        await env.COTIZACIONES_R2.put(clave,bytes,{httpMetadata:{contentType:f.type}});
        imagenes.push({clave,nombre:f.name.slice(0,120),tipo:f.type,tamano:f.size});
      }
    }catch(e){await limpiarImagenes(env,imagenes);return error(e?.message||"No fue posible guardar las imágenes.",400);}
    if(imagenes.length)ficha.imagenes=imagenes;
    let result;
    try{
      result=await env.QUIZ_DB.prepare("INSERT OR IGNORE INTO quiz_propuestas (id,folio,fecha,nombre,proyecto,telefono,comentario,servicio_id,ficha_json,estado,privacidad_aceptada) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,'nueva',1)")
        .bind(id,folio,ficha.fecha_generacion,nombre,proyecto,telefono,comentario,ficha.recomendacion.id,JSON.stringify(ficha)).run();
    }catch(e){await limpiarImagenes(env,imagenes);throw e;}
    if(result.meta.changes===0){
      await limpiarImagenes(env,imagenes);
      const anterior=await env.QUIZ_DB.prepare("SELECT telefono FROM quiz_propuestas WHERE id=?1").bind(id).first();
      if(!anterior || anterior.telefono!==telefono)return error("Referencia repetida; vuelve a iniciar la solicitud",409);
      return json({ok:true,folio},200);
    }
    if(ctx?.waitUntil)ctx.waitUntil(notificarPropuesta(env,{folio,servicio:TITULOS[ficha.recomendacion.id],nombre,telefono,proyecto,presupuesto:ficha.respuestas.presupuesto,respuestas:ficha.respuestas,recomendacion:ficha.recomendacion.titulo,comentario,imagenes}).catch(e=>console.error("Aviso por correo",e)));
    return json({ok:true,folio},201);
  }
  // La ruta histórica no crea prospectos identificables. Conservar solo consulta de registros anteriores.
  if(path==="/api/quiz/solicitudes" && request.method==="POST") return error("Este registro fue reemplazado por el formulario de propuestas",410);
  // Activación explícita para evitar bloquear al administrador antes de comprobar el widget.
  if(path==="/api/admin/login/config" && request.method==="GET"){
    return json({turnstile:env.ADMIN_TURNSTILE==="true"});
  }
  if(path==="/api/admin/login" && request.method==="POST") {
    if(!sameOrigin(request)) return error("Origen no autorizado",403);
    if(!env.ADMIN_PASSWORD || !env.SESSION_SECRET) return error("Acceso no configurado",503);
    if(!await verificarLimite(request,env,"login",5,900)) return error("Demasiados intentos. Intenta más tarde.",429);
    if(env.ADMIN_TURNSTILE==="true"){
      const rechazo=await verificarTurnstile(request,env,"admin_login");
      if(rechazo)return rechazo;
    }
    const data=await leerJson(request,512);
    const received=typeof data?.password==="string"?data.password:"";
    // La protección de intentos se debe reforzar con Cloudflare WAF Rate Limiting.
    const expected=env.ADMIN_PASSWORD;
    const a=await firma(env.SESSION_SECRET,received),b=await firma(env.SESSION_SECRET,expected);
    if(!received || !constante(a,b)) return error("Contraseña incorrecta",401);
    const exp=String(Date.now()+8*60*60*1000),signature=await firmaSesion(env,exp);
    return json({ok:true},200,{"set-cookie":`lp3d_session=${exp}.${signature}; Path=/api/admin; Max-Age=28800; HttpOnly; Secure; SameSite=Strict`});
  }
  // Portal de cliente: la URL lleva la clave en fragmento, nunca en el servidor.
  if(path==="/api/cliente/iniciar" && request.method==="POST") {
    if(!sameOrigin(request))return error("Origen no autorizado",403);
    if(!await verificarLimite(request,env,"cliente_acceso",20,900))return error("Demasiados intentos; intenta más tarde",429);
    const data=await leerJson(request,300);
    const p=await proyectoDeCliente(request,env,data?.token);
    if(!p)return error("Enlace inválido, revocado o vencido",401);
    const token=data.token;
    return json({ok:true},200,{"set-cookie":`lp3d_cliente=${token}; Path=/api/cliente; Max-Age=604800; HttpOnly; Secure; SameSite=Strict`});
  }
  if(path==="/api/cliente/salir" && request.method==="POST") {
    if(!sameOrigin(request))return error("Origen no autorizado",403);
    return json({ok:true},200,{"set-cookie":"lp3d_cliente=; Path=/api/cliente; Max-Age=0; HttpOnly; Secure; SameSite=Strict"});
  }
  if(path.startsWith("/api/cliente/")) {
    const p=await proyectoDeCliente(request,env);
    if(!p)return error("Acceso del proyecto no autorizado o vencido",401);
    if(path==="/api/cliente/seguimiento"&&request.method==="GET"){
      const s=await leerSeguimiento(env.QUIZ_DB,p);
      const fotos=s&&await tablaAvances(env.QUIZ_DB)?await fotosAvances(env.QUIZ_DB,p.id):[];
      return json({seguimiento:s?.data||seguimientoVacio(p),disponible:!!s,fotos});
    }
    const fotoAvanceCliente=path.match(/^\/api\/cliente\/avances\/([0-9a-f-]{36})$/i);
    if(fotoAvanceCliente&&request.method==="GET"){
      if(!await tablaAvances(env.QUIZ_DB))return error("Imagen no encontrada",404);
      return imagenAvance(env,p.id,fotoAvanceCliente[1]);
    }
    if(path==="/api/cliente/materiales" && request.method==="GET") {
      const secciones=await env.QUIZ_DB.prepare("SELECT clave,contenido,estado,fecha_actualizacion FROM proyecto_secciones WHERE proyecto_id=?1")
        .bind(p.id).all();
      const archivos=await env.QUIZ_DB.prepare("SELECT id,categoria,nombre_original,tipo_mime,tamano_bytes,fecha_subida,estado FROM proyecto_archivos WHERE proyecto_id=?1 ORDER BY fecha_subida DESC").bind(p.id).all();
      let ficha={};try{ficha=JSON.parse(p.ficha_json||"{}");}catch{}
      let categoria=ficha.servicio||"web";
      if(ficha.tipo_documento==="ficha_quiz"){
        const rec=ficha.recomendacion?.id;
        categoria=rec==="R1"?"llaveros":rec==="R2"?"soporte_qr":rec==="R6"?"fdm_medida":rec==="R7"?"resina":"web";
      }
      const cotizacion=ficha.tipo_documento==="solicitud_servicio"
        ?{campos:ficha.campos&&typeof ficha.campos==="object"?ficha.campos:{},fecha_deseada:ficha.fecha_deseada||"",detalles:ficha.detalles||"",contexto:ficha.contexto||"",fecha_prioritaria:ficha.fecha_prioritaria||""}
        :null;
      return json({proyecto:{folio:p.folio,nombre:p.nombre,proyecto:p.proyecto,estado:p.estado,categoria,...datosIndicaciones(p.instrucciones)},cotizacion,secciones:secciones.results,archivos:archivos.results});
    }
    if(path==="/api/cliente/entrega"&&request.method==="GET"){
      const entrega=await env.QUIZ_DB.prepare("SELECT modalidad,revision,vista_previa,notas_revision,version,decision,comentario,fecha_decision,tipo_dominio,url_final,fecha_entrega,fecha_publicacion,garantia_hasta FROM proyecto_entregas WHERE proyecto_id=?1").bind(p.id).first();
      return json({entrega,...await historialRevisiones(env.QUIZ_DB,p.id)});
    }
    if(path==="/api/cliente/entrega"&&request.method==="POST"){
      if(!sameOrigin(request))return error("Origen no autorizado",403);
      if(["finalizado","cancelado"].includes(p.estado))return error("Proyecto cerrado",409);
      const d=await leerJson(request,8000);if(!decisionEntregaValida(d))return error("Decisión inválida",400);
      const res=await env.QUIZ_DB.prepare("UPDATE proyecto_entregas SET decision=?1,comentario=?2,fecha_decision=?3,origen_decision='cliente',fecha_actualizacion=?4 WHERE proyecto_id=?5 AND version=?6 AND decision='pendiente' AND fecha_entrega IS NULL AND EXISTS(SELECT 1 FROM proyectos_cliente WHERE id=?5 AND estado NOT IN ('finalizado','cancelado') AND acceso_revocado=0 AND acceso_expira>?4)").bind(d.decision,d.comentario.trim(),hoyMensualidad(),new Date().toISOString(),p.id,d.version).run();
      return res.meta.changes?json({ok:true}):error("La revisión cambió o ya fue respondida. Actualiza el portal.",409);
    }
    const archivoCliente=path.match(/^\/api\/cliente\/archivos\/([0-9a-f-]{36})$/i);
    if(archivoCliente && request.method==="GET"){
      if(!env.COTIZACIONES_R2)return error("Almacenamiento no configurado",503);
      const adj=await env.QUIZ_DB.prepare("SELECT clave_r2,tipo_mime FROM proyecto_archivos WHERE id=?1 AND proyecto_id=?2").bind(archivoCliente[1],p.id).first();
      if(!adj)return error("Archivo no encontrado",404);
      const objeto=await env.COTIZACIONES_R2.get(adj.clave_r2);
      if(!objeto)return error("Archivo no encontrado",404);
      return new Response(objeto.body,{headers:{"Content-Type":adj.tipo_mime,"Content-Disposition":`inline; filename="imagen.${IMG_MIME[adj.tipo_mime]||"jpg"}"`,"Cache-Control":"private,no-store","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; sandbox","X-Frame-Options":"DENY"}});
    }
    if(path==="/api/cliente/archivos" && request.method==="POST"){
      if(!sameOrigin(request))return error("Origen no autorizado",403);
      if(["finalizado","cancelado"].includes(p.estado))return error("El proyecto ya no admite archivos",409);
      if(!env.COTIZACIONES_R2)return error("Almacenamiento R2 no configurado",503);
      if(!await verificarLimite(request,env,"material_archivo",60,3600))return error("Demasiadas cargas. Intenta más tarde.",429);
      if(!request.headers.get("content-type")?.toLowerCase().startsWith("multipart/form-data"))return error("Formato de envío inválido",415);
      const longitud=Number(request.headers.get("content-length")||0);
      if(longitud>IMG_MAX+150000)return error("La imagen supera los 4 MB",413);
      let f;
      try{const form=await request.formData();f=form.get("imagen");}catch{return error("No se pudo leer la imagen",400);}
      if(!(f instanceof File)||!Object.hasOwn(IMG_MIME,f.type)||f.size===0||f.size>IMG_MAX)return error("Solo se aceptan JPG, PNG o WebP de hasta 4 MB",400);
      const cnt=await env.QUIZ_DB.prepare("SELECT COUNT(*) AS total FROM proyecto_archivos WHERE proyecto_id=?1").bind(p.id).first();
      if(cnt.total>=30)return error("Límite de 30 imágenes por proyecto",409);
      const bytes=new Uint8Array(await f.arrayBuffer());
      if(!imagenReal(bytes,f.type))return error("El archivo no contiene una imagen válida",400);
      const id=crypto.randomUUID(),clave=`proyectos/${p.id}/${id}.${IMG_MIME[f.type]}`,ahora=new Date().toISOString();
      await env.COTIZACIONES_R2.put(clave,bytes,{httpMetadata:{contentType:f.type}});
      try{
        await env.QUIZ_DB.prepare("INSERT INTO proyecto_archivos (id,proyecto_id,categoria,nombre_original,clave_r2,tipo_mime,tamano_bytes,fecha_subida) VALUES (?1,?2,'fotografias',?3,?4,?5,?6,?7)")
          .bind(id,p.id,f.name.slice(0,120),clave,f.type,f.size,ahora).run();
      }catch(e){await env.COTIZACIONES_R2.delete(clave);throw e;}
      await env.QUIZ_DB.prepare("UPDATE proyectos_cliente SET fecha_actualizacion=?1 WHERE id=?2").bind(ahora,p.id).run();
      return json({ok:true,archivo:{id,nombre_original:f.name.slice(0,120),tipo_mime:f.type,tamano_bytes:f.size,fecha_subida:ahora,estado:"recibido"}},201);
    }
    if(archivoCliente && request.method==="DELETE"){
      if(!sameOrigin(request))return error("Origen no autorizado",403);
      if(["finalizado","cancelado"].includes(p.estado))return error("Este proyecto ya no admite cambios",409);
      const adj=await env.QUIZ_DB.prepare("SELECT clave_r2 FROM proyecto_archivos WHERE id=?1 AND proyecto_id=?2").bind(archivoCliente[1],p.id).first();
      if(!adj)return error("Archivo no encontrado",404);
      await env.COTIZACIONES_R2.delete(adj.clave_r2);
      await env.QUIZ_DB.prepare("DELETE FROM proyecto_archivos WHERE id=?1 AND proyecto_id=?2").bind(archivoCliente[1],p.id).run();
      return json({ok:true});
    }
    const seccion=path.match(/^\/api\/cliente\/secciones\/(datos_negocio|servicios_productos|horarios_contacto|indicaciones)$/);
    if(seccion && request.method==="PUT") {
      if(!sameOrigin(request))return error("Origen no autorizado",403);
      if(["finalizado","cancelado"].includes(p.estado))return error("Este proyecto ya no admite cambios",409);
      const data=await leerJson(request,14000);
      const contenido=data?.contenido;
      if(typeof contenido!=="string"||contenido.length>10000)return error("El texto debe tener máximo 10,000 caracteres",400);
      const ahora=new Date().toISOString();
      await env.QUIZ_DB.prepare(
        "INSERT INTO proyecto_secciones (proyecto_id,clave,contenido,estado,fecha_actualizacion) VALUES (?1,?2,?3,'recibido',?4) ON CONFLICT(proyecto_id,clave) DO UPDATE SET contenido=excluded.contenido,estado='recibido',fecha_actualizacion=excluded.fecha_actualizacion"
      ).bind(p.id,seccion[1],contenido,ahora).run();
      await env.QUIZ_DB.prepare("UPDATE proyectos_cliente SET fecha_actualizacion=?1 WHERE id=?2").bind(ahora,p.id).run();
      return json({ok:true,fecha_actualizacion:ahora});
    }
  }
  if(path.startsWith("/api/admin/")) {
    if(!await autorizado(request,env)) return error("Acceso restringido",401);
    if(!["GET","HEAD","OPTIONS"].includes(request.method) && !sameOrigin(request)) return error("Origen no autorizado",403);
    if(path==="/api/admin/sesion" && request.method==="GET") return json({ok:true});
    if(path==="/api/admin/exportar-clientes-crm")return manejarExportacionClientes(request,env.QUIZ_DB,{error});
    if(path==="/api/admin/indicadores-crm")return manejarIndicadores(request,env.QUIZ_DB,{json,error});
    if(path==="/api/admin/agenda-crm")return manejarAgenda(request,env.QUIZ_DB,{json,error,leerJson});
    // Directorio privado. No hay alta automática ni fusión por teléfono.
    if(path==="/api/admin/clientes"||path.startsWith("/api/admin/clientes/")){
      const db=env.QUIZ_DB;
      const tabla=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='crm_clientes'").first();
      if(!tabla)return error("Aplica la migración 0033 para habilitar Clientes.",503);
      const base="/api/admin/clientes";
      if(path===base&&request.method==="GET"){
        const p=paginacionCRM(url),estado=url.searchParams.get("estado")||"activo";
        if(!p||!["activo","archivado","todos"].includes(estado))return error("Filtro inválido",400);
        const filas=await db.prepare("SELECT c.id,c.nombre,c.negocio,c.telefono,c.correo,c.estado,c.version,(SELECT COUNT(*) FROM crm_cliente_solicitudes v WHERE v.cliente_id=c.id) AS solicitudes FROM crm_clientes c WHERE (?1='todos' OR c.estado=?1) AND (?2='' OR instr(lower(c.nombre),lower(?2))>0 OR instr(lower(c.negocio),lower(?2))>0 OR instr(c.telefono,?2)>0 OR instr(lower(c.correo),lower(?2))>0 OR EXISTS(SELECT 1 FROM crm_cliente_solicitudes v JOIN quiz_propuestas q ON q.id=v.propuesta_id WHERE v.cliente_id=c.id AND instr(lower(q.folio),lower(?2))>0)) ORDER BY c.nombre COLLATE NOCASE,c.id LIMIT 51 OFFSET ?3").bind(estado,p.buscar,p.offset).all();
        const pendientes=await db.prepare("SELECT COUNT(*) AS n FROM quiz_propuestas q WHERE NOT EXISTS(SELECT 1 FROM crm_cliente_solicitudes v WHERE v.propuesta_id=q.id)").first();
        return json({items:filas.results.slice(0,50),pagina:p.pagina,hay_mas:filas.results.length>50,pendientes:pendientes.n});
      }
      if(path===base+"/sin-vincular"&&request.method==="GET"){
        const p=paginacionCRM(url);if(!p)return error("Filtro inválido",400);
        const filas=await db.prepare("SELECT q.id,q.folio,q.fecha,q.nombre,q.proyecto,q.telefono,q.estado,(SELECT COUNT(*) FROM crm_clientes c WHERE c.telefono=q.telefono AND c.telefono<>'') AS posibles FROM quiz_propuestas q WHERE NOT EXISTS(SELECT 1 FROM crm_cliente_solicitudes v WHERE v.propuesta_id=q.id) AND (?1='' OR instr(lower(q.nombre),lower(?1))>0 OR instr(lower(q.proyecto),lower(?1))>0 OR instr(q.telefono,?1)>0 OR instr(lower(q.folio),lower(?1))>0) ORDER BY q.fecha DESC,q.id LIMIT 51 OFFSET ?2").bind(p.buscar,p.offset).all();
        return json({items:filas.results.slice(0,50),pagina:p.pagina,hay_mas:filas.results.length>50});
      }
      if(path===base&&request.method==="POST"){
        const d=await leerJson(request,12000);
        if(!clienteCRMValido(d)||d.version!==0||d.estado!=="activo"||!ID_UUID.test(d.id||""))return error("Datos de cliente inválidos",400);
        if(d.propuesta_id!=null&&!ID_UUID.test(d.propuesta_id))return error("Solicitud inválida",400);
        const ahora=new Date().toISOString(),args=[d.id,d.nombre.trim(),d.negocio.trim(),d.telefono,d.correo.trim(),d.notas.trim(),ahora];
        if(d.propuesta_id){
          // Una alta y su vínculo se guardan en la misma transacción; si existe un vínculo, no crea otra ficha.
          const stmts=[
            db.prepare("INSERT INTO crm_clientes(id,nombre,negocio,telefono,correo,notas,fecha_creacion,fecha_actualizacion) SELECT ?1,?2,?3,?4,?5,?6,?7,?7 FROM quiz_propuestas q WHERE q.id=?8 AND NOT EXISTS(SELECT 1 FROM crm_cliente_solicitudes v WHERE v.propuesta_id=q.id)").bind(...args,d.propuesta_id),
            db.prepare("INSERT INTO crm_cliente_solicitudes(propuesta_id,cliente_id,fecha_vinculo) SELECT ?1,?2,?3 FROM crm_clientes c JOIN quiz_propuestas q ON q.id=?1 WHERE c.id=?2 AND NOT EXISTS(SELECT 1 FROM crm_cliente_solicitudes v WHERE v.propuesta_id=q.id)").bind(d.propuesta_id,d.id,ahora)
          ];
          try{const res=await db.batch(stmts);return res[0].meta.changes&&res[1].meta.changes?json({ok:true,id:d.id},201):error("Solicitud no disponible o ya vinculada. Recarga el directorio.",409);}catch(e){return error("No se pudo crear el cliente; comprueba si ya se registró.",409);}
        }
        const res=await db.prepare("INSERT INTO crm_clientes(id,nombre,negocio,telefono,correo,notas,fecha_creacion,fecha_actualizacion) VALUES (?1,?2,?3,?4,?5,?6,?7,?7) ON CONFLICT(id) DO NOTHING").bind(...args).run();
        return res.meta.changes?json({ok:true,id:d.id},201):error("Cliente ya registrado. Recarga el directorio.",409);
      }
      const match=path.match(/^\/api\/admin\/clientes\/([0-9a-f-]{36})(?:\/(solicitudes|interacciones))?$/i);
      if(!match||!ID_UUID.test(match[1]))return error("Ruta de clientes no encontrada",404);
      const id=match[1],accion=match[2];
      const c=await db.prepare("SELECT * FROM crm_clientes WHERE id=?1").bind(id).first();
      if(!c)return error("Cliente no encontrado",404);
      if(accion==="interacciones"){
        const tabla=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='crm_interacciones'").first();
        if(!tabla)return error("Aplica la migración 0034 para habilitar la bitácora.",503);
        if(request.method==="GET"){
          const p=paginacionCRM(url),canal=url.searchParams.get("canal")||"",resultado=url.searchParams.get("resultado")||"",archivo=url.searchParams.get("archivo")||"0";
          if(!p||(canal&&!CRM_CANALES.has(canal))||(resultado&&!CRM_RESULTADOS.has(resultado))||!["0","1"].includes(archivo))return error("Filtro inválido",400);
          const filas=await db.prepare("SELECT i.*,EXISTS(SELECT 1 FROM crm_interacciones j WHERE j.corrige_id=i.id) AS corregida,EXISTS(SELECT 1 FROM crm_cliente_solicitudes v WHERE v.propuesta_id=i.propuesta_id AND v.cliente_id=i.cliente_id) AS vinculada FROM crm_interacciones i WHERE i.cliente_id=?1 AND (?2='' OR i.canal=?2) AND (?3='' OR i.resultado=?3) AND (?4='1' OR NOT EXISTS(SELECT 1 FROM crm_interacciones j WHERE j.corrige_id=i.id)) AND (?5='' OR instr(lower(i.asunto),lower(?5))>0 OR instr(lower(i.detalle),lower(?5))>0 OR instr(lower(i.folio),lower(?5))>0) ORDER BY i.fecha DESC,i.fecha_registro DESC,i.id LIMIT 51 OFFSET ?6").bind(id,canal,resultado,archivo,p.buscar,p.offset).all();
          return json({items:filas.results.slice(0,50),pagina:p.pagina,hay_mas:filas.results.length>50});
        }
        if(request.method==="POST"){
          const d=await leerJson(request,12000);if(!interaccionCRMValida(d))return error("Revisa fecha, canal, resultado, asunto y detalle.",400);
          const folio=d.folio.trim().toUpperCase(),ahora=new Date().toISOString(),args=[d.id,id,d.fecha,d.canal,d.direccion,d.resultado,d.asunto.trim(),d.detalle.trim(),folio,d.corrige_id,d.motivo_correccion.trim(),ahora];
          // El servidor resuelve el folio solo entre solicitudes del cliente actual.
          // Una corrección puede conservar un folio histórico desvinculado, pero no adquiere acceso a esa solicitud.
          const res=await db.prepare("INSERT INTO crm_interacciones(id,cliente_id,fecha,canal,direccion,resultado,asunto,detalle,propuesta_id,folio,corrige_id,motivo_correccion,fecha_registro) SELECT ?1,c.id,?3,?4,?5,?6,?7,?8,q.id,?9,?10,?11,?12 FROM crm_clientes c LEFT JOIN crm_cliente_solicitudes v ON v.cliente_id=c.id AND v.propuesta_id=(SELECT id FROM quiz_propuestas WHERE folio=?9) LEFT JOIN quiz_propuestas q ON q.id=v.propuesta_id LEFT JOIN crm_interacciones anterior ON anterior.id=?10 AND anterior.cliente_id=c.id WHERE c.id=?2 AND c.estado='activo' AND (?9='' OR q.id IS NOT NULL OR anterior.folio=?9) AND (?10 IS NULL OR (anterior.id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM crm_interacciones j WHERE j.corrige_id=anterior.id))) ON CONFLICT DO NOTHING").bind(...args).run();
          if(res.meta.changes)return json({ok:true,id:d.id},201);
          const previo=await db.prepare("SELECT id,fecha,canal,direccion,resultado,asunto,detalle,folio,corrige_id,motivo_correccion FROM crm_interacciones WHERE id=?1 AND cliente_id=?2").bind(d.id,id).first();
          if(previo&&["fecha","canal","direccion","resultado","corrige_id"].every(k=>previo[k]===d[k])&&previo.asunto===d.asunto.trim()&&previo.detalle===d.detalle.trim()&&previo.folio===folio&&previo.motivo_correccion===d.motivo_correccion.trim())return json({ok:true,id:d.id,repetido:true});
          return error("No se pudo registrar: ficha archivada, folio no vinculado o interacción ya corregida. Recarga la ficha.",409);
        }
        return error("Método no permitido",405);
      }
      if(!accion&&request.method==="GET"){
        const p=paginacionCRM(url);if(!p)return error("Paginación inválida",400);
        const filas=await db.prepare("SELECT q.id,q.folio,q.fecha,q.nombre,q.proyecto,q.telefono,q.estado,q.servicio_id,e.paquete,e.total_inicial,e.total_mensual,e.fecha_aceptacion,p.id AS proyecto_id,p.estado AS proyecto_estado,d.url_final,d.fecha_entrega,s.estado AS suscripcion_estado,COALESCE((SELECT SUM(importe) FROM pagos_propuesta a WHERE a.propuesta_id=q.id),0) AS pagado_inicial,COALESCE((SELECT SUM(importe) FROM pagos_mensualidad a WHERE a.propuesta_id=q.id),0) AS pagado_mensual FROM crm_cliente_solicitudes v JOIN quiz_propuestas q ON q.id=v.propuesta_id LEFT JOIN propuestas_economicas e ON e.propuesta_id=q.id LEFT JOIN proyectos_cliente p ON p.propuesta_id=q.id LEFT JOIN proyecto_entregas d ON d.proyecto_id=p.id LEFT JOIN suscripciones_cliente s ON s.propuesta_id=q.id WHERE v.cliente_id=?1 ORDER BY q.fecha DESC,q.id LIMIT 51 OFFSET ?2").bind(id,p.offset).all();
        const totales=await db.prepare("SELECT COUNT(*) AS solicitudes,COALESCE(SUM(CASE WHEN e.fecha_aceptacion IS NOT NULL THEN 1 ELSE 0 END),0) AS aceptadas,COALESCE(SUM(CASE WHEN e.fecha_aceptacion IS NOT NULL THEN e.total_inicial ELSE 0 END),0) AS contratado_inicial,COALESCE(SUM((SELECT COALESCE(SUM(a.importe),0) FROM pagos_propuesta a WHERE a.propuesta_id=v.propuesta_id)),0) AS pagado_inicial,COALESCE(SUM((SELECT COALESCE(SUM(a.importe),0) FROM pagos_mensualidad a WHERE a.propuesta_id=v.propuesta_id)),0) AS pagado_mensual,COALESCE(SUM(CASE WHEN s.estado='activo' THEN s.total_mensual ELSE 0 END),0) AS mensualidad_activa,COALESCE(SUM(CASE WHEN e.fecha_aceptacion IS NOT NULL AND e.mensualidad>0 AND s.propuesta_id IS NULL THEN 1 ELSE 0 END),0) AS servicios_sin_iniciar FROM crm_cliente_solicitudes v LEFT JOIN propuestas_economicas e ON e.propuesta_id=v.propuesta_id LEFT JOIN suscripciones_cliente s ON s.propuesta_id=v.propuesta_id WHERE v.cliente_id=?1").bind(id).first();
        return json({cliente:c,totales,items:filas.results.slice(0,50),pagina:p.pagina,hay_mas:filas.results.length>50});
      }
      if(!accion&&request.method==="PUT"){
        const d=await leerJson(request,12000);if(!clienteCRMValido(d)||d.version<1)return error("Datos de cliente inválidos",400);
        const res=await db.prepare("UPDATE crm_clientes SET nombre=?2,negocio=?3,telefono=?4,correo=?5,notas=?6,estado=?7,fecha_actualizacion=?8,version=version+1 WHERE id=?1 AND version=?9").bind(id,d.nombre.trim(),d.negocio.trim(),d.telefono,d.correo.trim(),d.notas.trim(),d.estado,new Date().toISOString(),d.version).run();
        return res.meta.changes?json({ok:true}):error("La ficha cambió. Recarga antes de guardar.",409);
      }
      if(accion==="solicitudes"&&request.method==="POST"){
        const d=await leerJson(request,300);if(!ID_UUID.test(d?.propuesta_id||""))return error("Solicitud inválida",400);
        const res=await db.prepare("INSERT INTO crm_cliente_solicitudes(propuesta_id,cliente_id,fecha_vinculo) SELECT q.id,c.id,?3 FROM quiz_propuestas q JOIN crm_clientes c ON c.id=?2 AND c.estado='activo' WHERE q.id=?1 ON CONFLICT(propuesta_id) DO NOTHING").bind(d.propuesta_id,id,new Date().toISOString()).run();
        return res.meta.changes?json({ok:true},201):error("Solicitud ya vinculada, no encontrada o cliente archivado.",409);
      }
      if(accion==="solicitudes"&&request.method==="DELETE"){
        const d=await leerJson(request,300);if(!ID_UUID.test(d?.propuesta_id||""))return error("Solicitud inválida",400);
        if(c.estado!=="activo")return error("Ficha archivada; reactívala antes de desvincular.",409);
        const res=await db.prepare("DELETE FROM crm_cliente_solicitudes WHERE cliente_id=?1 AND propuesta_id=?2 AND EXISTS(SELECT 1 FROM crm_clientes c WHERE c.id=?1 AND c.estado='activo')").bind(id,d.propuesta_id).run();
        return res.meta.changes?json({ok:true}):error("Vínculo no encontrado.",404);
      }
      return error("Método no permitido",405);
    }

    if(path==="/api/admin/tarifas-modulares"&&request.method==="GET")return json(await leerTarifasModulares(env.QUIZ_DB));
    if(path==="/api/admin/tarifas-modulares"&&request.method==="PUT"){
      const d=await leerJson(request,40000);
      if(!d||!Number.isSafeInteger(d.version)||d.version<0||!["guardar","publicar","retirar"].includes(d.accion)||!preciosModulares.validar(catalogoComercial,d.config,d.accion==="publicar"))return error("Revisa las tarifas, mínimos y versión.",400);
      const t=await leerTarifasModulares(env.QUIZ_DB);
      if(!t.disponible)return error("Aplica la migración 0031 de tarifas modulares.",503);
      if(t.version!==d.version)return error("Las tarifas cambiaron. Recarga antes de guardar.",409);
      const nueva=d.version+1,publicacion=d.accion==="publicar"?{version:nueva,config:d.config}:d.accion==="retirar"?null:t.publicacion;
      const res=await env.QUIZ_DB.prepare("UPDATE tarifas_modulares SET version=?1,borrador_json=?2,publicada_version=?3,publicada_json=?4,fecha_actualizacion=?5 WHERE id=1 AND version=?6").bind(nueva,JSON.stringify(d.config),publicacion?.version||0,JSON.stringify(publicacion?.config||preciosModulares.vacia()),new Date().toISOString(),d.version).run();
      return res.meta.changes?json({ok:true}):error("Las tarifas cambiaron. Recarga antes de guardar.",409);
    }

    if(path==="/api/admin/salir" && request.method==="POST") return json({ok:true},200,{"set-cookie":"lp3d_session=; Path=/api/admin; Max-Age=0; HttpOnly; Secure; SameSite=Strict"});
    // Consulta administrativa de materiales recibidos sin exponer R2 públicamente.
    if(path==="/api/admin/alertas"&&request.method==="GET")return json(await alertasComerciales(env));
    if(path==="/api/admin/alertas/resumen"&&request.method==="POST"){
      if(!sameOrigin(request))return error("Origen no autorizado",403);
      const d=await leerJson(request,128);
      if(d?.confirmar!==true)return error("Confirma el envío del resumen administrativo",400);
      if(!env.RESEND_API_KEY||!env.NOTIFY_EMAIL||!env.EMAIL_FROM)return error("El correo administrativo no está configurado",503);
      const alertas=await alertasComerciales(env);
      if(!alertas.items.length)return error("No hay alertas para enviar",409);
      const body={from:env.EMAIL_FROM,to:[env.NOTIFY_EMAIL],subject:"Pendientes comerciales · "+alertas.hoy,text:resumenAlertas(alertas)};
      // Una solicitud por fecha; no se envía automáticamente a clientes.
      const res=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"alertas-comerciales-"+alertas.hoy},body:JSON.stringify(body)});
      if(!res.ok)return error("El proveedor de correo no confirmó el envío. Si ya solicitaste un resumen hoy, consulta el panel.",502);
      return json({ok:true,hoy:alertas.hoy,total:alertas.items.length});
    }
    const fotosAdmin=path.match(/^\/api\/admin\/proyectos\/([0-9a-f-]{36})\/avances(?:\/([0-9a-f-]{36}))?$/i);
    if(fotosAdmin){
      const db=env.QUIZ_DB,id=fotosAdmin[1],foto=fotosAdmin[2];
      if(!await tablaAvances(db))return error("Fotografías pendientes de habilitar (migración 0009)",503);
      const p=await db.prepare("SELECT p.id,q.ficha_json FROM proyectos_cliente p JOIN quiz_propuestas q ON q.id=p.propuesta_id WHERE p.id=?1").bind(id).first();
      if(!p)return error("Proyecto no encontrado",404);
      if(request.method==="GET")return foto?imagenAvance(env,id,foto):json({fotos:await fotosAvances(db,id)});
      if(!env.COTIZACIONES_R2)return error("Almacenamiento no configurado",503);
      if(request.method==="POST"&&!foto){
        const s=await leerSeguimiento(db,p);
        if(!s||!s.data.version||s.estado==="cancelado")return error("Publica primero un avance en un proyecto activo",409);
        if(Number(request.headers.get("content-length")||0)>IMG_MAX+150000)return error("Imagen demasiado grande",413);
        if(!request.headers.get("content-type")?.toLowerCase().startsWith("multipart/form-data"))return error("Formato inválido",415);
        let form;try{form=await request.formData();}catch{return error("Formulario inválido",400);}
        const archivo=form.get("imagen"),descripcion=form.get("descripcion"),v=Number(form.get("version"));
        if(!Number.isSafeInteger(v)||v<1||v>s.data.version||typeof descripcion!=="string"||descripcion.length>500||!(archivo instanceof File)||!Object.hasOwn(IMG_MIME,archivo.type)||archivo.size===0||archivo.size>IMG_MAX)return error("Revisa la imagen, descripción y avance",400);
        const bytes=new Uint8Array(await archivo.arrayBuffer());
        if(!imagenReal(bytes,archivo.type))return error("Imagen inválida",400);
        const nuevo=crypto.randomUUID(),clave="avances/"+id+"/"+nuevo;
        await env.COTIZACIONES_R2.put(clave,bytes,{httpMetadata:{contentType:archivo.type}});
        let resultado;
        try{
          resultado=await db.prepare("INSERT INTO proyecto_avances_fotos(id,proyecto_id,version_avance,descripcion,tipo_mime,fecha_subida) SELECT ?1,id,?2,?3,?4,?5 FROM proyectos_cliente WHERE id=?6 AND estado<>'cancelado' AND seguimiento_json=?7 AND (SELECT COUNT(*) FROM proyecto_avances_fotos WHERE proyecto_id=?6)<60 AND (SELECT COUNT(*) FROM proyecto_avances_fotos WHERE proyecto_id=?6 AND version_avance=?2)<6").bind(nuevo,v,descripcion.trim(),archivo.type,new Date().toISOString(),id,s.raw).run();
        }catch(e){await env.COTIZACIONES_R2.delete(clave).catch(()=>{});throw e;}
        if(!resultado.meta.changes){await env.COTIZACIONES_R2.delete(clave);return error("Proyecto modificado o límite de imágenes alcanzado. Actualiza.",409);}
        return json({ok:true,id:nuevo},201);
      }
      if(request.method==="DELETE"&&foto){
        const d=await leerJson(request,200);
        if(d?.confirmacion!=="RETIRAR")return error("Confirma retirar la imagen",400);
        const r=await db.prepare("DELETE FROM proyecto_avances_fotos WHERE proyecto_id=?1 AND id=?2").bind(id,foto).run();
        if(!r.meta.changes)return error("Imagen no encontrada",404);
        try{await env.COTIZACIONES_R2.delete("avances/"+id+"/"+foto);}catch{console.error("Limpieza de avance pendiente",id,foto);return json({ok:true,limpieza_pendiente:true});}
        return json({ok:true});
      }
      return error("Método no permitido",405);
    }
    const editarAvanceAdmin=path.match(/^\/api\/admin\/proyectos\/([0-9a-f-]{36})\/seguimiento\/avances\/([1-9][0-9]{0,5})$/i);
    if(editarAvanceAdmin&&request.method==="PATCH"){
      const db=env.QUIZ_DB,id=editarAvanceAdmin[1],avance=Number(editarAvanceAdmin[2]);
      const p=await db.prepare("SELECT p.id,q.ficha_json FROM proyectos_cliente p JOIN quiz_propuestas q ON q.id=p.propuesta_id WHERE p.id=?1").bind(id).first();
      if(!p)return error("Proyecto no encontrado",404);
      const s=await leerSeguimiento(db,p);
      if(!s)return error("Seguimiento pendiente de habilitar (0008)",503);
      if(s.estado==="cancelado")return error("Proyecto cancelado",409);
      const d=await leerJson(request,10000);
      if(!d||typeof d.mensaje!=="string"||d.mensaje.length>2000||typeof d.fecha_original!=="string"||d.fecha_original.length>40||!Number.isSafeInteger(d.revision_mensaje)||d.revision_mensaje<0||!Number.isSafeInteger(d.version))return error("Datos de corrección inválidos",400);
      if(d.version!==s.data.version)return error("El seguimiento cambió. Actualiza antes de editar.",409);
      const nuevo=corregirMensajeAvance(s.data,{...d,avance},new Date().toISOString());
      if(!nuevo)return error("El avance cambió o no existe. Actualiza el seguimiento.",409);
      if(nuevo===s.data)return json({seguimiento:nuevo,sin_cambios:true});
      const r=await db.prepare("UPDATE proyectos_cliente SET seguimiento_json=?1 WHERE id=?2 AND seguimiento_json=?3 AND estado<>'cancelado'").bind(JSON.stringify(nuevo),id,s.raw).run();
      return r.meta.changes?json({seguimiento:nuevo}):error("El proyecto cambió. Actualiza antes de editar.",409);
    }
    const seguimientoAdmin=path.match(/^\/api\/admin\/proyectos\/([0-9a-f-]{36})\/seguimiento$/i);
    if(seguimientoAdmin){
      const db=env.QUIZ_DB,id=seguimientoAdmin[1];
      const p=await db.prepare("SELECT p.id,q.ficha_json FROM proyectos_cliente p JOIN quiz_propuestas q ON q.id=p.propuesta_id WHERE p.id=?1").bind(id).first();
      if(!p)return error("Proyecto no encontrado",404);
      const s=await leerSeguimiento(db,p);
      if(!s)return error("Seguimiento pendiente de habilitar: la base D1 conectada no contiene la columna seguimiento_json o no devolvió el proyecto. Verifica la migración 0008 en lapazimpresion3d-quiz.",503);
      if(request.method==="GET")return json({seguimiento:s.data});
      if(request.method==="PATCH"){
        if(s.estado==="cancelado")return error("Proyecto cancelado",409);
        const d=await leerJson(request,8000);
        if(!recepcionValida(d))return error("Revisa el origen y las observaciones",400);
        if(!s.data.recepcion)return error("La recopilación todavía no está confirmada",409);
        if(d.version!==s.data.version||d.revision_edicion!==(s.data.recepcion.revision_edicion||0))return error("El registro cambió. Vuelve a abrir el seguimiento.",409);
        const nuevo=corregirRecepcion(s.data,d,new Date().toISOString());
        const r=await db.prepare("UPDATE proyectos_cliente SET seguimiento_json=?1 WHERE id=?2 AND seguimiento_json=?3 AND estado<>'cancelado'").bind(JSON.stringify(nuevo),id,s.raw).run();
        return r.meta.changes?json({seguimiento:nuevo}):error("El proyecto cambió. Vuelve a cargarlo.",409);
      }
      if(request.method==="PUT"){
        if(s.estado==="cancelado")return error("Proyecto cancelado",409);
        const d=await leerJson(request,8000);
        if(!seguimientoValido(d))return error("Datos de seguimiento inválidos",400);
        if(d.version!==s.data.version)return error("El seguimiento cambió. Vuelve a cargarlo.",409);
        if(s.data.version!==0&&(d.modalidad!==s.data.modalidad||formatoSeguimiento(d)!==formatoSeguimiento(s.data)))return error("La modalidad y el formato ya fueron publicados",409);
        if(d.recepcion!==undefined&&!recepcionValida(d.recepcion))return error("Confirma el origen y las observaciones de los materiales",400);
        if(d.recepcion&&(s.estado==="finalizado"||s.data.recepcion))return error("La recopilación ya está confirmada o el proyecto está cerrado",409);
        if(s.data.recepcion&&!d.completadas.includes(0))return error("La recopilación confirmada no se puede desmarcar desde este formulario",409);
        const mensaje=d.mensaje.trim();
        let nuevo={...s.data,modalidad:d.modalidad,formato:formatoSeguimiento(d),actual:d.actual,completadas:[...d.completadas].sort((a,b)=>a-b),fecha_estimada:d.fecha_estimada,historial:s.data.historial,version:d.version+1};
        if(d.recepcion)nuevo=aplicarRecepcion(nuevo,d.recepcion,new Date().toISOString());
        if(nuevo.historial.length>=200)return error("Límite de 200 actualizaciones alcanzado",409);
        nuevo.historial=[{fecha:new Date().toISOString(),mensaje,actual:nuevo.actual,completadas:nuevo.completadas,fecha_estimada:nuevo.fecha_estimada,...(d.recepcion?{recepcion:nuevo.recepcion}:{})},...nuevo.historial];
        const r=await db.prepare("UPDATE proyectos_cliente SET seguimiento_json=?1 WHERE id=?2 AND seguimiento_json=?3 AND estado<>'cancelado'").bind(JSON.stringify(nuevo),id,s.raw).run();
        return r.meta.changes?json({seguimiento:nuevo}):error("El proyecto cambió. Vuelve a cargarlo.",409);
      }
      return error("Método no permitido",405);
    }
    const entregaAdmin=path.match(/^\/api\/admin\/proyectos\/([0-9a-f-]{36})\/entrega(?:\/(decision|finalizar|cambios))?$/i);
    if(entregaAdmin){
      const id=entregaAdmin[1],accion=entregaAdmin[2],db=env.QUIZ_DB,hoy=hoyMensualidad(),ahora=new Date().toISOString();
      if(request.method!=="GET"&&!sameOrigin(request))return error("Origen no autorizado",403);
      const p=await db.prepare("SELECT id,estado,propuesta_id FROM proyectos_cliente WHERE id=?1").bind(id).first();
      if(!p)return error("Proyecto no encontrado",404);
      const q=await db.prepare("SELECT * FROM proyecto_entregas WHERE proyecto_id=?1").bind(id).first();
      if(!accion&&request.method==="GET"){
        const cambios=await db.prepare("SELECT id,descripcion,fecha_registro FROM proyecto_cambios WHERE proyecto_id=?1 ORDER BY fecha_registro DESC LIMIT 100").bind(id).all();
        return json({entrega:q,cambios:cambios.results,hoy,...await historialRevisiones(db,id)});
      }
      if(p.estado==="cancelado")return error("Proyecto cancelado",409);
      if(!accion&&request.method==="PUT"){
        const d=await leerJson(request,16000);
        if(!revisionEntregaValida(d))return error("Revisa modalidad, revisión, descripción y URL HTTPS sin parámetros ni credenciales.",400);
        if(p.estado==="finalizado")return error("Proyecto finalizado",409);
        if(d.version>0){
          if(!q||q.version!==d.version)return error("La revisión cambió. Actualiza.",409);
          const hist=await historialRevisiones(db,id);
          if(!hist.historial_disponible)return error("Aplica la migración 0010 antes de sustituir una revisión, para conservar su historial.",503);
          if(hist.revisiones.length>=200)return error("Límite de 200 revisiones anteriores alcanzado.",409);
        }
        const args=[id,d.modalidad,d.revision.trim(),d.vista_previa,d.notas_revision.trim(),ahora];
        const res=d.version===0
          ?await db.prepare("INSERT INTO proyecto_entregas(proyecto_id,modalidad,revision,vista_previa,notas_revision,fecha_actualizacion) SELECT ?1,?2,?3,?4,?5,?6 FROM proyectos_cliente WHERE id=?1 AND estado NOT IN ('finalizado','cancelado') ON CONFLICT(proyecto_id) DO NOTHING").bind(...args).run()
          :await db.prepare("UPDATE proyecto_entregas SET modalidad=?2,revision=?3,vista_previa=?4,notas_revision=?5,fecha_actualizacion=?6,version=version+1,decision='pendiente',comentario='',fecha_decision=NULL,origen_decision=NULL WHERE proyecto_id=?1 AND version=?7 AND fecha_entrega IS NULL AND EXISTS(SELECT 1 FROM proyectos_cliente WHERE id=?1 AND estado NOT IN ('finalizado','cancelado'))").bind(...args,d.version).run();
        return res.meta.changes?json({ok:true}):error("La revisión cambió o el proyecto fue entregado.",409);
      }
      if(!q)return error("Guarda primero una revisión",409);
      if(accion==="decision"&&request.method==="POST"){
        const d=await leerJson(request,8000);
        if(!decisionEntregaValida(d)||d.confirmada!==true)return error("Confirma la decisión externa del cliente.",400);
        const res=await db.prepare("UPDATE proyecto_entregas SET decision=?1,comentario=?2,fecha_decision=?3,origen_decision='administrador',fecha_actualizacion=?4 WHERE proyecto_id=?5 AND version=?6 AND decision='pendiente' AND fecha_entrega IS NULL AND EXISTS(SELECT 1 FROM proyectos_cliente WHERE id=?5 AND estado NOT IN ('finalizado','cancelado'))").bind(d.decision,d.comentario.trim(),hoy,ahora,id,d.version).run();
        return res.meta.changes?json({ok:true}):error("La revisión cambió o ya fue respondida.",409);
      }
      if(accion==="finalizar"&&request.method==="POST"){
        const d=await leerJson(request,3000);
        if(!entregaFinalValida(d,q,hoy))return error("Se requiere revisión aprobada, fechas válidas y dirección definitiva si corresponde.",400);
        const garantia=q.modalidad==="fisica"?null:garantiaEntrega(d.fecha_entrega);
        const res=await db.prepare("UPDATE proyecto_entregas SET tipo_dominio=?1,url_final=?2,fecha_entrega=?3,fecha_publicacion=?4,garantia_hasta=?5,fecha_actualizacion=?6 WHERE proyecto_id=?7 AND version=?8 AND decision='aprobado' AND fecha_entrega IS NULL AND EXISTS(SELECT 1 FROM proyectos_cliente WHERE id=?7 AND estado NOT IN ('finalizado','cancelado'))").bind(d.tipo_dominio,d.url_final,d.fecha_entrega,d.fecha_publicacion||null,garantia,ahora,id,d.version).run();
        return res.meta.changes?json({ok:true}):error("La revisión cambió o ya fue entregada.",409);
      }
      if(accion==="cambios"&&request.method==="POST"){
        const d=await leerJson(request,16000);
        if(!q.fecha_entrega||!textoEntrega(d?.descripcion,3,2000)||!ID_UUID.test(d?.id||""))return error("Registra una entrega y describe la modificación.",400);
        const res=await db.prepare("INSERT INTO proyecto_cambios(id,proyecto_id,descripcion,fecha_registro) SELECT ?1,?2,?3,?4 FROM proyectos_cliente WHERE id=?2 AND estado<>'cancelado' ON CONFLICT(id) DO NOTHING").bind(d.id,id,d.descripcion.trim(),ahora).run();
        if(res.meta.changes)return json({ok:true},201);
        const previo=await db.prepare("SELECT proyecto_id,descripcion FROM proyecto_cambios WHERE id=?1").bind(d.id).first();
        return previo?.proyecto_id===id&&previo.descripcion===d.descripcion.trim()?json({ok:true,repetido:true}):error("No se pudo registrar el cambio.",409);
      }
      return error("Método no permitido",405);
    }
    const materialesAdmin=path.match(/^\/api\/admin\/proyectos\/([0-9a-f-]{36})\/materiales$/i);
    if(materialesAdmin && request.method==="GET"){
      const p=await env.QUIZ_DB.prepare("SELECT p.id,p.instrucciones,p.estado,p.propuesta_id,q.folio,q.ficha_json FROM proyectos_cliente p JOIN quiz_propuestas q ON q.id=p.propuesta_id WHERE p.id=?1").bind(materialesAdmin[1]).first();
      if(!p)return error("Proyecto no encontrado",404);
      const sec=await env.QUIZ_DB.prepare("SELECT clave,contenido,estado,fecha_actualizacion FROM proyecto_secciones WHERE proyecto_id=?1").bind(p.id).all();
      const archivos=await env.QUIZ_DB.prepare("SELECT id,nombre_original,tipo_mime,tamano_bytes,fecha_subida,estado FROM proyecto_archivos WHERE proyecto_id=?1 ORDER BY fecha_subida DESC").bind(p.id).all();
      const referencias=[];for(const [i,a] of (JSON.parse(p.ficha_json).imagenes||[]).slice(0,3).entries()){if(a.clave?.startsWith("solicitudes/"+p.propuesta_id+"/")){const id=await idReferenciaProyecto(p.id,i);referencias.push({indice:i,nombre:a.nombre,importada:archivos.results.some(x=>x.id===id)});}}
      return json({folio:p.folio,propuesta_id:p.propuesta_id,referencias,...datosIndicaciones(p.instrucciones),secciones:sec.results,archivos:archivos.results});
    }
    const adjuntarAdmin=path.match(/^\/api\/admin\/proyectos\/([0-9a-f-]{36})\/materiales\/adjuntar$/i);
    if(adjuntarAdmin&&request.method==="POST"){
      const db=env.QUIZ_DB,p=await db.prepare("SELECT p.id,p.estado,p.propuesta_id,q.ficha_json FROM proyectos_cliente p JOIN quiz_propuestas q ON q.id=p.propuesta_id WHERE p.id=?1").bind(adjuntarAdmin[1]).first();
      if(!p)return error("Proyecto no encontrado",404);
      if(["finalizado","cancelado"].includes(p.estado))return error("Proyecto cerrado",409);
      if(!env.COTIZACIONES_R2)return error("Almacenamiento no disponible",503);
      if(Number(request.headers.get("content-length")||0)>IMG_MAX+150000)return error("Imagen demasiado grande",413);
      if(!request.headers.get("content-type")?.toLowerCase().startsWith("multipart/form-data"))return error("Formato inválido",415);
      let form;try{form=await request.formData();}catch{return error("Formulario inválido",400);}
      const categoria=form.get("categoria");if(!["logotipo","fotografias","otros"].includes(categoria))return error("Categoría inválida",400);
      let id=crypto.randomUUID(),nombre,mime,bytes;
      const indice=form.get("referencia");
      if(indice!==null){
        if(!["0","1","2"].includes(indice)||form.has("imagen"))return error("Referencia inválida",400);
        const a=JSON.parse(p.ficha_json).imagenes?.[Number(indice)];
        if(!a||!a.clave?.startsWith("solicitudes/"+p.propuesta_id+"/")||!Object.hasOwn(IMG_MIME,a.tipo))return error("Referencia no encontrada",404);
        id=await idReferenciaProyecto(p.id,Number(indice));
        if(await db.prepare("SELECT id FROM proyecto_archivos WHERE id=?1 AND proyecto_id=?2").bind(id,p.id).first())return json({ok:true,repetida:true});
        const obj=await env.COTIZACIONES_R2.get(a.clave);if(!obj)return error("Archivo original no encontrado",404);if(obj.size>IMG_MAX)return error("Imagen demasiado grande",400);
        bytes=new Uint8Array(await obj.arrayBuffer());nombre=String(a.nombre||"Referencia").slice(0,120);mime=a.tipo;
      }else{
        const a=form.get("imagen");if(!(a instanceof File)||!Object.hasOwn(IMG_MIME,a.type)||a.size===0||a.size>IMG_MAX)return error("Selecciona JPG, PNG o WebP de hasta 4 MB",400);
        bytes=new Uint8Array(await a.arrayBuffer());nombre=a.name.slice(0,120);mime=a.type;
      }
      if(!bytes.length||bytes.length>IMG_MAX||!imagenReal(bytes,mime))return error("Imagen inválida",400);
      const clave="proyectos/"+p.id+"/"+crypto.randomUUID()+"."+IMG_MIME[mime],ahora=new Date().toISOString();
      await env.COTIZACIONES_R2.put(clave,bytes,{httpMetadata:{contentType:mime}});
      let r;try{r=await db.prepare("INSERT INTO proyecto_archivos(id,proyecto_id,categoria,nombre_original,clave_r2,tipo_mime,tamano_bytes,fecha_subida) SELECT ?1,id,?2,?3,?4,?5,?6,?7 FROM proyectos_cliente WHERE id=?8 AND estado NOT IN ('finalizado','cancelado') AND (SELECT COUNT(*) FROM proyecto_archivos WHERE proyecto_id=?8)<30 ON CONFLICT(id) DO NOTHING").bind(id,categoria,nombre,clave,mime,bytes.length,ahora,p.id).run();}catch(e){await env.COTIZACIONES_R2.delete(clave).catch(()=>{});throw e;}
      if(!r.meta.changes){await env.COTIZACIONES_R2.delete(clave).catch(()=>{});if(indice!==null&&await db.prepare("SELECT id FROM proyecto_archivos WHERE id=?1 AND proyecto_id=?2").bind(id,p.id).first())return json({ok:true,repetida:true});return error("Proyecto cerrado o límite de 30 imágenes alcanzado",409);}
      await db.prepare("UPDATE proyectos_cliente SET fecha_actualizacion=?1 WHERE id=?2").bind(ahora,p.id).run();
      return json({ok:true,archivo:{id,nombre_original:nombre,tipo_mime:mime,tamano_bytes:bytes.length,fecha_subida:ahora,estado:"recibido"}},201);
    }
    // Revisión de entregas: sesión administrativa, origen y ámbito del proyecto.
    const revisionTexto=path.match(/^\/api\/admin\/proyectos\/([0-9a-f-]{36})\/materiales\/secciones\/(datos_negocio|servicios_productos|horarios_contacto|indicaciones)$/i);
    const revisionArchivo=path.match(/^\/api\/admin\/proyectos\/([0-9a-f-]{36})\/materiales\/archivos\/([0-9a-f-]{36})$/i);
    if((revisionTexto||revisionArchivo) && request.method==="PATCH"){
      if(!sameOrigin(request))return error("Origen no autorizado",403);
      const data=await leerJson(request,300);
      if(!revisionMaterialValida(data,!!revisionTexto))return error("Revisión inválida",400);
      const id=(revisionTexto||revisionArchivo)[1],clave=(revisionTexto||revisionArchivo)[2],ahora=new Date().toISOString();
      const result=revisionTexto
        ?await env.QUIZ_DB.prepare("UPDATE proyecto_secciones SET estado=?1,fecha_actualizacion=?2 WHERE proyecto_id=?3 AND clave=?4 AND fecha_actualizacion=?5 AND EXISTS (SELECT 1 FROM proyectos_cliente WHERE id=?3 AND estado NOT IN ('finalizado','cancelado'))").bind(data.estado,ahora,id,clave,data.version).run()
        :await env.QUIZ_DB.prepare("UPDATE proyecto_archivos SET estado=?1 WHERE proyecto_id=?2 AND id=?3 AND EXISTS (SELECT 1 FROM proyectos_cliente WHERE id=?2 AND estado NOT IN ('finalizado','cancelado'))").bind(data.estado,id,clave).run();
      if(!result.meta.changes)return error("Material actualizado, no encontrado o proyecto cerrado. Vuelve a cargar los materiales.",409);
      await env.QUIZ_DB.prepare("UPDATE proyectos_cliente SET fecha_actualizacion=?1 WHERE id=?2").bind(ahora,id).run();
      return json({ok:true,estado:data.estado,fecha_actualizacion:ahora});
    }
    if(materialesAdmin && request.method==="PATCH"){
      if(!sameOrigin(request))return error("Origen no autorizado",403);
      const data=await leerJson(request,65000);
      if(!indicacionesValidas(data?.indicaciones))return error("Usa hasta 10 indicaciones, 2,000 caracteres por mensaje y 10,000 en total. Actualiza el panel si usas una versión anterior.",400);
      const items=data.indicaciones.map(x=>({color:x.color,texto:x.texto.trim()}));
      const valor=items.length?PREFIJO_INDICACIONES+JSON.stringify(items):"";
      const result=await env.QUIZ_DB.prepare("UPDATE proyectos_cliente SET instrucciones=?1,fecha_actualizacion=?2 WHERE id=?3 AND estado NOT IN ('finalizado','cancelado')").bind(valor,new Date().toISOString(),materialesAdmin[1]).run();
      return result.meta.changes?json({ok:true,...datosIndicaciones(valor)}):error("Proyecto no encontrado o cerrado",409);
    }
    const imagenAdmin=path.match(/^\/api\/admin\/proyectos\/([0-9a-f-]{36})\/archivos\/([0-9a-f-]{36})$/i);
    if(imagenAdmin && request.method==="GET"){
      if(!env.COTIZACIONES_R2)return error("Almacenamiento no configurado",503);
      const a=await env.QUIZ_DB.prepare("SELECT clave_r2,tipo_mime FROM proyecto_archivos WHERE proyecto_id=?1 AND id=?2").bind(imagenAdmin[1],imagenAdmin[2]).first();
      if(!a)return error("Imagen no encontrada",404);
      const objeto=await env.COTIZACIONES_R2.get(a.clave_r2);
      if(!objeto)return error("Imagen no encontrada",404);
      return new Response(objeto.body,{headers:{"Content-Type":a.tipo_mime,"Content-Disposition":`inline; filename="referencia.${IMG_MIME[a.tipo_mime]||"jpg"}"`,"Cache-Control":"private,no-store","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; sandbox"}});
    }
    // Emitir o revocar un acceso individual; un token existente no puede recuperarse de D1.
    const accesoProyecto=path.match(/^\/api\/admin\/proyectos\/([0-9a-f-]{36})\/acceso$/i);
    if(accesoProyecto && request.method==="POST") {
      if(!sameOrigin(request))return error("Origen no autorizado",403);
      const p=await env.QUIZ_DB.prepare("SELECT id,estado,acceso_revocado,acceso_token_hash,acceso_expira FROM proyectos_cliente WHERE id=?1").bind(accesoProyecto[1]).first();
      if(!p)return error("Proyecto no encontrado",404);
      if(["cancelado","finalizado"].includes(p.estado))return error("El proyecto no admite nuevos accesos",409);
      const data=await leerJson(request,256);
      if(!data)return error("Solicitud inválida",400);
      if(p.acceso_token_hash&&!p.acceso_revocado&&data.confirmacion!=="REGENERAR")return error("Confirma expresamente la sustitución del enlace existente",409);
      const token=tokenCliente(),hash=await hashTokenCliente(token),expira=new Date(Date.now()+90*86400000).toISOString();
      const resultado=await env.QUIZ_DB.prepare("UPDATE proyectos_cliente SET acceso_token_hash=?1,acceso_expira=?2,acceso_revocado=0,fecha_actualizacion=?3 WHERE id=?4 AND estado NOT IN ('finalizado','cancelado') AND acceso_token_hash IS ?5 AND acceso_revocado IS ?6")
        .bind(hash,expira,new Date().toISOString(),p.id,p.acceso_token_hash,p.acceso_revocado).run();
      if(!resultado.meta.changes)return error("El acceso cambió. Actualiza el panel.",409);
      // El token en el fragmento # no se envía al servidor durante la navegación.
      return json({ok:true,url:`${url.origin}/cliente/materiales/#acceso=${token}`,expira});
    }
    if(accesoProyecto && request.method==="PATCH") {
      if(!sameOrigin(request))return error("Origen no autorizado",403);
      const data=await leerJson(request,256);
      if(![30,60,90].includes(data?.dias))return error("Selecciona 30, 60 o 90 días",400);
      const p=await env.QUIZ_DB.prepare("SELECT estado,acceso_token_hash,acceso_revocado,acceso_expira FROM proyectos_cliente WHERE id=?1").bind(accesoProyecto[1]).first();
      if(!p)return error("Proyecto no encontrado",404);
      if(!p.acceso_token_hash||p.acceso_revocado||["cancelado","finalizado"].includes(p.estado))return error("No hay un acceso prorrogable",409);
      const ahora=Date.now(), anterior=Date.parse(p.acceso_expira);
      if(!Number.isFinite(anterior)||anterior<=ahora)return error("El enlace venció. Genera uno nuevo por seguridad.",409);
      const expira=new Date(anterior+data.dias*86400000).toISOString();
      const r=await env.QUIZ_DB.prepare("UPDATE proyectos_cliente SET acceso_expira=?1,fecha_actualizacion=?2 WHERE id=?3 AND acceso_token_hash=?4 AND acceso_revocado=0 AND acceso_expira=?5 AND estado NOT IN ('finalizado','cancelado')").bind(expira,new Date(ahora).toISOString(),accesoProyecto[1],p.acceso_token_hash,p.acceso_expira).run();
      return r.meta.changes?json({ok:true,expira}):error("El acceso cambió. Actualiza el panel.",409);
    }
    if(accesoProyecto && request.method==="DELETE") {
      if(!sameOrigin(request))return error("Origen no autorizado",403);
      const data=await leerJson(request,256);
      if(data?.confirmacion!=="REVOCAR")return error("Confirma expresamente la revocación",400);
      const r=await env.QUIZ_DB.prepare("UPDATE proyectos_cliente SET acceso_revocado=1,acceso_token_hash=NULL,fecha_actualizacion=?1 WHERE id=?2")
        .bind(new Date().toISOString(),accesoProyecto[1]).run();
      return r.meta.changes?json({ok:true}):error("Proyecto no encontrado",404);
    }
    // Proyectos aceptados: endpoints exclusivos del panel con sesión administrativa.
    // No se generan enlaces para clientes hasta habilitar el portal privado.
    if(path==="/api/admin/proyectos/tablero"&&request.method==="GET"){
      const db=env.QUIZ_DB,hoy=hoyMensualidad();
      const columnas=(await db.prepare("PRAGMA table_info(proyectos_cliente)").all()).results;
      const seguimientoDisponible=columnas.some(c=>c.name==="seguimiento_json");
      const tablas=(await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='proyecto_entregas'").all()).results;
      const revisionDisponible=tablas.length>0;
      const rows=await db.prepare("SELECT p.id,p.estado,p.fecha_actualizacion,q.folio,q.nombre,q.proyecto,"+(seguimientoDisponible?"p.seguimiento_json":"NULL")+" AS seguimiento_json,"+(revisionDisponible?"e.decision,e.fecha_entrega,e.version AS revision_version":"NULL AS decision,NULL AS fecha_entrega,NULL AS revision_version")+" FROM proyectos_cliente p JOIN quiz_propuestas q ON q.id=p.propuesta_id "+(revisionDisponible?"LEFT JOIN proyecto_entregas e ON e.proyecto_id=p.id ":"")+"WHERE p.estado NOT IN ('finalizado','cancelado') ORDER BY p.fecha_actualizacion DESC LIMIT 501").all();
      const items=rows.results.slice(0,500).map(({seguimiento_json,...p})=>{
        let s=null,seguimientoError=false;try{if(seguimiento_json)s=JSON.parse(seguimiento_json);if(s&&(!Object.hasOwn(ETAPAS_SEGUIMIENTO,s.modalidad)||!Array.isArray(s.completadas)))throw Error();}catch{s=null;seguimientoError=true;}
        const n=s?(formatoSeguimiento(s)==="simplificado"?4:ETAPAS_SEGUIMIENTO[s.modalidad]):null;
        const seguimiento=s?{modalidad:s.modalidad,formato:formatoSeguimiento(s),actual:Number.isInteger(s.actual)&&s.actual>=0&&s.actual<n?s.actual:null,completadas:s.completadas.filter(i=>Number.isInteger(i)&&i>=0&&i<n),fecha_estimada:fechaMensualidad(s.fecha_estimada)?s.fecha_estimada:"",version:s.version,materiales_confirmados:!!s.recepcion}:null;
        return {...p,seguimiento,seguimiento_error:seguimientoError};
      });
      return json({hoy,items,seguimiento_disponible:seguimientoDisponible,revision_disponible:revisionDisponible,limitado:rows.results.length>500});
    }
    if(path==="/api/admin/proyectos" && request.method==="GET") {
      const id=url.searchParams.get("id");
      if(id!==null&&!ID_UUID.test(id))return error("Identificador inválido",400);
      const rows=await env.QUIZ_DB.prepare(
        "SELECT p.id,p.propuesta_id,p.fecha_creacion,p.fecha_actualizacion,p.estado,p.acceso_expira,p.acceso_revocado,CASE WHEN p.acceso_token_hash IS NOT NULL THEN 1 ELSE 0 END AS tiene_acceso,q.folio,q.nombre,q.proyecto,q.telefono FROM proyectos_cliente p JOIN quiz_propuestas q ON q.id=p.propuesta_id WHERE (?1 IS NULL OR p.id=?1) ORDER BY p.fecha_actualizacion DESC LIMIT 100"
      ).bind(id).all();
      return json({items:rows.results});
    }
    const proyectoNuevo=path.match(/^\/api\/admin\/propuestas\/([0-9a-f-]{36})\/proyecto$/i);
    if(proyectoNuevo && request.method==="POST") {
      if(!sameOrigin(request)) return error("Origen no autorizado",403);
      const data=await leerJson(request,128);
      if(data?.aceptado!==true) return error("Confirma que el cliente aceptó la cotización",400);
      const propuesta=await env.QUIZ_DB.prepare("SELECT id,estado FROM quiz_propuestas WHERE id=?1").bind(proyectoNuevo[1]).first();
      if(!propuesta) return error("Solicitud no encontrada",404);
      if(!["cotizado","cerrado"].includes(propuesta.estado)) return error("Primero marca la solicitud como cotizada o cerrada",409);
      const id=crypto.randomUUID(),ahora=new Date().toISOString();
      const insert=await env.QUIZ_DB.prepare(
        "INSERT INTO proyectos_cliente (id,propuesta_id,fecha_creacion,fecha_actualizacion,estado) VALUES (?1,?2,?3,?3,'preparacion') ON CONFLICT(propuesta_id) DO NOTHING"
      ).bind(id,propuesta.id,ahora).run();
      const existente=await env.QUIZ_DB.prepare("SELECT id,propuesta_id,estado,fecha_creacion FROM proyectos_cliente WHERE propuesta_id=?1").bind(propuesta.id).first();
      if(!existente) return error("No se pudo registrar el proyecto",500);
      return json({ok:true,creado:insert.meta.changes===1,proyecto:existente},insert.meta.changes===1?201:200);
    }
    const proyectoEstado=path.match(/^\/api\/admin\/proyectos\/([0-9a-f-]{36})$/i);
    if(proyectoEstado && request.method==="PATCH") {
      if(!sameOrigin(request)) return error("Origen no autorizado",403);
      const data=await leerJson(request,160);
      const estados=["preparacion","recabando_materiales","en_desarrollo","en_revision","finalizado","cancelado"];
      if(!estados.includes(data?.estado)) return error("Estado inválido",400);
      const result=await env.QUIZ_DB.prepare("UPDATE proyectos_cliente SET estado=?1,fecha_actualizacion=?2 WHERE id=?3")
        .bind(data.estado,new Date().toISOString(),proyectoEstado[1]).run();
      return result.meta.changes?json({ok:true}):error("Proyecto no encontrado",404);
    }
    if(path==="/api/admin/propuestas/manual"&&request.method==="POST"){
      if(!sameOrigin(request))return error("Origen no autorizado",403);
      const largo=Number(request.headers.get("content-length")||0);
      if(largo>13*1024*1024)return error("Archivos demasiado grandes",413);
      if(!request.headers.get("content-type")?.toLowerCase().startsWith("multipart/form-data"))return error("Formato inválido",415);
      let form,d;try{form=await request.formData();const raw=form.get("solicitud");if(typeof raw!=="string"||raw.length>12000)return error("Datos inválidos",400);d=JSON.parse(raw);}catch{return error("Formulario inválido",400);}
      if(!solicitudManualValida(d))return error("Revisa los datos, importes y fecha de aceptación",400);
      const db=env.QUIZ_DB,id=d.id,fecha=new Date().toISOString(),prefijo=SERVICIO_MANUAL[d.servicio],folio=prefijo+"-"+id.replace(/-/g,"").slice(0,10).toUpperCase();
      const previo=await db.prepare("SELECT id,folio FROM quiz_propuestas WHERE id=?1").bind(id).first();
      if(previo)return error("Esta solicitud ya fue registrada. Busca el folio "+previo.folio+" antes de volver a intentar.",409);
      const descuentoManual=d.aceptada?calcularDescuentoPropuesta(d.economica):null;
      if(descuentoManual?.detalle){
        const columnas=await db.prepare("PRAGMA table_info(propuestas_economicas)").all();
        if(!columnas.results.some(c=>c.name==="descuento_json"))return error("Aplica la migración 0030 de descuentos antes de guardar.",503);
      }
      const fotos=form.getAll("imagenes");
      if(fotos.length>3||fotos.some(a=>!(a instanceof File)||!Object.hasOwn(IMG_MIME,a.type)||a.size===0||a.size>IMG_MAX))return error("Máximo 3 JPG, PNG o WebP de hasta 4 MB",400);
      if(fotos.length&&!env.COTIZACIONES_R2)return error("Almacenamiento no disponible",503);
      const imagenes=[];
      try{for(const a of fotos){const bytes=new Uint8Array(await a.arrayBuffer());if(!imagenReal(bytes,a.type))throw Error("Imagen inválida");const clave="solicitudes/"+id+"/"+crypto.randomUUID()+"."+IMG_MIME[a.type];await env.COTIZACIONES_R2.put(clave,bytes,{httpMetadata:{contentType:a.type}});imagenes.push({clave,nombre:a.name.slice(0,120),tipo:a.type,tamano:a.size});}}catch(e){await limpiarImagenes(env,imagenes);return error(e.message||"No se pudieron guardar las imágenes",400);}
      const fisica=Object.hasOwn(TIPOS_FISICOS,d.servicio),ficha={tipo_documento:fisica?"solicitud_servicio":"solicitud_web",version_esquema:"1.0",id_solicitud:id,origen:"registro_manual",canal_contacto:d.origen,fecha_generacion:fecha,servicio:d.servicio,titulo_servicio:fisica?TIPOS_FISICOS[d.servicio]:d.servicio==="combinado"?"Proyecto combinado":d.servicio==="otro"?"Otro servicio":"Servicio digital",detalles:d.detalles.trim(),campos:{},funciones:[],complementos:[],imagenes,privacidad_registrada:d.privacidad};
      const stmts=[db.prepare("INSERT INTO quiz_propuestas(id,folio,fecha,nombre,proyecto,telefono,comentario,servicio_id,ficha_json,estado,privacidad_aceptada) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11)").bind(id,folio,fecha,d.nombre.trim(),d.proyecto.trim(),d.telefono,d.detalles.trim(),prefijo,JSON.stringify(ficha),d.aceptada?"cotizado":"nueva",d.privacidad?1:0)];
      let proyectoId=null;
      if(d.aceptada){
        const e=d.economica,neto=descuentoManual.neto,t=totalesEconomicos(neto);proyectoId=crypto.randomUUID();
        const args=[id,e.paquete,e.alcance.trim(),neto.implementacion,neto.fabricacion,neto.extras,neto.mensualidad,t.total_inicial,t.total_mensual,fecha,d.fecha_aceptacion];
        const insercion=descuentoManual.detalle
          ?db.prepare("INSERT INTO propuestas_economicas(propuesta_id,paquete,alcance,implementacion,fabricacion,extras,mensualidad,total_inicial,total_mensual,fecha_actualizacion,fecha_aceptacion,descuento_json) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12)").bind(...args,JSON.stringify(descuentoManual.detalle))
          :db.prepare("INSERT INTO propuestas_economicas(propuesta_id,paquete,alcance,implementacion,fabricacion,extras,mensualidad,total_inicial,total_mensual,fecha_actualizacion,fecha_aceptacion) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11)").bind(...args);
        stmts.push(insercion,db.prepare("INSERT INTO proyectos_cliente(id,propuesta_id,fecha_creacion,fecha_actualizacion,estado) VALUES (?1,?2,?3,?3,'preparacion')").bind(proyectoId,id,fecha));
      }
      try{await db.batch(stmts);}catch(e){await limpiarImagenes(env,imagenes);throw e;}
      return json({ok:true,folio,id,proyecto_id:proyectoId},201);
    }
    if(path==="/api/admin/propuestas" && request.method==="GET") {
      const st=url.searchParams.get("estado");
      const estado=["nueva","en_revision","contactado","cotizado","cerrado"].includes(st)?st:null;
      const busqueda=(url.searchParams.get("buscar")||"").trim();
      if(busqueda.length>120) return error("Búsqueda inválida",400);
      const filtro=`%${busqueda.replace(/[\%_]/g,"\\$&")}%`;
      const results=await env.QUIZ_DB.prepare("SELECT id,folio,fecha,nombre,proyecto,telefono,comentario,servicio_id,ficha_json,estado FROM quiz_propuestas WHERE (?1 IS NULL OR estado=?1) AND (?2='' OR folio LIKE ?3 ESCAPE '\\' OR nombre LIKE ?3 ESCAPE '\\' OR telefono LIKE ?3 ESCAPE '\\' OR proyecto LIKE ?3 ESCAPE '\\') ORDER BY fecha DESC LIMIT 100")
       .bind(estado,busqueda,filtro).all();
      return json({items:results.results.map(x=>({...x,ficha:JSON.parse(x.ficha_json),ficha_json:undefined}))});
    }
    // El módulo económico se consulta de forma independiente: las solicitudes anteriores siguen disponibles.
    // Mensualidades: acceso exclusivamente administrativo, separado de pagos iniciales.
    if(path==="/api/admin/mensualidades"&&request.method==="GET"){
      const db=env.QUIZ_DB,tablas=new Set((await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('proyectos_cliente','proyecto_entregas')").all()).results.map(x=>x.name)),conProyecto=tablas.has("proyectos_cliente"),conEntrega=conProyecto&&tablas.has("proyecto_entregas");
      const rows=await db.prepare("SELECT q.id AS propuesta_id,q.folio,q.nombre,q.proyecto,e.paquete,e.fecha_aceptacion,e.mensualidad AS tarifa_acordada,e.total_mensual AS total_acordado,s.inicio,s.mensualidad,s.total_mensual,s.estado,s.version,(SELECT MAX(fin) FROM pagos_mensualidad WHERE propuesta_id=q.id) AS ultimo_fin,"+(conProyecto?"p.estado AS estado_proyecto":"NULL AS estado_proyecto")+","+(conEntrega?"d.url_final,d.fecha_entrega,d.fecha_publicacion,d.garantia_hasta":"NULL AS url_final,NULL AS fecha_entrega,NULL AS fecha_publicacion,NULL AS garantia_hasta")+" FROM propuestas_economicas e JOIN quiz_propuestas q ON q.id=e.propuesta_id LEFT JOIN suscripciones_cliente s ON s.propuesta_id=q.id "+(conProyecto?"LEFT JOIN proyectos_cliente p ON p.propuesta_id=q.id ":"")+(conEntrega?"LEFT JOIN proyecto_entregas d ON d.proyecto_id=p.id ":"")+"WHERE e.fecha_aceptacion IS NOT NULL AND e.mensualidad>0 AND e.paquete<>'solo_fisico' ORDER BY q.fecha DESC LIMIT 201").all();
      const hoy=hoyMensualidad();
      return json({hoy,limitado:rows.results.length>200,entregas_disponibles:conEntrega,items:rows.results.slice(0,200).map(q=>({...q,...estadoMensualidad(q,q.ultimo_fin?{fin:q.ultimo_fin}:null,hoy)}))});
    }
    const posventa=path.match(/^\/api\/admin\/proyectos\/([0-9a-f-]{36})\/posventa(?:\/([0-9a-f-]{36}))?$/i);
    if(posventa){
      const [,pid,cid]=posventa,db=env.QUIZ_DB,hoy=hoyMensualidad(),ahora=new Date().toISOString();
      if(!ID_UUID.test(pid)||(cid&&!ID_UUID.test(cid)))return error("Identificador inválido",400);
      const tablas=await db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('proyecto_posventa','proyecto_posventa_historial','proyecto_entregas','proyectos_cliente')").first();
      if(tablas.n!==4)return error("Posventa pendiente de habilitar (0024 y 0007)",503);
      const p=await db.prepare("SELECT p.estado,e.fecha_entrega,e.garantia_hasta FROM proyectos_cliente p JOIN proyecto_entregas e ON e.proyecto_id=p.id WHERE p.id=?1 AND e.fecha_entrega IS NOT NULL").bind(pid).first();
      if(!p)return error("Proyecto entregado no encontrado",404);
      if(!cid&&request.method==="GET"){
        const r=await db.prepare("SELECT * FROM proyecto_posventa WHERE proyecto_id=?1 ORDER BY CASE WHEN estado IN ('resuelto','cancelado') THEN 1 ELSE 0 END,fecha_reporte DESC,fecha_registro DESC LIMIT 101").bind(pid).all();
        const resumen=await db.prepare("SELECT COUNT(*) AS total,COALESCE(SUM(estado NOT IN ('resuelto','cancelado')),0) AS pendientes FROM proyecto_posventa WHERE proyecto_id=?1").bind(pid).first();
        return json({hoy,entrega:p,resumen,items:r.results.slice(0,100).map(x=>({...x,plazo:situacionGarantia(p.fecha_entrega,x.garantia_hasta_registrada,x.fecha_reporte)})),limitado:r.results.length>100});
      }
      if(!cid&&request.method==="POST"){
        if(p.estado==="cancelado")return error("Proyecto cancelado",409);
        const d=await leerJson(request,12000);
        if(!d||typeof d.id!=="string"||!ID_UUID.test(d.id)||!fechaMensualidad(d.fecha_reporte)||d.fecha_reporte<p.fecha_entrega||d.fecha_reporte>hoy||!["whatsapp","correo","telefono","presencial","interno","otro"].includes(d.origen)||!textoEntrega(d.titulo,3,120)||!textoEntrega(d.descripcion,3,2000))return error("Revisa fecha, origen y descripción",400);
        const r=await db.prepare("INSERT INTO proyecto_posventa(id,proyecto_id,fecha_reporte,origen,titulo,descripcion,garantia_hasta_registrada,fecha_registro,fecha_actualizacion) SELECT ?1,p.id,?2,?3,?4,?5,e.garantia_hasta,?6,?6 FROM proyectos_cliente p JOIN proyecto_entregas e ON e.proyecto_id=p.id WHERE p.id=?7 AND p.estado<>'cancelado' AND e.fecha_entrega IS NOT NULL AND e.fecha_entrega<=?2 ON CONFLICT(id) DO NOTHING").bind(d.id,d.fecha_reporte,d.origen,d.titulo.trim(),d.descripcion.trim(),ahora,pid).run();
        if(r.meta.changes)return json({ok:true},201);
        const previo=await db.prepare("SELECT * FROM proyecto_posventa WHERE id=?1 AND proyecto_id=?2").bind(d.id,pid).first();
        return previo&&previo.fecha_reporte===d.fecha_reporte&&previo.origen===d.origen&&previo.titulo===d.titulo.trim()&&previo.descripcion===d.descripcion.trim()?json({ok:true,repetido:true}):error("Conflicto de registro",409);
      }
      if(!cid)return error("Método no permitido",405);
      const q=await db.prepare("SELECT * FROM proyecto_posventa WHERE id=?1 AND proyecto_id=?2").bind(cid,pid).first();
      if(!q)return error("Caso no encontrado",404);
      if(request.method==="GET"){
        const r=await db.prepare("SELECT * FROM proyecto_posventa_historial WHERE caso_id=?1 ORDER BY version DESC LIMIT 101").bind(cid).all();
        return json({caso:q,historial:r.results.slice(0,100),limitado:r.results.length>100});
      }
      if(request.method==="PATCH"){
        if(p.estado==="cancelado")return error("Proyecto cancelado",409);
        const d=await leerJson(request,16000);
        if(!decisionPosventaValida(d))return error("Revisa cobertura, motivo, autorización y solución",400);
        const vals=[d.cobertura,d.motivo.trim(),d.cobertura==="adicional"?d.autorizacion.trim():"",d.estado,d.solucion.trim(),d.minutos];
        const r=await db.batch([
          db.prepare("INSERT INTO proyecto_posventa_historial(caso_id,version,cobertura,motivo,autorizacion,estado,solucion,minutos,fecha_registro) SELECT id,version,cobertura,motivo,autorizacion,estado,solucion,minutos,fecha_actualizacion FROM proyecto_posventa WHERE id=?1 AND proyecto_id=?2 AND version=?3 AND EXISTS(SELECT 1 FROM proyectos_cliente WHERE id=?2 AND estado<>'cancelado')").bind(cid,pid,d.version),
          db.prepare("UPDATE proyecto_posventa SET cobertura=?1,motivo=?2,autorizacion=?3,estado=?4,solucion=?5,minutos=?6,fecha_actualizacion=?7,version=version+1 WHERE id=?8 AND proyecto_id=?9 AND version=?10 AND EXISTS(SELECT 1 FROM proyecto_posventa_historial WHERE caso_id=?8 AND version=?10)").bind(...vals,ahora,cid,pid,d.version)
        ]);
        return r[0].meta.changes===1&&r[1].meta.changes===1?json({ok:true}):error("El caso cambió. Actualiza.",409);
      }
      return error("Método no permitido",405);
    }
    if(path==="/api/admin/servicios/rentabilidad-global"&&request.method==="GET"){
      const db=env.QUIZ_DB,hoy=hoyMensualidad(),mes=url.searchParams.get("mes")||hoy.slice(0,7);
      if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)||mes<"2000-01"||mes>hoy.slice(0,7))return error("Mes inválido",400);
      const tablas=await db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('servicio_costos','servicio_costeo_mensual','servicio_soporte','servicio_intervenciones','pagos_mensualidad')").first();
      if(tablas.n!==5)return error("Rentabilidad pendiente de habilitar (0006, 0011 y 0023)",503);
      const correcciones=await db.prepare("SELECT type,name FROM sqlite_master WHERE name IN ('servicio_costos_correcciones','servicio_costos_vigentes')").all();
      const conCorrecciones=correcciones.results.some(x=>x.type==="table"&&x.name==="servicio_costos_correcciones")&&correcciones.results.some(x=>x.type==="view"&&x.name==="servicio_costos_vigentes");
      if(correcciones.results.length&&!conCorrecciones)return error("Migración 0025 incompleta",503);
      const tablaCostos=conCorrecciones?"servicio_costos_vigentes":"servicio_costos",filtroCosto=conCorrecciones?" AND accion<>'anular'":"";

      const inicio=mes+"-01",fin=new Date(Date.UTC(Number(mes.slice(0,4)),Number(mes.slice(5,7)),1)).toISOString().slice(0,10);
      const r=await db.prepare("WITH pagos AS (SELECT propuesta_id,SUM(importe) AS cobrado,COUNT(*) AS pagos FROM pagos_mensualidad WHERE fecha>=?1 AND fecha<?2 GROUP BY propuesta_id), costos AS (SELECT propuesta_id,SUM(importe) AS costos,COUNT(*) AS registros_costos FROM "+tablaCostos+" WHERE fecha>=?1 AND fecha<?2"+filtroCosto+" GROUP BY propuesta_id), tiempo AS (SELECT t.propuesta_id,SUM(i.minutos) AS minutos FROM servicio_intervenciones i JOIN servicio_soporte t ON t.id=i.soporte_id WHERE i.fecha_trabajo>=?1 AND i.fecha_trabajo<?2 GROUP BY t.propuesta_id) SELECT e.propuesta_id,q.folio,q.nombre,q.proyecto,e.paquete,e.mensualidad,e.fecha_aceptacion,COALESCE(p.cobrado,0) AS cobrado,COALESCE(p.pagos,0) AS pagos,COALESCE(c.costos,0) AS costos,COALESCE(c.registros_costos,0) AS registros_costos,COALESCE(t.minutos,0) AS minutos,m.tarifa_hora,m.minutos_extra,m.version FROM propuestas_economicas e JOIN quiz_propuestas q ON q.id=e.propuesta_id LEFT JOIN pagos p ON p.propuesta_id=e.propuesta_id LEFT JOIN costos c ON c.propuesta_id=e.propuesta_id LEFT JOIN tiempo t ON t.propuesta_id=e.propuesta_id LEFT JOIN servicio_costeo_mensual m ON m.propuesta_id=e.propuesta_id AND m.mes=?3 WHERE e.fecha_aceptacion IS NOT NULL AND e.fecha_aceptacion<?2 AND e.mensualidad>0 AND e.paquete<>'solo_fisico' AND (p.propuesta_id IS NOT NULL OR c.propuesta_id IS NOT NULL OR t.propuesta_id IS NOT NULL OR m.propuesta_id IS NOT NULL OR EXISTS(SELECT 1 FROM suscripciones_cliente s WHERE s.propuesta_id=e.propuesta_id AND s.inicio<?2 AND s.estado='activo')) ORDER BY e.propuesta_id LIMIT 1001").bind(inicio,fin,mes).all();
      const items=r.results.slice(0,1000).map(x=>({propuesta_id:x.propuesta_id,folio:x.folio,nombre:x.nombre,proyecto:x.proyecto,paquete:x.paquete,mensualidad:x.mensualidad,pagos:x.pagos,registros_costos:x.registros_costos,resultado:calcularRentabilidad(x.cobrado,x.costos,x.minutos,x.version===null?null:{tarifa_hora:x.tarifa_hora,minutos_extra:x.minutos_extra})}));
      return json({hoy,mes,items,resumen:resumirRentabilidad(items),limitado:r.results.length>1000});
    }
    const informe=path.match(/^\/api\/admin\/servicios\/([0-9a-f-]{36})\/informes-mensuales(?:\/([0-9a-f-]{36}))?$/i);
    if(informe){
      const [,pid,iid]=informe,db=env.QUIZ_DB,hoy=hoyMensualidad(),ahora=new Date().toISOString(),mes=url.searchParams.get("mes")||hoy.slice(0,7);
      if(!ID_UUID.test(pid)||(iid&&!ID_UUID.test(iid))||!mesInformeValido(mes,hoy))return error("Identificador o mes inválido",400);
      const e=await db.prepare("SELECT propuesta_id FROM propuestas_economicas WHERE propuesta_id=?1 AND fecha_aceptacion IS NOT NULL AND mensualidad>0 AND paquete<>'solo_fisico'").bind(pid).first();
      if(!e)return error("Servicio no encontrado",404);
      const tablas=await db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('servicio_informes_mensuales','servicio_vinculos')").first(),publicacionDisponible=tablas.n===2;
      const v=publicacionDisponible?await db.prepare("SELECT id,negocio_externo FROM servicio_vinculos WHERE propuesta_id=?1 AND plataforma='lapaz-comercios' AND estado='registrado'").bind(pid).first():null;
      if(!iid&&request.method==="GET"){
        const r=publicacionDisponible?await db.prepare("SELECT i.*,v.estado AS estado_vinculo,v.negocio_externo FROM servicio_informes_mensuales i JOIN servicio_vinculos v ON v.id=i.vinculo_id WHERE v.propuesta_id=?1 AND i.mes=?2 ORDER BY CASE WHEN i.fecha_retiro IS NULL THEN 0 ELSE 1 END,i.fecha_publicacion DESC,i.id DESC LIMIT 101").bind(pid,mes).all():{results:[]};
        return json({datos:await datosInforme(db,pid,mes,hoy),publicacion_disponible:publicacionDisponible,vinculo:v,items:r.results.slice(0,100),limitado:r.results.length>100,integracion_habilitada:env.INTEGRACION_COMERCIAL_HABILITADA==="si"});
      }
      if(!publicacionDisponible)return error("Publicación pendiente de habilitar (0027 y 0013)",503);
      if(!iid&&request.method==="POST"){
        const d=await leerJson(request,18000);
        if(!informeValido(d)||typeof d.id!=="string"||!ID_UUID.test(d.id)||typeof d.vinculo_id!=="string"||!ID_UUID.test(d.vinculo_id))return error("Revisa título, resumen y confirmación",400);
        if(!v||v.id!==d.vinculo_id)return error("Se requiere vínculo vigente",409);
        const previo=await db.prepare("SELECT * FROM servicio_informes_mensuales WHERE id=?1 AND vinculo_id=?2").bind(d.id,v.id).first();
        if(previo)return previo.mes===mes&&previo.titulo===d.titulo.trim()&&previo.resumen===d.resumen.trim()&&!previo.fecha_retiro?json({ok:true,repetido:true}):error("Identificador en conflicto",409);
        const r=await db.prepare("INSERT INTO servicio_informes_mensuales(id,vinculo_id,mes,titulo,resumen,fecha_publicacion) SELECT ?1,v.id,?2,?3,?4,?5 FROM servicio_vinculos v JOIN propuestas_economicas e ON e.propuesta_id=v.propuesta_id WHERE v.id=?6 AND v.propuesta_id=?7 AND v.plataforma='lapaz-comercios' AND v.estado='registrado' AND e.fecha_aceptacion IS NOT NULL AND e.mensualidad>0 AND e.paquete<>'solo_fisico' ON CONFLICT DO NOTHING").bind(d.id,mes,d.titulo.trim(),d.resumen.trim(),ahora,v.id,pid).run();
        return r.meta.changes?json({ok:true},201):error("Ya existe un informe publicado para este mes o el vínculo cambió",409);
      }
      if(iid&&request.method==="PATCH"){
        const d=await leerJson(request,5000);
        if(!d||d.confirmar!=="RETIRAR"||!textoEntrega(d.motivo,3,1000))return error("Confirma el retiro e indica el motivo",400);
        const r=await db.prepare("UPDATE servicio_informes_mensuales SET fecha_retiro=?1,motivo_retiro=?2 WHERE id=?3 AND mes=?4 AND fecha_retiro IS NULL AND EXISTS(SELECT 1 FROM servicio_vinculos v WHERE v.id=servicio_informes_mensuales.vinculo_id AND v.propuesta_id=?5)").bind(ahora,d.motivo.trim(),iid,mes,pid).run();
        return r.meta.changes?json({ok:true}):error("Informe inexistente o retirado",409);
      }
      return error("Método no permitido",405);
    }
    const novedad=path.match(/^\/api\/admin\/servicios\/([0-9a-f-]{36})\/actualizaciones\/([0-9a-f-]{36})\/novedades(?:\/([0-9a-f-]{36}))?$/i);
    if(novedad){
      const [,pid,aid,nid]=novedad,db=env.QUIZ_DB,ahora=new Date().toISOString();
      if(!ID_UUID.test(pid)||!ID_UUID.test(aid)||(nid&&!ID_UUID.test(nid)))return error("Identificador inválido",400);
      const tablas=await db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('servicio_novedades','servicio_actualizaciones','servicio_vinculos')").first();
      if(tablas.n!==3)return error("Novedades pendientes de habilitar (0026, 0018 y 0013)",503);
      const a=await db.prepare("SELECT a.id,a.resultado,a.resumen_cliente FROM servicio_actualizaciones a JOIN propuestas_economicas e ON e.propuesta_id=a.propuesta_id WHERE a.id=?1 AND a.propuesta_id=?2 AND e.fecha_aceptacion IS NOT NULL AND e.mensualidad>0 AND e.paquete<>'solo_fisico'").bind(aid,pid).first();
      if(!a)return error("Actualización no encontrada",404);
      const v=await db.prepare("SELECT id,negocio_externo FROM servicio_vinculos WHERE propuesta_id=?1 AND plataforma='lapaz-comercios' AND estado='registrado'").bind(pid).first();
      if(!nid&&request.method==="GET"){
        const rows=await db.prepare("SELECT n.*,v.estado AS estado_vinculo,v.negocio_externo FROM servicio_novedades n JOIN servicio_vinculos v ON v.id=n.vinculo_id WHERE n.actualizacion_id=?1 AND v.propuesta_id=?2 ORDER BY n.fecha_publicacion DESC,n.id DESC LIMIT 101").bind(aid,pid).all();
        return json({vinculo:v,publicable:a.resultado==="correcto",items:rows.results.slice(0,100),limitado:rows.results.length>100,integracion_habilitada:env.INTEGRACION_COMERCIAL_HABILITADA==="si"});
      }
      if(!nid&&request.method==="POST"){
        const d=await leerJson(request,10000);
        if(!novedadValida(d)||typeof d.id!=="string"||!ID_UUID.test(d.id)||typeof d.vinculo_id!=="string"||!ID_UUID.test(d.vinculo_id))return error("Revisa título, resumen y confirmación",400);
        if(a.resultado!=="correcto"||!v||v.id!==d.vinculo_id)return error("Se requiere actualización correcta y vínculo vigente",409);
        const previo=await db.prepare("SELECT * FROM servicio_novedades WHERE id=?1 AND actualizacion_id=?2").bind(d.id,aid).first();
        if(previo)return previo.vinculo_id===v.id&&previo.titulo===d.titulo.trim()&&previo.resumen===d.resumen.trim()&&!previo.fecha_retiro?json({ok:true,repetido:true}):error("Identificador en conflicto",409);
        const r=await db.prepare("INSERT INTO servicio_novedades(id,actualizacion_id,vinculo_id,titulo,resumen,fecha_publicacion) SELECT ?1,a.id,v.id,?2,?3,?4 FROM servicio_actualizaciones a JOIN propuestas_economicas e ON e.propuesta_id=a.propuesta_id JOIN servicio_vinculos v ON v.propuesta_id=a.propuesta_id WHERE a.id=?5 AND a.propuesta_id=?6 AND a.resultado='correcto' AND v.id=?7 AND v.estado='registrado' AND v.plataforma='lapaz-comercios' AND e.fecha_aceptacion IS NOT NULL AND e.mensualidad>0 AND e.paquete<>'solo_fisico' ON CONFLICT DO NOTHING").bind(d.id,d.titulo.trim(),d.resumen.trim(),ahora,aid,pid,v.id).run();
        return r.meta.changes?json({ok:true},201):error("Ya existe una publicación activa o el vínculo cambió. Actualiza.",409);
      }
      if(nid&&request.method==="PATCH"){
        const d=await leerJson(request,3000);
        if(!d||d.confirmar!=="RETIRAR"||!textoEntrega(d.motivo,3,1000))return error("Confirma el retiro e indica el motivo",400);
        const r=await db.prepare("UPDATE servicio_novedades SET fecha_retiro=?1,motivo_retiro=?2 WHERE id=?3 AND actualizacion_id=?4 AND fecha_retiro IS NULL AND EXISTS(SELECT 1 FROM servicio_vinculos v WHERE v.id=servicio_novedades.vinculo_id AND v.propuesta_id=?5)").bind(ahora,d.motivo.trim(),nid,aid,pid).run();
        return r.meta.changes?json({ok:true}):error("Publicación inexistente o retirada",409);
      }
      return error("Método no permitido",405);
    }
    const rentabilidad=path.match(/^\/api\/admin\/servicios\/([0-9a-f-]{36})\/rentabilidad(?:\/(costos|configuracion)(?:\/([0-9a-f-]{36}))?)?$/i);
    if(rentabilidad){
      const [,pid,accion,cid]=rentabilidad,db=env.QUIZ_DB,hoy=hoyMensualidad(),ahora=new Date().toISOString(),mes=url.searchParams.get("mes")||hoy.slice(0,7);
      if(!ID_UUID.test(pid)||(cid&&(!ID_UUID.test(cid)||accion!=="costos"))||!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)||mes<"2000-01"||mes>hoy.slice(0,7))return error("Servicio o mes inválido",400);
      const e=await db.prepare("SELECT mensualidad,total_mensual FROM propuestas_economicas WHERE propuesta_id=?1 AND fecha_aceptacion IS NOT NULL AND mensualidad>0 AND paquete<>'solo_fisico'").bind(pid).first();
      if(!e)return error("Servicio contratado no encontrado",404);
      const tablas=await db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('servicio_costos','servicio_costeo_mensual','servicio_soporte','servicio_intervenciones','pagos_mensualidad')").first();
      if(tablas.n!==5)return error("Rentabilidad pendiente de habilitar (0006, 0011 y 0023)",503);
      const correcciones=await db.prepare("SELECT type,name FROM sqlite_master WHERE name IN ('servicio_costos_correcciones','servicio_costos_vigentes')").all();
      const conCorrecciones=correcciones.results.some(x=>x.type==="table"&&x.name==="servicio_costos_correcciones")&&correcciones.results.some(x=>x.type==="view"&&x.name==="servicio_costos_vigentes");
      if(correcciones.results.length&&!conCorrecciones)return error("Migración 0025 incompleta",503);
      const tablaCostos=conCorrecciones?"servicio_costos_vigentes":"servicio_costos",filtroCosto=conCorrecciones?" AND accion<>'anular'":"";

      if(!accion&&request.method==="GET"){
        const pagos=await db.prepare("SELECT COALESCE(SUM(importe),0) AS importe,COUNT(*) AS cantidad FROM pagos_mensualidad WHERE propuesta_id=?1 AND substr(fecha,1,7)=?2").bind(pid,mes).first();
        const costos=await db.prepare("SELECT COALESCE(SUM(importe),0) AS importe,COUNT(*) AS cantidad FROM "+tablaCostos+" WHERE propuesta_id=?1 AND substr(fecha,1,7)=?2"+filtroCosto+"").bind(pid,mes).first();
        const desglose=await db.prepare("SELECT categoria,SUM(importe) AS importe FROM "+tablaCostos+" WHERE propuesta_id=?1 AND substr(fecha,1,7)=?2"+filtroCosto+" GROUP BY categoria").bind(pid,mes).all();
        const tiempo=await db.prepare("SELECT COALESCE(SUM(i.minutos),0) AS minutos FROM servicio_intervenciones i JOIN servicio_soporte t ON t.id=i.soporte_id WHERE t.propuesta_id=?1 AND substr(i.fecha_trabajo,1,7)=?2").bind(pid,mes).first();
        const config=await db.prepare("SELECT tarifa_hora,minutos_extra,version FROM servicio_costeo_mensual WHERE propuesta_id=?1 AND mes=?2").bind(pid,mes).first();
        const r=await db.prepare("SELECT id,fecha,categoria,importe,descripcion,"+(conCorrecciones?"version,accion":"0 AS version,\'original\' AS accion")+" FROM "+tablaCostos+" WHERE propuesta_id=?1 AND substr(fecha,1,7)=?2 ORDER BY fecha DESC,fecha_registro DESC,id DESC LIMIT 101").bind(pid,mes).all();
        return json({hoy,mes,correcciones_disponibles:conCorrecciones,acuerdo:e,pagos:pagos.cantidad,config,resultado:calcularRentabilidad(pagos.importe,costos.importe,tiempo.minutos,config),desglose:desglose.results,items:r.results.slice(0,100),limitado:r.results.length>100});
      }
      if(accion==="costos"&&cid){
        if(!conCorrecciones)return error("Correcciones pendientes de habilitar (0025)",503);
        const original=await db.prepare("SELECT id,fecha,categoria,importe,descripcion,fecha_registro FROM servicio_costos WHERE id=?1 AND propuesta_id=?2").bind(cid,pid).first();
        if(!original)return error("Costo no encontrado",404);
        const actual=await db.prepare("SELECT * FROM servicio_costos_vigentes WHERE id=?1 AND propuesta_id=?2").bind(cid,pid).first();
        if(request.method==="GET"){
          const r=await db.prepare("SELECT version,accion,fecha,categoria,importe,descripcion,motivo,fecha_registro FROM servicio_costos_correcciones WHERE costo_id=?1 ORDER BY version DESC LIMIT 101").bind(cid).all();
          return json({original,actual,historial:r.results.slice(0,100),limitado:r.results.length>100});
        }
        if(request.method==="PATCH"){
          const d=await leerJson(request,7000);
          if(!correccionCostoValida(d)||typeof d.id!=="string"||!ID_UUID.test(d.id))return error("Revisa los datos y motivo de corrección",400);
          if(d.accion==="editar"&&(!fechaMensualidad(d.fecha)||d.fecha>hoy||d.fecha<"2000-01-01"))return error("Fecha inválida",400);
          if(d.accion==="anular"&&d.confirmar!=="ANULAR")return error("Confirma la anulación",400);
          const previo=await db.prepare("SELECT * FROM servicio_costos_correcciones WHERE id=?1 AND costo_id=?2").bind(d.id,cid).first();
          if(previo)return previo.version===d.version+1&&previo.accion===d.accion&&previo.motivo===d.motivo.trim()&&(d.accion==="anular"||previo.fecha===d.fecha&&previo.categoria===d.categoria&&previo.importe===d.importe&&previo.descripcion===d.descripcion.trim())?json({ok:true,repetido:true}):error("Identificador en conflicto",409);
          if(actual.accion==="anular"||actual.version!==d.version)return error("Costo anulado o modificado. Actualiza.",409);
          if(actual.fecha.slice(0,7)!==mes)return error("El costo cambió de mes. Actualiza.",409);
          const editar=d.accion==="editar",vals=editar?[d.fecha,d.categoria,d.importe,d.descripcion.trim()]:[actual.fecha,actual.categoria,actual.importe,actual.descripcion];
          const r=await db.prepare("INSERT INTO servicio_costos_correcciones(id,costo_id,version,accion,fecha,categoria,importe,descripcion,motivo,fecha_registro) SELECT ?1,id,version+1,?2,?3,?4,?5,?6,?7,?8 FROM servicio_costos_vigentes WHERE id=?9 AND propuesta_id=?10 AND version=?11 AND accion<>'anular' ON CONFLICT DO NOTHING").bind(d.id,d.accion,...vals,d.motivo.trim(),ahora,cid,pid,d.version).run();
          return r.meta.changes?json({ok:true,mes:vals[0].slice(0,7)}):error("El costo cambió o el identificador ya existe",409);
        }
        return error("Método no permitido",405);
      }
      if(accion==="costos"&&!cid&&request.method==="POST"){
        const d=await leerJson(request,5000);
        if(!d||typeof d.id!=="string"||!ID_UUID.test(d.id)||!fechaMensualidad(d.fecha)||d.fecha>hoy||d.fecha.slice(0,7)!==mes||!["alojamiento","dominio","almacenamiento","licencias","comisiones","otros"].includes(d.categoria)||!Number.isSafeInteger(d.importe)||d.importe<1||d.importe>100000000||!textoEntrega(d.descripcion,3,500))return error("Revisa fecha, categoría, importe y descripción",400);
        const r=await db.prepare("INSERT INTO servicio_costos(id,propuesta_id,fecha,categoria,importe,descripcion,fecha_registro) VALUES(?1,?2,?3,?4,?5,?6,?7) ON CONFLICT(id) DO NOTHING").bind(d.id,pid,d.fecha,d.categoria,d.importe,d.descripcion.trim(),ahora).run();
        if(r.meta.changes)return json({ok:true},201);
        const p=await db.prepare("SELECT * FROM servicio_costos WHERE id=?1 AND propuesta_id=?2").bind(d.id,pid).first();
        return p&&p.fecha===d.fecha&&p.categoria===d.categoria&&p.importe===d.importe&&p.descripcion===d.descripcion.trim()?json({ok:true,repetido:true}):error("Identificador en conflicto",409);
      }
      if(accion==="configuracion"&&request.method==="PUT"){
        const d=await leerJson(request,2000);
        if(!d||!Number.isSafeInteger(d.tarifa_hora)||d.tarifa_hora<0||d.tarifa_hora>10000000||!Number.isSafeInteger(d.minutos_extra)||d.minutos_extra<0||d.minutos_extra>44640||!Number.isSafeInteger(d.version)||d.version<0)return error("Revisa tarifa interna y minutos adicionales",400);
        const r=d.version===0?await db.prepare("INSERT INTO servicio_costeo_mensual(propuesta_id,mes,tarifa_hora,minutos_extra,fecha_actualizacion) VALUES(?1,?2,?3,?4,?5) ON CONFLICT(propuesta_id,mes) DO NOTHING").bind(pid,mes,d.tarifa_hora,d.minutos_extra,ahora).run():await db.prepare("UPDATE servicio_costeo_mensual SET tarifa_hora=?3,minutos_extra=?4,fecha_actualizacion=?5,version=version+1 WHERE propuesta_id=?1 AND mes=?2 AND version=?6").bind(pid,mes,d.tarifa_hora,d.minutos_extra,ahora,d.version).run();
        return r.meta.changes?json({ok:true}):error("La configuración cambió. Actualiza.",409);
      }
      return error("Método no permitido",405);
    }
    const vinculo=path.match(/^\/api\/admin\/servicios\/([0-9a-f-]{36})\/vinculos(?:\/([0-9a-f-]{36}))?$/i);
    if(vinculo){
      const db=env.QUIZ_DB,[,pid,vid]=vinculo,ahora=new Date().toISOString();
      if(!ID_UUID.test(pid)||(vid&&!ID_UUID.test(vid)))return error("Identificador inválido",400);
      const e=await db.prepare("SELECT propuesta_id FROM propuestas_economicas WHERE propuesta_id=?1 AND fecha_aceptacion IS NOT NULL AND mensualidad>0 AND paquete<>'solo_fisico'").bind(pid).first();
      if(!e)return error("Servicio contratado no encontrado",404);
      if(!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='servicio_vinculos'").first())return error("Vinculación pendiente de habilitar (migración 0013)",503);
      if(!vid&&request.method==="GET"){
        const r=await db.prepare("SELECT id,plataforma,negocio_externo,estado,fecha_registro,fecha_revocacion,motivo_revocacion FROM servicio_vinculos WHERE propuesta_id=?1 ORDER BY CASE estado WHEN 'registrado' THEN 0 ELSE 1 END,fecha_registro DESC LIMIT 101").bind(pid).all();
        return json({items:r.results.slice(0,100),limitado:r.results.length>100,acceso_externo:false});
      }
      if(!vid&&request.method==="POST"){
        const d=await leerJson(request,2000);
        if(!vinculoNegocioValido(d))return error("Identificador de plataforma o negocio inválido",400);
        const previo=await db.prepare("SELECT propuesta_id,plataforma,negocio_externo,estado FROM servicio_vinculos WHERE id=?1").bind(d.id).first();
        if(previo)return previo.propuesta_id===pid&&previo.plataforma===d.plataforma&&previo.negocio_externo===d.negocio_externo&&previo.estado==="registrado"?json({ok:true,repetido:true}):error("Identificador ya utilizado",409);
        const r=await db.prepare("INSERT INTO servicio_vinculos(id,propuesta_id,plataforma,negocio_externo,fecha_registro) VALUES(?1,?2,?3,?4,?5) ON CONFLICT DO NOTHING").bind(d.id,pid,d.plataforma,d.negocio_externo,ahora).run();
        return r.meta.changes?json({ok:true},201):error("Ya existe una vinculación registrada para este negocio o servicio. Revísala antes de continuar.",409);
      }
      if(vid&&request.method==="PATCH"){
        const d=await leerJson(request,3000);
        if(!d||d.confirmar!=="REVOCAR"||!textoEntrega(d.motivo,3,500))return error("Confirma la revocación e indica el motivo",400);
        const r=await db.prepare("UPDATE servicio_vinculos SET estado='revocado',fecha_revocacion=?1,motivo_revocacion=?2 WHERE id=?3 AND propuesta_id=?4 AND estado='registrado'").bind(ahora,d.motivo.trim(),vid,pid).run();
        return r.meta.changes?json({ok:true}):error("Vinculación inexistente o ya revocada",409);
      }
      return error("Método no permitido",405);
    }
    if(path==="/api/admin/soporte/pendientes"&&request.method==="GET"){
      const db=env.QUIZ_DB;
      const tablas=new Set((await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('servicio_soporte','servicio_soporte_mensajes','servicio_soporte_cliente')").all()).results.map(x=>x.name));
      if(!tablas.has("servicio_soporte"))return error("Soporte pendiente de habilitar (migración 0011)",503);
      const mensajes=tablas.has("servicio_soporte_mensajes"),cliente=tablas.has("servicio_soporte_cliente");
      const ultimo=mensajes?"(SELECT m.autor FROM servicio_soporte_mensajes m WHERE m.soporte_id=t.id ORDER BY m.fecha_registro DESC,m.id DESC LIMIT 1)":"NULL";
      const ultimaFecha=mensajes?"(SELECT MAX(m.fecha_registro) FROM servicio_soporte_mensajes m WHERE m.soporte_id=t.id)":"NULL";
      const base="SELECT t.id AS ticket_id,t.propuesta_id,q.folio,q.nombre,q.proyecto,e.paquete,t.titulo,t.estado,t.prioridad,t.fecha_registro,t.fecha_actualizacion,"+ultimo+" AS ultimo_autor,"+ultimaFecha+" AS ultimo_mensaje,"+(cliente?"EXISTS(SELECT 1 FROM servicio_soporte_cliente c WHERE c.soporte_id=t.id)":"0")+" AS desde_panel FROM servicio_soporte t JOIN quiz_propuestas q ON q.id=t.propuesta_id JOIN propuestas_economicas e ON e.propuesta_id=t.propuesta_id WHERE t.estado NOT IN ('resuelto','cancelado') AND e.fecha_aceptacion IS NOT NULL AND e.mensualidad>0 AND e.paquete<>'solo_fisico'";
      const sql="WITH pendientes AS ("+base+") ";
      const resumen=await db.prepare(sql+"SELECT COUNT(*) AS total,COALESCE(SUM(prioridad='critica'),0) AS criticas,COALESCE(SUM(estado='abierto'),0) AS abiertas,COALESCE(SUM(ultimo_autor='cliente'),0) AS por_responder,COALESCE(SUM(estado='espera_cliente'),0) AS espera_cliente FROM pendientes").first();
      const filtro=url.searchParams.get("filtro")||"todos";
      const filtros={todos:"1=1",criticas:"prioridad='critica'",abiertas:"estado='abierto'",por_responder:"ultimo_autor='cliente'",espera_cliente:"estado='espera_cliente'"};
      if(!Object.hasOwn(filtros,filtro))return error("Filtro inválido",400);
      const r=await db.prepare(sql+"SELECT * FROM pendientes WHERE "+filtros[filtro]+" ORDER BY CASE prioridad WHEN 'critica' THEN 0 WHEN 'alta' THEN 1 WHEN 'normal' THEN 2 ELSE 3 END,CASE WHEN ultimo_autor='cliente' THEN 0 ELSE 1 END,fecha_actualizacion ASC,ticket_id LIMIT 101").all();
      return json({resumen,items:r.results.slice(0,100),limitado:r.results.length>100,mensajes_disponibles:mensajes,origen_disponible:cliente,consultado:new Date().toISOString()});
    }
    const programado=path.match(/^\/api\/admin\/servicios\/([0-9a-f-]{36})\/monitoreo-programado$/i);
    if(programado){
      const pid=programado[1],db=env.QUIZ_DB,ahora=new Date().toISOString();
      if(!ID_UUID.test(pid))return error("Identificador inválido",400);
      const e=await db.prepare("SELECT propuesta_id FROM propuestas_economicas WHERE propuesta_id=?1 AND fecha_aceptacion IS NOT NULL AND mensualidad>0 AND paquete<>'solo_fisico'").bind(pid).first();
      if(!e)return error("Servicio no encontrado",404);
      if(!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='servicio_monitoreo_programado'").first())return error("Monitoreo programado pendiente (0021)",503);
      const entrega=await db.prepare("SELECT d.url_final FROM proyecto_entregas d JOIN proyectos_cliente p ON p.id=d.proyecto_id WHERE p.propuesta_id=?1 AND p.estado<>'cancelado' AND d.fecha_entrega IS NOT NULL LIMIT 1").bind(pid).first();
      const sitio=normalizarSitioMonitoreo(entrega?.url_final),autorizado=!!sitio&&sitioPermitido(sitio,env);
      const q=await db.prepare("SELECT * FROM servicio_monitoreo_programado WHERE propuesta_id=?1").bind(pid).first();
      if(request.method==="GET")return json({configuracion:q,sitio,autorizado,ejecutor_habilitado:env.MONITOREO_AUTOMATICO_HABILITADO==="si"&&!!env.MONITOREO_EGRESO});
      if(request.method==="PUT"){
        const d=await leerJson(request,2000);
        if(!d||typeof d.habilitado!=="boolean"||![15,30,60,360,1440].includes(d.intervalo_min)||!Number.isSafeInteger(d.umbral_ms)||d.umbral_ms<100||d.umbral_ms>10000||!Number.isSafeInteger(d.version)||d.version<0)return error("Configuración inválida",400);
        if(d.habilitado&&!autorizado)return error("El sitio debe estar autorizado en la configuración del servidor",409);
        const destino=sitio||q?.sitio;if(!destino)return error("No hay sitio entregado",409);
        const r=d.version===0?await db.prepare("INSERT INTO servicio_monitoreo_programado(propuesta_id,sitio,intervalo_min,umbral_ms,habilitado,proxima,fecha_actualizacion) VALUES(?1,?2,?3,?4,?5,?6,?6) ON CONFLICT(propuesta_id) DO NOTHING").bind(pid,destino,d.intervalo_min,d.umbral_ms,Number(d.habilitado),ahora).run():await db.prepare("UPDATE servicio_monitoreo_programado SET sitio=?2,intervalo_min=?3,umbral_ms=?4,habilitado=?5,proxima=?6,fecha_actualizacion=?6,version=version+1 WHERE propuesta_id=?1 AND version=?7").bind(pid,destino,d.intervalo_min,d.umbral_ms,Number(d.habilitado),ahora,d.version).run();
        return r.meta.changes?json({ok:true}):error("La configuración cambió. Actualiza.",409);
      }
      return error("Método no permitido",405);
    }
    const monitoreo=path.match(/^\/api\/admin\/servicios\/([0-9a-f-]{36})\/monitoreo$/i);
    if(monitoreo){
      const pid=monitoreo[1],db=env.QUIZ_DB,ahora=new Date().toISOString();
      if(!ID_UUID.test(pid))return error("Identificador inválido",400);
      const e=await db.prepare("SELECT propuesta_id FROM propuestas_economicas WHERE propuesta_id=?1 AND fecha_aceptacion IS NOT NULL AND mensualidad>0 AND paquete<>'solo_fisico'").bind(pid).first();
      if(!e)return error("Servicio contratado no encontrado",404);
      if(!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='servicio_monitoreo'").first())return error("Monitoreo pendiente de habilitar (0019)",503);
      if(!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='proyecto_entregas'").first())return error("Entrega no disponible (0007)",503);
      const entrega=await db.prepare("SELECT d.url_final FROM proyecto_entregas d JOIN proyectos_cliente p ON p.id=d.proyecto_id WHERE p.propuesta_id=?1 AND p.estado<>'cancelado' AND d.fecha_entrega IS NOT NULL LIMIT 1").bind(pid).first();
      const sitio=normalizarSitioMonitoreo(entrega?.url_final);
      if(request.method==="GET"){
        const r=await db.prepare("SELECT id,sitio,fecha_comprobacion,estado,codigo_http,tiempo_ms,observaciones FROM servicio_monitoreo WHERE propuesta_id=?1 ORDER BY fecha_comprobacion DESC,fecha_registro DESC,id DESC LIMIT 101").bind(pid).all();
        const ultimo=sitio?await db.prepare("SELECT id,sitio,fecha_comprobacion,estado,codigo_http,tiempo_ms FROM servicio_monitoreo WHERE propuesta_id=?1 AND sitio=?2 ORDER BY fecha_comprobacion DESC,fecha_registro DESC,id DESC LIMIT 1").bind(pid,sitio).first():null;
        const resumen=sitio?await db.prepare("SELECT COUNT(*) AS muestras,COALESCE(SUM(estado='disponible'),0) AS disponibles,COALESCE(SUM(estado='degradado'),0) AS degradadas,COALESCE(SUM(estado='no_disponible'),0) AS fallidas,ROUND(AVG(tiempo_ms)) AS promedio_ms FROM servicio_monitoreo WHERE propuesta_id=?1 AND sitio=?2 AND fecha_comprobacion>=?3").bind(pid,sitio,new Date(Date.now()-30*86400000).toISOString()).first():null;
        const ultimoFallo=sitio?await db.prepare("SELECT fecha_comprobacion FROM servicio_monitoreo WHERE propuesta_id=?1 AND sitio=?2 AND estado<>'disponible' ORDER BY fecha_comprobacion DESC,fecha_registro DESC,id DESC LIMIT 1").bind(pid,sitio).first():null;
        const recuperacion=ultimoFallo?await db.prepare("SELECT MIN(fecha_comprobacion) AS fecha FROM servicio_monitoreo WHERE propuesta_id=?1 AND sitio=?2 AND estado='disponible' AND fecha_comprobacion>?3").bind(pid,sitio,ultimoFallo.fecha_comprobacion).first():null;
        return json({sitio,ultimo,resumen,ultimo_fallo:ultimoFallo?.fecha_comprobacion||null,recuperacion:recuperacion?.fecha||null,items:r.results.slice(0,100),limitado:r.results.length>100,consultado:ahora});
      }
      if(request.method==="POST"){
        if(!sitio)return error("Registra primero una URL HTTPS final de entrega válida",409);
        const d=await leerJson(request,10000);
        if(!comprobacionMonitoreoValida(d,ahora)||d.sitio!==sitio)return error("Revisa la comprobación y la URL registrada",400);
        const vals=[sitio,d.fecha_comprobacion,d.estado,d.codigo_http,d.tiempo_ms,d.observaciones.trim()];
        const r=await db.prepare("INSERT INTO servicio_monitoreo(id,propuesta_id,sitio,fecha_comprobacion,estado,codigo_http,tiempo_ms,observaciones,fecha_registro) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9) ON CONFLICT(id) DO NOTHING").bind(d.id,pid,...vals,ahora).run();
        if(r.meta.changes)return json({ok:true},201);
        const p=await db.prepare("SELECT * FROM servicio_monitoreo WHERE id=?1 AND propuesta_id=?2").bind(d.id,pid).first();
        return p&&[p.sitio,p.fecha_comprobacion,p.estado,p.codigo_http,p.tiempo_ms,p.observaciones].every((v,i)=>v===vals[i])?json({ok:true,repetido:true}):error("Identificador en conflicto",409);
      }
      return error("Método no permitido",405);
    }
    const actualizacion=path.match(/^\/api\/admin\/servicios\/([0-9a-f-]{36})\/actualizaciones$/i);
    if(actualizacion){
      const pid=actualizacion[1],db=env.QUIZ_DB,hoy=hoyMensualidad(),ahora=new Date().toISOString();
      if(!ID_UUID.test(pid))return error("Identificador inválido",400);
      const e=await db.prepare("SELECT propuesta_id FROM propuestas_economicas WHERE propuesta_id=?1 AND fecha_aceptacion IS NOT NULL AND mensualidad>0 AND paquete<>'solo_fisico'").bind(pid).first();
      if(!e)return error("Servicio contratado no encontrado",404);
      if(!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='servicio_actualizaciones'").first())return error("Historial de actualizaciones pendiente (0018)",503);
      if(request.method==="GET"){
        const resumen=await db.prepare("SELECT COUNT(*) AS total,COALESCE(SUM(resultado='correcto'),0) AS correctas,COALESCE(SUM(resultado<>'correcto'),0) AS incidencias,MAX(CASE WHEN categoria='seguridad' AND resultado='correcto' THEN fecha_aplicacion END) AS ultima_seguridad FROM servicio_actualizaciones WHERE propuesta_id=?1").bind(pid).first();
        const ultima=await db.prepare("SELECT version_nueva,fecha_aplicacion FROM servicio_actualizaciones WHERE propuesta_id=?1 AND resultado='correcto' ORDER BY fecha_aplicacion DESC,fecha_registro DESC,id DESC LIMIT 1").bind(pid).first();
        const r=await db.prepare("SELECT * FROM servicio_actualizaciones WHERE propuesta_id=?1 ORDER BY fecha_aplicacion DESC,fecha_registro DESC,id DESC LIMIT 101").bind(pid).all();
        return json({hoy,resumen,ultima,items:r.results.slice(0,100),limitado:r.results.length>100});
      }
      if(request.method==="POST"){
        const d=await leerJson(request,18000);
        if(!d||typeof d.id!=="string"||!ID_UUID.test(d.id)||!fechaMensualidad(d.fecha_aplicacion)||d.fecha_aplicacion>hoy||!textoEntrega(d.version_anterior,0,80)||!textoEntrega(d.version_nueva,1,80)||!["seguridad","correccion","mejora","funcionalidad","compatibilidad","reversion"].includes(d.categoria)||!textoEntrega(d.titulo,3,120)||!textoEntrega(d.descripcion,3,2000)||!["correcto","parcial","fallido"].includes(d.resultado)||!["incluido","adicional","sin_cargo"].includes(d.alcance)||!textoEntrega(d.autorizacion,0,500)||!textoEntrega(d.observaciones,0,2000)||!textoEntrega(d.resumen_cliente,0,2000)||(d.alcance==="adicional"&&!textoEntrega(d.autorizacion,3,500))||(d.resultado!=="correcto"&&!textoEntrega(d.observaciones,3,2000)))return error("Revisa los datos, resultado y autorización de la actualización",400);
        const vals=[d.fecha_aplicacion,d.version_anterior.trim(),d.version_nueva.trim(),d.categoria,d.titulo.trim(),d.descripcion.trim(),d.resultado,d.alcance,d.alcance==="adicional"?d.autorizacion.trim():"",d.observaciones.trim(),d.resumen_cliente.trim()];
        const r=await db.prepare("INSERT INTO servicio_actualizaciones(id,propuesta_id,fecha_aplicacion,version_anterior,version_nueva,categoria,titulo,descripcion,resultado,alcance,autorizacion,observaciones,resumen_cliente,fecha_registro) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14) ON CONFLICT(id) DO NOTHING").bind(d.id,pid,...vals,ahora).run();
        if(r.meta.changes)return json({ok:true},201);
        const p=await db.prepare("SELECT * FROM servicio_actualizaciones WHERE id=?1 AND propuesta_id=?2").bind(d.id,pid).first();
        return p&&[p.fecha_aplicacion,p.version_anterior,p.version_nueva,p.categoria,p.titulo,p.descripcion,p.resultado,p.alcance,p.autorizacion,p.observaciones,p.resumen_cliente].every((v,i)=>v===vals[i])?json({ok:true,repetido:true}):error("Identificador en conflicto",409);
      }
      return error("Método no permitido",405);
    }
    const conservacion=path.match(/^\/api\/admin\/servicios\/([0-9a-f-]{36})\/conservacion(?:\/([0-9a-f-]{36})(?:\/(proteccion|recuperaciones)(?:\/([0-9a-f-]{36}))?)?)?$/i);
    if(conservacion){
      const [,pid,bid,accion,rid]=conservacion,db=env.QUIZ_DB,hoy=hoyMensualidad(),ahora=new Date().toISOString();
      if(!ID_UUID.test(pid)||(bid&&!ID_UUID.test(bid))||(rid&&(!ID_UUID.test(rid)||accion!=="recuperaciones")))return error("Identificador inválido",400);
      const e=await db.prepare("SELECT propuesta_id FROM propuestas_economicas WHERE propuesta_id=?1 AND fecha_aceptacion IS NOT NULL AND mensualidad>0 AND paquete<>'solo_fisico'").bind(pid).first();
      if(!e)return error("Servicio no encontrado",404);
      const t=await db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('servicio_retencion_copias','servicio_recuperaciones','servicio_respaldos','servicio_politicas_respaldos','servicio_pruebas_restauracion')").first();
      if(t.n!==5)return error("Conservación pendiente de habilitar (0028, 0020 y 0017)",503);
      if(!bid&&request.method==="GET"){
        const r=await db.prepare("SELECT b.id,b.fecha_respaldo,b.alcance,b.resultado,b.metodo,COALESCE(c.protegida,0) AS protegida,c.motivo,COALESCE(c.version,0) AS version,p.retencion_dias,p.habilitada,p.inicio,(SELECT COUNT(*) FROM servicio_recuperaciones z WHERE z.respaldo_id=b.id AND z.estado IN ('solicitada','en_revision')) AS pendientes FROM servicio_respaldos b LEFT JOIN servicio_retencion_copias c ON c.respaldo_id=b.id LEFT JOIN servicio_politicas_respaldos p ON p.propuesta_id=b.propuesta_id AND p.alcance=b.alcance WHERE b.propuesta_id=?1 ORDER BY b.fecha_respaldo DESC,b.id DESC LIMIT 101").bind(pid).all();
        return json({hoy,items:r.results.slice(0,100).map(x=>({...x,retencion:evaluarRetencion(x,hoy)})),limitado:r.results.length>100});
      }
      if(!bid)return error("Método no permitido",405);
      const b=await db.prepare("SELECT id,resultado FROM servicio_respaldos WHERE id=?1 AND propuesta_id=?2").bind(bid,pid).first();
      if(!b)return error("Respaldo no encontrado",404);
      if(accion==="proteccion"&&request.method==="PUT"){
        const d=await leerJson(request,5000);
        if(!d||typeof d.protegida!=="boolean"||!Number.isSafeInteger(d.version)||d.version<0||!textoEntrega(d.motivo,3,1000))return error("Revisa protección y motivo",400);
        const r=d.version===0?await db.prepare("INSERT INTO servicio_retencion_copias(respaldo_id,protegida,motivo,fecha_actualizacion) VALUES(?1,?2,?3,?4) ON CONFLICT DO NOTHING").bind(bid,Number(d.protegida),d.motivo.trim(),ahora).run():await db.prepare("UPDATE servicio_retencion_copias SET protegida=?2,motivo=?3,fecha_actualizacion=?4,version=version+1 WHERE respaldo_id=?1 AND version=?5").bind(bid,Number(d.protegida),d.motivo.trim(),ahora,d.version).run();
        return r.meta.changes?json({ok:true}):error("Protección modificada. Actualiza.",409);
      }
      if(accion==="recuperaciones"&&!rid&&request.method==="GET"){
        const r=await db.prepare("SELECT id,motivo,estado,prueba_id,observaciones,version,fecha_registro,fecha_actualizacion FROM servicio_recuperaciones WHERE respaldo_id=?1 ORDER BY fecha_registro DESC,id DESC LIMIT 101").bind(bid).all();
        const pruebas=await db.prepare("SELECT id,fecha_prueba,resultado FROM servicio_pruebas_restauracion WHERE respaldo_id=?1 ORDER BY fecha_prueba DESC,id DESC LIMIT 100").bind(bid).all();
        return json({items:r.results.slice(0,100),limitado:r.results.length>100,pruebas:pruebas.results});
      }
      if(accion==="recuperaciones"&&!rid&&request.method==="POST"){
        const d=await leerJson(request,8000);
        if(!d||typeof d.id!=="string"||!ID_UUID.test(d.id)||!textoEntrega(d.motivo,3,2000)||b.resultado==="fallido")return error("Revisa solicitud; no se admite respaldo fallido",400);
        const r=await db.prepare("INSERT INTO servicio_recuperaciones(id,respaldo_id,motivo,fecha_registro,fecha_actualizacion) VALUES(?1,?2,?3,?4,?4) ON CONFLICT DO NOTHING").bind(d.id,bid,d.motivo.trim(),ahora).run();
        if(r.meta.changes)return json({ok:true},201);
        const previo=await db.prepare("SELECT motivo FROM servicio_recuperaciones WHERE id=?1 AND respaldo_id=?2").bind(d.id,bid).first();
        return previo?.motivo===d.motivo.trim()?json({ok:true,repetido:true}):error("Identificador en conflicto",409);
      }
      if(accion==="recuperaciones"&&rid&&request.method==="PATCH"){
        const d=await leerJson(request,8000);
        if(!d||!Number.isSafeInteger(d.version)||d.version<1||!["en_revision","prueba_registrada","cancelada"].includes(d.estado)||!textoEntrega(d.observaciones,3,2000))return error("Revisa estado y observaciones",400);
        const prueba=d.estado==="prueba_registrada"?d.prueba_id:null;
        if(d.estado==="prueba_registrada"&&(typeof prueba!=="string"||!ID_UUID.test(prueba)||!await db.prepare("SELECT id FROM servicio_pruebas_restauracion WHERE id=?1 AND respaldo_id=?2").bind(prueba,bid).first()))return error("Selecciona una prueba ya registrada de esta copia",400);
        const r=await db.prepare("UPDATE servicio_recuperaciones SET estado=?1,prueba_id=?2,observaciones=?3,version=version+1,fecha_actualizacion=?4 WHERE id=?5 AND respaldo_id=?6 AND version=?7 AND estado IN ('solicitada','en_revision')").bind(d.estado,prueba,d.observaciones.trim(),ahora,rid,bid,d.version).run();
        return r.meta.changes?json({ok:true}):error("Solicitud cerrada o modificada. Actualiza.",409);
      }
      return error("Método no permitido",405);
    }
    const reconciliacion=path.match(/^\/api\/admin\/servicios\/([0-9a-f-]{36})\/ejecuciones-respaldos\/([0-9a-f-]{36})\/reconciliaciones$/i);
    if(reconciliacion){
      const [,pid,eid]=reconciliacion,db=env.QUIZ_DB;
      if(!ID_UUID.test(pid)||!ID_UUID.test(eid))return error("Identificador inválido",400);
      const tablas=await db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('servicio_reconciliaciones_respaldos','servicio_ejecuciones_respaldos','servicio_respaldos','servicio_vinculos')").first();
      if(tablas.n!==4)return error("Reconciliación pendiente de habilitar (0029)",503);
      const q=await db.prepare("SELECT x.*,v.negocio_externo,v.estado AS estado_vinculo,v.plataforma FROM servicio_ejecuciones_respaldos x JOIN servicio_vinculos v ON v.id=x.vinculo_id AND v.propuesta_id=x.propuesta_id JOIN propuestas_economicas e ON e.propuesta_id=x.propuesta_id WHERE x.id=?1 AND x.propuesta_id=?2 AND e.fecha_aceptacion IS NOT NULL AND e.mensualidad>0 AND e.paquete<>'solo_fisico'").bind(eid,pid).first();
      if(!q)return error("Ejecución no encontrada",404);
      let lista;try{lista=JSON.parse(env.RESPALDOS_NEGOCIOS_AUTORIZADOS||"[]");}catch{}
      const permitido=env.RECONCILIACION_RESPALDOS_HABILITADA==="si"&&typeof env.RESPALDOS_EJECUTOR?.consultarRespaldo==="function"&&Array.isArray(lista)&&lista.length<=100&&lista.includes(q.negocio_externo)&&q.estado_vinculo==="registrado"&&q.plataforma==="lapaz-comercios";
      if(request.method==="GET"){
        const r=await db.prepare("SELECT id,resultado,motivo,referencia,fecha_registro FROM servicio_reconciliaciones_respaldos WHERE ejecucion_id=?1 ORDER BY fecha_registro DESC,id DESC LIMIT 101").bind(eid).all();
        return json({estado:q.estado,habilitada:permitido,items:r.results.slice(0,100),limitado:r.results.length>100});
      }
      if(request.method!=="POST")return error("Método no permitido",405);
      const d=await leerJson(request,5000);
      if(!d||typeof d.id!=="string"||!ID_UUID.test(d.id)||d.confirmar!=="VERIFICAR"||!textoEntrega(d.motivo,3,1000))return error("Confirma verificación y motivo",400);
      const previo=await db.prepare("SELECT resultado,motivo FROM servicio_reconciliaciones_respaldos WHERE id=?1 AND ejecucion_id=?2").bind(d.id,eid).first();
      if(previo)return previo.motivo===d.motivo.trim()?json({ok:true,repetido:true,resultado:previo.resultado}):error("Identificador en conflicto",409);
      if(q.estado!=="incierto"||!permitido)return error("Solo ejecuciones inciertas con vínculo y adaptador autorizados",409);
      let respuesta;try{respuesta=await env.RESPALDOS_EJECUTOR.consultarRespaldo({id:eid,empresa:q.negocio_externo,alcance:q.alcance,fecha_programada:q.fecha_programada});}catch{}
      const resultado=clasificarReconciliacion(respuesta,eid),ahora=new Date().toISOString();
      const guard="EXISTS(SELECT 1 FROM servicio_vinculos v WHERE v.id=x.vinculo_id AND v.propuesta_id=x.propuesta_id AND v.estado='registrado' AND v.plataforma='lapaz-comercios' AND v.negocio_externo=?6)";
      if(resultado!=="verificada"){
        const r=await db.prepare("INSERT INTO servicio_reconciliaciones_respaldos(id,ejecucion_id,resultado,motivo,fecha_registro) SELECT ?1,x.id,?2,?3,?4 FROM servicio_ejecuciones_respaldos x WHERE x.id=?5 AND x.estado='incierto' AND "+guard+" ON CONFLICT DO NOTHING").bind(d.id,resultado,d.motivo.trim(),ahora,eid,q.negocio_externo).run();
        return r.meta.changes?json({ok:true,resultado,estado:"incierto"}):error("Ejecución o vínculo modificado. Actualiza.",409);
      }
      // Date of original execution is not proof of creation; record date of verification explicitly in notes.
      const nota="Copia verificada durante reconciliación el "+ahora+". Fecha real de creación no confirmada. "+respuesta.observaciones;
      const r=await db.batch([
        db.prepare("INSERT INTO servicio_reconciliaciones_respaldos(id,ejecucion_id,resultado,motivo,fecha_registro,referencia) SELECT ?1,x.id,?2,?3,?4,?7 FROM servicio_ejecuciones_respaldos x WHERE x.id=?5 AND x.estado='incierto' AND "+guard+" AND NOT EXISTS(SELECT 1 FROM servicio_respaldos b WHERE b.id=x.id) ON CONFLICT DO NOTHING").bind(d.id,resultado,d.motivo.trim(),ahora,eid,q.negocio_externo,respuesta.referencia),
        db.prepare("INSERT INTO servicio_respaldos(id,propuesta_id,fecha_respaldo,alcance,resultado,metodo,referencia,observaciones,fecha_registro) SELECT x.id,x.propuesta_id,?1,x.alcance,'parcial','automatizado',?2,?3,?4 FROM servicio_ejecuciones_respaldos x WHERE x.id=?5 AND x.estado='incierto' AND changes()=1 AND EXISTS(SELECT 1 FROM servicio_reconciliaciones_respaldos z WHERE z.id=?6 AND z.ejecucion_id=x.id AND z.resultado='verificada')").bind(hoyMensualidad(),respuesta.referencia,nota.slice(0,2000),ahora,eid,d.id),
        db.prepare("UPDATE servicio_ejecuciones_respaldos SET estado='parcial',referencia=?1,observaciones=?2,fecha_actualizacion=?3 WHERE id=?4 AND estado='incierto' AND changes()=1 AND EXISTS(SELECT 1 FROM servicio_respaldos b WHERE b.id=?4)").bind(respuesta.referencia,nota.slice(0,2000),ahora,eid)
      ]);
      return r.every(z=>z.meta.changes===1)?json({ok:true,resultado,estado:"parcial"}):error("No se pudo reconciliar; revisar registros existentes",409);
    }
    const ejecuciones=path.match(/^\/api\/admin\/servicios\/([0-9a-f-]{36})\/ejecuciones-respaldos$/i);
    if(ejecuciones&&request.method==="GET"){
      const pid=ejecuciones[1],db=env.QUIZ_DB;
      if(!ID_UUID.test(pid))return error("Identificador inválido",400);
      const e=await db.prepare("SELECT propuesta_id FROM propuestas_economicas WHERE propuesta_id=?1 AND fecha_aceptacion IS NOT NULL AND mensualidad>0 AND paquete<>'solo_fisico'").bind(pid).first();
      if(!e)return error("Servicio no encontrado",404);
      if(!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='servicio_ejecuciones_respaldos'").first())return error("Ejecuciones de respaldos pendientes (0022)",503);
      const r=await db.prepare("SELECT id,alcance,fecha_programada,estado,intentos,fecha_creacion,fecha_actualizacion,referencia,observaciones FROM servicio_ejecuciones_respaldos WHERE propuesta_id=?1 ORDER BY fecha_creacion DESC,id DESC LIMIT 101").bind(pid).all();
      return json({ejecutor_habilitado:respaldosHabilitados(env),items:r.results.slice(0,100),limitado:r.results.length>100});
    }
    const politica=path.match(/^\/api\/admin\/servicios\/([0-9a-f-]{36})\/politicas-respaldos$/i);
    if(politica){
      const pid=politica[1],db=env.QUIZ_DB,hoy=hoyMensualidad(),ahora=new Date().toISOString();
      if(!ID_UUID.test(pid))return error("Identificador inválido",400);
      const e=await db.prepare("SELECT propuesta_id FROM propuestas_economicas WHERE propuesta_id=?1 AND fecha_aceptacion IS NOT NULL AND mensualidad>0 AND paquete<>'solo_fisico'").bind(pid).first();
      if(!e)return error("Servicio contratado no encontrado",404);
      const tablas=await db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('servicio_politicas_respaldos','servicio_respaldos')").first();
      if(tablas.n!==2)return error("Políticas de respaldos pendientes (0017 y 0020)",503);
      if(request.method==="GET"){
        const rows=await db.prepare("SELECT p.*,(SELECT MAX(r.fecha_respaldo) FROM servicio_respaldos r WHERE r.propuesta_id=p.propuesta_id AND r.alcance=p.alcance AND r.resultado='correcto' AND r.fecha_respaldo>=p.inicio AND r.fecha_respaldo<=?2) AS ultimo_correcto,(SELECT r.resultado FROM servicio_respaldos r WHERE r.propuesta_id=p.propuesta_id AND r.alcance=p.alcance AND r.fecha_respaldo>=p.inicio AND r.fecha_respaldo<=?2 ORDER BY r.fecha_respaldo DESC,r.fecha_registro DESC,r.id DESC LIMIT 1) AS ultimo_resultado FROM servicio_politicas_respaldos p WHERE p.propuesta_id=?1 ORDER BY p.alcance").bind(pid,hoy).all();
        return json({hoy,items:rows.results.map(p=>({...p,...estadoPoliticaRespaldo(p,hoy)})),ejecucion_automatica:respaldosHabilitados(env)});
      }
      if(request.method==="PUT"){
        const d=await leerJson(request,3000);
        if(!d||!["datos","archivos","completo","configuracion"].includes(d.alcance)||!Number.isSafeInteger(d.frecuencia_dias)||d.frecuencia_dias<1||d.frecuencia_dias>365||!Number.isSafeInteger(d.retencion_dias)||d.retencion_dias<d.frecuencia_dias||d.retencion_dias>3650||!fechaMensualidad(d.inicio)||d.inicio<"2000-01-01"||d.inicio>"2100-12-31"||typeof d.habilitada!=="boolean"||!Number.isSafeInteger(d.version)||d.version<0)return error("Revisa frecuencia, retención, inicio y versión",400);
        const r=d.version===0?await db.prepare("INSERT INTO servicio_politicas_respaldos(propuesta_id,alcance,frecuencia_dias,retencion_dias,inicio,habilitada,fecha_actualizacion) VALUES(?1,?2,?3,?4,?5,?6,?7) ON CONFLICT(propuesta_id,alcance) DO NOTHING").bind(pid,d.alcance,d.frecuencia_dias,d.retencion_dias,d.inicio,Number(d.habilitada),ahora).run():await db.prepare("UPDATE servicio_politicas_respaldos SET frecuencia_dias=?3,retencion_dias=?4,inicio=?5,habilitada=?6,fecha_actualizacion=?7,version=version+1 WHERE propuesta_id=?1 AND alcance=?2 AND version=?8").bind(pid,d.alcance,d.frecuencia_dias,d.retencion_dias,d.inicio,Number(d.habilitada),ahora,d.version).run();
        return r.meta.changes?json({ok:true}):error("La política cambió. Actualiza antes de guardar.",409);
      }
      return error("Método no permitido",405);
    }
    const respaldo=path.match(/^\/api\/admin\/servicios\/([0-9a-f-]{36})\/respaldos(?:\/([0-9a-f-]{36})\/pruebas)?$/i);
    if(respaldo){
      const [,pid,rid]=respaldo,db=env.QUIZ_DB,hoy=hoyMensualidad(),ahora=new Date().toISOString();
      if(!ID_UUID.test(pid)||(rid&&!ID_UUID.test(rid)))return error("Identificador inválido",400);
      const e=await db.prepare("SELECT propuesta_id FROM propuestas_economicas WHERE propuesta_id=?1 AND fecha_aceptacion IS NOT NULL AND mensualidad>0 AND paquete<>'solo_fisico'").bind(pid).first();
      if(!e)return error("Servicio contratado no encontrado",404);
      const tablas=await db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('servicio_respaldos','servicio_pruebas_restauracion')").first();
      if(tablas.n!==2)return error("Control de respaldos pendiente de habilitar (0017)",503);
      if(!rid&&request.method==="GET"){
        const resumen=await db.prepare("SELECT COUNT(*) AS total,MAX(CASE WHEN resultado='correcto' AND alcance='completo' THEN fecha_respaldo END) AS ultimo_completo,MAX(CASE WHEN resultado='correcto' THEN fecha_respaldo END) AS ultimo_correcto,MAX(fecha_respaldo) AS ultimo_intento FROM servicio_respaldos WHERE propuesta_id=?1").bind(pid).first();
        const prueba=await db.prepare("SELECT p.fecha_prueba,p.resultado,r.alcance FROM servicio_pruebas_restauracion p JOIN servicio_respaldos r ON r.id=p.respaldo_id WHERE r.propuesta_id=?1 ORDER BY p.fecha_prueba DESC,p.fecha_registro DESC,p.id DESC LIMIT 1").bind(pid).first();
        const r=await db.prepare("SELECT r.*,(SELECT COUNT(*) FROM servicio_pruebas_restauracion p WHERE p.respaldo_id=r.id) AS pruebas FROM servicio_respaldos r WHERE propuesta_id=?1 ORDER BY fecha_respaldo DESC,fecha_registro DESC,id DESC LIMIT 101").bind(pid).all();
        return json({hoy,resumen,ultima_prueba:prueba,items:r.results.slice(0,100),limitado:r.results.length>100});
      }
      if(!rid&&request.method==="POST"){
        const d=await leerJson(request,10000);
        if(!d||typeof d.id!=="string"||!ID_UUID.test(d.id)||!fechaMensualidad(d.fecha_respaldo)||d.fecha_respaldo>hoy||!["datos","archivos","completo","configuracion"].includes(d.alcance)||!["correcto","parcial","fallido"].includes(d.resultado)||!["manual","automatizado","proveedor"].includes(d.metodo)||!textoEntrega(d.referencia,0,200)||!textoEntrega(d.observaciones,0,2000)||(d.resultado!=="correcto"&&!textoEntrega(d.observaciones,3,2000)))return error("Revisa los datos del respaldo",400);
        const vals=[d.fecha_respaldo,d.alcance,d.resultado,d.metodo,d.referencia.trim(),d.observaciones.trim()];
        const r=await db.prepare("INSERT INTO servicio_respaldos(id,propuesta_id,fecha_respaldo,alcance,resultado,metodo,referencia,observaciones,fecha_registro) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9) ON CONFLICT(id) DO NOTHING").bind(d.id,pid,...vals,ahora).run();
        if(r.meta.changes)return json({ok:true},201);
        const p=await db.prepare("SELECT * FROM servicio_respaldos WHERE id=?1 AND propuesta_id=?2").bind(d.id,pid).first();
        return p&&[p.fecha_respaldo,p.alcance,p.resultado,p.metodo,p.referencia,p.observaciones].every((v,i)=>v===vals[i])?json({ok:true,repetido:true}):error("Identificador en conflicto",409);
      }
      if(!rid)return error("Método no permitido",405);
      const b=await db.prepare("SELECT id,fecha_respaldo,resultado FROM servicio_respaldos WHERE id=?1 AND propuesta_id=?2").bind(rid,pid).first();
      if(!b)return error("Respaldo no encontrado",404);
      if(request.method==="GET"){
        const r=await db.prepare("SELECT id,fecha_prueba,resultado,minutos,observaciones,fecha_registro FROM servicio_pruebas_restauracion WHERE respaldo_id=?1 ORDER BY fecha_prueba DESC,fecha_registro DESC,id DESC LIMIT 101").bind(rid).all();
        return json({items:r.results.slice(0,100),limitado:r.results.length>100});
      }
      if(request.method==="POST"){
        const d=await leerJson(request,10000);
        if(!d||typeof d.id!=="string"||!ID_UUID.test(d.id)||!fechaMensualidad(d.fecha_prueba)||d.fecha_prueba<b.fecha_respaldo||d.fecha_prueba>hoy||!["correcto","parcial","fallido"].includes(d.resultado)||!Number.isSafeInteger(d.minutos)||d.minutos<0||d.minutos>10080||!textoEntrega(d.observaciones,3,2000))return error("Revisa los datos de la prueba",400);
        if(b.resultado==="fallido")return error("No se puede registrar una restauración de un respaldo fallido",409);
        const r=await db.prepare("INSERT INTO servicio_pruebas_restauracion(id,respaldo_id,fecha_prueba,resultado,minutos,observaciones,fecha_registro) SELECT ?1,id,?2,?3,?4,?5,?6 FROM servicio_respaldos WHERE id=?7 AND propuesta_id=?8 AND resultado<>'fallido' ON CONFLICT(id) DO NOTHING").bind(d.id,d.fecha_prueba,d.resultado,d.minutos,d.observaciones.trim(),ahora,rid,pid).run();
        if(r.meta.changes)return json({ok:true},201);
        const p=await db.prepare("SELECT * FROM servicio_pruebas_restauracion WHERE id=?1 AND respaldo_id=?2").bind(d.id,rid).first();
        return p&&p.fecha_prueba===d.fecha_prueba&&p.resultado===d.resultado&&p.minutos===d.minutos&&p.observaciones===d.observaciones.trim()?json({ok:true,repetido:true}):error("Identificador en conflicto",409);
      }
      return error("Método no permitido",405);
    }
    const evidencia=path.match(/^\/api\/admin\/servicios\/([0-9a-f-]{36})\/soporte\/([0-9a-f-]{36})\/evidencias(?:\/([0-9a-f-]{36}))?$/i);
    if(evidencia){
      const [,pid,tid,aid]=evidencia,db=env.QUIZ_DB;
      if(![pid,tid].every(uuidEvidencia)||(aid&&!uuidEvidencia(aid)))return error("Identificador inválido",400);
      const t=await db.prepare("SELECT t.id,t.estado FROM servicio_soporte t WHERE t.id=?1 AND t.propuesta_id=?2").bind(tid,pid).first();
      if(!t)return error("Solicitud no encontrada",404);
      if(!await tablaEvidencias(db)||!env.COTIZACIONES_R2)return error("Evidencias pendientes de habilitar (migración 0015 y R2)",503);
      const consultar=async id=>db.prepare("SELECT a.* FROM servicio_soporte_evidencias a JOIN servicio_soporte t ON t.id=a.soporte_id WHERE a.id=?1 AND t.id=?2 AND t.propuesta_id=?3").bind(id,tid,pid).first();
      if(request.method==="GET"&&!aid){
        const r=await db.prepare("SELECT a.* FROM servicio_soporte_evidencias a JOIN servicio_soporte t ON t.id=a.soporte_id WHERE t.id=?1 AND t.propuesta_id=?2 ORDER BY a.fecha_registro DESC LIMIT 20").bind(tid,pid).all();
        return json({evidencias:r.results.map(proyectarEvidencia)});
      }
      if(request.method==="GET"&&aid){
        const a=await consultar(aid);if(!a)return error("Evidencia no encontrada",404);
        const obj=await env.COTIZACIONES_R2.get(a.clave_r2);if(!obj)return error("Archivo no encontrado",404);
        return new Response(obj.body,{headers:{"Content-Type":a.tipo_mime,"Content-Disposition":"inline","Cache-Control":"private,no-store","Content-Security-Policy":"default-src 'none'; sandbox","X-Content-Type-Options":"nosniff"}});
      }
      if(request.method==="POST"&&!aid){
        if(!request.headers.get("content-type")?.startsWith("multipart/form-data")||Number(request.headers.get("content-length")||0)>4344304)return error("Archivo demasiado grande o formato inválido",400);
        const form=await request.formData(),file=form.get("imagen"),vis=form.get("visibilidad");
        if(!(file instanceof File)||file.size>4194304||!["interna","cliente"].includes(vis))return error("Imagen o visibilidad inválida",400);
        const publica=vis==="cliente";
        const cliente=publica&&await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='servicio_soporte_cliente'").first();
        if(publica&&!cliente)return error("Solicitud de cliente no disponible",409);
        const extra=publica?" AND EXISTS(SELECT 1 FROM servicio_soporte_cliente c WHERE c.soporte_id=t.id)":"";
        const insertar=x=>db.prepare("INSERT INTO servicio_soporte_evidencias(id,soporte_id,clave_r2,autor,visibilidad,descripcion,tipo_mime,tamano_bytes,sha256,fecha_registro) SELECT ?1,t.id,?2,?3,?4,?5,?6,?7,?8,?9 FROM servicio_soporte t WHERE t.id=?10 AND t.propuesta_id=?11 AND t.estado<>'cancelado' AND (SELECT COUNT(*) FROM servicio_soporte_evidencias a WHERE a.soporte_id=t.id)<20"+extra+" ON CONFLICT(id) DO NOTHING").bind(...valoresEvidencia(x),tid,pid).run();
        const r=await guardarEvidencia(env,tid,{id:form.get("id"),descripcion:form.get("descripcion"),mime:file.type,bytes:await file.arrayBuffer()},"lapazimpresion3d",vis,insertar,consultar);
        return r.ok?json(r,201):error(r.error==="datos_invalidos"?"Imagen inválida (JPG, PNG o WebP, máximo 4 MB)":"No se guardó la evidencia: "+r.error,r.error==="datos_invalidos"?400:409);
      }
      return error("Método no permitido",405);
    }
    const soporte=path.match(/^\/api\/admin\/servicios\/([0-9a-f-]{36})\/soporte(?:\/([0-9a-f-]{36})(?:\/(intervenciones|mensajes))?)?$/i);
    if(soporte){
      const db=env.QUIZ_DB,[,pid,tid,accion]=soporte,hoy=hoyMensualidad(),ahora=new Date().toISOString();
      const e=await db.prepare("SELECT paquete,fecha_aceptacion FROM propuestas_economicas WHERE propuesta_id=?1 AND fecha_aceptacion IS NOT NULL AND mensualidad>0 AND paquete<>'solo_fisico'").bind(pid).first();
      if(!e)return error("Servicio contratado no encontrado",404);
      const tabla=await db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('servicio_soporte','servicio_intervenciones')").first();
      if(tabla.n!==2)return error("Soporte pendiente de habilitar (migración 0011)",503);
      const clienteSoporte=!!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='servicio_soporte_cliente'").first();
      if(!tid&&request.method==="GET"){
        const objetivo=url.searchParams.get("ticket");if(objetivo&&!ID_UUID.test(objetivo))return error("Identificador inválido",400);
        const r=await db.prepare("SELECT t.*,"+(clienteSoporte?"EXISTS(SELECT 1 FROM servicio_soporte_cliente c WHERE c.soporte_id=t.id)":"0")+" AS desde_panel,(SELECT COALESCE(SUM(i.minutos),0) FROM servicio_intervenciones i WHERE i.soporte_id=t.id) AS minutos FROM servicio_soporte t WHERE propuesta_id=?1 AND (?2 IS NULL OR id=?2) ORDER BY CASE WHEN estado IN ('resuelto','cancelado') THEN 1 ELSE 0 END,CASE prioridad WHEN 'critica' THEN 0 WHEN 'alta' THEN 1 WHEN 'normal' THEN 2 ELSE 3 END,fecha_actualizacion DESC LIMIT 101").bind(pid,objetivo||null).all();
        const resumen=await db.prepare("SELECT COUNT(*) AS total,COALESCE(SUM(CASE WHEN estado NOT IN ('resuelto','cancelado') THEN 1 ELSE 0 END),0) AS pendientes FROM servicio_soporte WHERE propuesta_id=?1").bind(pid).first();
        const mes=await db.prepare("SELECT i.clasificacion,COALESCE(SUM(i.minutos),0) AS minutos FROM servicio_intervenciones i JOIN servicio_soporte t ON t.id=i.soporte_id WHERE t.propuesta_id=?1 AND substr(i.fecha_trabajo,1,7)=?2 GROUP BY i.clasificacion").bind(pid,hoy.slice(0,7)).all();
        return json({items:r.results.slice(0,100),limitado:r.results.length>100,resumen,mes:mes.results,hoy});
      }
      if(!tid&&request.method==="POST"){
        const d=await leerJson(request,10000);if(!soporteNuevoValido(d))return error("Revisa los datos de la solicitud",400);
        const res=await db.prepare("INSERT INTO servicio_soporte(id,propuesta_id,titulo,descripcion,tipo,prioridad,origen,fecha_registro,fecha_actualizacion) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?8) ON CONFLICT(id) DO NOTHING").bind(d.id,pid,d.titulo.trim(),d.descripcion.trim(),d.tipo,d.prioridad,d.origen,ahora).run();
        if(res.meta.changes)return json({ok:true},201);
        const previo=await db.prepare("SELECT * FROM servicio_soporte WHERE id=?1 AND propuesta_id=?2").bind(d.id,pid).first();
        return previo&&previo.titulo===d.titulo.trim()&&previo.descripcion===d.descripcion.trim()&&previo.tipo===d.tipo&&previo.prioridad===d.prioridad&&previo.origen===d.origen?json({ok:true,repetido:true}):error("Identificador ya utilizado",409);
      }
      if(!tid)return error("Método no permitido",405);
      const t=await db.prepare("SELECT * FROM servicio_soporte WHERE id=?1 AND propuesta_id=?2").bind(tid,pid).first();
      if(!t)return error("Solicitud no encontrada",404);
      if(accion==="mensajes"){
        const existe=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='servicio_soporte_mensajes'").first();
        if(!existe)return error("Conversación pendiente de habilitar (migración 0012)",503);
        if(request.method==="GET"){
          const r=await db.prepare("SELECT id,autor,texto,fecha_registro FROM servicio_soporte_mensajes WHERE soporte_id=?1 ORDER BY fecha_registro DESC,id DESC LIMIT 201").bind(tid).all();
          return json({mensajes:r.results.slice(0,200).reverse(),limitado:r.results.length>200});
        }
        if(request.method==="POST"){
          if(!sameOrigin(request))return error("Origen no autorizado",403);
          const d=await leerJson(request,20000);
          if(!d||typeof d.id!=="string"||!ID_UUID.test(d.id)||!textoEntrega(d.texto,1,3000))return error("Mensaje inválido",400);
          const previo=await db.prepare("SELECT soporte_id,autor,texto FROM servicio_soporte_mensajes WHERE id=?1").bind(d.id).first();
          if(previo)return previo.soporte_id===tid&&previo.autor==="lapazimpresion3d"&&previo.texto===d.texto.trim()?json({ok:true,repetido:true}):error("Identificador ya utilizado",409);
          const r=await db.prepare("INSERT INTO servicio_soporte_mensajes(id,soporte_id,autor,texto,fecha_registro) SELECT ?1,id,'lapazimpresion3d',?2,?3 FROM servicio_soporte WHERE id=?4 AND propuesta_id=?5 AND estado<>'cancelado' ON CONFLICT(id) DO NOTHING").bind(d.id,d.texto.trim(),ahora,tid,pid).run();
          return r.meta.changes?json({ok:true},201):error("Solicitud cancelada o mensaje duplicado. Actualiza.",409);
        }
        return error("Método no permitido",405);
      }
      if(!accion&&request.method==="GET"){
        const r=await db.prepare("SELECT * FROM servicio_intervenciones WHERE soporte_id=?1 ORDER BY fecha_trabajo DESC,fecha_registro DESC LIMIT 201").bind(tid).all();
        const cliente=clienteSoporte?await db.prepare("SELECT categoria,modulo,impacto,fecha_registro FROM servicio_soporte_cliente WHERE soporte_id=?1").bind(tid).first():null;
        const disponible=!!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='servicio_soporte_resoluciones'").first();
        const resoluciones=disponible?(await db.prepare("SELECT version_solucion,solucion,fecha_solucion,decision,comentario,fecha_decision FROM servicio_soporte_resoluciones WHERE soporte_id=?1 ORDER BY version_solucion DESC LIMIT 100").bind(tid).all()).results:[];
        return json({solicitud:t,cliente,intervenciones:r.results.slice(0,200),limitado:r.results.length>200,hoy,resoluciones,resoluciones_disponibles:disponible});
      }
      if(!accion&&request.method==="PATCH"){
        const d=await leerJson(request,10000);if(!d||!SOPORTE_ESTADOS.includes(d.estado)||!SOPORTE_PRIORIDADES.includes(d.prioridad)||!Number.isSafeInteger(d.version))return error("Estado, prioridad o versión inválidos",400);
        if(d.estado==="resuelto"&&t.estado!=="resuelto"){
          const externo=clienteSoporte&&await db.prepare("SELECT soporte_id FROM servicio_soporte_cliente WHERE soporte_id=?1").bind(tid).first();
          if(externo){
            if(!textoEntrega(d.solucion,3,2000))return error("Describe la solución visible para el cliente",400);
            if(!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='servicio_soporte_resoluciones'").first())return error("Resoluciones pendientes de habilitar (0016)",503);
            const rr=await db.batch([
              db.prepare("INSERT INTO servicio_soporte_resoluciones(soporte_id,version_solucion,solucion,fecha_solucion) SELECT id,version+1,?1,?2 FROM servicio_soporte WHERE id=?3 AND propuesta_id=?4 AND version=?5 AND estado<>'resuelto'").bind(d.solucion.trim(),ahora,tid,pid,d.version),
              db.prepare("UPDATE servicio_soporte SET estado='resuelto',prioridad=?1,version=version+1,fecha_actualizacion=?2 WHERE id=?3 AND propuesta_id=?4 AND version=?5 AND EXISTS(SELECT 1 FROM servicio_soporte_resoluciones WHERE soporte_id=?3 AND version_solucion=?5+1)").bind(d.prioridad,ahora,tid,pid,d.version)
            ]);
            return rr[0].meta.changes===1&&rr[1].meta.changes===1?json({ok:true}):error("La solicitud cambió. Actualiza.",409);
          }
        }
        const r=await db.prepare("UPDATE servicio_soporte SET estado=?1,prioridad=?2,version=version+1,fecha_actualizacion=?3 WHERE id=?4 AND propuesta_id=?5 AND version=?6").bind(d.estado,d.prioridad,ahora,tid,pid,d.version).run();
        return r.meta.changes?json({ok:true}):error("La solicitud cambió. Actualiza.",409);
      }
      if(accion==="intervenciones"&&request.method==="POST"){
        const d=await leerJson(request,12000);if(!intervencionValida(d,hoy)||d.fecha_trabajo<e.fecha_aceptacion)return error("Revisa fecha, minutos y autorización del trabajo adicional",400);
        const previo=await db.prepare("SELECT * FROM servicio_intervenciones WHERE id=?1").bind(d.id).first();
        if(previo)return previo.soporte_id===tid&&previo.descripcion===d.descripcion.trim()&&previo.minutos===d.minutos&&previo.fecha_trabajo===d.fecha_trabajo&&previo.clasificacion===d.clasificacion&&previo.autorizacion===d.autorizacion.trim()?json({ok:true,repetido:true}):error("Identificador ya utilizado",409);
        const r=await db.prepare("INSERT INTO servicio_intervenciones(id,soporte_id,descripcion,minutos,fecha_trabajo,clasificacion,autorizacion,fecha_registro) SELECT ?1,id,?2,?3,?4,?5,?6,?7 FROM servicio_soporte WHERE id=?8 AND propuesta_id=?9 AND estado<>'cancelado' ON CONFLICT(id) DO NOTHING").bind(d.id,d.descripcion.trim(),d.minutos,d.fecha_trabajo,d.clasificacion,d.autorizacion.trim(),ahora,tid,pid).run();
        return r.meta.changes?json({ok:true},201):error("Solicitud cancelada o registro duplicado. Actualiza.",409);
      }
      return error("Método no permitido",405);
    }
    const mensual=path.match(/^\/api\/admin\/mensualidades\/([0-9a-f-]{36})(?:\/(pagos))?$/i);
    if(mensual){
      const id=mensual[1],accion=mensual[2],db=env.QUIZ_DB,hoy=hoyMensualidad();
      if(request.method!=="GET"&&!sameOrigin(request))return error("Origen no autorizado",403);
      const e=await db.prepare("SELECT paquete,mensualidad,total_mensual,fecha_aceptacion FROM propuestas_economicas WHERE propuesta_id=?1 AND fecha_aceptacion IS NOT NULL AND mensualidad>0 AND paquete<>'solo_fisico'").bind(id).first();
      if(!e)return error("No hay una propuesta mensual aceptada",404);
      const q=await db.prepare("SELECT * FROM suscripciones_cliente WHERE propuesta_id=?1").bind(id).first();
      if(!accion&&request.method==="GET"){
        const p=await db.prepare("SELECT id,inicio,fin,dia_ancla,importe,fecha,metodo,referencia FROM pagos_mensualidad WHERE propuesta_id=?1 ORDER BY fin DESC").bind(id).all();
        return json({suscripcion:q,acuerdo:e,pagos:p.results,hoy,...estadoMensualidad(q||{},p.results[0],hoy)});
      }
      if(!accion&&request.method==="POST"){
        const d=await leerJson(request,200);
        if(!fechaMensualidad(d?.inicio)||d.inicio>hoy||d.inicio<e.fecha_aceptacion)return error("La fecha de inicio debe estar entre la aceptación y hoy.",400);
        const res=await db.prepare("INSERT INTO suscripciones_cliente(propuesta_id,inicio,mensualidad,total_mensual,fecha_actualizacion) SELECT propuesta_id,?2,mensualidad,total_mensual,?3 FROM propuestas_economicas WHERE propuesta_id=?1 AND fecha_aceptacion IS NOT NULL AND mensualidad>0 AND paquete<>'solo_fisico' ON CONFLICT(propuesta_id) DO NOTHING").bind(id,d.inicio,new Date().toISOString()).run();
        return res.meta.changes?json({ok:true},201):error("Ya existe una suscripción. Vuelve a cargarla.",409);
      }
      if(!q)return error("Registra primero el inicio del servicio",409);
      if(!accion&&request.method==="PATCH"){
        const d=await leerJson(request,200);
        if(!["activo","suspendido","cancelado"].includes(d?.estado)||!Number.isSafeInteger(d.version))return error("Estado o versión inválidos",400);
        const res=await db.prepare("UPDATE suscripciones_cliente SET estado=?1,version=version+1,fecha_actualizacion=?2 WHERE propuesta_id=?3 AND version=?4 AND estado<>'cancelado'").bind(d.estado,new Date().toISOString(),id,d.version).run();
        return res.meta.changes?json({ok:true}):error("La suscripción cambió o ya está cancelada.",409);
      }
      if(accion==="pagos"&&request.method==="POST"){
        const d=await leerJson(request,1500);
        if(!pagoMensualidadValido(d,hoy)||d.fecha<e.fecha_aceptacion)return error("Datos de pago inválidos",400);
        const previo=await db.prepare("SELECT * FROM pagos_mensualidad WHERE id=?1").bind(d.id).first();
        if(previo)return previo.propuesta_id===id&&previo.fecha===d.fecha&&previo.metodo===d.metodo&&previo.referencia===d.referencia.trim()&&((d.modo==="continuar"&&previo.inicio===d.esperada)||(d.modo==="reiniciar"&&previo.inicio>=d.esperada))?json({ok:true,repetido:true}):error("Identificador de pago ya utilizado.",409);
        const ultimo=await db.prepare("SELECT fin,dia_ancla FROM pagos_mensualidad WHERE propuesta_id=?1 ORDER BY fin DESC LIMIT 1").bind(id).first();
        const periodo=periodoMensualidad(q,ultimo,d,hoy);
        if(!periodo)return error("La renovación no corresponde al periodo pendiente o el servicio no está activo. Actualiza.",409);
        // El máximo fin y la versión se verifican dentro de la escritura: evita duplicar periodos simultáneos.
        const res=await db.prepare("INSERT INTO pagos_mensualidad(id,propuesta_id,inicio,fin,dia_ancla,importe,fecha,metodo,referencia,fecha_registro) SELECT ?1,propuesta_id,?3,?4,?5,total_mensual,?6,?7,?8,?9 FROM suscripciones_cliente WHERE propuesta_id=?2 AND estado='activo' AND version=?10 AND COALESCE((SELECT MAX(fin) FROM pagos_mensualidad WHERE propuesta_id=?2),inicio)=?11 ON CONFLICT DO NOTHING").bind(d.id,id,periodo.inicio,periodo.fin,periodo.dia_ancla,d.fecha,d.metodo,d.referencia.trim(),new Date().toISOString(),q.version,d.esperada).run();
        return res.meta.changes?json({ok:true,periodo},201):error("El periodo cambió. Actualiza antes de registrar otro pago.",409);
      }
      return error("Método no permitido",405);
    }
    const economica=path.match(/^\/api\/admin\/propuestas\/([0-9a-f-]{36})\/economica(?:\/(aceptar|pagos|historial))?$/i);
    if(economica){
      const id=economica[1],accion=economica[2];
      if(request.method!=="GET"&&!sameOrigin(request))return error("Origen no autorizado",403);
      const propuesta=await env.QUIZ_DB.prepare("SELECT id,estado FROM quiz_propuestas WHERE id=?1").bind(id).first();
      if(!propuesta)return error("Solicitud no encontrada",404);
      const db=env.QUIZ_DB;
      if(accion==="historial"&&request.method==="GET"){
        const tabla=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='propuestas_economicas_historial'").first();
        if(!tabla)return json({disponible:false,items:[],siguiente:null});
        const version=url.searchParams.get("version"),antes=url.searchParams.get("antes");
        if(version!==null){
          if(!/^\d{1,7}$/.test(version)||Number(version)<1)return error("Versión inválida",400);
          const h=await db.prepare("SELECT * FROM propuestas_economicas_historial WHERE propuesta_id=?1 AND version=?2").bind(id,Number(version)).first();
          return h?json({disponible:true,historica:true,propuesta:h,pagos:[],pagado:0}):error("Versión histórica no encontrada",404);
        }
        if(antes!==null&&(!/^\d{1,7}$/.test(antes)||Number(antes)<1))return error("Paginación inválida",400);
        const h=await db.prepare("SELECT version,paquete,total_inicial,total_mensual,fecha_actualizacion,archivada_en,motivo FROM propuestas_economicas_historial WHERE propuesta_id=?1 AND version<?2 ORDER BY version DESC LIMIT 31").bind(id,antes===null?10000001:Number(antes)).all();
        const items=h.results.slice(0,30);
        return json({disponible:true,items,siguiente:h.results.length>30?items[items.length-1].version:null});
      }
      if(!accion&&request.method==="GET"){
        const q=await db.prepare("SELECT * FROM propuestas_economicas WHERE propuesta_id=?1").bind(id).first();
        if(!q)return json({propuesta:null,pagos:[]});
        const p=await db.prepare("SELECT id,importe,fecha,metodo,referencia,fecha_registro FROM pagos_propuesta WHERE propuesta_id=?1 ORDER BY fecha,fecha_registro,id").bind(id).all();
        const pagado=p.results.reduce((n,x)=>n+x.importe,0);
        return json({propuesta:q,pagos:p.results,pagado,saldo:q.total_inicial-pagado});
      }
      if(!accion&&request.method==="PUT"){
        const d=await leerJson(request,26000);
        if(!propuestaEconomicaValida(d))return error("Revisa alcance, paquete e importes; la fabricación de pago único no admite mensualidad ni implementación web.",400);
        const descuento=calcularDescuentoPropuesta(d),n=descuento.neto,t=totalesEconomicos(n),ahora=new Date().toISOString();
        const previo=await db.prepare("SELECT * FROM propuestas_economicas WHERE propuesta_id=?1").bind(id).first();
        if(previo?.descuento_json&&previo.descuento_json!=="{}"&&d.descuento==null)return error("Actualiza el panel para editar una propuesta con descuento.",409);
        const args=[id,d.paquete,d.alcance.trim(),n.implementacion,n.fabricacion,n.extras,n.mensualidad,t.total_inicial,t.total_mensual,ahora];
        let res;
        // Sin descuento se conserva la ruta histórica incluso antes de aplicar la migración.
        if(descuento.detalle||previo?.descuento_json&&previo.descuento_json!=="{}"){
          const columnas=await db.prepare("PRAGMA table_info(propuestas_economicas)").all();
          if(!columnas.results.some(c=>c.name==="descuento_json"))return error("Aplica la migración 0030 de descuentos antes de guardar.",503);
          const detalle=JSON.stringify(descuento.detalle||{});
          res=d.version===0
            ?await db.prepare("INSERT INTO propuestas_economicas(propuesta_id,paquete,alcance,implementacion,fabricacion,extras,mensualidad,total_inicial,total_mensual,fecha_actualizacion,descuento_json) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11) ON CONFLICT(propuesta_id) DO NOTHING").bind(...args,detalle).run()
            :await db.prepare("UPDATE propuestas_economicas SET paquete=?2,alcance=?3,implementacion=?4,fabricacion=?5,extras=?6,mensualidad=?7,total_inicial=?8,total_mensual=?9,fecha_actualizacion=?10,version=version+1,descuento_json=?12 WHERE propuesta_id=?1 AND version=?11 AND fecha_aceptacion IS NULL").bind(...args,d.version,detalle).run();
        }else{
          res=d.version===0
            ?await db.prepare("INSERT INTO propuestas_economicas(propuesta_id,paquete,alcance,implementacion,fabricacion,extras,mensualidad,total_inicial,total_mensual,fecha_actualizacion) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10) ON CONFLICT(propuesta_id) DO NOTHING").bind(...args).run()
            :await db.prepare("UPDATE propuestas_economicas SET paquete=?2,alcance=?3,implementacion=?4,fabricacion=?5,extras=?6,mensualidad=?7,total_inicial=?8,total_mensual=?9,fecha_actualizacion=?10,version=version+1 WHERE propuesta_id=?1 AND version=?11 AND fecha_aceptacion IS NULL").bind(...args,d.version).run();
        }
        return res.meta.changes?json({ok:true}):error("La propuesta cambió o fue aceptada. Vuelve a cargarla.",409);
      }
      if(accion==="aceptar"&&request.method==="POST"){
        const d=await leerJson(request,250);
        if(!fechaEconomicaValida(d?.fecha)||!Number.isSafeInteger(d?.version)||d.version<1)return error("Fecha o versión inválida",400);
        const resultados=await db.batch([
          db.prepare("UPDATE propuestas_economicas SET fecha_aceptacion=?1,fecha_actualizacion=?2,version=version+1 WHERE propuesta_id=?3 AND version=?4 AND fecha_aceptacion IS NULL").bind(d.fecha,new Date().toISOString(),id,d.version),
          db.prepare("UPDATE quiz_propuestas SET estado='cotizado' WHERE id=?1 AND estado<>'cerrado' AND EXISTS(SELECT 1 FROM propuestas_economicas WHERE propuesta_id=?1 AND fecha_aceptacion=?2 AND version=?3)").bind(id,d.fecha,d.version+1)
        ]);
        return resultados[0].meta.changes?json({ok:true}):error("La propuesta cambió o ya fue aceptada.",409);
      }
      if(accion==="pagos"&&request.method==="POST"){
        const d=await leerJson(request,1600);
        if(!pagoEconomicoValido(d))return error("Pago inválido",400);
        // Una sola escritura condicional evita sobrepagos concurrentes y duplicados.
        const res=await db.prepare("INSERT INTO pagos_propuesta(id,propuesta_id,importe,fecha,metodo,referencia,fecha_registro) SELECT ?1,?2,?3,?4,?5,?6,?7 FROM propuestas_economicas q WHERE q.propuesta_id=?2 AND q.fecha_aceptacion IS NOT NULL AND ?3<=q.total_inicial-COALESCE((SELECT SUM(importe) FROM pagos_propuesta WHERE propuesta_id=?2),0) ON CONFLICT(id) DO NOTHING").bind(d.id,id,d.importe,d.fecha,d.metodo,d.referencia.trim(),new Date().toISOString()).run();
        if(res.meta.changes)return json({ok:true},201);
        const anterior=await db.prepare("SELECT propuesta_id,importe,fecha,metodo,referencia FROM pagos_propuesta WHERE id=?1").bind(d.id).first();
        if(anterior&&anterior.propuesta_id===id&&anterior.importe===d.importe&&anterior.fecha===d.fecha&&anterior.metodo===d.metodo&&anterior.referencia===d.referencia.trim())return json({ok:true,repetido:true});
        return error("El pago supera el saldo inicial, la propuesta no está aceptada o la referencia de operación ya existe.",409);
      }
      return error("Método no permitido",405);
    }
    const imagenSolicitud=path.match(/^\/api\/admin\/propuestas\/([0-9a-f-]{36})\/imagen\/([0-2])$/i);
    if(imagenSolicitud && request.method==='GET'){
      if(!env.COTIZACIONES_R2)return error('Almacenamiento no configurado',503);
      const fila=await env.QUIZ_DB.prepare('SELECT ficha_json FROM quiz_propuestas WHERE id=?1').bind(imagenSolicitud[1]).first();
      if(!fila)return error('Solicitud no encontrada',404);
      const adj=JSON.parse(fila.ficha_json).imagenes?.[Number(imagenSolicitud[2])];
      if(!adj||!adj.clave?.startsWith(`solicitudes/${imagenSolicitud[1]}/`))return error('Imagen no encontrada',404);
      const objeto=await env.COTIZACIONES_R2.get(adj.clave);
      if(!objeto)return error('Imagen no encontrada',404);
      return new Response(objeto.body,{headers:{'Content-Type':adj.tipo,'Content-Disposition':`inline; filename="referencia.${IMG_MIME[adj.tipo]||'jpg'}"`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
    }
    // El candado se conserva en la ficha existente, sin exigir una migración remota.
    const desbloqueada="COALESCE(json_extract(ficha_json,'$.proteccion_borrado'),0)<>1";
    if(path==="/api/admin/propuestas/eliminables" && request.method==="GET"){
      const total=await env.QUIZ_DB.prepare("SELECT COUNT(*) AS n FROM quiz_propuestas").first();
      const filas=await env.QUIZ_DB.prepare("SELECT id FROM quiz_propuestas WHERE "+desbloqueada+" ORDER BY fecha,id LIMIT 1001").all();
      if(filas.results.length>1000)return error("Hay más de 1000 solicitudes eliminables. Elimina por selección en grupos.",409);
      return json({ids:filas.results.map(x=>x.id),protegidas:Math.max(0,total.n-filas.results.length)});
    }
    const candado=path.match(/^\/api\/admin\/propuestas\/([0-9a-f-]{36})\/proteccion$/i);
    if(candado&&request.method==="PATCH"){
      if(!sameOrigin(request))return error("Origen no autorizado",403);
      const d=await leerJson(request,100);
      if(typeof d?.protegida!=="boolean")return error("Protección inválida",400);
      const res=await env.QUIZ_DB.prepare("UPDATE quiz_propuestas SET ficha_json=json_set(ficha_json,'$.proteccion_borrado',?1) WHERE id=?2").bind(d.protegida?1:0,candado[1]).run();
      return res.meta.changes?json({ok:true,protegida:d.protegida}):error("Solicitud no encontrada",404);
    }
    const propuesta=path.match(/^\/api\/admin\/propuestas\/([0-9a-f-]{36})$/i);
    if(propuesta && request.method==="PATCH") {
      if(!sameOrigin(request)) return error("Origen no autorizado",403);
      const data=await leerJson(request,160);
      if(!["nueva","en_revision","contactado","cotizado","cerrado"].includes(data?.estado)) return error("Estado inválido",400);
      const result=await env.QUIZ_DB.prepare("UPDATE quiz_propuestas SET estado=?1 WHERE id=?2").bind(data.estado,propuesta[1]).run();
      return json({ok:result.meta.changes>0});
    }
    if(propuesta && request.method==="DELETE") {
      if(!sameOrigin(request))return error("Origen no autorizado",403);
      const db=env.QUIZ_DB,id=propuesta[1];
      const fila=await db.prepare("SELECT ficha_json FROM quiz_propuestas WHERE id=?1").bind(id).first();
      if(!fila)return error("Solicitud no encontrada",404);
      const ficha=JSON.parse(fila.ficha_json);
      if(ficha.proteccion_borrado===1)return error("Solicitud protegida con candado. Desbloquéala antes de eliminar.",409);
      const tablas=new Set((await db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()).results.map(x=>x.name));
      const tieneProyecto=tablas.has("proyectos_cliente");
      const proyecto="SELECT id FROM proyectos_cliente WHERE propuesta_id=?1";
      const guardia="EXISTS(SELECT 1 FROM quiz_propuestas WHERE id=?1 AND "+desbloqueada+")";
      const claves=(ficha.imagenes||[]).map(a=>a.clave);
      if(claves.some(k=>typeof k!=="string"||!k.startsWith("solicitudes/"+id+"/")))return error("Referencias de imágenes inválidas.",409);
      if(tieneProyecto&&tablas.has("proyecto_archivos")){
        const archivos=await db.prepare("SELECT clave_r2 FROM proyecto_archivos WHERE proyecto_id IN ("+proyecto+")").bind(id).all();
        claves.push(...archivos.results.map(x=>x.clave_r2));
      }
      const tieneFotos=tieneProyecto&&tablas.has("proyecto_avances_fotos");
      const tieneEvidencias=tablas.has("servicio_soporte_evidencias")&&tablas.has("servicio_soporte");
      if((claves.length||tieneFotos||tieneEvidencias)&&!env.COTIZACIONES_R2)return error("Almacenamiento de imágenes no disponible.",503);
      const stmts=[];
      const borrar=(tabla,filtro)=>{if(tablas.has(tabla))stmts.push(db.prepare("DELETE FROM "+tabla+" WHERE "+filtro+" AND "+guardia).bind(id));};
      let indiceEvidencias=-1;
      if(tieneEvidencias){indiceEvidencias=stmts.length;stmts.push(db.prepare("DELETE FROM servicio_soporte_evidencias WHERE soporte_id IN (SELECT id FROM servicio_soporte WHERE propuesta_id=?1) AND "+guardia+" RETURNING clave_r2").bind(id));}
      if(tablas.has("servicio_soporte")){borrar("servicio_soporte_mensajes","soporte_id IN (SELECT id FROM servicio_soporte WHERE propuesta_id=?1)");borrar("servicio_intervenciones","soporte_id IN (SELECT id FROM servicio_soporte WHERE propuesta_id=?1)");}
      if(tablas.has("servicio_soporte"))borrar("servicio_soporte_cliente","soporte_id IN (SELECT id FROM servicio_soporte WHERE propuesta_id=?1)");
      if(tablas.has("servicio_soporte"))borrar("servicio_soporte_resoluciones","soporte_id IN (SELECT id FROM servicio_soporte WHERE propuesta_id=?1)");
      borrar("servicio_soporte","propuesta_id=?1");
      if(tablas.has("servicio_respaldos")){borrar("servicio_recuperaciones","respaldo_id IN (SELECT id FROM servicio_respaldos WHERE propuesta_id=?1)");borrar("servicio_retencion_copias","respaldo_id IN (SELECT id FROM servicio_respaldos WHERE propuesta_id=?1)");}
      if(tablas.has("servicio_respaldos"))borrar("servicio_pruebas_restauracion","respaldo_id IN (SELECT id FROM servicio_respaldos WHERE propuesta_id=?1)");
      borrar("servicio_respaldos","propuesta_id=?1");
      borrar("servicio_politicas_respaldos","propuesta_id=?1");
      if(tablas.has("servicio_ejecuciones_respaldos"))borrar("servicio_reconciliaciones_respaldos","ejecucion_id IN (SELECT id FROM servicio_ejecuciones_respaldos WHERE propuesta_id=?1)");
      borrar("servicio_ejecuciones_respaldos","propuesta_id=?1");
      if(tablas.has("servicio_actualizaciones"))borrar("servicio_novedades","actualizacion_id IN (SELECT id FROM servicio_actualizaciones WHERE propuesta_id=?1)");
      borrar("servicio_actualizaciones","propuesta_id=?1");
      borrar("servicio_monitoreo","propuesta_id=?1");
      borrar("servicio_monitoreo_programado","propuesta_id=?1");
      if(tablas.has("servicio_costos"))borrar("servicio_costos_correcciones","costo_id IN (SELECT id FROM servicio_costos WHERE propuesta_id=?1)");
      borrar("servicio_costos","propuesta_id=?1");
      borrar("servicio_costeo_mensual","propuesta_id=?1");
      if(tablas.has("servicio_vinculos"))borrar("servicio_informes_mensuales","vinculo_id IN (SELECT id FROM servicio_vinculos WHERE propuesta_id=?1)");
      borrar("servicio_vinculos","propuesta_id=?1");
      borrar("pagos_mensualidad","propuesta_id=?1");
      borrar("suscripciones_cliente","propuesta_id=?1");
      borrar("pagos_propuesta","propuesta_id=?1");
      borrar("propuestas_economicas_historial","propuesta_id=?1");
      borrar("propuestas_economicas","propuesta_id=?1");
      let indiceFotos=-1;
      if(tieneProyecto){
        if(tablas.has("proyecto_posventa"))borrar("proyecto_posventa_historial","caso_id IN (SELECT id FROM proyecto_posventa WHERE proyecto_id IN ("+proyecto+"))");
        borrar("proyecto_posventa","proyecto_id IN ("+proyecto+")");
        if(tieneFotos){indiceFotos=stmts.length;stmts.push(db.prepare("DELETE FROM proyecto_avances_fotos WHERE proyecto_id IN ("+proyecto+") AND "+guardia+" RETURNING proyecto_id,id").bind(id));}
        for(const tabla of ["proyecto_cambios","proyecto_revisiones","proyecto_entregas","proyecto_archivos","proyecto_secciones"])borrar(tabla,"proyecto_id IN ("+proyecto+")");
        borrar("proyectos_cliente","propuesta_id=?1");
      }
      stmts.push(db.prepare("DELETE FROM quiz_propuestas WHERE id=?1 AND "+desbloqueada).bind(id));
      const resultados=await db.batch(stmts);
      if(!resultados[resultados.length-1].meta.changes)return error("Solicitud protegida con candado o ya eliminada.",409);
      if(indiceFotos>=0)for(const a of resultados[indiceFotos].results||[])claves.push("avances/"+a.proyecto_id+"/"+a.id);
      if(indiceEvidencias>=0)for(const a of resultados[indiceEvidencias].results||[])if(/^soporte\/[0-9a-f-]{36}\/[0-9a-f-]{36}$/i.test(a.clave_r2))claves.push(a.clave_r2);
      const limpieza=await Promise.allSettled([...new Set(claves)].map(k=>env.COTIZACIONES_R2.delete(k)));
      const pendientes=limpieza.filter(x=>x.status==="rejected").length;
      if(pendientes)console.error("Limpieza R2 pendiente para solicitud",id,pendientes);
      return json({ok:true,imagenes_pendientes:pendientes});
    }
    if(path==="/api/admin/diagnosticos" && request.method==="GET") {
      const status=url.searchParams.get("estado");
      const estado=["nuevo","revisado"].includes(status)?status:null;
      const referencia=url.searchParams.get("referencia")?.trim() || null;
      if (referencia && !ID_UUID.test(referencia)) return error("Referencia inválida",400);
      const results=await env.QUIZ_DB.prepare("SELECT id,fecha,servicio_id,estado,ficha_json FROM quiz_diagnosticos WHERE (?1 IS NULL OR estado=?1) AND (?2 IS NULL OR id=?2) ORDER BY fecha DESC LIMIT 100").bind(estado,referencia).all();
      return json({items:results.results.map(x=>({id:x.id,fecha:x.fecha,servicio_id:x.servicio_id,estado:x.estado,ficha:JSON.parse(x.ficha_json)}))});
    }
    const detail=path.match(/^\/api\/admin\/diagnosticos\/([0-9a-f-]{36})$/i);
    if(detail && request.method==="DELETE") {
      if(!sameOrigin(request)) return error("Origen no autorizado",403);
      const result=await env.QUIZ_DB.prepare("DELETE FROM quiz_diagnosticos WHERE id=?1").bind(detail[1]).run();
      return json({ok:result.meta.changes>0});
    }
    if(detail && request.method==="PATCH") {
      if(!sameOrigin(request)) return error("Origen no autorizado",403);
      const data=await leerJson(request,100);
      if(!["nuevo","revisado"].includes(data?.estado)) return error("Estado inválido",400);
      const result=await env.QUIZ_DB.prepare("UPDATE quiz_diagnosticos SET estado=?1 WHERE id=?2").bind(data.estado,detail[1]).run();
      return json({ok:result.meta.changes>0});
    }
  }
  return error("Ruta no encontrada",404);
}
export default { async scheduled(controller,env,ctx) { await Promise.allSettled([ejecutarMonitoreo(env).catch(e=>console.error("Monitoreo programado no disponible",e?.name||"Error")),ejecutarRespaldos(env).catch(e=>console.error("Respaldos programados no disponibles",e?.name||"Error"))]); }, async fetch(request,env,ctx) {
  const path=new URL(request.url).pathname;
  try {
    if(path.startsWith("/api/")) {
      const resp=await api(request,env,ctx),headers=new Headers(resp.headers);
      headers.set("Cache-Control","no-store");
      headers.set("X-Content-Type-Options","nosniff");
      headers.set("X-Frame-Options","SAMEORIGIN");
      headers.set("Referrer-Policy","no-referrer");
      headers.set("X-Robots-Tag","noindex, nofollow");
      return new Response(resp.body,{status:resp.status,statusText:resp.statusText,headers});
    }
    const resp=await env.ASSETS.fetch(request);
    if(path==="/cliente" || path.startsWith("/cliente/") || path==="/admin" || path.startsWith("/admin/")) {
      const headers=new Headers(resp.headers);
      headers.set("Cache-Control","no-store");
      headers.set("X-Robots-Tag","noindex, nofollow");
      headers.set("X-Content-Type-Options","nosniff");
      headers.set("Referrer-Policy","no-referrer");
      headers.set("X-Frame-Options","SAMEORIGIN");
      headers.set("Permissions-Policy","camera=(), microphone=(), geolocation=()");
      return new Response(resp.body,{status:resp.status,statusText:resp.statusText,headers});
    }
    return resp;
  } catch(e) { console.error("Error de solicitud",e); return error("Error del servidor",500); }
} };

// Named private RPC entrypoint; no HTTP route to this service.
export { IntegracionComercial } from "./integracion-comercial.mjs";
