(()=>{"use strict";
const canales={whatsapp:"WhatsApp",presencial:"Visita presencial",telefono:"Llamada",correo:"Correo",instagram:"Instagram",facebook:"Facebook",otro:"Otro"};
const direcciones={entrante:"Entrante",saliente:"Saliente",mutua:"Conversación bilateral",interna:"Nota interna"};
const resultados={sin_respuesta:"Sin respuesta",contactado:"Contactado",interesado:"Interesado",cotizacion_enviada:"Cotización enviada",negociacion:"Negociación",acuerdo:"Acuerdo comercial",no_interesado:"No interesado",seguimiento:"Seguimiento",otro:"Otro"};
const e=(tag,t,cls)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;if(cls)n.className=cls;return n;};
const btn=(t,fn)=>{const b=e("button",t,"secundario");b.type="button";b.addEventListener("click",fn);return b;};
const hoy=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"America/Mazatlan",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).reduce((a,p)=>(a[p.type]=p.value,a),{});
function agregar(ficha,c){
 const ruta="/api/admin/clientes/"+encodeURIComponent(c.id)+"/interacciones",host=e("details",undefined,"proyecto-bloque crm-interacciones"),body=e("div",undefined,"crm-panel"),estado=e("p","","metadatos"),lista=e("div"),editor=e("div");
 host.append(e("summary","Historial de contactos e interacciones"),body);ficha.append(host);estado.setAttribute("role","status");
 let pagina=1,seq=0,cargado=false;
 const req=async(url="",op={})=>{const r=await fetch(ruta+url,{credentials:"same-origin",...op,headers:{"Content-Type":"application/json"}}),d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||"Error "+r.status);return d;};
 const selector=(op,primera)=>{const n=e("select");if(primera){const o=e("option",primera);o.value="";n.append(o);}for(const [k,v] of Object.entries(op)){const o=e("option",v);o.value=k;n.append(o);}return n;};
 const filtros=e("div",undefined,"herramientas"),buscar=e("input");buscar.type="search";buscar.placeholder="Asunto, detalle o folio";buscar.maxLength=120;
 const canal=selector(canales,"Todos los canales"),resultado=selector(resultados,"Todos los resultados"),archivo=e("input"),lab=e("label","Mostrar versiones corregidas ");archivo.type="checkbox";lab.append(archivo);
 filtros.append(buscar,canal,resultado,lab,btn("Consultar",()=>{pagina=1;cargar();}));
 for(const n of [canal,resultado,archivo])n.addEventListener("change",()=>{pagina=1;cargar();});
 buscar.addEventListener("keydown",ev=>{if(ev.key==="Enter"){ev.preventDefault();pagina=1;cargar();}});
 body.append(e("p","Registro manual privado. No envía mensajes ni cambia el estado de las cotizaciones. Las correcciones conservan el registro anterior.","metadatos"));
 if(c.estado==="activo")body.append(btn("+ Registrar interacción",()=>editar(null)));else body.append(e("p","Ficha archivada: solo consulta.","metadatos"));
 body.append(editor,filtros,estado,lista);
 async function cargar(){
  const intento=++seq;estado.textContent="Consultando interacciones…";
  try{const params=new URLSearchParams({pagina:String(pagina),buscar:buscar.value.trim(),canal:canal.value,resultado:resultado.value,archivo:archivo.checked?"1":"0"}),d=await req("?"+params);
   if(intento!==seq||!(host.isConnected&&!document.getElementById('panel')?.hidden))return;cargado=true;lista.replaceChildren();
   for(const x of d.items){
    const n=e("article",undefined,"crm-registro"+(x.corregida?" crm-corregida":""));n.append(e("strong",x.asunto),e("p",x.fecha+" · "+canales[x.canal]+" · "+direcciones[x.direccion]+" · "+resultados[x.resultado],"metadatos"),e("p",x.detalle));
    if(x.folio){n.append(e("p","Solicitud: "+x.folio+(x.vinculada?"":" (vínculo histórico)"),"metadatos"));if(x.vinculada)n.append(btn("Ver solicitud",()=>globalThis.LP_ADMIN_NAVEGACION?.solicitud(x.folio)));}
    if(x.corrige_id)n.append(e("p","Corrección: "+x.motivo_correccion,"metadatos"));
    if(x.corregida)n.append(e("p","Versión anterior corregida; no vigente.","metadatos"));
    n.append(e("p","Registrado: "+new Date(x.fecha_registro).toLocaleString("es-MX",{timeZone:"America/Mazatlan"}),"metadatos"));
    if(!x.corregida&&c.estado==="activo")n.append(btn("Corregir registro",()=>editar(x)));lista.append(n);
   }
   if(!d.items.length)lista.append(e("p","No hay interacciones para este filtro.","metadatos"));
   const nav=e("div",undefined,"herramientas");if(pagina>1)nav.append(btn("Anterior",()=>{pagina--;cargar();}));nav.append(e("span","Página "+pagina));if(d.hay_mas)nav.append(btn("Siguiente",()=>{pagina++;cargar();}));lista.append(nav);estado.textContent="Bitácora actualizada.";
  }catch(err){if(intento===seq&&(host.isConnected&&!document.getElementById('panel')?.hidden))estado.textContent=err.message;}
 }
 function editar(x){
  if(editor.querySelector("form")&&!confirm("¿Descartar el formulario abierto?"))return;
  editor.replaceChildren();const f=e("form",undefined,"economica-form"),msg=e("p","","metadatos");msg.setAttribute("role","status");
  const campo=(t,v,max,tag="input")=>{const l=e("label",t),n=e(tag);n.value=v||"";if(max)n.maxLength=max;l.append(n);f.append(l);return n;};
  const sel=(t,op,v)=>{const l=e("label",t),n=selector(op);n.value=v;l.append(n);f.append(l);return n;};
  const p=hoy(),fecha=campo("Fecha del contacto",x?.fecha||p.year+"-"+p.month+"-"+p.day);fecha.type="date";fecha.max=p.year+"-"+p.month+"-"+p.day;fecha.required=true;
  const ca=sel("Canal",canales,x?.canal||"whatsapp"),di=sel("Dirección",direcciones,x?.direccion||"saliente"),re=sel("Resultado",resultados,x?.resultado||"contactado");
  const asunto=campo("Asunto",x?.asunto,160),detalle=campo("Resumen y acuerdos",x?.detalle,3000,"textarea"),folio=campo("Folio de solicitud vinculada (opcional)",x?.folio,40);
  asunto.required=detalle.required=true;asunto.minLength=detalle.minLength=3;detalle.rows=5;
  let motivo=null;if(x){motivo=campo("Motivo de la corrección",null,500,"textarea");motivo.required=true;motivo.minLength=3;}
  const guardar=e("button",x?"Guardar corrección":"Registrar contacto");guardar.type="submit";f.append(guardar,btn("Cancelar",()=>editor.replaceChildren()),msg);
  editor.append(e("h4",x?"Corregir interacción":"Nueva interacción"),f);const id=crypto.randomUUID();let ocupado=false;
  f.addEventListener("submit",async ev=>{ev.preventDefault();if(ocupado)return;ocupado=true;guardar.disabled=true;try{
    await req("",{method:"POST",body:JSON.stringify({id,fecha:fecha.value,canal:ca.value,direccion:di.value,resultado:re.value,asunto:asunto.value.trim(),detalle:detalle.value.trim(),folio:folio.value.trim(),corrige_id:x?.id||null,motivo_correccion:motivo?.value.trim()||""})});
    editor.replaceChildren();pagina=1;buscar.value=canal.value=resultado.value="";await cargar();
   }catch(err){msg.textContent=err.message;guardar.disabled=false;}finally{ocupado=false;}});
 }
 host.addEventListener("toggle",()=>{if(host.open&&!cargado)cargar();});
}
globalThis.LP_CRM_INTERACCIONES=Object.freeze({agregar});
})();
