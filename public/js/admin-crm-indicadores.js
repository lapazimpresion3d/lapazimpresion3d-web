(()=>{"use strict";
const ruta="/api/admin/indicadores-crm",etapas={nueva:"Nueva",en_revision:"En revisión",contactado:"Contactada",cotizado:"Cotizada",aceptada:"Aceptada",cerrada_sin_aceptar:"Cerrada sin aceptación"};
const e=(tag,t,cls)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;if(cls)n.className=cls;return n;};
const btn=(t,fn)=>{const b=e("button",t,"secundario");b.type="button";b.addEventListener("click",fn);return b;};
const sel=(op,label)=>{const n=e("select");n.setAttribute("aria-label",label);for(const [k,t] of Object.entries(op)){const o=e("option",t);o.value=k;n.append(o);}return n;};
const mx=n=>new Intl.NumberFormat("es-MX",{style:"currency",currency:"MXN"}).format(n/100);
const pct=n=>n===null?"Sin solicitudes":new Intl.NumberFormat("es-MX",{style:"percent",maximumFractionDigits:1}).format(n);
function agregar(destino,abrirCliente){
 const host=e("details",undefined,"proyecto-bloque"),body=e("div",undefined,"crm-panel"),metricas=e("div",undefined,"crm-metricas"),distribucion=e("div"),lista=e("div"),estado=e("p","","metadatos");estado.setAttribute("role","status");
 host.append(e("summary","Indicadores comerciales y oportunidades"),body);destino.append(host);
 const periodo=sel({todos:"Todas las fechas","30":"Últimos 30 días UTC","90":"Últimos 90 días UTC"},"Fecha de registro");periodo.value="todos";
 const servicio=sel({"":"Todos los servicios"},"Servicio"),etapa=sel({abiertas:"Oportunidades abiertas",todos:"Todas las etapas",...etapas},"Etapa"),buscar=e("input");buscar.type="search";buscar.maxLength=120;buscar.placeholder="Folio, proyecto o cliente";buscar.setAttribute("aria-label","Buscar oportunidad");etapa.value="abiertas";
 let pagina=1,seq=0,exportando=false;
 const recargar=()=>{pagina=1;cargar();};for(const n of [periodo,servicio,etapa])n.addEventListener("change",recargar);buscar.addEventListener("keydown",ev=>{if(ev.key==="Enter"){ev.preventDefault();recargar();}});
 const filtros=e("div",undefined,"herramientas");filtros.append(periodo,servicio,btn("Actualizar indicadores",recargar),btn("Descargar resumen CSV",()=>descargar("resumen")));
 const filtrosLista=e("div",undefined,"herramientas");filtrosLista.append(etapa,buscar,btn("Buscar",recargar),btn("Descargar oportunidades CSV",()=>descargar("oportunidades")));
 body.append(e("p","Estado actual de solicitudes registradas en el período elegido (fecha UTC). Incluye solicitudes sin ficha. No mide tráfico web ni reconstruye cambios históricos.","metadatos"),filtros,estado,metricas,distribucion,e("h4","Seguimiento de oportunidades"),e("p","Etapa y búsqueda solo afectan la lista. Abiertas: sin aceptación y no cerradas. Última interacción: solo folio y cliente actualmente vinculados.","metadatos"),filtrosLista,lista);
 const exportaciones=e("div",undefined,"herramientas"),estadoClientes=sel({activo:"Clientes activos",archivado:"Clientes archivados",todos:"Todos los clientes"},"Estado para exportar clientes");
 exportaciones.append(estadoClientes,btn("Descargar directorio CSV",()=>descargar("clientes")));
 const avisoExport=e("p","","metadatos");avisoExport.setAttribute("role","status");
 body.append(e("h4","Exportación de información comercial"),e("p","CSV para Excel o LibreOffice. Los archivos incluyen nombres y datos económicos: guárdalos de forma privada. No incluyen teléfonos, correos, notas ni referencias de pago. Máximo 2000 registros por reporte; no se recortan silenciosamente.","metadatos"),exportaciones,avisoExport);
 async function descargar(tipo){
  if(exportando||!host.isConnected||document.getElementById("panel")?.hidden)return;exportando=true;avisoExport.textContent="Preparando archivo…";
  const q=new URLSearchParams({periodo:periodo.value,servicio:servicio.value,etapa:etapa.value,buscar:buscar.value.trim(),exportar:tipo});
  const url=tipo==="clientes"?"/api/admin/exportar-clientes-crm?"+new URLSearchParams({estado:estadoClientes.value}):ruta+"?"+q;
  const nombre={clientes:"crm-clientes.csv",resumen:"crm-resumen-comercial.csv",oportunidades:"crm-oportunidades.csv"}[tipo];
  try{
   const r=await fetch(url,{credentials:"same-origin",cache:"no-store"});
   if(!r.ok){const d=await r.json().catch(()=>({}));throw Error(d.error||"Error "+r.status);}
   if(!/^text\/csv\b/i.test(r.headers.get("content-type")||""))throw Error("Respuesta de descarga inválida.");
   const blob=await r.blob();if(!(host.isConnected&&!document.getElementById('panel')?.hidden))return;
   const enlace=e("a"),local=URL.createObjectURL(blob);enlace.href=local;enlace.download=nombre;enlace.hidden=true;
   try{body.append(enlace);enlace.click();}finally{enlace.remove();setTimeout(()=>URL.revokeObjectURL(local),1000);}
   avisoExport.textContent="Descarga iniciada: "+nombre;
  }catch(err){if((host.isConnected&&!document.getElementById('panel')?.hidden))avisoExport.textContent=err.message;}finally{exportando=false;}
 }
 async function cargar(){
  const n=++seq;estado.textContent="Consultando indicadores…";metricas.replaceChildren();distribucion.replaceChildren();lista.replaceChildren();
  try{const q=new URLSearchParams({periodo:periodo.value,servicio:servicio.value,etapa:etapa.value,buscar:buscar.value.trim(),pagina:String(pagina)}),r=await fetch(ruta+"?"+q,{credentials:"same-origin",cache:"no-store"}),d=await r.json();if(!r.ok)throw Error(d.error||"Error "+r.status);if(n!==seq||!(host.isConnected&&!document.getElementById('panel')?.hidden))return;
   const seleccionado=servicio.value;servicio.replaceChildren();const opciones=[["","Todos los servicios"],...d.servicios.map(x=>[x,x])];if(seleccionado&&!d.servicios.includes(seleccionado))opciones.push([seleccionado,seleccionado]);for(const [v,t] of opciones){const o=e("option",t);o.value=v;servicio.append(o);}servicio.value=seleccionado;
   const s=d.resumen;for(const [k,v] of [["Solicitudes",s.total],["Abiertas",s.abiertas],["Aceptadas",s.aceptadas],["Cerradas sin aceptación",s.cerradas_sin_aceptar],["Aceptadas / solicitudes",pct(s.aceptacion_sobre_solicitudes)],["Sin cliente vinculado",s.sin_cliente],["Abiertas con importe",s.abiertas_con_importe],["Potencial inicial",mx(s.potencial_inicial)],["Potencial mensual",mx(s.potencial_mensual)],["Aceptado inicial",mx(s.aceptado_inicial)],["Mensual acordado",mx(s.aceptado_mensual)]]){const a=e("div");a.append(e("span",k,"metadatos"),e("strong",String(v)));metricas.append(a);}
   distribucion.append(e("h4","Distribución actual por etapa"),e("p","Importes con IVA. Potencial no es ingreso ni previsión ponderada; mensual acordado no equivale a mensualidades activas o cobradas.","metadatos"));
   for(const [k,t] of Object.entries(etapas)){const a=e("div",undefined,"crm-registro"),p=e("progress"),linea=e("div");p.max=s.total||1;p.value=s.etapas[k].solicitudes;p.setAttribute("aria-label",t);linea.append(p);a.append(e("strong",t+": "+s.etapas[k].solicitudes),linea);distribucion.append(a);}
   for(const x of d.items){const a=e("article",undefined,"crm-registro");a.append(e("strong",x.folio+" · "+(x.proyecto||x.servicio_id)),e("p",[etapas[x.etapa],x.fecha.slice(0,10),x.cliente_nombre||"Sin ficha vinculada",x.cliente_estado==="archivado"?"Ficha archivada":null].filter(Boolean).join(" · "),"metadatos"),e("p",x.total_inicial===null?"Sin propuesta económica":mx(x.total_inicial)+" inicial · "+mx(x.total_mensual)+" mensual"),e("p",x.ultimo_contacto_vinculado?"Última interacción vinculada: "+x.ultimo_contacto_vinculado:"Sin interacción vigente vinculada al folio.","metadatos"));
    a.append(btn("Ver solicitud",()=>globalThis.LP_ADMIN_NAVEGACION?.solicitud(x.folio)));if(x.cliente_id&&abrirCliente)a.append(btn("Abrir ficha y agenda",()=>abrirCliente(x.cliente_id)));lista.append(a);}
   if(!d.items.length)lista.append(e("p","No hay oportunidades en este filtro.","metadatos"));
   const nav=e("div",undefined,"herramientas");if(pagina>1)nav.append(btn("Anterior",()=>{pagina--;cargar();}));nav.append(e("span","Página "+pagina));if(d.hay_mas)nav.append(btn("Siguiente",()=>{pagina++;cargar();}));lista.append(nav);estado.textContent="Indicadores actualizados"+(d.desde?" · desde "+d.desde+" UTC":".");
  }catch(err){if(n===seq&&(host.isConnected&&!document.getElementById('panel')?.hidden))estado.textContent=err.message;}
 }
 host.addEventListener("toggle",()=>{if(host.open)cargar();});return host;
}
globalThis.LP_CRM_INDICADORES=Object.freeze({agregar});
})();
