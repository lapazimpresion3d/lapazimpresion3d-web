# SEO.4 — Rendimiento móvil y Core Web Vitals
- Logotipo original 896,996 bytes (986 × 979); variante de 144 × 143, 61,987 bytes para cabecera de hasta 48 px. Original conservado para datos estructurados y usos de alta resolución. Reducción de 835,009 bytes por descarga en frío del recurso (93.1%).
- El Comal original 414,236 bytes. Variantes existentes: 480 px 31,888 bytes, 800 px 76,902, 1200 px 149,920, 1600 px 231,170. Uso de srcset en tarjetas, miniaturas y explorador; original conservado para redes sociales. La variante 480 ahorra 382,348 bytes si el navegador la selecciona.
- Miniatura café de 160 px: variantes de 192/320 px, 9,504/18,714 bytes, en lugar de 261,670. Las galerías mantienen variantes anteriores.
- Portadas principales ya tenían picture, srcset y fetchpriority high; se conservan. Las imágenes de demos ya tienen aspecto reservado por CSS. Scripts comerciales defer, Turnstile bajo demanda y Analytics con consentimiento: se conservan.
- Unificación de versión del CSS de soluciones digitales. Cache-Control público de un día solo para /images/*; no-store en admin/cliente conservado.
- Corrección de medición de rutas canónicas sin .html con compatibilidad histórica, sin alterar consentimiento ni recopilar parámetros personales.
## Medición real pendiente
No se pudo resolver el dominio desde el entorno local; no se ejecutó Lighthouse ni se midieron LCP/INP/CLS reales. Después de desplegar probar inicio, páginas web, ejemplos y cotizadores en PageSpeed Insights (móvil y escritorio). Objetivos p75 de campo: LCP <= 2.5 s, INP <= 200 ms, CLS <= 0.1. Si no hay datos de campo, usar Lighthouse como diagnóstico de laboratorio y repetir en condiciones comparables; TBT no equivale a INP real. Verificar selección de imágenes, diseño móvil, formularios, selector de demos y consentimiento en navegador.
Referencias: https://web.dev/articles/vitals, https://web.dev/articles/optimize-lcp/, https://developers.cloudflare.com/workers/static-assets/headers/
