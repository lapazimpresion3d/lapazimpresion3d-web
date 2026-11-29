-- Bitácora comercial: las correcciones son nuevos eventos, no sobrescrituras.
CREATE TABLE IF NOT EXISTS crm_interacciones (
 id TEXT PRIMARY KEY,
 cliente_id TEXT NOT NULL REFERENCES crm_clientes(id) ON DELETE RESTRICT,
 fecha TEXT NOT NULL CHECK(length(fecha)=10),
 canal TEXT NOT NULL CHECK(canal IN ('whatsapp','presencial','telefono','correo','instagram','facebook','otro')),
 direccion TEXT NOT NULL CHECK(direccion IN ('entrante','saliente','mutua','interna')),
 resultado TEXT NOT NULL CHECK(resultado IN ('sin_respuesta','contactado','interesado','cotizacion_enviada','negociacion','acuerdo','no_interesado','seguimiento','otro')),
 asunto TEXT NOT NULL CHECK(length(trim(asunto)) BETWEEN 3 AND 160),
 detalle TEXT NOT NULL CHECK(length(trim(detalle)) BETWEEN 3 AND 3000),
 propuesta_id TEXT REFERENCES quiz_propuestas(id) ON DELETE SET NULL,
 folio TEXT NOT NULL DEFAULT '',
 corrige_id TEXT REFERENCES crm_interacciones(id) ON DELETE RESTRICT,
 motivo_correccion TEXT NOT NULL DEFAULT '',
 fecha_registro TEXT NOT NULL,
 UNIQUE(corrige_id),
 CHECK((corrige_id IS NULL AND motivo_correccion='') OR (corrige_id IS NOT NULL AND length(trim(motivo_correccion)) BETWEEN 3 AND 500))
);
CREATE INDEX IF NOT EXISTS idx_crm_interacciones_cliente ON crm_interacciones(cliente_id,fecha DESC,fecha_registro DESC,id);
CREATE INDEX IF NOT EXISTS idx_crm_interacciones_propuesta ON crm_interacciones(propuesta_id);
