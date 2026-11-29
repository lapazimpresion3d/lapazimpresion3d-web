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
  for(const m of mods){const fila=e("fieldset");fila.append(e("legend",m.nombre+" · Incluida desde P"+m.minimo));campos[m.id]={};for(const [i,k] of p.CAMPOS.entries())campos[m.id][k]=campo(fila,etiquetas[i],d.borrador.modulos[m.id]?.[k]);detalle.append(fila);}form.append(detalle);
 }
 const extras=e("details");extras.open=true;extras.append(e("summary","Servicios complementarios · pago único"),e("p","Importes sin IVA. Cero significa incluido; vacío significa por cotizar. Los servicios desde requieren confirmar alcance. Los productos físicos, traducciones y edición avanzada se cotizan aparte."));
 const camposExtras={};
 for(const [id,t] of Object.entries(p.ETIQUETAS_COMPLEMENTOS))camposExtras[id]=campo(extras,t,d.borrador.complementos?.[id]);
 const rellenarExtras=e("button","Cargar solo tarifas complementarias recomendadas");rellenarExtras.type="button";
 rellenarExtras.addEventListener("click",()=>{if(Object.values(camposExtras).some(i=>i.value!=="")&&!confirm("¿Reemplazar solo las tarifas complementarias del editor?"))return;for(const [id,v] of Object.entries(p.recomendadasComplementos()))camposExtras[id].value=(v/100).toFixed(2);estado.textContent="Complementos cargados. Guarda el borrador y publica cuando estén revisados.";});
 extras.append(rellenarExtras);form.append(extras);
 const propuesta=p.recomendadas(a);
 // Para una publicación anterior, sugerir solo los campos nuevos; no sobrescribir módulos existentes.
 for(const [id,input] of Object.entries(camposExtras))if(input.value===""&&!Object.hasOwn(d.borrador.complementos||{},id))input.value=(propuesta.complementos[id]/100).toFixed(2);
 function rellenar(reemplazar=false){
  let n=0;
  const poner=(input,valor)=>{if(valor!=null&&(reemplazar||input.value==="")){input.value=(valor/100).toFixed(2);n++;}};
  poner(inicial,propuesta.minimos.inicial);poner(mensual,propuesta.minimos.mensual);
  for(const [id,fila] of Object.entries(campos))for(const [k,input] of Object.entries(fila))poner(input,propuesta.modulos[id]?.[k]);
  for(const [id,input] of Object.entries(camposExtras))poner(input,propuesta.complementos[id]);
  estado.textContent=n+" campos cargados con la propuesta modular revisada. Revisa y guarda el borrador; no se ha publicado ni guardado automáticamente.";
 }
 const herramientas=e("div");herramientas.className="herramientas";
 const completar=e("button","Completar campos vacíos con tarifas recomendadas"),restaurar=e("button","Cargar propuesta modular revisada");
 completar.type=restaurar.type="button";
 completar.addEventListener("click",()=>rellenar(false));restaurar.addEventListener("click",()=>{if(confirm("¿Reemplazar los mínimos y las tarifas del editor por la propuesta modular revisada? Los precios publicados no cambian."))rellenar(true);});
 herramientas.append(completar,restaurar);form.prepend(e("p","Propuesta modular revisada: $750 implementación y $149 mensual de mínimos. Cada módulo se suma o resta al paquete elegido, sin subir de paquete automáticamente. Se redujeron algunos complementos; revisa y guarda el borrador antes de publicar."),herramientas);
 if(d.version===0&&inicial.value===""&&mensual.value===""&&Object.values(campos).every(fila=>Object.values(fila).every(i=>i.value==="")))rellenar(false);
 const controles=e("div");controles.className="herramientas";const guardar=e("button","Guardar borrador"),publicar=e("button","Publicar tarifas"),retirar=e("button","Retirar publicación");for(const b of [guardar,publicar,retirar])b.type="button";retirar.disabled=!d.publicacion;controles.append(guardar,publicar,retirar);form.append(controles);
 function config(){return {complementos:Object.fromEntries(Object.entries(camposExtras).map(([id,v])=>[id,leer(v.value)])),minimos:{inicial:leer(inicial.value),mensual:leer(mensual.value)},modulos:Object.fromEntries(Object.entries(campos).map(([id,f])=>[id,Object.fromEntries(Object.entries(f).map(([k,v])=>[k,leer(v.value)]))]))};}
 async function guardarAccion(accion){try{const c=config();if(!p.validar(a,c,accion==="publicar"))throw Error("Para publicar, define ambos mínimos y al menos una tarifa válida.");if(accion!=="guardar"&&!confirm(accion==="publicar"?"¿Publicar estas tarifas orientativas para nuevas solicitudes? Los contratos no cambian.":"¿Retirar las tarifas públicas? Los borradores y contratos se conservan."))return;for(const b of [guardar,publicar,retirar,cargar,completar,restaurar,rellenarExtras])b.disabled=true;await req({method:"PUT",body:JSON.stringify({version:d.version,accion,config:c})});await actualizar();}catch(err){estado.textContent=err.message;guardar.disabled=publicar.disabled=cargar.disabled=completar.disabled=restaurar.disabled=rellenarExtras.disabled=false;retirar.disabled=!d.publicacion;}}
 guardar.addEventListener("click",()=>guardarAccion("guardar"));publicar.addEventListener("click",()=>guardarAccion("publicar"));retirar.addEventListener("click",()=>guardarAccion("retirar"));form.addEventListener("submit",ev=>ev.preventDefault());host.append(form);
}
async function actualizar(){cargar.disabled=true;estado.textContent="Consultando tarifas…";try{pintar(await req());}catch(err){estado.textContent=err.message;}finally{cargar.disabled=false;}}
cargar.addEventListener("click",()=>{if(host.querySelector("form")&&!confirm("¿Recargar tarifas y descartar cambios sin guardar?"))return;actualizar();});
})();
