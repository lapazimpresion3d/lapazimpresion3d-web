/* Motor comercial orientativo compartido entre navegador y Worker. Centavos de MXN, antes de IVA. */
(function(root){
"use strict";
const CAMPOS=["agregar_inicial","agregar_mensual","retirar_inicial","retirar_mensual"];
const importe=v=>Number.isSafeInteger(v)&&v>=0&&v<=100000000;
const vacia=()=>({minimos:{inicial:null,mensual:null},modulos:{}});
function validar(catalogo,config,publicar=false){
 if(!config||typeof config!=="object"||Array.isArray(config)||Object.keys(config).length!==2||!config.minimos||typeof config.minimos!=="object"||Array.isArray(config.minimos)||Object.keys(config.minimos).length!==2||!config.modulos||Array.isArray(config.modulos)||typeof config.modulos!=="object")return false;
 if(!["inicial","mensual"].every(k=>config.minimos[k]===null||importe(config.minimos[k])))return false;
 const ids=new Set(Object.values(catalogo.metadatos).filter(m=>m.minimo!==null).map(m=>m.id));
 if(!Object.keys(config.modulos).every(id=>ids.has(id)))return false;
 for(const fila of Object.values(config.modulos))if(!fila||typeof fila!=="object"||Array.isArray(fila)||!CAMPOS.every(k=>fila[k]===null||importe(fila[k]))||Object.keys(fila).some(k=>!CAMPOS.includes(k)))return false;
 return !publicar||(importe(config.minimos.inicial)&&importe(config.minimos.mensual)&&Object.values(config.modulos).some(f=>(importe(f.agregar_inicial)&&importe(f.agregar_mensual))||(importe(f.retirar_inicial)&&importe(f.retirar_mensual))));
}
// Valores propuestos en pesos MXN; el motor almacena centavos.
const RECOMENDADAS=Object.freeze({
 "historico-1": [
  0,
  0,
  0,
  0
 ],
 "historico-2": [
  0,
  0,
  0,
  0
 ],
 "historico-14": [
  350,
  25,
  100,
  10
 ],
 "historico-3": [
  250,
  25,
  75,
  10
 ],
 "historico-4": [
  300,
  25,
  90,
  10
 ],
 "historico-5": [
  0,
  0,
  0,
  0
 ],
 "historico-7": [
  100,
  10,
  30,
  5
 ],
 "historico-6": [
  400,
  40,
  120,
  12
 ],
 "historico-8": [
  200,
  20,
  60,
  6
 ],
 "historico-9": [
  250,
  25,
  75,
  8
 ],
 "historico-10": [
  200,
  20,
  60,
  6
 ],
 "clientes": [
  300,
  30,
  90,
  9
 ],
 "historico-12": [
  350,
  35,
  105,
  10
 ],
 "calendario-basico": [
  200,
  20,
  60,
  6
 ],
 "historico-16": [
  350,
  35,
  105,
  10
 ],
 "turismo-pasajeros": [
  250,
  25,
  75,
  8
 ],
 "historico-23": [
  200,
  20,
  60,
  6
 ],
 "historico-11": [
  350,
  35,
  105,
  10
 ],
 "turismo-espera": [
  250,
  25,
  75,
  8
 ],
 "historico-18": [
  400,
  40,
  120,
  12
 ],
 "historico-26": [
  600,
  60,
  180,
  18
 ],
 "caja": [
  350,
  35,
  105,
  10
 ],
 "historico-27": [
  200,
  20,
  60,
  6
 ],
 "historico-28": [
  400,
  40,
  120,
  12
 ],
 "almacenes": [
  500,
  50,
  150,
  15
 ],
 "historico-22": [
  400,
  40,
  120,
  12
 ],
 "historico-17": [
  500,
  50,
  150,
  15
 ],
 "historico-19": [
  350,
  35,
  105,
  10
 ],
 "historico-25": [
  400,
  40,
  120,
  12
 ],
 "calendario-avanzado": [
  600,
  60,
  180,
  18
 ],
 "historico-29": [
  750,
  75,
  225,
  23
 ],
 "recetas": [
  500,
  50,
  150,
  15
 ],
 "historico-34": [
  500,
  50,
  150,
  15
 ],
 "historico-30": [
  600,
  60,
  180,
  18
 ],
 "comisiones": [
  400,
  40,
  120,
  12
 ],
 "historico-31": [
  350,
  35,
  105,
  10
 ],
 "historico-33": [
  600,
  60,
  180,
  18
 ],
 "historico-32": [
  750,
  75,
  225,
  23
 ]
});
function recomendadas(catalogo){
 const modulos={};
 for(const m of Object.values(catalogo.metadatos)){
  if(m.minimo===null||!Object.hasOwn(RECOMENDADAS,m.id))continue;
  modulos[m.id]=Object.fromEntries(CAMPOS.map((k,i)=>[k,RECOMENDADAS[m.id][i]*100]));
 }
 return {minimos:{inicial:75000,mensual:14900},modulos};
}
// Referencia independiente del paquete inicial: menor distancia, empate P inferior.
function paqueteTarifario(catalogo,paquete,giro,funciones){
 if(!Object.hasOwn(catalogo.planes,paquete))return "a-medida";
 const elegidas=new Set(catalogo.completar(funciones));
 let mejor=paquete,distancia=Infinity;
 for(const k of Object.keys(catalogo.planes)){
  const base=new Set(catalogo.funcionesPorGiro(k,giro));
  const d=[...elegidas].filter(n=>!base.has(n)).length+[...base].filter(n=>!elegidas.has(n)).length;
  if(d<distancia){mejor=k;distancia=d;}
 }
 return mejor;
}
function estimar(catalogo,publicacion,paquete,giro,funciones){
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
 if(!giro||giro==="otro")razones.push("El giro requiere revisión.");
 if(especiales.length)razones.push("Adaptaciones o integraciones sujetas a cotización.");
 if(faltantes.length)razones.push("Hay ajustes sin tarifa publicada.");
 if(!catalogo.completar(funciones).length)razones.push("Selecciona al menos una función.");
 let minimo=null,total=null,ajuste_paquetes=null;
 if(!razones.length&&base){
  // No alterar las tarifas estándar; los mínimos solo aplican al personalizar.
  if(lineas.length&&vigente){minimo={inicial:Math.max(0,config.minimos.inicial-inicial),mensual:Math.max(0,config.minimos.mensual-mensual)};inicial+=minimo.inicial;mensual+=minimo.mensual;}
  // Límites por paquetes comparables, ignorando alcances idénticos más caros.
  if(lineas.length&&vigente){
   const seleccion=new Set(catalogo.completar(funciones)),vistos=new Set();
   let pisoI=0,pisoM=0,topeI=Infinity,topeM=Infinity;
   for(const [k,plan] of Object.entries(catalogo.planes)){
    const baseG=catalogo.funcionesPorGiro(k,giro),firma=JSON.stringify([...baseG].sort());if(vistos.has(firma))continue;vistos.add(firma);
    if(baseG.every(n=>seleccion.has(n))){pisoI=Math.max(pisoI,plan.implementacionReferencia);pisoM=Math.max(pisoM,plan.mensualidadReferencia);}
    if([...seleccion].every(n=>baseG.includes(n))){topeI=Math.min(topeI,plan.implementacionReferencia);topeM=Math.min(topeM,plan.mensualidadReferencia);}
   }
   if(config.minimos.inicial>topeI||config.minimos.mensual>topeM||pisoI>topeI||pisoM>topeM)razones.push("Los mínimos y paquetes comparables requieren revisión.");
   else {const i=Math.min(topeI,Math.max(pisoI,inicial)),m=Math.min(topeM,Math.max(pisoM,mensual));ajuste_paquetes={inicial:i-inicial,mensual:m-mensual};inicial=i;mensual=m;}
  }
  const iva=n=>Math.floor((n*16+50)/100);
  if(!razones.length&&inicial>=0&&mensual>=0&&inicial<=100000000&&mensual<=100000000)total={inicial,mensual,iva_inicial:iva(inicial),iva_mensual:iva(mensual),total_inicial:inicial+iva(inicial),total_mensual:mensual+iva(mensual)};
  else if(!razones.length)razones.push("El importe requiere revisión.");
 }
 return {version,paquete_base:paquete,paquete_tarifario:tarifario,paquete_recomendado:c.paqueteRecomendado,funciones:catalogo.completar(funciones),base,lineas,faltantes,especiales,minimo,ajuste_paquetes,total,razones,personalizada:c.personalizada};
}
function moneda(n){return new Intl.NumberFormat("es-MX",{style:"currency",currency:"MXN"}).format(n/100);}
const api=Object.freeze({CAMPOS,vacia,validar,recomendadas,paqueteTarifario,estimar,moneda});
if(typeof module==="object"&&module.exports)module.exports=api;else root.LP_PRECIOS_MODULARES=api;
})(globalThis);
