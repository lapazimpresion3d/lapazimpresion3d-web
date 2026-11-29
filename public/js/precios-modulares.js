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
function estimar(catalogo,publicacion,paquete,giro,funciones){
 const c=catalogo.configuracion(paquete,giro,funciones),p=Object.hasOwn(catalogo.planes,paquete)?catalogo.planes[paquete]:null;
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
 let minimo=null,total=null;
 if(!razones.length&&base){
  // No alterar las tarifas estándar; los mínimos solo aplican al personalizar.
  if(lineas.length&&vigente){minimo={inicial:Math.max(0,config.minimos.inicial-inicial),mensual:Math.max(0,config.minimos.mensual-mensual)};inicial+=minimo.inicial;mensual+=minimo.mensual;}
  const iva=n=>Math.floor((n*16+50)/100);
  if(inicial>=0&&mensual>=0&&inicial<=100000000&&mensual<=100000000)total={inicial,mensual,iva_inicial:iva(inicial),iva_mensual:iva(mensual),total_inicial:inicial+iva(inicial),total_mensual:mensual+iva(mensual)};
  else razones.push("El importe requiere revisión.");
 }
 return {version,paquete_base:paquete,paquete_recomendado:c.paqueteRecomendado,funciones:catalogo.completar(funciones),base,lineas,faltantes,especiales,minimo,total,razones,personalizada:c.personalizada};
}
function moneda(n){return new Intl.NumberFormat("es-MX",{style:"currency",currency:"MXN"}).format(n/100);}
const api=Object.freeze({CAMPOS,vacia,validar,estimar,moneda});
if(typeof module==="object"&&module.exports)module.exports=api;else root.LP_PRECIOS_MODULARES=api;
})(globalThis);
