# Auditoría SEO — 29 noviembre 2026
El bloqueo de sitemap se resolvió en el panel de Cloudflare según el usuario: Search Allow, Training Disallow, Agents Allow. Search Console informó estado Correcto. No se modificaron reglas de seguridad ni DNS desde el repositorio.
## Hallazgos y cambios
- El Worker usa HTML handling predeterminado auto-trailing-slash: los archivos raíz .html se sirven canónicamente sin extensión, con redirección desde .html. Se alinearon canonical, Open Graph, JSON-LD y sitemap con esta ruta. No se renombraron archivos ni se cambiaron rutas de formularios o demos; enlaces antiguos siguen dependiendo del comportamiento de Cloudflare.
- 11 URLs en el sitemap: nueve existentes, más cotizacion-web y cotizar-impresion. Aviso de privacidad permanece accesible y fuera del sitemap comercial. Admin, cliente y API no se añadieron.
- Metadatos de descripción, Open Graph, Twitter y JSON-LD WebSite/WebPage unificados; identidad del negocio y servicios conservadas, sin inventar reseñas, precios, domicilio físico u horarios. Imagen social web usa portada de demo.
- Nuevos enlaces estáticos desde pie de inicio a servicios y cotizadores.
## Verificación posterior a despliegue
Confirmar HTTP 200 sin redirección de cada URL del sitemap, redirecciones desde .html, variantes HTTP/WWW (preferir 301 permanente a HTTPS sin WWW mediante Cloudflare, no cambiar sin confirmar DNS y rutas). Revisar robots.txt efectivo con Bot Preference Sync, sitemap y Search Console; no se confirma indexación por un cambio de código. Inspeccionar canónicas elegidas por Google. Validar JSON-LD con Schema Markup Validator y revisar rendimiento en PageSpeed Insights. No se ejecutó auditoría de rendimiento ni rastreo de producción. No se modificaron contratos, cotizador, API ni base de datos.
