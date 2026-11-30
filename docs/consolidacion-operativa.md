# Consolidación operativa — 29/11/2026
SEO y Analytics quedan pospuestos hasta estabilizar operación comercial. No modificar demos ni activar RPC, cron, pagos o tarifas sin revisión.

## Evidencia
- D1 remoto: el usuario aportó lista de tablas y d1_migrations 0001–0031. Pendientes 0032–0034; no consta aplicación. Export SQL del 29/11, 49,877 bytes, en carpeta privada del usuario; usuario confirmó comprobación SQLite local, sin pegar salida exacta. R2 no verificado en esta sesión.
- Auditoría #6 https://github.com/lapazimpresion3d/lapazimpresion3d-web/actions/runs/46343296414 sobre 357c493a6cabafd3821bfa0207b6aba1fc594c9d: 34 migraciones, 264 consultas literales, 57 dinámicas seleccionadas, 47 archivos de pruebas JS; cero errores. No certifica Worker remoto.
- No se han aplicado nuevas migraciones ni enviado solicitudes de producción en esta fase.

## Diagnóstico HTTP no transaccional
Desde raíz, Node >=22: node scripts/verificar-operativa.cjs
23 rutas: 12 páginas, 9 APIs privadas sin sesión (401 esperado), configuración pública de Turnstile y proyección pública de tarifas. Solo GET secuencial, sin cookies, credenciales, cuerpos, seguimiento de redirecciones ni impresión de respuestas. Comprueba status, tipo y cabeceras seleccionadas. AVISO en publicación nula (puede representar falta de publicación o indisponibilidad). No valida importes, token Turnstile, aislamiento con sesiones, formulario real ni navegador. Una redirección o challenge puede requerir diagnóstico manual; no intentar sortear WAF. Las pruebas simuladas se incorporan a auditoría JS; el comando HTTP no se ejecuta automáticamente en CI. No se ha comprobado HTTP remoto en esta sesión.

## Orden de pruebas restantes
1. Con copia auditada, listar pendientes 0032–0034, aplicar solo por titular autorizado y verificar registro y cuatro tablas nuevas más trigger archivar_propuesta_economica.
2. Diagnóstico HTTP, verificar despliegue y configuración sin exponer secretos. Revisar tarifas en panel; borrador separado, no publicar valores por defecto ni cambiar contratos. Verificar mínimos, base fija, añadidos, retirados y complementos sin enviar formulario real.
3. En entorno aislado con D1/R2 independientes y sin notificaciones reales: solicitud sintética, cálculo servidor, folio, duplicados, protección Turnstile, autorización, edición/aceptación propuesta, registro de pagos ficticios, mensualidades, material y archivos, entrega, revocación, historial y CRM. Repetir en móvil y escritorio.
4. Verificar R2 y restauración aislada, CSP Report-Only, permisos entre clientes. Soporte, monitoreo y respaldos necesitan pruebas de ejecución reales; RPC, cron, importación de escritorio y agenda CRM.3 continúan pendientes. No crear recursos remotos ni conectar negocios reales desde demos.
5. Antes del lanzamiento: resolver fallos operativos, distinguir código/deploy/pruebas/servicio disponible. Retomar SEO después.
