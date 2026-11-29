/* Motor comercial orientativo compartido entre navegador y Worker. Centavos de MXN, antes de IVA. */
(function(root){
"use strict";
const CAMPOS=["agregar_inicial","agregar_mensual","retirar_inicial","retirar_mensual"];
const importe=v=>Number.isSafeInteger(v)&&v>=0&&v<=100000000;
const SERVICIOS=Object.freeze([{"id":"qr","nombre":"Código QR para la página","tipo":"fijo"},{"id":"fisicos","nombre":"Soportes QR o llaveros con NFC opcional","tipo":"manual"},{"id":"productos","nombre":"Carga inicial de productos, precios y fotografías","tipo":"productos"},{"id":"seo","nombre":"Configuración SEO básica","tipo":"fijo"},{"id":"og","nombre":"Configuración para compartir en redes (Open Graph)","tipo":"fijo"},{"id":"privacidad","nombre":"Integración del aviso de privacidad proporcionado por el cliente","tipo":"fijo"},{"id":"capacitacion","nombre":"Capacitación inicial de 30 minutos","tipo":"fijo"},{"id":"horas","nombre":"Capacitación adicional por hora","tipo":"horas"},{"id":"analytics","nombre":"Configuración de Google Analytics","tipo":"fijo"},{"id":"search_console","nombre":"Google Search Console","tipo":"fijo"},{"id":"pixel","nombre":"Meta Pixel","tipo":"fijo"},{"id":"mercado_pago","nombre":"Configuración de Mercado Pago","tipo":"desde"},{"id":"dominio","nombre":"Configuración de dominio propio","tipo":"fijo"},{"id":"traduccion","nombre":"Traducción de contenidos","tipo":"manual"},{"id":"fotos","nombre":"Edición avanzada de fotografías","tipo":"manual"},{"id":"contenido","nombre":"Actualización de contenido por encargo","tipo":"desde"}]);
const TARIFAS_COMPLEMENTOS=Object.freeze({"qr":0,"seo":25000,"og":0,"privacidad":0,"capacitacion":0,"horas":25000,"analytics":20000,"search_console":15000,"pixel":20000,"mercado_pago":40000,"dominio":20000,"contenido":15000,"productos20":25000,"productos50":50000,"productos100":85000,"producto_extra":1000});
const ETIQUETAS_COMPLEMENTOS=Object.freeze({"qr":"Código QR para la página","seo":"Configuración SEO básica","og":"Configuración para compartir en redes (Open Graph)","privacidad":"Integración del aviso de privacidad proporcionado por el cliente","capacitacion":"Capacitación inicial de 30 minutos","horas":"Capacitación adicional por hora","analytics":"Configuración de Google Analytics","search_console":"Google Search Console","pixel":"Meta Pixel","mercado_pago":"Configuración de Mercado Pago (desde, revisión manual)","dominio":"Configuración de dominio propio","contenido":"Actualización de contenido por encargo (desde, revisión manual)","productos20":"Carga inicial hasta 20 productos","productos50":"Carga inicial hasta 50 productos","productos100":"Carga inicial hasta 100 productos","producto_extra":"Por producto adicional a 100"});
const recomendadasComplementos=()=>({...TARIFAS_COMPLEMENTOS});
function cantidadesValidas(complementos,cantidades){
 if(cantidades==null)return true; // Formularios anteriores: cantidad pendiente de confirmar.
 if(!cantidades||typeof cantidades!=="object"||Array.isArray(cantidades)||Object.keys(cantidades).some(k=>!["productos","horas"].includes(k)))return false;
 return [["productos",1000],["horas",20]].every(([k,max])=>{
  const marcado=complementos.includes(SERVICIOS.find(s=>s.id===k).nombre);
  return marcado?Number.isSafeInteger(cantidades[k])&&cantidades[k]>=1&&cantidades[k]<=max:!Object.hasOwn(cantidades,k);
 });
}
function calcularComplementos(config,seleccion=[],cantidades=null){
 const nombres=new Set(seleccion),filas=[],pendientes=[];let subtotal=0;
 if(nombres.delete("Configuración inicial para buscadores y aviso de privacidad"))for(const id of ["seo","og","privacidad"])nombres.add(SERVICIOS.find(s=>s.id===id).nombre);
 if(nombres.delete("Capacitación para administrar la página"))nombres.add("Capacitación adicional por hora");
 const t=config?.complementos||{};
 for(const nombre of nombres){
  const s=SERVICIOS.find(x=>x.nombre===nombre);let valor=null,referencia=null,cantidad=null;
  if(s?.tipo==="fijo"&&importe(t[s.id]))valor=t[s.id];
  if(s?.tipo==="desde"&&importe(t[s.id]))referencia=t[s.id];
  if(s?.tipo==="horas"){cantidad=cantidades?.horas??null;if(Number.isSafeInteger(cantidad)&&cantidad>=1&&cantidad<=20&&importe(t.horas))valor=cantidad*t.horas;}
  if(s?.tipo==="productos"){
   cantidad=cantidades?.productos??null;
   if(Number.isSafeInteger(cantidad)&&cantidad>=1&&cantidad<=1000){const clave=cantidad<=20?"productos20":cantidad<=50?"productos50":"productos100";
    if(importe(t[clave])&&(cantidad<=100||importe(t.producto_extra)))valor=t[clave]+(cantidad>100?(cantidad-100)*t.producto_extra:0);}
  }
  if(!importe(valor))valor=null;
  if(valor===null)pendientes.push(nombre);else subtotal+=valor;
  filas.push({nombre,id:s?.id||null,cantidad,inicial:valor,desde:referencia});
 }
 return {filas,subtotal,pendientes};
}
const vacia=()=>({minimos:{inicial:null,mensual:null},modulos:{}});
function validar(catalogo,config,publicar=false){
 if(!config||typeof config!=="object"||Array.isArray(config)||Object.keys(config).some(k=>!['minimos','modulos','complementos'].includes(k))||!config.minimos||typeof config.minimos!=="object"||Array.isArray(config.minimos)||Object.keys(config.minimos).length!==2||!config.modulos||Array.isArray(config.modulos)||typeof config.modulos!=="object")return false;
 if(!["inicial","mensual"].every(k=>config.minimos[k]===null||importe(config.minimos[k])))return false;
 const ids=new Set(Object.values(catalogo.metadatos).filter(m=>m.minimo!==null).map(m=>m.id));
 if(!Object.keys(config.modulos).every(id=>ids.has(id)))return false;
 for(const fila of Object.values(config.modulos))if(!fila||typeof fila!=="object"||Array.isArray(fila)||!CAMPOS.every(k=>fila[k]===null||importe(fila[k]))||Object.keys(fila).some(k=>!CAMPOS.includes(k)))return false;
 if(Object.hasOwn(config,"complementos")){
  const t=config.complementos;if(!t||typeof t!=="object"||Array.isArray(t)||!Object.keys(t).every(k=>Object.hasOwn(TARIFAS_COMPLEMENTOS,k)&&(t[k]===null||importe(t[k]))))return false;
 }
 return !publicar||(importe(config.minimos.inicial)&&importe(config.minimos.mensual)&&Object.values(config.modulos).some(f=>(importe(f.agregar_inicial)&&importe(f.agregar_mensual))||(importe(f.retirar_inicial)&&importe(f.retirar_mensual))));
}
// Valores propuestos en pesos MXN; el motor almacena centavos.
const RECOMENDADAS=Object.freeze({
 "historico-1":[0,0,0,0],
 "historico-2":[0,0,0,0],
 "historico-14":[350,25,100,10],
 "historico-3":[250,25,75,10],
 "historico-4":[300,25,90,10],
 "historico-5":[0,0,0,0],
 "historico-7":[100,10,30,5],
 "historico-6":[400,40,120,12],
 "historico-8":[150,15,45,5],
 "historico-9":[250,25,75,8],
 "historico-10":[150,15,45,5],
 "clientes":[300,30,90,9],
 "historico-12":[350,35,105,10],
 "calendario-basico":[200,20,60,6],
 "historico-16":[350,35,105,10],
 "turismo-pasajeros":[200,20,60,6],
 "historico-23":[150,15,45,5],
 "historico-11":[350,35,105,10],
 "turismo-espera":[250,25,75,8],
 "historico-18":[300,30,90,9],
 "historico-26":[600,60,180,18],
 "caja":[300,30,90,9],
 "historico-27":[150,15,45,5],
 "historico-28":[400,40,120,12],
 "almacenes":[400,40,120,12],
 "historico-22":[400,40,120,12],
 "historico-17":[500,50,150,15],
 "historico-19":[350,35,105,10],
 "historico-25":[400,40,120,12],
 "calendario-avanzado":[500,50,150,15],
 "historico-29":[650,65,195,20],
 "recetas":[400,40,120,12],
 "historico-34":[350,35,105,10],
 "historico-30":[600,60,180,18],
 "comisiones":[350,35,105,10],
 "historico-31":[350,35,105,10],
 "historico-33":[500,50,150,15],
 "historico-32":[650,65,195,20]
});
function recomendadas(catalogo){
 const modulos={};
 for(const m of Object.values(catalogo.metadatos)){
  if(m.minimo===null||!Object.hasOwn(RECOMENDADAS,m.id))continue;
  modulos[m.id]=Object.fromEntries(CAMPOS.map((k,i)=>[k,RECOMENDADAS[m.id][i]*100]));
 }
 return {minimos:{inicial:75000,mensual:14900},modulos,complementos:recomendadasComplementos()};
}
// El cliente conserva su paquete inicial. Las alternativas son voluntarias.
function paqueteTarifario(catalogo,paquete){
 return Object.hasOwn(catalogo.planes,paquete)?paquete:"a-medida";
}
function alternativas(catalogo,giro,funciones,total,paquete){
 if(!total)return [];
 const elegidas=catalogo.completar(funciones);
 return Object.entries(catalogo.planes).filter(([k])=>k!==paquete).flatMap(([k,plan])=>{
  const base=catalogo.funcionesPorGiro(k,giro);
  if(base.some(n=>["externa","personalizado","adaptacion"].includes(catalogo.estadoFuncion(n,giro))))return [];
  if(!elegidas.every(n=>base.includes(n)||(n==="Inventario básico"&&base.includes("Inventario avanzado"))))return [];
  const i=plan.implementacionReferencia,m=plan.mensualidadReferencia;
  if(i>total.inicial||m>total.mensual||(i===total.inicial&&m===total.mensual))return [];
  return [{paquete:k,inicial:i,mensual:m,ahorro_inicial:total.inicial-i,ahorro_mensual:total.mensual-m,adicionales:base.filter(n=>!elegidas.includes(n))}];
 }).sort((a,b)=>a.inicial-b.inicial||a.mensual-b.mensual);
}
function estimar(catalogo,publicacion,paquete,giro,funciones,complementos=[],cantidades=null){
 const tarifario=paqueteTarifario(catalogo,paquete,giro,funciones);
 const c=catalogo.configuracion(tarifario,giro,funciones),p=Object.hasOwn(catalogo.planes,tarifario)?catalogo.planes[tarifario]:null;
 const base=p?{inicial:p.implementacionReferencia,mensual:p.mensualidadReferencia}:null;
 const version=publicacion?.version||0,config=publicacion?.config;
 const vigente=version>0&&validar(catalogo,config,true);
 const faltantes=[],especiales=[...c.especiales],lineas=[];
 let inicial=base?.inicial??0,mensual=base?.mensual??0;
 for(const [tipo,nombres] of [["agregar",c.agregadas],["retirar",c.retiradas]]){
  for(const nombre of nombres){
   const m=catalogo.metadatos[nombre],fila=vigente&&config.modulos[m?.id];
   const i=fila?.[tipo+"_inicial"],a=fila?.[tipo+"_mensual"];
   const conocida=importe(i)&&importe(a)&&m?.minimo!==null&&!especiales.includes(nombre);
   const signo=tipo==="agregar"?1:-1;
   lineas.push({nombre,tipo,inicial:conocida?signo*i:null,mensual:conocida?signo*a:null});
   if(conocida){inicial+=signo*i;mensual+=signo*a;}else faltantes.push(nombre);
  }
 }
 const razones=[];
 if(!base)razones.push("Proyecto sin paquete inicial.");
 if(!giro||!Object.hasOwn(catalogo.giros,giro)||giro==="otro")razones.push("El giro requiere revisión.");
 if(especiales.length)razones.push("Adaptaciones o integraciones sujetas a cotización.");
 if(faltantes.length)razones.push("Hay ajustes sin tarifa publicada.");
 if(catalogo.completar(funciones).length===0)razones.push("Selecciona al menos una función.");
 let minimo=null,total=null;
 if(!razones.length&&base){
  // No alterar las tarifas estándar; los mínimos solo aplican al personalizar.
  if(lineas.length&&vigente){minimo={inicial:Math.max(0,config.minimos.inicial-inicial),mensual:Math.max(0,config.minimos.mensual-mensual)};inicial+=minimo.inicial;mensual+=minimo.mensual;}
  const iva=n=>Math.floor((n*16+50)/100);
  if(!razones.length&&inicial>=0&&mensual>=0&&inicial<=100000000&&mensual<=100000000)total={inicial,mensual,iva_inicial:iva(inicial),iva_mensual:iva(mensual),total_inicial:inicial+iva(inicial),total_mensual:mensual+iva(mensual)};
  else if(!razones.length)razones.push("El importe requiere revisión.");
 }
 const servicios=calcularComplementos(vigente?config:null,complementos,cantidades),total_web=total;
 const opciones=alternativas(catalogo,giro,funciones,total_web,paquete).map(x=>({...x,inicial:x.inicial+servicios.subtotal}));
 if(servicios.pendientes.length){razones.push("Hay servicios complementarios pendientes de cotizar.");total=null;}
 else if(total_web){
  const suma=total_web.inicial+servicios.subtotal;
  if(!importe(suma)){razones.push("El importe requiere revisión.");total=null;}
  else {const impuesto=Math.floor((suma*16+50)/100);total={...total_web,inicial:suma,iva_inicial:impuesto,total_inicial:suma+impuesto};}
 }
 return {version,servicios,total_web,paquete_base:paquete,paquete_tarifario:tarifario,paquete_recomendado:c.paqueteRecomendado,funciones:catalogo.completar(funciones),base,lineas,faltantes,especiales,minimo,total,razones,alternativas:total?opciones:[],modelo:3,personalizada:c.personalizada||servicios.filas.length>0};
}
function moneda(n){return new Intl.NumberFormat("es-MX",{style:"currency",currency:"MXN"}).format(n/100);}
const api=Object.freeze({CAMPOS,SERVICIOS,ETIQUETAS_COMPLEMENTOS,vacia,validar,recomendadas,recomendadasComplementos,cantidadesValidas,calcularComplementos,paqueteTarifario,estimar,moneda});
if(typeof module==="object"&&module.exports)module.exports=api;else root.LP_PRECIOS_MODULARES=api;
})(globalThis);
