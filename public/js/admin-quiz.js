(() => { "use strict";
const acceso=document.querySelector("#acceso"),panel=document.querySelector("#panel"),lista=document.querySelector("#lista"),estado=document.querySelector("#estado"),error=document.querySelector("#error-login"),filtro=document.querySelector("#filtro");
const busqueda=document.querySelector("#busqueda");
let ultimosItems=[];
const nombres={
  objetivo:"¿Qué te gustaría conseguir principalmente con este proyecto?",
  situacion:"¿En qué situación te encuentras ahora mismo?",
  contacto_actual:"¿Cómo se utilizará o compartirá el resultado de tu proyecto?",
  mejora_deseada:"¿Qué es lo más importante para tu proyecto?",
  preparacion:"¿Qué tan avanzado tienes tu proyecto o material de apoyo?",
  presupuesto:"Presupuesto o inversión de referencia (12 meses para nuevos rangos digitales)"
};
const etiquetas={
  dar_a_conocer:"Que más personas conozcan mi negocio o proyecto.",
  mejorar_experiencia:"Ofrecer una experiencia más fluida y profesional a mis clientes.",
  celebracion:"Preparar algo único y memorable para una celebración o evento.",
  automatizar:"Automatizar tareas repetitivas o gestión de pedidos y citas.",
  destacar:"Destacar frente a la competencia con algo original y diferente.",
  comenzando:"Estoy comenzando algo nuevo desde cero.",
  negocio_existente:"Ya tengo un negocio en marcha y quiero mejorarlo.",
  organizando_evento:"Estoy organizando un evento especial.",
  regalo_detalle:"Quiero preparar un regalo o detalle personalizado.",
  explorando:"Estoy explorando posibilidades para el futuro.",
  en_persona:"Principalmente en persona: en un local, oficina, stand o cara a cara.",
  internet:"A través de internet: redes sociales, WhatsApp o mensajería digital.",
  reservas_pedidos:"Recibo reservas, pedidos o citas recurrentes.",
  fecha_fija:"Voy a reunir a varias personas o entregar detalles en una fecha fija.",
  sin_canal:"Todavía no tengo un canal definido.",
  recuerdo_fisico:"Que recuerden mi marca o mi evento por un buen detalle físico.",
  acceso_inmediato:"Que accedan a mi menú, catálogo o información al instante.",
  menos_mensajes:"Que puedan solicitar o comprar algo sin depender de tantos mensajes manuales.",
  producto_personalizado:"Ofrecer un producto físico original y personalizado.",
  organizar_trabajo:"Organizar mejor mi tiempo, atención o flujo de trabajo.",
  logo_diseno:"Ya tengo mi logo, diseño o idea bien clara.",
  fotos_referencias:"Tengo fotografías, referencias o un manual básico.",
  presencia_existente:"Ya tengo presencia (redes/web), pero quiero dar el siguiente salto.",
  ayuda_desde_cero:"Necesito que me ayuden a aterrizar la solución desde cero.",
  cotizando:"Por ahora solo estoy cotizando y viendo posibilidades.",
  pieza_funcional:"Crear, reemplazar o mejorar una pieza física que cumpla una función.",
  figura_detallada:"Crear una figura u objeto con muchos detalles visuales.",
  pieza_reproducir:"Tengo una pieza que necesito reproducir o adaptar.",
  modelo_fabricar:"Tengo un modelo o diseño que quiero convertir en un objeto físico.",
  uso_funcional:"Se instalará, ensamblará o utilizará como parte de otro objeto.",
  pieza_visual:"Será una figura, maqueta o pieza para exhibir y apreciar de cerca.",
  ajuste_resistencia:"Que una pieza tenga las medidas, el ajuste o la resistencia adecuados.",
  detalle_acabado:"Que una figura o pieza tenga detalles finos y buen acabado visual.",
  medidas_modelo:"Tengo medidas, planos, una pieza de muestra o un archivo 3D.",
  referencia_figura:"Tengo una imagen, escultura o referencia de la figura que quiero."
};
async function req(path,options={}){const r=await fetch(path,{...options,credentials:"same-origin",headers:{...(options.body?{"Content-Type":"application/json"}:{}),...options.headers}});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||`Error ${r.status}`);return d;}
function elem(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
const seccionesPanel=()=>Array.from(panel.querySelectorAll(".admin-seccion"));
function abrirSeccion(id,desplazar=true){const titulo=document.getElementById(id),detalle=titulo?.closest(".admin-seccion");if(!detalle)return;detalle.open=true;if(desplazar)titulo.scrollIntoView({block:"start"});}
globalThis.LP_ADMIN_NAVEGACION=Object.freeze({abrirSeccion,solicitud(folio){filtroPropuestas.value="";buscarPropuestas.value=folio;abrirSeccion("titulo-solicitudes");return cargarPropuestas();}});
panel.querySelectorAll(".admin-nav a").forEach(a=>a.addEventListener("click",e=>{e.preventDefault();const id=a.hash.slice(1);history.replaceState(null,"",a.hash);abrirSeccion(id);}));
document.querySelector("#expandir-secciones").addEventListener("click",()=>seccionesPanel().forEach(d=>d.open=true));
document.querySelector("#colapsar-secciones").addEventListener("click",()=>seccionesPanel().forEach(d=>d.open=false));
panel.querySelectorAll("[data-expandir-registros],[data-colapsar-registros]").forEach(b=>b.addEventListener("click",()=>{const id=b.dataset.expandirRegistros||b.dataset.colapsarRegistros;document.getElementById(id)?.querySelectorAll(".registro-desplegable").forEach(d=>d.open=!!b.dataset.expandirRegistros);}));
function abiertosRegistros(lista){return new Set(Array.from(lista.querySelectorAll(".registro-desplegable[open]"),d=>d.dataset.registro));}
function plegarRegistro(art,id,titulo,subtitulo,estado,abierto,controles=[]){
 const detalle=elem("details","registro-desplegable");detalle.dataset.registro=id;detalle.open=abierto;
 const resumen=elem("summary","registro-resumen"),identidad=elem("span","registro-identidad");
 identidad.append(elem("strong",null,titulo),elem("span","registro-subtitulo",subtitulo));
 resumen.append(identidad,elem("span","registro-estado",estado));
 const cuerpo=elem("div","registro-cuerpo");
 for(const nodo of Array.from(art.childNodes))if(!controles.includes(nodo))cuerpo.append(nodo);
 detalle.append(resumen,cuerpo);art.prepend(detalle);
 if(controles.length){const barra=elem("div","registro-controles");barra.append(...controles);art.append(barra);}
}
function descargar(ficha){const blob=new Blob([JSON.stringify(ficha,null,2)+"\n"],{type:"application/json"}),u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=`ficha-quiz-${ficha.id_diagnostico}.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);}
const descripciones={
  R1:"Recuerdos, regalos o piezas promocionales personalizados en impresión 3D.",
  R2:"Soportes impresos en 3D para conectar la atención presencial con información digital mediante QR y NFC opcional.",
  R3:"Una página, menú o catálogo para presentar productos y servicios desde el teléfono.",
  R4:"Funciones de pedidos, reservaciones o administración adaptadas a las necesidades del negocio.",
  R5:"Una solución que combina artículos o soportes físicos personalizados con servicios digitales.",
  R6:"Piezas a medida, repuestos y prototipos sujetos a revisión de dimensiones, materiales y viabilidad.",
  R7:"Miniaturas, figuras y modelos detallados sujetos a evaluación de material, acabado y uso."
};
function pintar(items){
  lista.replaceChildren();
  if(!items.length){lista.append(elem("p",null,"No hay diagnósticos con este filtro."));return;}
  for(const item of items){
    const f=item.ficha||{}, rec=f.recomendacion||{}, art=elem("article","registro");
    const heading=elem("h2",null,`Diagnóstico ${item.id.slice(0,8)}`);
    const meta=elem("div","metadatos",`${new Date(item.fecha).toLocaleString("es-MX")} · ${item.estado} · ${item.id}`);
    const resultado=elem("section","resultado-diagnostico");
    resultado.append(elem("p","resultado-etiqueta","RECOMENDACIÓN MOSTRADA AL VISITANTE"));
    resultado.append(elem("h3",null,rec.titulo||"Recomendación no disponible"));
    if(descripciones[rec.id])resultado.append(elem("p",null,descripciones[rec.id]));
    if(rec.complemento_sugerido){
      resultado.append(elem("p","resultado-etiqueta","COMPLEMENTO SUGERIDO"));
      resultado.append(elem("p",null,rec.complemento_sugerido));
    }
    const details=elem("details"),summary=elem("summary",null,"Ver respuestas"),dl=elem("dl");
    if(f.version_esquema === "4.0") {
      dl.append(elem("dt",null,"Nota"),elem("dd",null,"Las preguntas 3 y 4 se actualizaron para incluir fabricación y piezas físicas."));
    }
    for(const [campo,label] of Object.entries(nombres)){
      dl.append(elem("dt",null,label),elem("dd",null,etiquetasPresupuesto[f.respuestas?.[campo]]||etiquetas[f.respuestas?.[campo]]||f.respuestas?.[campo]||"Sin respuesta"));
    }
    details.append(summary,dl);
    const acciones=elem("div","acciones"),boton=elem("button",null,"Descargar ficha JSON"),marcar=elem("button","secundario",item.estado==="nuevo"?"Marcar revisado":"Marcar nuevo");
    boton.type="button";marcar.type="button";
    boton.addEventListener("click",()=>descargar(f));
    marcar.addEventListener("click",async()=>{marcar.disabled=true;try{await req(`/api/admin/diagnosticos/${encodeURIComponent(item.id)}`,{method:"PATCH",body:JSON.stringify({estado:item.estado==="nuevo"?"revisado":"nuevo"})});await cargar();}catch(e){estado.textContent=e.message;}finally{marcar.disabled=false;}});
    const borrar=elem("button","secundario","Eliminar");borrar.type="button";
    borrar.addEventListener("click",async()=>{if(!confirm("¿Eliminar definitivamente este diagnóstico? Esta acción no se puede deshacer."))return;borrar.disabled=true;try{await req(`/api/admin/diagnosticos/${encodeURIComponent(item.id)}`,{method:"DELETE"});await cargar();}catch(e){estado.textContent=e.message;}finally{borrar.disabled=false;}});
    acciones.append(boton,marcar,borrar);
    art.append(heading,meta,resultado,details,acciones);lista.append(art);
  }
}
function filtrarBusqueda(){const termino=busqueda.value.trim().toLowerCase();const encontrados=termino?ultimosItems.filter(x=>x.id.toLowerCase().includes(termino)):ultimosItems;pintar(encontrados);estado.textContent=`${encontrados.length} diagnósticos mostrados de ${ultimosItems.length} cargados (máximo 100 recientes, o búsqueda exacta por referencia).`; }
async function cargar(){estado.textContent="Cargando diagnósticos...";try{const params=filtro.value?`?estado=${encodeURIComponent(filtro.value)}`:"";const query=busqueda.value.trim();
    const ref=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(query) ? query : "";
    const sep=params?"&":"?";
    const d=await req(`/api/admin/diagnosticos${params}${ref?sep+"referencia="+encodeURIComponent(ref):""}`);
    ultimosItems=d.items;filtrarBusqueda();}catch(e){estado.textContent=e.message;if(e.message==="Acceso restringido"){panel.hidden=true;acceso.hidden=false;}}}
acceso.addEventListener("submit",async(e)=>{
 e.preventDefault();const boton=acceso.querySelector('button[type="submit"]');if(boton.disabled)return;
 boton.disabled=true;error.textContent="";
 try{
  const config=await req("/api/admin/login/config");
  const headers={};
  if(config.turnstile){error.textContent="Comprobando seguridad…";headers["X-Turnstile-Token"]=await globalThis.LP_Turnstile.token("admin_login",boton);}
  await req("/api/admin/login",{method:"POST",headers,body:JSON.stringify({password:document.querySelector("#password").value})});
  document.querySelector("#password").value="";error.textContent="";acceso.hidden=true;panel.hidden=false;abrirSeccion(location.hash.slice(1),false);
  await Promise.all([cargar(),cargarPropuestas(),cargarProyectos(),globalThis.LP_ADMIN_ALERTAS?.cargar()]);
 }catch(e){error.textContent=e.message;}finally{boton.disabled=false;}
});
document.querySelector("#actualizar").addEventListener("click",cargar);filtro.addEventListener("change",cargar);let ultimaConsulta="";
busqueda.addEventListener("input",()=>{
  const texto=busqueda.value.trim();
  const esReferencia=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(texto);
  if(esReferencia || (ultimaConsulta && !esReferencia)) { ultimaConsulta=esReferencia?texto:""; cargar(); }
  else filtrarBusqueda();
});document.querySelector("#salir").addEventListener("click",async()=>{await req("/api/admin/salir",{method:"POST",body:"{}"}).catch(()=>{});panel.hidden=true;acceso.hidden=false;lista.replaceChildren();listaPropuestas.replaceChildren();listaProyectos.replaceChildren();resumenProyectos.replaceChildren();tableroSecuencia++;tableroDatos=null;tableroLista.replaceChildren();tableroMetricas.replaceChildren();tableroAvisos.textContent="";tableroFiltro.value="todos";resultadosProyectos.textContent="";buscarProyectos.value="";filtroProyectos.value="";propuestasVisibles=[];actualizarSeleccion();globalThis.LP_ADMIN_CLIENTES?.limpiar();});
req("/api/admin/sesion").then(()=>{acceso.hidden=true;panel.hidden=false;abrirSeccion(location.hash.slice(1),false);return Promise.all([cargar(),cargarPropuestas(),cargarProyectos(),globalThis.LP_ADMIN_ALERTAS?.cargar()]);}).catch(()=>{});

const listaProyectos=document.querySelector("#lista-proyectos"),estadoProyectos=document.querySelector("#estado-proyectos");
const estadosProyecto={preparacion:"Preparación",recabando_materiales:"Recabando materiales",en_desarrollo:"En desarrollo",en_revision:"En revisión",finalizado:"Finalizado",cancelado:"Cancelado"};
const estadosMaterial={pendiente:"Pendiente",recibido:"Recibido · por revisar",requiere_correccion:"Requiere corrección",aprobado:"Aprobado"};
function controlRevisionMaterial(p,a,tipo){
 const fila=elem("div","revision-material"),label=elem("label",null,"Estado de revisión "),sel=elem("select"),msg=elem("span","metadatos","");
 msg.setAttribute("role","status");
 for(const [k,v] of Object.entries(estadosMaterial)){if(k==="pendiente"&&a.estado!=="pendiente")continue;const o=elem("option",null,v);o.value=k;sel.append(o);}
 sel.value=a.estado||"recibido";
 sel.disabled=["finalizado","cancelado"].includes(p.estado);
 label.append(sel);fila.append(label,msg);
 sel.addEventListener("change",async()=>{
   if(sel.value==="pendiente"){sel.value=a.estado;return;}
   sel.disabled=true;msg.textContent="Guardando…";
   const clave=tipo==="secciones"?a.clave:a.id;
   try{
     const d=await req("/api/admin/proyectos/"+encodeURIComponent(p.id)+"/materiales/"+tipo+"/"+encodeURIComponent(clave),{method:"PATCH",body:JSON.stringify({estado:sel.value,...(tipo==="secciones"?{version:a.fecha_actualizacion}:{})})});
     a.estado=d.estado;if(tipo==="secciones")a.fecha_actualizacion=d.fecha_actualizacion;
     msg.textContent="Estado guardado.";
   }catch(e){sel.value=a.estado;msg.textContent=e.message;}finally{sel.disabled=false;}
 });
 return fila;
}
const buscarProyectos=document.querySelector("#buscar-proyectos"),filtroProyectos=document.querySelector("#filtro-proyectos"),resumenProyectos=document.querySelector("#resumen-proyectos"),resultadosProyectos=document.querySelector("#proyectos-resultados");
const normalizarProyecto=v=>String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
function filtrarProyectos(){
 const q=normalizarProyecto(buscarProyectos.value.trim()),estado=filtroProyectos.value,tarjetas=[...listaProyectos.querySelectorAll(".proyecto-ficha")];let visibles=0;
 for(const art of tarjetas){const coincide=(!q||art.dataset.busqueda.includes(q))&&(!estado||(estado==="activos"?!["cancelado","finalizado"].includes(art.dataset.estado):art.dataset.estado===estado));art.hidden=!coincide;if(coincide)visibles++;}
 resultadosProyectos.textContent=visibles+" de "+tarjetas.length+" proyectos visibles"+(tarjetas.length&&!visibles?" · Sin coincidencias":"");
 for(const b of resumenProyectos.querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.filtro===estado));
}
buscarProyectos.addEventListener("input",filtrarProyectos);filtroProyectos.addEventListener("change",filtrarProyectos);
function pintarResumenProyectos(items){
 resumenProyectos.replaceChildren();
 for(const [f,t,n] of [["","Total",items.length],["activos","Activos",items.filter(p=>!["finalizado","cancelado"].includes(p.estado)).length],["en_revision","En revisión",items.filter(p=>p.estado==="en_revision").length],["finalizado","Finalizados",items.filter(p=>p.estado==="finalizado").length]]){
  const b=elem("button","proyectos-metrica");b.type="button";b.dataset.filtro=f;b.append(elem("strong",null,String(n)),elem("span",null,t));b.addEventListener("click",()=>{filtroProyectos.value=f;filtrarProyectos();});resumenProyectos.append(b);
 }
}
const tableroLista=document.querySelector("#tablero-lista"),tableroMetricas=document.querySelector("#tablero-metricas"),tableroAvisos=document.querySelector("#tablero-avisos"),tableroFiltro=document.querySelector("#tablero-filtro");
let tableroDatos=null,tableroSecuencia=0;
function clasificarTablero(p,hoy,disponible){
 const s=p.seguimiento,fecha=s?.fecha_estimada||"",entregado=!!p.fecha_entrega;
 const dias=fecha?Math.round((Date.parse(fecha+"T00:00:00Z")-Date.parse(hoy+"T00:00:00Z"))/86400000):null;
 return {vencida:!entregado&&dias!==null&&dias<0,proxima:!entregado&&dias!==null&&dias>=0&&dias<=7,revision:!entregado&&["pendiente","requiere_cambios"].includes(p.decision),materiales:disponible&&!p.seguimiento_error&&!entregado&&!s?.materiales_confirmados,sin_fecha:disponible&&!p.seguimiento_error&&!entregado&&!fecha};
}
function pintarTablero(){
 if(!tableroDatos)return;
 const {items,hoy,seguimiento_disponible:sd,revision_disponible:rd,limitado}=tableroDatos;
 const filas=items.map(p=>({...p,tareas:clasificarTablero(p,hoy,sd)}));
 tableroMetricas.replaceChildren();
 for(const [k,t,n] of [["todos","Activos",filas.length],["vencida","Fecha vencida",filas.filter(p=>p.tareas.vencida).length],["proxima","Próximos 7 días",filas.filter(p=>p.tareas.proxima).length],["revision","Por revisar",filas.filter(p=>p.tareas.revision).length]]){
  const b=elem("button","proyectos-metrica tablero-metrica");b.type="button";b.dataset.tipo=k;b.setAttribute("aria-pressed",String(tableroFiltro.value===k));b.append(elem("strong",null,(!sd&&["vencida","proxima"].includes(k)||!rd&&k==="revision")?"—":String(n)),elem("span",null,t));b.addEventListener("click",()=>{tableroFiltro.value=k;pintarTablero();});tableroMetricas.append(b);
 }
 tableroAvisos.textContent="Fecha de referencia (La Paz): "+hoy+". "+(!sd?"Seguimiento no habilitado (0008). ":"")+(!rd?"Revisiones no habilitadas (0007). ":"")+(limitado?"Se muestran hasta 500 proyectos activos. ":"")+"Las fechas son estimadas; no representan compromisos de entrega ni pagos.";
 const visibles=filas.filter(p=>tableroFiltro.value==="todos"||p.tareas[tableroFiltro.value]).sort((a,b)=>Number(b.tareas.vencida)-Number(a.tareas.vencida)||Number(b.tareas.proxima)-Number(a.tareas.proxima)||Number(b.tareas.revision)-Number(a.tareas.revision)||(a.seguimiento?.fecha_estimada||"9999").localeCompare(b.seguimiento?.fecha_estimada||"9999"));
 tableroLista.replaceChildren();
 if(!visibles.length){tableroLista.append(elem("p","metadatos","No hay proyectos en esta vista."));return;}
 const tabla=elem("div","tablero-filas");tableroLista.append(tabla);
 for(const p of visibles){const fila=elem("article","tablero-fila");fila.dataset.urgencia=p.tareas.vencida?"vencida":p.tareas.proxima?"proxima":"normal";
  const identidad=elem("div","tablero-identidad");identidad.append(elem("strong",null,p.proyecto||p.nombre),elem("span","metadatos",p.folio+" · "+p.nombre),elem("span","metadatos",estadosProyecto[p.estado]||p.estado));
  const etapa=elem("div","tablero-dato"),s=p.seguimiento,n=s?LP_SEGUIMIENTO.etapasDe(s):null;etapa.append(elem("span","metadatos","Etapa publicada"),elem("strong",null,p.seguimiento_error?"No disponible":!s||s.actual===null?"Por confirmar":n[s.actual]));
  if(s)etapa.append(elem("span","metadatos",s.completadas.length+" de "+n.length+" etapas completas"));
  const fecha=elem("div","tablero-dato");fecha.append(elem("span","metadatos","Entrega"),elem("strong",null,p.fecha_entrega?"Realizada: "+p.fecha_entrega:s?.fecha_estimada||"Sin fecha"));
  const tareas=elem("div","tablero-tareas");for(const [k,t] of [["vencida","Fecha vencida"],["proxima","Entrega próxima"],["revision",p.decision==="requiere_cambios"?"Cambios solicitados":"Aprobación pendiente"],["materiales","Confirmar materiales"],["sin_fecha","Definir fecha"]])if(p.tareas[k]){const n=elem("span","tablero-etiqueta",t);n.dataset.tipo=k;tareas.append(n);}
  if(p.seguimiento_error)tareas.append(elem("span","metadatos","Seguimiento no legible"));
  const b=elem("button","secundario","Abrir proyecto");b.type="button";b.addEventListener("click",async()=>{b.disabled=true;try{let d=[...listaProyectos.querySelectorAll(".registro-desplegable")].find(n=>n.dataset.registro===p.id);if(!d){await cargarProyectos(p.id);d=[...listaProyectos.querySelectorAll(".registro-desplegable")].find(n=>n.dataset.registro===p.id);}if(!d)throw Error("Proyecto no disponible");buscarProyectos.value="";filtroProyectos.value="";filtrarProyectos();d.open=true;const seg=d.querySelector(".seguimiento-admin");if(seg)seg.open=true;d.querySelector("summary")?.focus({preventScroll:true});d.scrollIntoView({block:"start"});}catch(e){tableroAvisos.textContent=e.message;}finally{b.disabled=false;}});
  fila.append(identidad,etapa,fecha,tareas,b);tabla.append(fila);
 }
}
async function cargarTablero(){const sec=++tableroSecuencia;tableroAvisos.textContent="Consultando proyectos activos…";try{const d=await req("/api/admin/proyectos/tablero");if(sec!==tableroSecuencia||panel.hidden)return;tableroDatos=d;pintarTablero();}catch(e){if(sec===tableroSecuencia){tableroAvisos.textContent="Tablero no disponible: "+e.message;}}}
tableroFiltro.addEventListener("change",pintarTablero);document.querySelector("#actualizar-tablero").addEventListener("click",cargarTablero);
listaProyectos.addEventListener("lp:tablero-actualizar",cargarTablero);
async function cargarProyectos(idExtra=null){
 estadoProyectos.textContent="Cargando proyectos…";
 try {
  const d=await req("/api/admin/proyectos");
  if(typeof idExtra==="string"&&!d.items.some(p=>p.id===idExtra)){const extra=await req("/api/admin/proyectos?id="+encodeURIComponent(idExtra));d.items.push(...extra.items);}
  cargarTablero();
  const abiertos=abiertosRegistros(listaProyectos);listaProyectos.replaceChildren();
  estadoProyectos.textContent=`${d.items.length} proyecto(s) registrado(s). Los enlaces privados se generan individualmente.`;
  pintarResumenProyectos(d.items);
  if(!d.items.length){listaProyectos.append(elem("p",null,"Todavía no hay proyectos aceptados."));filtrarProyectos();return;}
  for(const p of d.items){
   const art=elem("article","registro proyecto-ficha");art.dataset.estado=p.estado;art.dataset.busqueda=normalizarProyecto([p.folio,p.nombre,p.proyecto].join(" "));
   const cabeceraProyecto=elem("div","proyecto-cabecera");const identidadProyecto=elem("div");identidadProyecto.append(elem("h3",null,p.nombre||"Cliente"),elem("p","metadatos",`Folio: ${p.folio} · Actualizado: ${new Date(p.fecha_actualizacion).toLocaleString("es-MX",{timeZone:"America/Mazatlan"})}`));cabeceraProyecto.append(identidadProyecto);art.append(cabeceraProyecto);
   const label=elem("label",null,"Estado del proyecto "),select=elem("select");
   select.setAttribute("aria-label",`Estado del proyecto ${p.folio}`);
   for(const [id,nombre] of Object.entries(estadosProyecto)){const option=elem("option",null,nombre);option.value=id;select.append(option);}
   select.value=p.estado;select.addEventListener("change",async()=>{select.disabled=true;try{await req(`/api/admin/proyectos/${encodeURIComponent(p.id)}`,{method:"PATCH",body:JSON.stringify({estado:select.value})});await cargarProyectos();}catch(e){estadoProyectos.textContent=e.message;select.value=p.estado;}finally{select.disabled=false;}});
   label.className="proyecto-estado-control";label.append(select);cabeceraProyecto.append(label);
   const accesoDetalle=elem("details","proyecto-bloque acceso-proyecto"),accesoResumen=elem("summary",null,"Acceso privado del cliente");const acceso=elem("section","materiales-administracion proyecto-bloque-cuerpo");accesoDetalle.append(accesoResumen,acceso);
   const estadoAcceso=elem("p","metadatos"),detalleAcceso=elem("p","metadatos");
   const generar=elem("button","secundario"),revocar=elem("button","secundario","Revocar enlace");
   const prorrogar=elem("button","secundario","Prorrogar enlace"),dias=elem("select");
   dias.setAttribute("aria-label","Días adicionales de acceso");
   for(const n of [30,60,90]){const o=elem("option",null,n+" días adicionales");o.value=String(n);dias.append(o);}
   dias.value="90";
   generar.type=revocar.type=prorrogar.type="button";
   let ocupado=false;
   function pintarAcceso(){
     const cerrado=["finalizado","cancelado"].includes(p.estado);
     const vigente=!!p.tiene_acceso&&!p.acceso_revocado&&Date.parse(p.acceso_expira)>Date.now();
     const nombre=p.estado==="cancelado"?"Bloqueado por cancelación":p.acceso_revocado?"Revocado":!p.tiene_acceso?"Sin generar":vigente?"Activo":"Vencido";
     accesoResumen.textContent="Acceso privado del cliente · "+nombre;
     estadoAcceso.textContent="Acceso privado: "+nombre+(p.estado==="finalizado"&&vigente?" · solo consulta":"");
     detalleAcceso.textContent=p.acceso_expira?"Vencimiento: "+new Date(p.acceso_expira).toLocaleString("es-MX"):"No hay fecha de vencimiento.";
     generar.textContent=p.tiene_acceso&&!p.acceso_revocado?"Regenerar enlace (invalida el anterior)":"Generar enlace privado";
     generar.disabled=ocupado||cerrado;revocar.disabled=ocupado||!p.tiene_acceso||!!p.acceso_revocado;
     prorrogar.disabled=dias.disabled=ocupado||cerrado||!vigente;
   }
   const normales=elem("div","acciones");normales.append(dias,prorrogar);
   const seguridad=elem("details"),resumen=elem("summary",null,"Administrar enlace: generar, sustituir o revocar");
   const sensibles=elem("div","acciones");sensibles.append(generar,revocar);
   seguridad.append(resumen,elem("p","metadatos","No sustituyas el enlace si el cliente ya lo tiene. Prorrogar conserva el mismo enlace. Revocar impide el acceso."),sensibles);
   if(!p.tiene_acceso||p.acceso_revocado)seguridad.open=true;
   acceso.append(estadoAcceso,detalleAcceso,normales,seguridad);pintarAcceso();
   const rutaAcceso="/api/admin/proyectos/"+encodeURIComponent(p.id)+"/acceso";
   generar.addEventListener("click",async()=>{
     const sustituir=!!p.tiene_acceso&&!p.acceso_revocado;
     if(!confirm(sustituir?"El enlace anterior dejará de funcionar. ¿Continuar?":"¿Generar enlace privado por 90 días?"))return;
     if(sustituir&&prompt("Para invalidar el enlace anterior, escribe REGENERAR")!=="REGENERAR")return;
     ocupado=true;pintarAcceso();
     try{
       const resultado=await req(rutaAcceso,{method:"POST",body:JSON.stringify(sustituir?{confirmacion:"REGENERAR"}:{})});
       p.tiene_acceso=1;p.acceso_revocado=0;p.acceso_expira=resultado.expira;
       const caja=elem("div","enlace-cliente");
       caja.append(elem("p",null,"Copia y conserva este enlace privado. Solo se muestra al generarlo."));
       const url=elem("input");url.type="text";url.readOnly=true;url.value=resultado.url;url.setAttribute("aria-label","Enlace privado del cliente");
       const copiar=elem("button","secundario","Copiar enlace");copiar.type="button";
       copiar.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(resultado.url);copiar.textContent="Copiado";}catch(e){url.focus();url.select();copiar.textContent="Seleccionado: usa Ctrl+C";}});
       caja.append(url,copiar);acceso.querySelector(".enlace-cliente")?.remove();acceso.append(caja);
       estadoProyectos.textContent="Enlace generado. Compártelo únicamente con el cliente.";
     }catch(e){estadoProyectos.textContent=e.message;}finally{ocupado=false;pintarAcceso();}
   });
   prorrogar.addEventListener("click",async()=>{
     if(!confirm("¿Añadir "+dias.value+" días al vencimiento actual sin cambiar el enlace?"))return;
     ocupado=true;pintarAcceso();
     try{const d=await req(rutaAcceso,{method:"PATCH",body:JSON.stringify({dias:Number(dias.value)})});p.acceso_expira=d.expira;estadoProyectos.textContent="Acceso prorrogado. El mismo enlace sigue funcionando.";}
     catch(e){estadoProyectos.textContent=e.message;}finally{ocupado=false;pintarAcceso();}
   });
   revocar.addEventListener("click",async()=>{
     if(!confirm("¿Revocar el acceso del cliente al proyecto "+p.folio+"?"))return;
     if(prompt("Para impedir el acceso, escribe REVOCAR")!=="REVOCAR")return;
     ocupado=true;pintarAcceso();
     try{await req(rutaAcceso,{method:"DELETE",body:JSON.stringify({confirmacion:"REVOCAR"})});p.acceso_revocado=1;p.tiene_acceso=0;acceso.querySelector(".enlace-cliente")?.remove();estadoProyectos.textContent="Acceso revocado. El cliente ya no podrá utilizar su enlace.";}
     catch(e){estadoProyectos.textContent=e.message;}finally{ocupado=false;pintarAcceso();}
   });
   const materiales=elem("details","materiales-desplegables proyecto-bloque"), resumenMateriales=elem("summary",null,"Materiales del proyecto");
   const caja=elem("section","materiales-administracion materiales-recibidos");
   materiales.append(resumenMateriales,caja);
   let materialesCargados=false,materialesCargando=false;
   const revisar=elem("button","secundario","Actualizar materiales");
   revisar.type="button";
   async function cargarMateriales(){
     if(materialesCargando)return;
     materialesCargando=true;revisar.disabled=true;
     if(!materialesCargados)caja.replaceChildren(elem("p","metadatos","Cargando materiales…"));
     try{
       const d=await req("/api/admin/proyectos/"+encodeURIComponent(p.id)+"/materiales");
       caja.replaceChildren();
       caja.append(revisar);
       const secciones={datos_negocio:"Datos, descripción o diseño",servicios_productos:"Productos, servicios, cantidad o medidas",horarios_contacto:"Contacto, uso o entrega",indicaciones:"Indicaciones adicionales"};
       const nota=elem("section","apartado-recibido indicaciones-editor"),filas=elem("div","indicaciones-filas");
       const colores={rojo:"Rojo · Importante / corrección",amarillo:"Amarillo · Duda / pendiente",verde:"Verde · Confirmación / correcto",azul:"Azul · Información / avance"};
       const cerrado=["finalizado","cancelado"].includes(p.estado);
       const agregar=elem("button","secundario","Agregar indicación"),guardar=elem("button",null,"Guardar indicaciones"),mensaje=elem("p","metadatos","");
       agregar.type=guardar.type="button";mensaje.setAttribute("role","status");
       let guardando=false;
       function controlesNotas(){agregar.disabled=cerrado||guardando||filas.children.length>=10;guardar.disabled=cerrado||guardando;for(const el of filas.querySelectorAll("button,textarea,select"))el.disabled=cerrado||guardando;}
       function agregarNota(item={color:"rojo",texto:""}){
        if(filas.children.length>=10)return;
        const fila=elem("div","indicacion-edicion"),labelColor=elem("label",null,"Tipo de indicación"),color=elem("select"),labelTexto=elem("label",null,"Mensaje para el cliente"),txt=elem("textarea"),quitar=elem("button","secundario","Quitar indicación");
        for(const [k,v] of Object.entries(colores)){const o=elem("option",null,v);o.value=k;color.append(o);}
        color.value=Object.hasOwn(colores,item.color)?item.color:"rojo";fila.dataset.color=color.value;color.addEventListener("change",()=>fila.dataset.color=color.value);
        txt.rows=3;txt.maxLength=2000;txt.value=item.texto||"";txt.placeholder="Escribe el mensaje...";
        labelColor.append(color);labelTexto.append(txt);quitar.type="button";quitar.addEventListener("click",()=>{if(txt.value.trim()&&!confirm("¿Quitar esta indicación? Se aplicará al guardar."))return;fila.remove();controlesNotas();});
        fila.append(labelColor,labelTexto,quitar);filas.append(fila);controlesNotas();
       }
       const previas=Array.isArray(d.indicaciones)?d.indicaciones:(d.instrucciones?[{color:"rojo",texto:d.instrucciones}]:[]);
       for(const item of previas)agregarNota(item);
       if(!previas.length&&!cerrado)agregarNota();
       agregar.addEventListener("click",()=>{agregarNota();filas.lastElementChild?.querySelector("textarea")?.focus();});
       guardar.addEventListener("click",async()=>{
        const items=Array.from(filas.children,f=>({color:f.querySelector("select").value,texto:f.querySelector("textarea").value.trim()})).filter(x=>x.texto);
        if(items.reduce((n,x)=>n+x.texto.length,0)>10000){mensaje.textContent="Máximo 10,000 caracteres en total.";return;}
        if(!items.length&&!confirm("¿Guardar sin indicaciones? Se quitarán los mensajes anteriores del portal."))return;
        guardando=true;controlesNotas();mensaje.textContent="Guardando…";
        try{const r=await req("/api/admin/proyectos/"+encodeURIComponent(p.id)+"/materiales",{method:"PATCH",body:JSON.stringify({indicaciones:items})});filas.replaceChildren();for(const item of r.indicaciones)agregarNota(item);if(!r.indicaciones.length)agregarNota();mensaje.textContent="Indicaciones guardadas. El cliente podrá leerlas al abrir o actualizar su portal.";}
        catch(e){mensaje.textContent=e.message;}finally{guardando=false;controlesNotas();}
       });
       nota.append(elem("h4",null,"Indicaciones para el cliente"),elem("p","metadatos","Añade mensajes independientes y selecciona su color. Todos serán visibles en el portal cuando guardes."),filas,agregar,guardar,mensaje);caja.append(nota);controlesNotas();
       const pendientes=d.secciones.filter(a=>a.estado==="requiere_correccion").length+d.archivos.filter(a=>a.estado==="requiere_correccion").length;
       caja.append(elem("p","metadatos",pendientes+" material(es) requieren corrección al abrir esta revisión."));
       if(!d.secciones.length)caja.append(elem("p",null,"El cliente aún no ha entregado textos."));
       for(const a of d.secciones){
         const bloque=elem("div","apartado-recibido");
         bloque.append(elem("strong",null,secciones[a.clave]||a.clave),elem("p",null,a.contenido||"(Sin texto)"));
         bloque.append(controlRevisionMaterial(p,a,"secciones"));
         caja.append(bloque);
       }
       const adjuntos=elem("section","materiales-adjuntar");adjuntos.append(elem("h4",null,"Imágenes y referencias del proyecto"),elem("p","metadatos","Los materiales que agregues estarán disponibles en el portal privado del cliente. No se publican como avances ni se aprueban automáticamente."));
       const galeria=elem("div","materiales-galeria");adjuntos.append(galeria);
       const agregarImagen=a=>{const bloque=elem("div","apartado-recibido"),link=elem("a","material-imagen-enlace");link.href="/api/admin/proyectos/"+encodeURIComponent(p.id)+"/archivos/"+encodeURIComponent(a.id);link.target="_blank";link.rel="noopener noreferrer";const img=elem("img");img.src=link.href;img.alt=a.nombre_original||"Referencia";img.loading="lazy";link.append(img,elem("span",null,a.nombre_original||"Ver imagen"));bloque.append(link,controlRevisionMaterial(p,a,"archivos"));galeria.prepend(bloque);};
       for(const a of [...d.archivos].reverse())agregarImagen(a);
       if(!cerrado){
        const formulario=elem("form","economica-form"),cat=elem("select"),archivo=elem("input"),labelCat=elem("label",null,"Categoría"),labelArchivo=elem("label",null,"Imagen recibida por WhatsApp u otro medio"),b=elem("button",null,"Adjuntar al proyecto"),m=elem("p","metadatos");
        for(const [k,v] of [["logotipo","Logotipo"],["fotografias","Fotografía o referencia"],["otros","Otra imagen"]]){const o=elem("option",null,v);o.value=k;cat.append(o);}cat.value="fotografias";archivo.type="file";archivo.accept="image/jpeg,image/png,image/webp";archivo.required=true;labelCat.append(cat);labelArchivo.append(archivo);b.type="submit";m.setAttribute("role","status");formulario.append(labelCat,labelArchivo,b,m);adjuntos.append(formulario);
        let subiendo=false;
        async function adjuntar(body,boton){if(subiendo)return false;subiendo=true;boton.disabled=true;m.textContent="Guardando…";try{const r=await fetch("/api/admin/proyectos/"+encodeURIComponent(p.id)+"/materiales/adjuntar",{method:"POST",credentials:"same-origin",body}),v=await r.json();if(!r.ok)throw Error(v.error||"No se pudo adjuntar");if(v.archivo){d.archivos.push(v.archivo);agregarImagen(v.archivo);resumenMateriales.textContent="Materiales del proyecto · "+d.secciones.length+" apartados · "+d.archivos.length+" imágenes";}m.textContent=v.repetida?"La referencia ya estaba incorporada.":"Imagen guardada en el proyecto.";return true;}catch(e){m.textContent=e.message;return false;}finally{subiendo=false;boton.disabled=false;}}
        formulario.addEventListener("submit",async e=>{e.preventDefault();if(!archivo.files[0]||archivo.files[0].size>4*1024*1024){m.textContent="Selecciona una imagen de hasta 4 MB.";return;}if(!confirm("¿Incorporar esta imagen al portal privado del cliente?"))return;const body=new FormData();body.append("imagen",archivo.files[0]);body.append("categoria",cat.value);if(await adjuntar(body,b))archivo.value="";});
        if(d.referencias?.length){const refs=elem("div","referencias-solicitud");refs.append(elem("h4",null,"Referencias de la solicitud original"));for(const a of d.referencias){const fila=elem("div","acciones"),link=elem("a","boton-enlace",a.nombre||"Ver referencia"),copiar=elem("button","secundario",a.importada?"Ya incorporada":"Incorporar al proyecto");link.href="/api/admin/propuestas/"+encodeURIComponent(d.propuesta_id)+"/imagen/"+a.indice;link.target="_blank";link.rel="noopener noreferrer";copiar.type="button";copiar.disabled=a.importada;copiar.addEventListener("click",async()=>{if(!confirm("¿Copiar esta referencia al portal privado del cliente?"))return;const body=new FormData();body.append("referencia",String(a.indice));body.append("categoria",cat.value);if(await adjuntar(body,copiar)){copiar.textContent="Ya incorporada";copiar.disabled=true;}});fila.append(link,copiar);refs.append(fila);}adjuntos.append(refs);}
       }
       caja.append(adjuntos);
       /* Lista anterior sustituida por galería. */

       materialesCargados=true;
       resumenMateriales.textContent="Materiales del proyecto · "+d.secciones.length+" apartados · "+d.archivos.length+" imágenes";
     }catch(e){estadoProyectos.textContent=e.message;if(!materialesCargados)caja.replaceChildren(elem("p","metadatos",e.message),revisar);}finally{materialesCargando=false;revisar.disabled=false;}
   }
   revisar.addEventListener("click",()=>{if(!materialesCargados||confirm("¿Actualizar materiales? Se descartarán las indicaciones que no hayas guardado."))cargarMateriales();});
   materiales.addEventListener("toggle",()=>{if(materiales.open&&!materialesCargados)cargarMateriales();});
   const atajos=elem("nav","proyecto-atajos");atajos.setAttribute("aria-label","Acciones del proyecto "+p.folio);art.append(atajos);
   globalThis.LP_ADMIN_SEGUIMIENTO?.agregar(art,p);art.append(materiales);globalThis.LP_ADMIN_ENTREGA?.agregar(art,p);art.append(accesoDetalle);
   for(const [texto,selector] of [["Seguimiento",".seguimiento-admin"],["Materiales",".materiales-desplegables"],["Entrega",".entrega-admin"],["Acceso",".acceso-proyecto"]]){const b=elem("button","secundario",texto);b.type="button";b.addEventListener("click",()=>{const d=art.querySelector(selector);if(!d)return;d.open=true;d.querySelector("summary")?.focus({preventScroll:true});d.scrollIntoView({block:"nearest"});});atajos.append(b);}
   plegarRegistro(art,p.id,p.proyecto||p.nombre,p.folio+" · "+p.nombre,estadosProyecto[p.estado]||p.estado,abiertos.has(p.id));listaProyectos.append(art);
  }
  filtrarProyectos();
 }catch(e){estadoProyectos.textContent="Proyectos no disponibles: "+e.message+". Comprueba que la migración 0004 esté aplicada a D1.";}
}
document.querySelector("#actualizar-proyectos").addEventListener("click",cargarProyectos);
const listaPropuestas=document.querySelector("#lista-propuestas"),estadoPropuestas=document.querySelector("#estado-propuestas"),filtroPropuestas=document.querySelector("#filtro-propuestas"),buscarPropuestas=document.querySelector("#buscar-propuestas");
const etiquetasPresupuesto={...{"quiz_total_hasta_500":"Hasta $500 MXN","quiz_total_500_1500":"De $500 a $1,500 MXN","quiz_total_1500_3500":"De $1,500 a $3,500 MXN","quiz_total_3500_7000":"De $3,500 a $7,000 MXN","quiz_total_7000_10000":"De $7,000 a $10,000 MXN","quiz_total_10000_15000":"De $10,000 a $15,000 MXN","quiz_total_mas_15000":"Más de $15,000 MXN"},...{"quiz_web_p1":"Presencia digital — implementación desde $750 MXN · $149 MXN al mes + IVA","quiz_web_p2":"Negocio interactivo — implementación desde $1,500 MXN · $249 MXN al mes + IVA","quiz_web_p3":"Gestión comercial — implementación desde $2,500 MXN · $349 MXN al mes + IVA","quiz_web_p4":"Gestión profesional — implementación desde $3,500 MXN · $499 MXN al mes + IVA","quiz_web_medida":"Necesito una solución digital a medida; quiero conocer los costos","quiz_web_combinado":"Proyecto combinado: cotizar fabricación 3D y servicio digital por separado"},menos_500:"Menos de $500",500_1500:"$500 a $1,500",1500_3000:"$1,500 a $3,000",3000_6000:"$3,000 a $6,000",mas_6000:"Más de $6,000",1500_3500:"$1,500 a $3,500",3500_8000:"$3,500 a $8,000",8000_15000:"$8,000 a $15,000",mas_15000:"Más de $15,000",sin_definir:"Necesita orientación",prefiero_no_indicar:"Prefiere no indicarlo",...{"web_precios_publicados":"Los precios publicados se ajustan a mi presupuesto","web_ajustar_alcance":"Quiero ajustar el alcance a mi presupuesto","web_presupuesto_propio":"Tengo otro presupuesto (lo indicaré en los detalles)"}};
const tiposAcademicos={proyecto_escolar:"Proyecto escolar o universitario",prototipo:"Prototipo o pieza funcional",maqueta:"Maqueta o modelo a escala",investigacion:"Investigación o tesis",otro:"Otro proyecto académico"};
const etiquetasContexto={negocio:"Negocio",evento:"Evento",personal:"Personal",academico:"Escolar / Académico"};
const nombresServicio={llaveros:"Llaveros",fdm_medida:"Impresión FDM",resina:"Resina",soporte_qr:"Soportes QR"};
const estadosPropuestas={nueva:"Nueva",en_revision:"En revisión",contactado:"Contactado",cotizado:"Cotizado",cerrado:"Cerrado"};
let solicitudBusquedaTimer;
let propuestasVisibles=[];
function celdaCSV(valor) {
 const texto=String(valor??"");
 // Evitar que Excel/LibreOffice interprete valores como fórmulas.
 const seguro=/^[\s]*[=+@-]/.test(texto) ? "'"+texto : texto;
 return '"'+seguro.replace(/"/g,'""')+'"';
}
function exportarPropuestasCSV(){
 if(!propuestasVisibles.length){estadoPropuestas.textContent="No hay resultados visibles para exportar.";return;}
 const cabeceras=["Folio","Fecha","Estado","Nombre","Proyecto","WhatsApp","Comentario","Recomendación","Complemento","Origen","Tipo de página","Paquete de interés","Giro","Funciones","Complementos","Servicio","Presupuesto","Detalles específicos","Tipo de solicitud","Trabajo académico","Institución educativa","Descuento académico sugerido"];
 const filas=propuestasVisibles.map(x=>[x.folio,x.fecha,x.estado,x.nombre,x.proyecto,x.telefono,x.comentario,x.ficha?.recomendacion?.titulo,x.ficha?.recomendacion?.complemento_sugerido,x.ficha?.origen||"cuestionario",x.ficha?.tipo_pagina||"",x.ficha?.paquete||"",x.ficha?.giro||"",(x.ficha?.funciones||[]).join("; "),(x.ficha?.complementos||[]).join("; "),x.ficha?.titulo_servicio||x.ficha?.tipo_pagina||x.ficha?.recomendacion?.titulo||"",etiquetasPresupuesto[x.ficha?.presupuesto||x.ficha?.respuestas?.presupuesto]||"",JSON.stringify(x.ficha?.campos||{}),etiquetasContexto[x.ficha?.contexto]||"",tiposAcademicos[x.ficha?.tipo_trabajo_academico]||"",x.ficha?.institucion_academica||"",x.ficha?.contexto==="academico"?"5% sujeto a verificación, no aplicado":""]);
 const csv="\uFEFF"+[cabeceras,...filas].map(f=>f.map(celdaCSV).join(",")).join("\r\n")+"\r\n";
 const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
 const a=document.createElement("a");a.href=url;a.download="solicitudes-lapazimpresion3d.csv";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

// Control comercial: no envía propuestas ni realiza cargos.
const paquetesEconomicos={"solo_fisico":"Solo productos físicos (pago único)","presencia-digital":"Presencia digital","negocio-interactivo":"Negocio interactivo","gestion-comercial":"Gestión comercial","gestion-profesional":"Gestión profesional","a-medida":"Proyecto a medida"};
const dineroEconomico=n=>new Intl.NumberFormat("es-MX",{style:"currency",currency:"MXN"}).format(n/100);
function centavosEconomicos(v){
 if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(v))throw Error("Escribe importes positivos con hasta dos decimales, sin comas.");
 const [a,b=""]=v.split(".");return Number(a)*100+Number(b.padEnd(2,"0"));
}
function fechaLocalEconomica(){const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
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
// Los importes de referencia no se guardan hasta que el administrador aprueba el borrador.
function referenciaEconomica(paquete){
 const p=globalThis.LP_ORIENTACION_WEB?.planes?.[paquete];
 return p&&Number.isSafeInteger(p.implementacionReferencia)&&Number.isSafeInteger(p.mensualidadReferencia)?{implementacion:p.implementacionReferencia,mensualidad:p.mensualidadReferencia}:null;
}
function alcanceDesdeSolicitud(ficha){
 if(!ficha||ficha.tipo_documento!=="solicitud_web")return "";
 const lineas=[];
 if(ficha.giro)lineas.push("Giro: "+ficha.giro);
 if(ficha.paquete_base&&ficha.paquete_base!==ficha.paquete)lineas.push("Paquete inicial solicitado: "+ficha.paquete_base);
 if(ficha.paquete)lineas.push("Paquete de interés: "+ficha.paquete);
 if(Array.isArray(ficha.funciones)&&ficha.funciones.length)lineas.push("Funciones solicitadas (pendientes de confirmar):\n"+ficha.funciones.map(x=>"• "+x).join("\n"));
 if(Array.isArray(ficha.complementos)&&ficha.complementos.length)lineas.push("Complementos solicitados:\n"+ficha.complementos.map(x=>"• "+x).join("\n"));
 if(ficha.cantidades_complementos)lineas.push('Cantidades solicitadas: '+Object.entries(ficha.cantidades_complementos).map(([k,v])=>k+': '+v).join('; '));
 if(ficha.detalles)lineas.push("Descripción del cliente:\n"+ficha.detalles);
 return lineas.join("\n\n");
}
function controlesDescuento(campo,guardado={},bloqueado=false){
 const aplicar=campo("Aplicar descuento a este cliente");aplicar.type="checkbox";aplicar.checked=!!(guardado.inicial||guardado.mensual);aplicar.disabled=bloqueado;
 const inicial=campo("Descuento sobre pago inicial (%)"),mensual=campo("Descuento sobre mensualidad (%)"),motivo=campo("Motivo del descuento (interno)");
 for(const [v,max,n] of [[inicial,100,guardado.inicial],[mensual,99.99,guardado.mensual]]){v.type="number";v.min="0";v.max=String(max);v.step="0.01";v.value=((n||0)/100).toFixed(2);}
 motivo.maxLength=240;motivo.value=guardado.motivo||"";
 return {valor:()=>({inicial:aplicar.checked?centavosEconomicos(inicial.value):0,mensual:aplicar.checked?centavosEconomicos(mensual.value):0,motivo:aplicar.checked?motivo.value:""}),
 actualizar(fisico=false,activo=true){aplicar.disabled=bloqueado||!activo;for(const v of [inicial,mensual,motivo]){v.parentElement.hidden=!aplicar.checked;v.disabled=bloqueado||!activo||!aplicar.checked;}if(fisico&&!bloqueado)mensual.value="0.00";mensual.disabled=fisico||bloqueado||!activo||!aplicar.checked;motivo.required=activo&&aplicar.checked&&!bloqueado;},
 reset(){aplicar.checked=false;inicial.value=mensual.value="0.00";motivo.value="";}};
}
function textoTotalDescuento(bruto,descuento){
 const d=calcularDescuentoPropuesta({...bruto,descuento}),n=d.neto,subtotal=n.implementacion+n.fabricacion+n.extras,iva=x=>Math.floor((x*16+50)/100);
 return "Subtotal inicial antes de descuento: "+dineroEconomico(bruto.implementacion+bruto.fabricacion+bruto.extras)+" · Descuento inicial: −"+dineroEconomico(d.rebajaInicial)+" · Subtotal neto: "+dineroEconomico(subtotal)+" · IVA 16%: "+dineroEconomico(iva(subtotal))+" · Total inicial: "+dineroEconomico(subtotal+iva(subtotal))+" · Descuento mensual: −"+dineroEconomico(d.rebajaMensual)+" · Mensualidad con IVA: "+dineroEconomico(n.mensualidad+iva(n.mensualidad));
}

function agregarEconomica(art,x){
 const abrir=elem("button","secundario","Propuesta económica y pagos");abrir.type="button";
 const panel=elem("section","economica-panel");panel.hidden=true;
 const ruta="/api/admin/propuestas/"+encodeURIComponent(x.id)+"/economica";
 let cargando=false;
 async function cargar(){
  if(cargando)return;cargando=true;abrir.disabled=true;panel.hidden=false;panel.replaceChildren(elem("p","metadatos","Cargando propuesta…"));
  try{const d=await req(ruta);pintar(d);}catch(e){panel.replaceChildren(elem("p",null,"No se pudo cargar el control económico: "+e.message+". Comprueba la migración 0005 en D1."));}
  finally{cargando=false;abrir.disabled=false;}
 }
 function pintar(d){
  panel.replaceChildren(elem("h3",null,"Propuesta económica · "+x.folio));
  const q=d.propuesta,aceptada=!!q?.fecha_aceptacion;
  const guardado=q?.descuento_json?JSON.parse(q.descuento_json):{},bruto=guardado.bruto||q;
  panel.append(elem("p","metadatos",aceptada?"Aceptada el "+q.fecha_aceptacion+" · importes bloqueados":"Borrador · no enviado al cliente"));
  const form=elem("form","economica-form");
  function campo(etiqueta,tag="input"){const l=elem("label",null,etiqueta),v=elem(tag);l.append(v);form.append(l);return v;}
  const paquete=campo("Paquete acordado","select");
  for(const [k,v] of Object.entries(paquetesEconomicos)){const o=elem("option",null,v);o.value=k;paquete.append(o);}
  const interes={"Presencia digital":"presencia-digital","Negocio interactivo":"negocio-interactivo","Gestión comercial":"gestion-comercial","Gestión profesional":"gestion-profesional"};
  paquete.value=q?.paquete||(x.ficha?.tipo_documento==="solicitud_web"?(interes[x.ficha.paquete]||"a-medida"):x.ficha?.tipo_documento==="solicitud_servicio"?"solo_fisico":"a-medida");
  const alcance=campo("Alcance y funciones acordadas","textarea");alcance.rows=5;alcance.maxLength=4000;alcance.required=true;
  alcance.value=q?.alcance||"";
  const importes={};for(const [k,t] of [["implementacion","Implementación web"],["fabricacion","Fabricación / productos físicos"],["extras","Extras de pago único"],["mensualidad","Mensualidad"]]){
    const v=campo(t+" (MXN antes de IVA)");v.type="number";v.min="0";v.max="1000000";v.step="0.01";v.required=true;v.value=((bruto?.[k]||0)/100).toFixed(2);importes[k]=v;
  }
  const descuento=controlesDescuento(campo,guardado,aceptada);
  const descuentoActual=descuento.valor;
  if(!aceptada){
    const copiar=elem("button","secundario","Cargar alcance solicitado");copiar.type="button";
    const sugerir=elem("button","secundario","Cargar tarifas de referencia");sugerir.type="button";
    const texto=alcanceDesdeSolicitud(x.ficha);
    const estimacion=x.ficha?.estimacion_modular;
    if((estimacion?.lineas?.length||estimacion?.servicios?.filas?.length)&&globalThis.LP_PRECIOS_MODULARES){
      const desglose=elem("details","proyecto-bloque");desglose.append(elem("summary",null,"Desglose modular registrado"));
      const moneda=LP_PRECIOS_MODULARES.moneda,lista=elem("ul");
      for(const l of estimacion.lineas)lista.append(elem("li",null,(l.tipo==="agregar"?"+ ":"− ")+l.nombre+" · "+(l.inicial==null?"Pendiente de cotizar":moneda(l.inicial)+" inicial / "+moneda(l.mensual)+" mensual")));
      if(estimacion.paquete_tarifario)lista.prepend(elem("li",null,"Paquete tarifario: "+(globalThis.LP_ORIENTACION_WEB?.planes[estimacion.paquete_tarifario]?.nombre||estimacion.paquete_tarifario)));
      if(estimacion.ajuste_paquetes&&(estimacion.ajuste_paquetes.inicial||estimacion.ajuste_paquetes.mensual))lista.append(elem("li",null,"Ajuste por paquetes comparables: "+moneda(estimacion.ajuste_paquetes.inicial)+" inicial / "+moneda(estimacion.ajuste_paquetes.mensual)+" mensual"));
      if(estimacion.minimo&&(estimacion.minimo.inicial||estimacion.minimo.mensual))lista.append(elem("li",null,"Ajuste a mínimos: "+moneda(estimacion.minimo.inicial)+" inicial / "+moneda(estimacion.minimo.mensual)+" mensual"));
      for(const l of estimacion.servicios?.filas||[])lista.append(elem('li',null,l.nombre+(l.cantidad?' ('+l.cantidad+')':'')+' · '+(l.inicial==null?'Pendiente de cotizar':moneda(l.inicial)+' pago único')));
      desglose.append(lista,elem("p","metadatos","Importes de referencia antes de IVA, registrados al recibir la solicitud. No constituyen un acuerdo."));form.append(desglose);
    }
    if(estimacion?.total&&globalThis.LP_PRECIOS_MODULARES){const m=LP_PRECIOS_MODULARES.moneda,nota=elem("p","metadatos","Estimación registrada en la solicitud (versión "+estimacion.version+"): "+m(estimacion.total.inicial)+" inicial / "+m(estimacion.total.mensual)+" mensual antes de IVA. No es un acuerdo.");const usar=elem("button","secundario","Cargar estimación modular registrada");usar.type="button";usar.addEventListener("click",()=>{if((Number(importes.implementacion.value)||Number(importes.mensualidad.value)||(estimacion.modelo>=3&&Number(importes.extras.value)))&&!confirm("¿Reemplazar los importes web y, cuando corresponda, los extras por esta estimación orientativa?"))return;importes.implementacion.value=((estimacion.total_web?.inicial??estimacion.total.inicial)/100).toFixed(2);if(estimacion.modelo>=3&&estimacion.servicios)importes.extras.value=(estimacion.servicios.subtotal/100).toFixed(2);importes.mensualidad.value=(estimacion.total.mensual/100).toFixed(2);actualizar();msg.textContent="Estimación cargada; revisa el alcance y los importes antes de guardar.";});form.append(nota,usar);}else if(estimacion?.razones?.length)form.append(elem("p","metadatos","Estimación pendiente: "+estimacion.razones.join(" ")));
    copiar.hidden=!texto;copiar.addEventListener("click",()=>{if(texto.length>alcance.maxLength){msg.textContent="El alcance solicitado excede el límite. Revisa las funciones y copia únicamente el alcance que vas a acordar.";return;}if(alcance.value.trim()&&!confirm("¿Reemplazar el texto del alcance por lo solicitado por el cliente?"))return;alcance.value=texto;msg.textContent="Revisa el alcance antes de guardar.";});
    sugerir.addEventListener("click",()=>{const tarifa=referenciaEconomica(paquete.value);if(!tarifa){msg.textContent="Este paquete no tiene tarifa estándar.";return;}if((Number(importes.implementacion.value)||Number(importes.mensualidad.value))&&!confirm("¿Reemplazar implementación y mensualidad por las tarifas de referencia?"))return;for(const k of ["implementacion","mensualidad"])importes[k].value=(tarifa[k]/100).toFixed(2);actualizar();msg.textContent="Tarifas orientativas cargadas. Ajusta los importes al alcance real antes de guardar."});
    form.append(copiar,sugerir,elem("p","metadatos","El alcance solicitado y las tarifas son referencias editables; no se consideran acordadas ni se guardan automáticamente."));
  }
  form.append(elem("p","metadatos","Descuento antes de IVA, exclusivo de esta propuesta. Si se descuenta la mensualidad, la tarifa neta será la acordada para los periodos futuros. No modifica otros clientes."));
  const resumen=elem("p","economica-total");
  function actualizar(){
    const fisico=paquete.value==="solo_fisico";
    for(const k of ["implementacion","mensualidad"]){if(fisico&&!aceptada)importes[k].value="0.00";importes[k].disabled=fisico||aceptada;}
    descuento.actualizar(fisico);
    try{const bruto=Object.fromEntries(Object.entries(importes).map(([k,v])=>[k,centavosEconomicos(v.value)]));resumen.textContent=textoTotalDescuento(bruto,descuentoActual());}catch(e){resumen.textContent=e.message;}

  }
  form.append(resumen,elem("p","metadatos","Sin cobro automático. La mensualidad se informa por separado; los pagos registrados aquí corresponden únicamente al total inicial. IVA general del 16%."));
  const msg=elem("p","metadatos","");msg.setAttribute("role","status");
  if(!aceptada){
    const guardar=elem("button",null,"Guardar borrador");guardar.type="submit";form.append(guardar,msg);
    form.addEventListener("submit",async e=>{e.preventDefault();guardar.disabled=true;try{const payload={paquete:paquete.value,alcance:alcance.value,version:q?.version||0,descuento:descuentoActual(),...Object.fromEntries(Object.entries(importes).map(([k,v])=>[k,centavosEconomicos(v.value)]))};calcularDescuentoPropuesta(payload);await req(ruta,{method:"PUT",body:JSON.stringify(payload)});await cargar();}catch(e){msg.textContent=e.message;guardar.disabled=false;}});
    paquete.addEventListener("change",actualizar);form.addEventListener("input",actualizar);
  }else{paquete.disabled=alcance.readOnly=true;for(const v of Object.values(importes))v.readOnly=true;}
  actualizar();panel.append(form);
  if(q){
    const imprimir=elem("button","secundario","Ver cotización / guardar PDF");imprimir.type="button";
    const notaPDF=elem("p","metadatos","El documento utiliza únicamente la última versión guardada. Guarda tus cambios antes de imprimir. No se envía automáticamente.");
    const avisoPDF=elem("p","metadatos","");avisoPDF.setAttribute("role","status");
    imprimir.addEventListener("click",async()=>{
      if(!globalThis.LP_COTIZACION_DOCUMENTO){avisoPDF.textContent="No se cargó el módulo de documentos. Actualiza el panel.";return;}
      const vista=window.open("","_blank");if(!vista){avisoPDF.textContent="Permite ventanas emergentes para abrir la cotización.";return;}
      vista.opener=null;vista.document.title="Preparando cotización";vista.document.body.textContent="Consultando la versión guardada…";imprimir.disabled=true;avisoPDF.textContent="";
      try{const actual=await req(ruta);if(vista.closed)return;const m=LP_COTIZACION_DOCUMENTO.modelo(x,actual);LP_COTIZACION_DOCUMENTO.pintar(vista.document,m,location.origin,{imprimir:()=>vista.print(),cerrar:()=>vista.close()});}
      catch(e){if(!vista.closed)vista.close();avisoPDF.textContent=e.message;}finally{imprimir.disabled=false;}
    });panel.append(imprimir,notaPDF,avisoPDF);
  }
  if(q){
    const historial=elem("details","proyecto-bloque"),cuerpo=elem("div","economica-panel"),estado=elem("p","metadatos",""),lista=elem("div"),mas=elem("button","secundario","Cargar versiones anteriores");mas.type="button";mas.hidden=true;estado.setAttribute("role","status");historial.append(elem("summary",null,"Historial de propuestas económicas"),cuerpo);cuerpo.append(elem("p","metadatos","Versión vigente: "+q.version+". Las versiones se conservan desde la activación del historial. No se pueden editar ni aceptar versiones archivadas."),estado,lista,mas);panel.append(historial);
    let siguiente=null,cargado=false;
    async function cargarHistorial(){
      mas.disabled=true;estado.textContent="Consultando historial…";
      try{
        const d=await req(ruta+"/historial"+(siguiente===null?"":"?antes="+encodeURIComponent(siguiente)));
        if(!d.disponible){estado.textContent="Historial aún no habilitado. Aplica la migración 0032.";return;}
        if(!cargado)lista.replaceChildren();
        for(const h of d.items){
          const bloque=elem("div","pago-economico"),ver=elem("button","secundario","Ver versión / guardar PDF");ver.type="button";
          bloque.append(elem("strong",null,"Versión "+h.version+" · "+(h.motivo==="aceptacion"?"Archivada al aceptar":"Archivada al editar")),elem("p","metadatos",h.fecha_actualizacion.slice(0,10)+" · Inicial "+dineroEconomico(h.total_inicial)+" · Mensual "+dineroEconomico(h.total_mensual)+" (IVA incluido)"),ver);lista.append(bloque);
          ver.addEventListener("click",async()=>{
            if(!globalThis.LP_COTIZACION_DOCUMENTO){estado.textContent="Actualiza el panel para ver documentos.";return;}
            const vista=window.open("","_blank");if(!vista){estado.textContent="Permite ventanas emergentes.";return;}
            vista.opener=null;vista.document.body.textContent="Consultando versión histórica…";ver.disabled=true;
            try{const actual=await req(ruta+"/historial?version="+encodeURIComponent(h.version));if(!vista.closed)LP_COTIZACION_DOCUMENTO.pintar(vista.document,LP_COTIZACION_DOCUMENTO.modelo(x,actual),location.origin,{imprimir:()=>vista.print(),cerrar:()=>vista.close()});}
            catch(e){if(!vista.closed)vista.close();estado.textContent=e.message;}finally{ver.disabled=false;}
          });
        }
        siguiente=d.siguiente;cargado=true;mas.hidden=siguiente===null;estado.textContent=lista.childNodes.length?"Versiones archivadas de solo consulta.":"Todavía no hay versiones archivadas.";
      }catch(e){estado.textContent=e.message;}finally{mas.disabled=false;}
    }
    historial.addEventListener("toggle",()=>{if(historial.open&&!cargado&&!mas.disabled)cargarHistorial();});mas.addEventListener("click",cargarHistorial);
  }
  if(q&&!aceptada){
    const f=elem("div","economica-aceptar"),l=elem("label",null,"Fecha en que el cliente aceptó la propuesta"),fecha=elem("input");fecha.type="date";fecha.value=fechaLocalEconomica();fecha.max=fechaLocalEconomica();l.append(fecha);
    const btn=elem("button","secundario","Registrar aceptación");btn.type="button";
    const estado=elem("p","metadatos","");estado.setAttribute("role","status");
    btn.addEventListener("click",async()=>{if(!fecha.value||!fecha.checkValidity())return;if(!confirm("¿Confirmas que el cliente aceptó el último borrador guardado? Los importes quedarán bloqueados. Los cambios sin guardar no se incluyen."))return;btn.disabled=true;try{await req(ruta+"/aceptar",{method:"POST",body:JSON.stringify({fecha:fecha.value,version:q.version})});await cargarPropuestas();}catch(e){estado.textContent=e.message;btn.disabled=false;}});
    f.append(l,btn,estado);panel.append(f);
  }
  if(aceptada){
    const saldos=elem("dl","economica-saldos");for(const [t,n] of [["Total inicial con IVA",q.total_inicial],["Pagado",d.pagado],["Saldo pendiente",d.saldo],["Mensualidad con IVA",q.total_mensual]])saldos.append(elem("dt",null,t),elem("dd",null,dineroEconomico(n)));panel.append(saldos,elem("h4",null,"Pagos recibidos"));
    if(!d.pagos.length)panel.append(elem("p","metadatos","Aún no hay pagos registrados."));
    for(const p of d.pagos)panel.append(elem("p","pago-economico",p.fecha+" · "+dineroEconomico(p.importe)+" · "+p.metodo+(p.referencia?" · "+p.referencia:"")));
    if(d.saldo>0){
      const pf=elem("form","economica-form"),pl=elem("label",null,"Importe recibido (MXN, IVA incluido)"),pi=elem("input");pi.type="number";pi.min=".01";pi.step=".01";pi.max=(d.saldo/100).toFixed(2);pi.required=true;pl.append(pi);
      const fl=elem("label",null,"Fecha del pago"),fi=elem("input");fi.type="date";fi.required=true;fi.value=fechaLocalEconomica();fi.max=fechaLocalEconomica();fl.append(fi);
      const ml=elem("label",null,"Método"),mi=elem("select");for(const [k,t] of [["transferencia","Transferencia"],["efectivo","Efectivo"],["otro","Otro"]]){const o=elem("option",null,t);o.value=k;mi.append(o);}ml.append(mi);
      const rl=elem("label",null,"Referencia o nota (opcional)"),ri=elem("input");ri.maxLength=160;rl.append(ri);
      const pb=elem("button",null,"Registrar pago recibido"),pm=elem("p","metadatos","");pb.type="submit";pm.setAttribute("role","status");pf.append(pl,fl,ml,rl,pb,pm);
      let intento=null;
      pf.addEventListener("input",()=>{intento=null;});
      pf.addEventListener("submit",async e=>{e.preventDefault();try{if(!intento){if(!confirm("¿Registrar este pago ya recibido? No se realizará ningún cargo. Revisa el importe antes de confirmar."))return;intento={id:crypto.randomUUID(),importe:centavosEconomicos(pi.value),fecha:fi.value,metodo:mi.value,referencia:ri.value};}pb.disabled=true;await req(ruta+"/pagos",{method:"POST",body:JSON.stringify(intento)});await cargar();}catch(e){pm.textContent=e.message;pb.disabled=false;}});
      panel.append(pf);
    }
    panel.append(elem("p","metadatos","Registro interno de pagos iniciales; no sustituye CFDI ni conciliación bancaria. No permite eliminar pagos desde esta versión."));
  }
 }
 abrir.addEventListener("click",()=>{if(!panel.hidden){panel.hidden=true;return;}cargar();});
 art.append(abrir,panel);
}
const seleccionarVisibles=document.querySelector("#seleccionar-propuestas"),borrarSeleccion=document.querySelector("#borrar-seleccion"),borrarTodas=document.querySelector("#borrar-todas"),estadoBorrado=document.querySelector("#estado-borrado");
const controlesBorrado=Boolean(seleccionarVisibles&&borrarSeleccion&&borrarTodas&&estadoBorrado);
let borrando=false;
function casillasPropuestas(){return Array.from(listaPropuestas.querySelectorAll("input[data-propuesta-id]"));}
function actualizarSeleccion(){
 if(!controlesBorrado)return;
 const cajas=casillasPropuestas().filter(c=>c.dataset.protegida!=="1"),n=cajas.filter(c=>c.checked).length;
 for(const c of casillasPropuestas())c.disabled=borrando||c.dataset.protegida==="1";
 for(const c of listaPropuestas.querySelectorAll("[data-candado]"))c.disabled=borrando;
 seleccionarVisibles.checked=cajas.length>0&&n===cajas.length;
 seleccionarVisibles.indeterminate=n>0&&n<cajas.length;
 seleccionarVisibles.disabled=borrando||!cajas.length;
 borrarSeleccion.disabled=borrando||!n;
 borrarSeleccion.textContent="Eliminar seleccionadas ("+n+")";
 borrarTodas.disabled=borrando;
}
seleccionarVisibles?.addEventListener("change",()=>{for(const c of casillasPropuestas())c.checked=c.dataset.protegida!=="1"&&seleccionarVisibles.checked;actualizarSeleccion();});
async function borrarGrupo(todas){
 if(borrando)return;
 borrando=true;actualizarSeleccion();estadoBorrado.textContent="";
 let eliminadas=0,omitidas=0,pendientes=0;
 try{
  const inventario= todas?await req("/api/admin/propuestas/eliminables"):null;
  const ids=todas?inventario.ids:casillasPropuestas().filter(c=>c.checked&&c.dataset.protegida!=="1").map(c=>c.dataset.propuestaId);
  if(!ids.length){estadoBorrado.textContent="No hay solicitudes eliminables."+ (todas?" Protegidas: "+inventario.protegidas+".":"");return;}
  const mensaje=todas?"Eliminar "+ids.length+" solicitudes de toda la base, sin importar filtros. Se conservarán "+inventario.protegidas+" protegidas.":"Eliminar "+ids.length+" solicitudes seleccionadas. Las protegidas con candado se conservarán.";
  if(!confirm(mensaje+" También se eliminarán los proyectos, archivos, cotizaciones y pagos asociados. Esta acción es definitiva. ¿Continuar?"))return;
  if(prompt("Para confirmar, escribe ELIMINAR")!=="ELIMINAR")return;
  for(const id of ids){
   estadoBorrado.textContent="Procesando "+(eliminadas+omitidas+1)+" de "+ids.length+"…";
   try{const d=await req("/api/admin/propuestas/"+encodeURIComponent(id),{method:"DELETE"});if(d.ok){eliminadas++;pendientes+=d.imagenes_pendientes||0;}else omitidas++;}catch(e){omitidas++;}
  }
  estadoBorrado.textContent="Eliminadas: "+eliminadas+". No eliminadas: "+omitidas+"."+(todas?" Protegidas inicialmente: "+inventario.protegidas+".":"")+(pendientes?" Imágenes pendientes de limpieza: "+pendientes+".":"");
  await Promise.all([cargarPropuestas(),cargarProyectos(),globalThis.LP_ADMIN_ALERTAS?.cargar()]);
 }catch(e){estadoBorrado.textContent=e.message;}finally{borrando=false;actualizarSeleccion();}
}
borrarSeleccion?.addEventListener("click",()=>borrarGrupo(false));
borrarTodas?.addEventListener("click",()=>borrarGrupo(true));
actualizarSeleccion();
const canalesManual={whatsapp:"WhatsApp",presencial:"Visita presencial",instagram:"Instagram",facebook:"Facebook",telefono:"Teléfono",correo:"Correo electrónico",otro:"Otro"};
function iniciarRegistroManual(){
 const host=document.querySelector("#registro-manual"),det=elem("details","manual-solicitud"),sum=elem("summary",null,"+ Nueva solicitud manual"),f=elem("form","economica-form");det.append(sum,f);host.append(det);
 const campo=(t,tag="input")=>{const l=elem("label",null,t),n=elem(tag);l.append(n);f.append(l);return n;};
 const opciones=(n,o)=>{for(const [k,v] of Object.entries(o)){const a=elem("option",null,v);a.value=k;n.append(a);}};
 const canal=campo("Origen del contacto","select");opciones(canal,canalesManual);
 const nombre=campo("Nombre del cliente");nombre.required=true;nombre.maxLength=100;
 const telefono=campo("Teléfono (10 dígitos)");telefono.type="tel";telefono.required=true;telefono.pattern="[0-9]{10}";telefono.maxLength=10;
 const proyecto=campo("Nombre del proyecto");proyecto.required=true;proyecto.maxLength=120;
 const servicio=campo("Servicio","select");opciones(servicio,{llaveros:"Llaveros personalizados",soporte_qr:"Soportes QR / NFC",fdm_medida:"Impresión FDM",resina:"Resina",web:"Servicios web",combinado:"Proyecto combinado",otro:"Otro"});
 const descripcion=campo("Descripción del pedido","textarea");descripcion.required=true;descripcion.maxLength=1200;descripcion.rows=4;
 const fotos=campo("Referencias opcionales (máx. 3 imágenes de 4 MB)");fotos.type="file";fotos.accept="image/jpeg,image/png,image/webp";fotos.multiple=true;
 const privacidad=campo("El cliente aceptó el aviso de privacidad (solo si consta)");privacidad.type="checkbox";
 const aceptada=campo("La cotización ya fue aceptada por el cliente");aceptada.type="checkbox";
 const econ=elem("fieldset","manual-economica");econ.hidden=true;econ.append(elem("legend",null,"Importes acordados sin IVA · MXN"));f.append(econ);
 const ec=(t,tag="input")=>{const l=elem("label",null,t),n=elem(tag);l.append(n);econ.append(l);return n;};
 const paquete=ec("Paquete","select");opciones(paquete,{"solo_fisico":"Fabricación física","presencia-digital":"Presencia digital","negocio-interactivo":"Negocio interactivo","gestion-comercial":"Gestión comercial","gestion-profesional":"Gestión profesional","a-medida":"A medida"});
 const importes={};for(const [k,t] of Object.entries({implementacion:"Implementación web",fabricacion:"Fabricación",extras:"Extras",mensualidad:"Mensualidad"})){const n=ec(t);n.type="number";n.min="0";n.max="1000000";n.step="0.01";n.value="0";importes[k]=n;}
 const descuento=controlesDescuento(ec);const fecha=ec("Fecha real de aceptación");fecha.type="date";const total=elem("p","metadatos");econ.append(total);
 const aviso=elem("p","metadatos","El registro rápido crea solicitud, cotización aceptada y proyecto. No registra pagos ni genera acceso privado.");f.append(aviso);
 const boton=elem("button",null,"Registrar solicitud"),msg=elem("p","metadatos");boton.type="submit";msg.setAttribute("role","status");f.append(boton,msg);
 let id=null;
 function ajustar(){
  econ.hidden=!aceptada.checked;fecha.required=aceptada.checked;fecha.disabled=!aceptada.checked;
  const fisica=["llaveros","soporte_qr","fdm_medida","resina"].includes(servicio.value);
  if(fisica)paquete.value="solo_fisico";else if(paquete.value==="solo_fisico")paquete.value="a-medida";
  paquete.disabled=fisica||!aceptada.checked;
  for(const [k,v] of Object.entries(importes)){const noWeb=paquete.value==="solo_fisico"&&["implementacion","mensualidad"].includes(k);if(noWeb)v.value="0";v.disabled=noWeb||!aceptada.checked;}
  descuento.actualizar(paquete.value==="solo_fisico",aceptada.checked);
  try{total.textContent=textoTotalDescuento(Object.fromEntries(Object.entries(importes).map(([k,v])=>[k,centavosEconomicos(v.value)])),descuento.valor());}catch(e){total.textContent=e.message;}
  boton.textContent=aceptada.checked?"Registrar pedido aceptado y crear proyecto":"Registrar solicitud";
 }
 aceptada.addEventListener("change",ajustar);servicio.addEventListener("change",ajustar);paquete.addEventListener("change",ajustar);econ.addEventListener("input",ajustar);ajustar();
 f.addEventListener("submit",async e=>{e.preventDefault();if(boton.disabled)return;const archivos=[...fotos.files];if(archivos.length>3||archivos.some(a=>a.size>4*1024*1024)){msg.textContent="Máximo 3 imágenes de 4 MB.";return;}if(aceptada.checked&&!confirm("¿Confirmas que el cliente aceptó los importes indicados en esa fecha?"))return;
  id=id||crypto.randomUUID();const d={id,origen:canal.value,nombre:nombre.value,telefono:telefono.value,proyecto:proyecto.value,servicio:servicio.value,detalles:descripcion.value,privacidad:privacidad.checked,aceptada:aceptada.checked};
  if(d.aceptada){d.fecha_aceptacion=fecha.value;try{d.economica={version:0,paquete:paquete.value,alcance:descripcion.value,descuento:descuento.valor(),...Object.fromEntries(Object.entries(importes).map(([k,n])=>[k,centavosEconomicos(n.value)]))};calcularDescuentoPropuesta(d.economica);}catch(e){msg.textContent=e.message;return;}}
  const body=new FormData();body.append("solicitud",JSON.stringify(d));for(const a of archivos)body.append("imagenes",a);boton.disabled=true;msg.textContent="Guardando…";
  try{const r=await fetch("/api/admin/propuestas/manual",{method:"POST",credentials:"same-origin",body}),v=await r.json();if(!r.ok)throw Error(v.error||"No se pudo registrar");id=null;f.reset();descuento.reset();ajustar();filtroPropuestas.value="";buscarPropuestas.value=v.folio;await cargarPropuestas();if(v.proyecto_id)await cargarProyectos();msg.textContent="Registrado: "+v.folio+(v.proyecto_id?" · Proyecto creado. Registra los pagos por separado.":" · Prepara la cotización.");}
  catch(e){msg.textContent=e.message;}finally{boton.disabled=false;}
 });
}
iniciarRegistroManual();
async function cargarPropuestas(){
 estadoPropuestas.textContent="Cargando solicitudes…";
 try {
  const params=new URLSearchParams(); if(filtroPropuestas.value)params.set("estado",filtroPropuestas.value); if(buscarPropuestas.value.trim())params.set("buscar",buscarPropuestas.value.trim());
  const d=await req(`/api/admin/propuestas?${params}`);const abiertos=abiertosRegistros(listaPropuestas);listaPropuestas.replaceChildren();
  propuestasVisibles=d.items;actualizarSeleccion();
  const conteo=d.items.reduce((acc,x)=>(acc[x.estado]=(acc[x.estado]||0)+1,acc),{});
  const resumen=Object.entries(conteo).map(([clave,n])=>`${estadosPropuestas[clave]||clave}: ${n}`).join(" · ");
  estadoPropuestas.textContent=`${d.items.length} solicitudes mostradas (máximo 100 por búsqueda). ${resumen}`;
  if(!d.items.length){listaPropuestas.append(elem("p",null,"No hay solicitudes con este filtro."));return;}
  for(const x of d.items){
   const art=elem("article","registro");
   const seleccion=elem("label","seleccion-solicitud"),casilla=elem("input");casilla.type="checkbox";casilla.dataset.propuestaId=x.id;casilla.disabled=borrando;casilla.addEventListener("change",actualizarSeleccion);seleccion.append(casilla,document.createTextNode(" Seleccionar "+x.folio));art.append(seleccion);
   const candado=elem("button","secundario");candado.type="button";candado.dataset.candado="1";
   let protegida=x.ficha?.proteccion_borrado===1;
   function mostrarCandado(){candado.textContent=protegida?"🔒 Protegida":"🔓 Sin protección";candado.setAttribute("aria-pressed",String(protegida));candado.title=protegida?"Desbloquear solicitud":"Proteger solicitud";casilla.dataset.protegida=protegida?"1":"0";if(protegida)casilla.checked=false;casilla.disabled=protegida||borrando;}
   mostrarCandado();candado.addEventListener("click",async()=>{if(borrando)return;candado.disabled=true;try{const d=await req("/api/admin/propuestas/"+encodeURIComponent(x.id)+"/proteccion",{method:"PATCH",body:JSON.stringify({protegida:!protegida})});protegida=d.protegida;mostrarCandado();actualizarSeleccion();}catch(e){estadoPropuestas.textContent=e.message;}finally{candado.disabled=borrando;}});
   art.append(candado);
   art.append(elem("h2",null,`${x.nombre} · ${x.folio}`),elem("p","metadatos",`${new Date(x.fecha).toLocaleString("es-MX")} · ${estadosPropuestas[x.estado]||x.estado}`));
   const datos=elem("dl");
   for(const [t,v] of [["Proyecto",x.proyecto||"Sin indicar"],["WhatsApp",x.telefono],["Comentario",x.comentario||"Sin comentarios"],...(x.ficha?.origen==="registro_manual"?[["Origen",canalesManual[x.ficha.canal_contacto]||"Manual"],["Aviso de privacidad",x.ficha.privacidad_registrada?"Aceptación registrada":"Sin aceptación registrada"]]:[])]){datos.append(elem("dt",null,t),elem("dd",null,v));}
   art.append(datos);
   const esWeb=x.ficha?.tipo_documento==="solicitud_web";
   const esFisica=x.ficha?.tipo_documento==="solicitud_servicio";
   const box=elem("section","resultado-diagnostico");
   if(esFisica){
     box.append(elem("p","resultado-etiqueta","COTIZACIÓN DE IMPRESIÓN 3D · SOLICITUD DIRECTA"),elem("h3",null,x.ficha.titulo_servicio||nombresServicio[x.ficha.servicio]||"Servicio"));
     const dl=elem("dl");
     for(const [k,v] of Object.entries(x.ficha.campos||{})) if(v)dl.append(elem("dt",null,k.replace(/_/g," ")),elem("dd",null,v));
     for(const [k,v] of [["Presupuesto",etiquetasPresupuesto[x.ficha.presupuesto]||"Sin indicar"],["Fecha deseada",x.ficha.fecha_deseada||"Sin indicar"],["Tipo de solicitud",etiquetasContexto[x.ficha.contexto]||"Sin indicar"],...(x.ficha.contexto==="academico"?[["Trabajo académico",tiposAcademicos[x.ficha.tipo_trabajo_academico]||"Sin indicar"],["Institución",x.ficha.institucion_academica||"Sin indicar"],["Descuento académico","5% sugerido, sujeto a revisión y comprobación; no aplicado automáticamente"]]:[])])dl.append(elem("dt",null,k),elem("dd",null,v));
     box.append(dl);
   } else if(esWeb){
     box.append(elem("p","resultado-etiqueta","COTIZACIÓN WEB · SOLICITUD DIRECTA"),elem("h3",null,x.ficha.paquete||x.ficha.tipo_pagina||"Proyecto a medida"));
     const detWeb=elem("dl");
     for(const [t,v] of [["Paquete de interés",x.ficha.paquete||"Proyecto a medida"],...(x.ficha.paquete_base&&x.ficha.paquete_base!==x.ficha.paquete?[["Paquete inicial",x.ficha.paquete_base]]:[]),...(x.ficha.tipo_pagina?[["Tipo de página (solicitud anterior)",x.ficha.tipo_pagina]]:[]),["Giro",x.ficha.giro],["Preferencia de inversión / presupuesto",etiquetasPresupuesto[x.ficha.presupuesto]||"Sin indicar"],["Funciones solicitadas",(x.ficha.funciones||[]).join(" · ")||"Ninguna"],["Complementos",(x.ficha.complementos||[]).join(" · ")||"Ninguno"]]) detWeb.append(elem("dt",null,t),elem("dd",null,v));
     box.append(detWeb);
   } else {
     const rec=x.ficha?.recomendacion||{};
     box.append(elem("p","resultado-etiqueta","RECOMENDACIÓN DEL CUESTIONARIO"),elem("h3",null,rec.titulo||"Sin recomendación"));
     if(rec.complemento_sugerido)box.append(elem("p",null,rec.complemento_sugerido));
     const det=elem("details");det.append(elem("summary",null,"Ver respuestas"));const dl=elem("dl");
     for(const [c,t] of Object.entries(nombres)){dl.append(elem("dt",null,t),elem("dd",null,etiquetasPresupuesto[x.ficha?.respuestas?.[c]]||etiquetas[x.ficha?.respuestas?.[c]]||x.ficha?.respuestas?.[c]||"Sin respuesta"));}det.append(dl);box.append(det);
   }
   if(Array.isArray(x.ficha?.imagenes)&&x.ficha.imagenes.length){
     const imagenesPanel=elem('section','adjuntos-panel'),heading=elem('h4',null,'Imágenes de referencia');imagenesPanel.append(heading);
     x.ficha.imagenes.forEach((foto,i)=>{
       const enlace=elem('a','boton-enlace',`Ver imagen ${i+1}: ${foto.nombre||'Referencia'}`);
       enlace.href=`/api/admin/propuestas/${encodeURIComponent(x.id)}/imagen/${i}`;
       enlace.target='_blank';enlace.rel='noopener noreferrer';imagenesPanel.append(enlace);
     });box.append(imagenesPanel);
   }
   art.append(box);
   agregarEconomica(art,x);
   const actions=elem("div","acciones");
   const wa=elem("a","boton-enlace","Contactar por WhatsApp");wa.href=`https://wa.me/52${x.telefono}?text=${encodeURIComponent(`Hola ${x.nombre}, te contactamos de Lapazimpresion3d sobre tu solicitud ${x.folio}.`)}`;wa.target="_blank";wa.rel="noopener noreferrer";actions.append(wa);
   const select=elem("select");select.setAttribute("aria-label",`Estado de ${x.folio}`);
   for(const [valor,titulo] of Object.entries(estadosPropuestas)){const op=document.createElement("option");op.value=valor;op.textContent=titulo;select.append(op);}select.value=x.estado;
   select.addEventListener("change",async()=>{select.disabled=true;try{await req(`/api/admin/propuestas/${encodeURIComponent(x.id)}`,{method:"PATCH",body:JSON.stringify({estado:select.value})});await cargarPropuestas();}catch(e){estadoPropuestas.textContent=e.message;select.value=x.estado;}finally{select.disabled=false;}});actions.append(select);
   if(["cotizado","cerrado"].includes(x.estado)){
     const crearProyecto=elem("button","secundario","Crear proyecto (cotización aceptada)");
     crearProyecto.type="button";
     crearProyecto.addEventListener("click",async()=>{
       if(!confirm(`¿Confirmas que el cliente aceptó la cotización ${x.folio} y deseas crear su proyecto privado? Aún no se generará enlace para el cliente.`))return;
       crearProyecto.disabled=true;
       try{
         const d=await req(`/api/admin/propuestas/${encodeURIComponent(x.id)}/proyecto`,{method:"POST",body:JSON.stringify({aceptado:true})});
         estadoPropuestas.textContent=d.creado?`Proyecto creado para ${x.folio}.`:`Ya existía un proyecto para ${x.folio}.`;
         await cargarProyectos();
       }catch(e){estadoPropuestas.textContent=e.message+" (comprueba que la migración 0004 esté aplicada)";}
       finally{crearProyecto.disabled=false;}
     });
     actions.append(crearProyecto);
   }
   const jsonBoton=elem("button","secundario","Descargar JSON");jsonBoton.addEventListener("click",()=>descargar({...x.ficha,contacto:{nombre:x.nombre,proyecto:x.proyecto,telefono:x.telefono,comentario:x.comentario},folio:x.folio,estado_solicitud:x.estado}));actions.append(jsonBoton);
   const cotizadorBoton=elem("button","secundario","Exportar al cotizador");cotizadorBoton.type="button";cotizadorBoton.addEventListener("click",async()=>{cotizadorBoton.disabled=true;try{const d=await req("/api/admin/propuestas/"+encodeURIComponent(x.id)+"/cotizador");if(panel.hidden||!cotizadorBoton.isConnected)return;const blob=new Blob([JSON.stringify(d,null,2)+"\n"],{type:"application/json"}),u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download="solicitud-"+x.id+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);}catch(e){if(!panel.hidden)estadoPropuestas.textContent=e.message;}finally{cotizadorBoton.disabled=false;}});actions.append(cotizadorBoton);
   const borrar=elem("button","secundario","Eliminar");borrar.addEventListener("click",async()=>{if(borrando)return;if(protegida){estadoPropuestas.textContent="Desbloquea el candado antes de eliminar.";return;}if(!confirm(`¿Eliminar definitivamente ${x.folio}, incluidos sus proyectos, cotizaciones, pagos y archivos asociados?`))return;if(prompt("Para confirmar, escribe ELIMINAR")!=="ELIMINAR")return;try{const d=await req(`/api/admin/propuestas/${encodeURIComponent(x.id)}`,{method:"DELETE"});await cargarPropuestas(); (estadoBorrado||estadoPropuestas).textContent=d.imagenes_pendientes?"Solicitud eliminada; imágenes pendientes de limpieza: "+d.imagenes_pendientes+".":"Solicitud eliminada.";await globalThis.LP_ADMIN_ALERTAS?.cargar();}catch(e){estadoPropuestas.textContent=e.message;}});actions.append(borrar);
   art.append(actions);const servicio=x.ficha?.origen==="registro_manual"?(x.ficha.titulo_servicio+" · "+(canalesManual[x.ficha.canal_contacto]||"Manual")):esFisica?(x.ficha.titulo_servicio||nombresServicio[x.ficha.servicio]||"Impresión 3D"):esWeb?(x.ficha.paquete||x.ficha.tipo_pagina||"Proyecto web a medida"):(x.ficha?.recomendacion?.titulo||"Cuestionario de orientación");plegarRegistro(art,x.id,x.nombre+" · "+x.folio,servicio+" · "+new Date(x.fecha).toLocaleDateString("es-MX"),estadosPropuestas[x.estado]||x.estado,abiertos.has(x.id)||buscarPropuestas.value.trim().toUpperCase()===x.folio.toUpperCase(),[seleccion,candado]);listaPropuestas.append(art);
  }
  actualizarSeleccion();
 }catch(e){estadoPropuestas.textContent=e.message;}
}
document.querySelector("#exportar-propuestas").addEventListener("click",exportarPropuestasCSV);
document.querySelector("#actualizar-propuestas").addEventListener("click",cargarPropuestas);
filtroPropuestas.addEventListener("change",cargarPropuestas);
buscarPropuestas.addEventListener("input",()=>{clearTimeout(solicitudBusquedaTimer);solicitudBusquedaTimer=setTimeout(cargarPropuestas,350)});
})();
