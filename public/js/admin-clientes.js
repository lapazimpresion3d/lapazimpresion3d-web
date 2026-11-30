(()=>{"use strict";
const host=document.getElementById("crm-clientes"),panel=document.getElementById("panel");if(!host||!panel)return;
const base="/api/admin/clientes",e=(tag,t,cls)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;if(cls)n.className=cls;return n;};
const dinero=n=>new Intl.NumberFormat("es-MX",{style:"currency",currency:"MXN"}).format((n||0)/100);
const btn=(t,fn)=>{const b=e("button",t,"secundario");b.type="button";b.addEventListener("click",fn);return b;};
const estados={nueva:"Nueva",en_revision:"En revisión",contactado:"Contactado",cotizado:"Cotizado",cerrado:"Cerrado",preparacion:"Preparación",recabando_materiales:"Recabando materiales",en_desarrollo:"En desarrollo",finalizado:"Finalizado",cancelado:"Cancelado",activo:"Activo",archivado:"Archivado",suspendido:"Suspendido"};
let sesionCRM=0,secuencia=0,secuenciaFicha=0,seleccion=null,pagina=1,bandeja=false,modoVincular=false,fichaPagina=1,altaOrigen=null;
async function req(url="",op={}){const sesion=sesionCRM;if(panel.hidden)throw Error("Sesión no disponible");const r=await fetch(base+url,{credentials:"same-origin",cache:"no-store",...op,headers:{"Content-Type":"application/json"}}),d=await r.json().catch(()=>({}));if(sesion!==sesionCRM||panel.hidden)throw Error("Sesión no disponible");if(r.status===401){limpiar();panel.hidden=true;const acceso=document.getElementById("acceso");if(acceso)acceso.hidden=false;throw Error("Acceso restringido");}if(!r.ok)throw Error(d.error||"Error "+r.status);return d;}
const box=e("div",undefined,"crm-panel"),barra=e("div",undefined,"herramientas"),estado=e("p","","metadatos"),lista=e("div"),detalle=e("div");estado.setAttribute("role","status");
const buscar=e("input");buscar.type="search";buscar.placeholder="Nombre, negocio, teléfono o folio";buscar.autocomplete="off";
const filtro=e("select");for(const [k,t] of [["activo","Activos"],["archivado","Archivados"],["todos","Todos"]]){const o=e("option",t);o.value=k;filtro.append(o);}
const actualizar=btn("Consultar clientes",()=>{bandeja=false;modoVincular=false;pagina=1;cargarLista();}),pendientes=btn("Solicitudes sin vincular",()=>{bandeja=true;modoVincular=false;pagina=1;cargarLista();}),nuevo=btn("+ Nuevo cliente",()=>editar(null)),buscarBtn=btn("Buscar",()=>{pagina=1;cargarLista();});
barra.append(buscar,filtro,buscarBtn,actualizar,pendientes,nuevo);box.append(barra,estado,lista,detalle);host.append(box);
let agendaGlobal;function montarAgenda(){if(!agendaGlobal?.isConnected)agendaGlobal=globalThis.LP_CRM_AGENDA?.agregar(host,null,id=>{fichaPagina=1;abrir(id);detalle.scrollIntoView({block:'start'});});}
let indicadores;function montarIndicadores(){if(!indicadores?.isConnected)indicadores=globalThis.LP_CRM_INDICADORES?.agregar(host,id=>{fichaPagina=1;abrir(id);detalle.scrollIntoView({block:'start'});});}
buscar.addEventListener("keydown",ev=>{if(ev.key==="Enter"){ev.preventDefault();pagina=1;cargarLista();}});filtro.addEventListener("change",()=>{bandeja=false;modoVincular=false;pagina=1;cargarLista();});
function limpiar(){sesionCRM++;if(indicadores)indicadores.remove();if(agendaGlobal){agendaGlobal.remove();}secuencia++;secuenciaFicha++;seleccion=null;altaOrigen=null;bandeja=modoVincular=false;pagina=fichaPagina=1;buscar.value="";filtro.value="activo";estado.textContent="";pendientes.textContent="Solicitudes sin vincular";lista.replaceChildren();detalle.replaceChildren();}
function paginar(d,contenedor,fn){const nav=e("div",undefined,"herramientas");if(d.pagina>1)nav.append(btn("Anterior",()=>fn(d.pagina-1)));nav.append(e("span","Página "+d.pagina));if(d.hay_mas)nav.append(btn("Siguiente",()=>fn(d.pagina+1)));contenedor.append(nav);}
function mensaje(err){if(!panel.hidden)estado.textContent=err.message;}
async function cargarLista(){
 if(panel.hidden)return;
 montarAgenda();montarIndicadores();
 const seq=++secuencia;estado.textContent="Consultando…";lista.replaceChildren();
 try{
  const p=new URLSearchParams({buscar:buscar.value.trim(),pagina:String(pagina),estado:filtro.value}),d=await req((bandeja?"/sin-vincular":"")+"?"+p);
  if(seq!==secuencia||panel.hidden)return;
  if(!bandeja)pendientes.textContent="Solicitudes sin vincular ("+d.pendientes+")";
  estado.textContent=bandeja?(modoVincular?"Selecciona una solicitud para vincular a la ficha abierta.":"Solicitudes todavía sin cliente asignado."):"Directorio privado. Selecciona una ficha.";
  for(const x of d.items){
   const card=e("div",undefined,"crm-registro");card.append(e("strong",x.nombre),e("p",[x.proyecto||x.negocio,x.telefono,x.folio].filter(Boolean).join(" · "),"metadatos"));
   if(bandeja){
    card.append(e("p",x.posibles?"Hay "+x.posibles+" ficha(s) con este teléfono. Comprueba la identidad antes de vincular.":"Sin coincidencias exactas de teléfono.","metadatos"));
    if(modoVincular&&seleccion){const destino=seleccion;card.append(btn("Vincular a cliente abierto",async()=>{if(seleccion!==destino||!modoVincular){estado.textContent="La ficha cambió. Vuelve a seleccionar la solicitud.";return;}if(!confirm("¿Vincular "+x.folio+" a la ficha abierta? Comprueba el nombre y el teléfono."))return;try{await req("/"+destino+"/solicitudes",{method:"POST",body:JSON.stringify({propuesta_id:x.id})});if(seleccion===destino)await abrir(destino);await cargarLista();}catch(err){mensaje(err);}}));}
    else{card.append(btn("Crear cliente desde solicitud",()=>{if(x.posibles&&!confirm("Existe al menos una ficha con este teléfono. ¿Crear una ficha distinta?"))return;editar(null,x);}),btn("Buscar cliente por teléfono",()=>{buscar.value=x.telefono;bandeja=false;pagina=1;cargarLista();}));}
    card.append(btn("Ver solicitud",()=>globalThis.LP_ADMIN_NAVEGACION?.solicitud(x.folio)));
   }else card.append(e("p",x.solicitudes+" solicitud(es) · "+(estados[x.estado]||x.estado),"metadatos"),btn("Abrir ficha",()=>{fichaPagina=1;abrir(x.id);}));
   lista.append(card);
  }
  if(!d.items.length)lista.append(e("p","Sin registros para este filtro.","metadatos"));
  paginar(d,lista,n=>{pagina=n;cargarLista();});
 }catch(err){if(seq===secuencia&&!panel.hidden)mensaje(err);}
}
function editar(c,origen=null){
 ++secuenciaFicha;seleccion=c?.id||null;modoVincular=false;altaOrigen=origen;detalle.replaceChildren();const form=e("form",undefined,"economica-form");detalle.append(e("h3",c?"Editar ficha":"Nuevo cliente"),form);
 const campo=(t,valor,max,tag="input")=>{const l=e("label",t),i=e(tag);i.maxLength=max;i.value=valor||"";l.append(i);form.append(l);return i;};
 const nombre=campo("Nombre de contacto",c?.nombre||origen?.nombre,100);nombre.required=true;nombre.minLength=2;
 const negocio=campo("Negocio / organización",c?.negocio||origen?.proyecto,120),telefono=campo("Teléfono (10 dígitos)",c?.telefono||origen?.telefono,10),correo=campo("Correo electrónico",c?.correo,160),notas=campo("Notas internas",c?.notas,2000,"textarea");
 telefono.type="tel";telefono.pattern="[0-9]{10}";correo.type="email";notas.rows=4;
 const l=e("label","Estado"),st=e("select");for(const k of ["activo","archivado"]){const o=e("option",estados[k]);o.value=k;st.append(o);}st.value=c?.estado||"activo";st.disabled=!c;l.append(st);form.append(l);
 if(origen)form.append(e("p","Se vinculará la solicitud "+origen.folio+". Sus datos históricos no cambiarán.","metadatos"));
 const guardar=e("button","Guardar ficha");guardar.type="submit";form.append(guardar,btn("Cancelar",()=>c?abrir(c.id):(detalle.replaceChildren(),altaOrigen=null)));
 const id=c?.id||crypto.randomUUID();
 form.addEventListener("submit",async ev=>{ev.preventDefault();guardar.disabled=true;try{const d={id,nombre:nombre.value.trim(),negocio:negocio.value.trim(),telefono:telefono.value.trim(),correo:correo.value.trim(),notas:notas.value.trim(),estado:st.value,version:c?.version||0};if(origen)d.propuesta_id=origen.id;await req(c?"/"+id:"",{method:c?"PUT":"POST",body:JSON.stringify(d)});altaOrigen=null;fichaPagina=1;await abrir(id);await cargarLista();}catch(err){mensaje(err);guardar.disabled=false;}});
}
async function abrir(id){
 if(panel.hidden)return;
 const seq=++secuenciaFicha;if(seleccion!==id)modoVincular=false;seleccion=id;detalle.replaceChildren(e("p","Consultando ficha…"));
 try{
  const d=await req("/"+id+"?pagina="+fichaPagina);if(seq!==secuenciaFicha||panel.hidden)return;
  const c=d.cliente,t=d.totales;detalle.replaceChildren();const ficha=e("section",undefined,"crm-ficha");ficha.append(e("h3",c.nombre),e("p",[c.negocio,c.telefono,c.correo,estados[c.estado]].filter(Boolean).join(" · "),"metadatos"));
  if(c.notas)ficha.append(e("p",c.notas));
  const acciones=e("div",undefined,"herramientas");acciones.append(btn("Editar ficha",()=>editar(c)),btn("Cerrar ficha",()=>{secuenciaFicha++;seleccion=null;modoVincular=false;detalle.replaceChildren();}));
  if(c.estado==="activo")acciones.append(btn("Vincular otra solicitud",()=>{bandeja=modoVincular=true;buscar.value=c.telefono||"";pagina=1;cargarLista();}));
  ficha.append(acciones);
  globalThis.LP_CRM_INTERACCIONES?.agregar(ficha,c);
  globalThis.LP_CRM_AGENDA?.agregar(ficha,c);
  const metricas=e("div",undefined,"crm-metricas");for(const [k,v] of [["Solicitudes",t.solicitudes],["Aceptadas",t.aceptadas],["Contratado inicial",dinero(t.contratado_inicial)],["Cobrado inicial",dinero(t.pagado_inicial)],["Saldo inicial",dinero(t.contratado_inicial-t.pagado_inicial)],["Renovaciones cobradas",dinero(t.pagado_mensual)],["Mensualidad activa",dinero(t.mensualidad_activa)],["Servicios sin iniciar",t.servicios_sin_iniciar]]){const n=e("div");n.append(e("span",k,"metadatos"),e("strong",String(v)));metricas.append(n);}ficha.append(metricas,e("p","Importes con IVA, calculados desde los registros originales. No son cargos ni facturas nuevas.","metadatos"),e("h4","Solicitudes, cotizaciones y servicios"));
  for(const x of d.items){const n=e("div",undefined,"crm-registro");n.append(e("strong",x.folio+" · "+(x.proyecto||x.nombre)),e("p",x.fecha.slice(0,10)+" · "+(estados[x.estado]||x.estado)+" · "+x.servicio_id,"metadatos"));
   if(x.paquete)n.append(e("p",(x.fecha_aceptacion?"Aceptada":"Borrador")+" · "+x.paquete+" · Inicial "+dinero(x.total_inicial)+" · Mensual "+dinero(x.total_mensual)+" · Cobrado inicial "+dinero(x.pagado_inicial)+" · Renovaciones "+dinero(x.pagado_mensual)));
   if(x.proyecto_estado)n.append(e("p","Proyecto: "+(estados[x.proyecto_estado]||x.proyecto_estado)+(x.fecha_entrega?" · Entrega "+x.fecha_entrega:"")));
   if(x.suscripcion_estado)n.append(e("p","Servicio: "+(estados[x.suscripcion_estado]||x.suscripcion_estado)));
   if(/^https:\/\//i.test(x.url_final||"")){const l=e("a","Sitio entregado");l.href=x.url_final;l.target="_blank";l.rel="noopener noreferrer";n.append(l);}
   n.append(btn("Ver solicitud",()=>globalThis.LP_ADMIN_NAVEGACION?.solicitud(x.folio)));if(c.estado==="activo")n.append(btn("Desvincular",async()=>{if(!confirm("¿Desvincular "+x.folio+"? No se borrarán cotizaciones, proyectos ni pagos."))return;try{await req("/"+id+"/solicitudes",{method:"DELETE",body:JSON.stringify({propuesta_id:x.id})});await abrir(id);await cargarLista();}catch(err){mensaje(err);}}));ficha.append(n);
  }
  if(!d.items.length)ficha.append(e("p","Sin solicitudes vinculadas.","metadatos"));
  paginar(d,ficha,n=>{fichaPagina=n;abrir(id);});detalle.append(ficha);
 }catch(err){if(seq===secuenciaFicha&&!panel.hidden){detalle.replaceChildren();mensaje(err);}}
}
function sincronizarSesion(){if(panel.hidden)limpiar();else{montarAgenda();montarIndicadores();}}
new MutationObserver(sincronizarSesion).observe(panel,{attributes:true,attributeFilter:["hidden"]});
sincronizarSesion();
globalThis.LP_ADMIN_CLIENTES=Object.freeze({limpiar});
})();
