(()=>{"use strict";
const ruta="/api/admin/agenda-crm",tipos={llamada:"Llamada",visita:"Visita",seguimiento:"Seguimiento",cotizacion:"Cotización",otro:"Otra tarea"},filtros={pendiente:"Pendientes",vencida:"Vencidas",hoy:"Hoy",proximas:"Próximos 7 días",completada:"Completadas",cancelada:"Canceladas",todos:"Todas"};
const e=(tag,t,cls)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;if(cls)n.className=cls;return n;};
const btn=(t,fn)=>{const n=e("button",t,"secundario");n.type="button";n.addEventListener("click",fn);return n;};
const select=(op)=>{const n=e("select");for(const [k,t] of Object.entries(op)){const o=e("option",t);o.value=k;n.append(o);}return n;};
async function req(url="",op={}){const r=await fetch(ruta+url,{credentials:"same-origin",...op,headers:{"Content-Type":"application/json"}}),d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||"Error "+r.status);return d;}
function agregar(destino,cliente=null,abrirCliente=null){
 const host=e("details",undefined,"proyecto-bloque"),body=e("div",undefined,"crm-panel"),barra=e("div",undefined,"herramientas"),editor=e("div"),lista=e("div"),estado=e("p","","metadatos");estado.setAttribute("role","status");
 host.append(e("summary",cliente?"Agenda y recordatorios del cliente":"Agenda comercial — todos los clientes"),body);destino.append(host);
 const filtro=select(filtros);filtro.setAttribute("aria-label","Filtrar tareas");let pagina=1,seq=0,hoy="",ocupado=false;
 barra.append(filtro,btn("Actualizar agenda",()=>cargar()));if(cliente?.estado==="activo")barra.append(btn("+ Nueva tarea",()=>editar(null)));
 body.append(e("p","Recordatorios internos en horario de La Paz. No envía mensajes automáticos. Las tareas cerradas se conservan.","metadatos"),barra,editor,estado,lista);
 filtro.addEventListener("change",()=>{pagina=1;cargar();});
 async function cargar(){
  if(!host.isConnected||document.getElementById("panel")?.hidden)return;
  const n=++seq;estado.textContent="Consultando agenda…";lista.replaceChildren();
  try{const q=new URLSearchParams({filtro:filtro.value,pagina:String(pagina),cliente:cliente?.id||""}),d=await req("?"+q);if(n!==seq||!(host.isConnected&&!document.getElementById('panel')?.hidden))return;hoy=d.hoy;
   for(const x of d.items){const a=e("article",undefined,"crm-registro");a.append(e("strong",x.asunto),e("p",[cliente?null:x.cliente_nombre,tipos[x.tipo],x.fecha,x.hora,x.vencida?"Vencida":filtros[x.estado]||x.estado].filter(Boolean).join(" · "),"metadatos"));if(x.notas)a.append(e("p",x.notas));if(x.cliente_estado==="archivado")a.append(e("p","Cliente archivado: solo consulta.","metadatos"));
    if(!cliente&&abrirCliente)a.append(btn("Abrir ficha",()=>abrirCliente(x.cliente_id)));
    if(x.estado==="pendiente"&&x.cliente_estado==="activo")a.append(btn("Editar o reprogramar",()=>editar(x)),btn("Completar",()=>cerrar(x,"completada")),btn("Cancelar tarea",()=>cerrar(x,"cancelada")));lista.append(a);}
   if(!d.items.length)lista.append(e("p","No hay tareas para este filtro.","metadatos"));
   const nav=e("div",undefined,"herramientas");if(pagina>1)nav.append(btn("Anterior",()=>{pagina--;cargar();}));nav.append(e("span","Página "+pagina));if(d.hay_mas)nav.append(btn("Siguiente",()=>{pagina++;cargar();}));lista.append(nav);estado.textContent="Agenda actualizada.";
  }catch(err){if(n===seq&&(host.isConnected&&!document.getElementById('panel')?.hidden))estado.textContent=err.message;}
 }
 async function cerrar(x,st){if(ocupado||!confirm(st==="completada"?"¿Marcar tarea como completada?":"¿Cancelar esta tarea? Se conservará el registro."))return;ocupado=true;try{await req("",{method:"PUT",body:JSON.stringify({...x,estado:st})});editor.replaceChildren();await cargar();}catch(err){estado.textContent=err.message;}finally{ocupado=false;}}
 function editar(x){
  if(ocupado||(!x&&!cliente))return;if(!hoy){estado.textContent="Actualiza la agenda antes de crear una tarea.";return;}if(editor.querySelector("form")&&!confirm("¿Descartar el formulario abierto?"))return;
  editor.replaceChildren();const f=e("form",undefined,"economica-form"),msg=e("p","","metadatos");msg.setAttribute("role","status");
  const campo=(t,n,v)=>{const l=e("label",t);n.value=v||"";l.append(n);f.append(l);return n;};
  const tipo=campo("Tipo",select(tipos),x?.tipo||"seguimiento"),asunto=campo("Asunto",e("input"),x?.asunto),fecha=campo("Fecha (La Paz)",e("input"),x?.fecha||hoy),hora=campo("Hora opcional",e("input"),x?.hora),notas=campo("Notas internas",e("textarea"),x?.notas);
  asunto.required=true;asunto.minLength=3;asunto.maxLength=160;fecha.type="date";fecha.required=true;fecha.min="2000-01-01";fecha.max="2099-12-31";hora.type="time";notas.maxLength=2000;notas.rows=3;
  const guardar=e("button","Guardar tarea");guardar.type="submit";f.append(guardar,btn("Cerrar formulario",()=>{if(!ocupado)editor.replaceChildren();}),msg);editor.append(e("h4",x?"Editar tarea":"Nueva tarea"),f);
  const id=x?.id||crypto.randomUUID();
  f.addEventListener("submit",async ev=>{ev.preventDefault();if(ocupado)return;ocupado=true;guardar.disabled=true;try{await req("",{method:x?"PUT":"POST",body:JSON.stringify({id,cliente_id:x?.cliente_id||cliente.id,tipo:tipo.value,asunto:asunto.value.trim(),fecha:fecha.value,hora:hora.value,notas:notas.value.trim(),estado:"pendiente",version:x?.version||0})});editor.replaceChildren();filtro.value="pendiente";pagina=1;await cargar();}catch(err){msg.textContent=err.message;guardar.disabled=false;}finally{ocupado=false;}});
 }
 host.addEventListener("toggle",()=>{if(host.open)cargar();});return host;
}
globalThis.LP_CRM_AGENDA=Object.freeze({agregar});
})();
