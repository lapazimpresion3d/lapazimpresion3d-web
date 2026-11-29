(()=>{"use strict";
const a=globalThis.LP_ORIENTACION_WEB,p=globalThis.LP_PRECIOS_MODULARES,host=document.getElementById("editor-tarifas-modulares"),estado=document.getElementById("estado-tarifas-modulares"),cargar=document.getElementById("cargar-tarifas-modulares");
if(!a||!p||!host||!estado||!cargar)return;
const ruta="/api/admin/tarifas-modulares";
const e=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n;};
async function req(op={}){const r=await fetch(ruta,{credentials:"same-origin",...op,headers:{"Content-Type":"application/json"}}),d=await r.json();if(!r.ok)throw Error(d.error||"Error "+r.status);return d;}
function leer(v){if(v==="")return null;if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(v))throw Error("Importes en MXN con hasta dos decimales.");const [x,y=""]=v.split(".");const n=Number(x)*100+Number(y.padEnd(2,"0"));if(n>100000000)throw Error("Importe fuera del límite.");return n;}
function pintar(d){
 host.replaceChildren();if(!d.disponible){estado.textContent="Tarifas no disponibles. Comprueba migración 0031.";return;}
 estado.textContent="Versión del borrador: "+d.version+" · "+(d.publicacion?"Publicada: v"+d.publicacion.version:"Sin tarifas públicas");
 const form=e("form"),campos={};form.className="tarifas-modulares-form";
 const campo=(padre,t,n)=>{const l=e("label",t),i=e("input");i.type="number";i.min="0";i.max="1000000";i.step=".01";i.placeholder="Sin definir";i.value=n==null?"":(n/100).toFixed(2);l.append(i);padre.append(l);return i;};
 const min=e("fieldset"),legend=e("legend","Mínimos para configuraciones personalizadas (MXN sin IVA)");min.append(legend);
 const inicial=campo(min,"Implementación mínima",d.borrador.minimos.inicial),mensual=campo(min,"Mensualidad mínima",d.borrador.minimos.mensual);form.append(min,e("p","Vacío = sin definir; cero = importe explícito. Los mínimos no cambian el precio de un paquete sin modificaciones."));
 const etiquetas=["Agregar: implementación","Agregar: mensualidad","Retirar: reducción inicial","Retirar: reducción mensual"];
 for(const [idx,cat] of a.categorias.entries()){
  const mods=Object.values(a.metadatos).filter(m=>m.categoria===idx&&m.minimo!==null);if(!mods.length)continue;
  const detalle=e("details");detalle.append(e("summary",cat+" ("+mods.length+")"));
  for(const m of mods){const fila=e("fieldset");fila.append(e("legend",m.nombre+" · P"+m.minimo));campos[m.id]={};for(const [i,k] of p.CAMPOS.entries())campos[m.id][k]=campo(fila,etiquetas[i],d.borrador.modulos[m.id]?.[k]);detalle.append(fila);}form.append(detalle);
 }
 const controles=e("div");controles.className="herramientas";const guardar=e("button","Guardar borrador"),publicar=e("button","Publicar tarifas"),retirar=e("button","Retirar publicación");for(const b of [guardar,publicar,retirar])b.type="button";retirar.disabled=!d.publicacion;controles.append(guardar,publicar,retirar);form.append(controles);
 function config(){return {minimos:{inicial:leer(inicial.value),mensual:leer(mensual.value)},modulos:Object.fromEntries(Object.entries(campos).map(([id,f])=>[id,Object.fromEntries(Object.entries(f).map(([k,v])=>[k,leer(v.value)]))]))};}
 async function guardarAccion(accion){try{const c=config();if(!p.validar(a,c,accion==="publicar"))throw Error("Para publicar, define ambos mínimos y al menos una tarifa válida.");if(accion!=="guardar"&&!confirm(accion==="publicar"?"¿Publicar estas tarifas orientativas para nuevas solicitudes? Los contratos no cambian.":"¿Retirar las tarifas públicas? Los borradores y contratos se conservan."))return;for(const b of [guardar,publicar,retirar,cargar])b.disabled=true;await req({method:"PUT",body:JSON.stringify({version:d.version,accion,config:c})});await actualizar();}catch(err){estado.textContent=err.message;guardar.disabled=publicar.disabled=cargar.disabled=false;retirar.disabled=!d.publicacion;}}
 guardar.addEventListener("click",()=>guardarAccion("guardar"));publicar.addEventListener("click",()=>guardarAccion("publicar"));retirar.addEventListener("click",()=>guardarAccion("retirar"));form.addEventListener("submit",ev=>ev.preventDefault());host.append(form);
}
async function actualizar(){cargar.disabled=true;estado.textContent="Consultando tarifas…";try{pintar(await req());}catch(err){estado.textContent=err.message;}finally{cargar.disabled=false;}}
cargar.addEventListener("click",()=>{if(host.querySelector("form")&&!confirm("¿Recargar tarifas y descartar cambios sin guardar?"))return;actualizar();});
})();
