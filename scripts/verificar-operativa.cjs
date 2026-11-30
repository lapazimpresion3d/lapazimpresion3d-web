// Comprobación HTTP sin credenciales ni escrituras. Ejecutar con Node >= 22.
const ORIGEN = 'https://lapazimpresion3d.com';
const paginas = ['/', '/llaveros-personalizados', '/soportes-qr', '/paginas-web', '/impresion-resina', '/impresion-3d-a-medida', '/guia-nfc', '/paquetes-web', '/ejemplos', '/cotizacion-web', '/cotizar-impresion', '/aviso-privacidad'];
const privadas = ['/api/admin/sesion', '/api/admin/propuestas', '/api/admin/proyectos', '/api/admin/clientes', '/api/admin/tarifas-modulares', '/api/admin/mensualidades', '/api/cliente/materiales', '/api/cliente/seguimiento', '/api/cliente/entrega'];
const casos = [...paginas.map(ruta => ({ruta,tipo:'html'})), ...privadas.map(ruta => ({ruta,tipo:'privada'})), {ruta:'/api/admin/login/config',tipo:'login'}, {ruta:'/api/web/tarifas-modulares',tipo:'tarifas'}];
function objeto(x){return !!x && typeof x==='object' && !Array.isArray(x);}
function exigir(ok, mensaje){if(!ok)throw new Error(mensaje);}
async function comprobar(caso, solicitar=fetch){
  const url=ORIGEN+caso.ruta;
  const r=await solicitar(url,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000)});
  exigir(r.status===(caso.tipo==='privada'?401:200),'HTTP '+r.status);
  const h=k=>r.headers.get(k)||'';
  if(caso.tipo==='html'){
    exigir(/text\/html/i.test(h('content-type')),'No es HTML');
    exigir(h('x-content-type-options').toLowerCase()==='nosniff','Falta nosniff');
    const body=await r.text();
    exigir(/<html\b/i.test(body)&&/<\/html>/i.test(body),'HTML incompleto');
    return 'HTML disponible';
  }
  exigir(/application\/json/i.test(h('content-type')),'No es JSON');
  exigir(/\bno-store\b/i.test(h('cache-control')),'Falta no-store');
  exigir(/\bnoindex\b/i.test(h('x-robots-tag')),'Falta noindex');
  exigir(h('x-content-type-options').toLowerCase()==='nosniff','Falta nosniff');
  const data=await r.json();
  exigir(objeto(data),'JSON inesperado');
  if(caso.tipo==='privada'){
    exigir(Object.keys(data).length===1 && typeof data.error==='string','Respuesta privada inesperada');
    return 'Acceso sin sesión rechazado';
  }
  if(caso.tipo==='login'){
    exigir(Object.keys(data).length===1 && data.turnstile===true,'Turnstile de login no confirmado');
    return 'Turnstile activo en configuración';
  }
  exigir(Object.keys(data).length===1 && Object.hasOwn(data,'publicacion'),'Proyección de tarifas inesperada');
  if(data.publicacion===null)return 'SIN PUBLICACIÓN: revisar en panel; también puede indicar indisponibilidad';
  const p=data.publicacion;
  exigir(objeto(p)&&Object.keys(p).length===2&&Number.isSafeInteger(p.version)&&p.version>0&&objeto(p.config),'Publicación inválida');
  return 'Publicación de tarifas presente; importes no auditados';
}
async function ejecutar(solicitar=fetch, informar=console.log){
  let errores=0,avisos=0;
  for(const caso of casos){
    try{const resultado=await comprobar(caso,solicitar);const aviso=resultado.startsWith('SIN PUBLICACIÓN');if(aviso)avisos++;informar((aviso?'AVISO':'OK')+' '+caso.ruta+' — '+resultado);}
    catch(e){errores++;informar('FALLO '+caso.ruta+' — '+(e instanceof Error&&/^HTTP \d+$|^Falta |^No es |^HTML incompleto$|^JSON inesperado$|^Respuesta privada inesperada$|^Turnstile de login no confirmado$|^Proyección de tarifas inesperada$|^Publicación inválida$/.test(e.message)?e.message:'Error de red o respuesta no válida'));}
  }
  informar('Rutas: '+casos.length+'; fallos: '+errores+'; avisos: '+avisos+'. No certifica flujos autenticados, persistencia D1/R2 ni navegador.');
  return {total:casos.length,errores,avisos};
}
module.exports={ORIGEN,casos,comprobar,ejecutar};
if(require.main===module)ejecutar().then(r=>{process.exitCode=r.errores?1:0;}).catch(()=>{process.exitCode=1;});
