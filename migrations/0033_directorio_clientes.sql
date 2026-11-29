-- Directorio administrativo, sin inferir identidad a partir de teléfonos compartidos.
CREATE TABLE IF NOT EXISTS crm_clientes (
 id TEXT PRIMARY KEY,
 nombre TEXT NOT NULL CHECK(length(trim(nombre)) BETWEEN 2 AND 100),
 negocio TEXT NOT NULL DEFAULT '' CHECK(length(negocio)<=120),
 telefono TEXT NOT NULL DEFAULT '' CHECK(length(telefono)<=10),
 correo TEXT NOT NULL DEFAULT '' CHECK(length(correo)<=160),
 notas TEXT NOT NULL DEFAULT '' CHECK(length(notas)<=2000),
 estado TEXT NOT NULL DEFAULT 'activo' CHECK(estado IN ('activo','archivado')),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1),
 fecha_creacion TEXT NOT NULL,
 fecha_actualizacion TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_crm_clientes_nombre ON crm_clientes(nombre COLLATE NOCASE,id);
CREATE INDEX IF NOT EXISTS idx_crm_clientes_telefono ON crm_clientes(telefono);
CREATE TABLE IF NOT EXISTS crm_cliente_solicitudes (
 propuesta_id TEXT PRIMARY KEY REFERENCES quiz_propuestas(id) ON DELETE CASCADE,
 cliente_id TEXT NOT NULL REFERENCES crm_clientes(id) ON DELETE RESTRICT,
 fecha_vinculo TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_crm_cliente_solicitudes ON crm_cliente_solicitudes(cliente_id,propuesta_id);
