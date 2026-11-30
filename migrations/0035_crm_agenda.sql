-- Agenda comercial privada. No modifica solicitudes, interacciones ni pagos.
CREATE TABLE IF NOT EXISTS crm_agenda (
 id TEXT PRIMARY KEY,
 cliente_id TEXT NOT NULL REFERENCES crm_clientes(id) ON DELETE RESTRICT,
 tipo TEXT NOT NULL CHECK(tipo IN ('llamada','visita','seguimiento','cotizacion','otro')),
 asunto TEXT NOT NULL CHECK(length(trim(asunto)) BETWEEN 3 AND 160),
 notas TEXT NOT NULL DEFAULT '' CHECK(length(notas)<=2000),
 fecha TEXT NOT NULL CHECK(length(fecha)=10),
 hora TEXT NOT NULL DEFAULT '' CHECK(length(hora) IN (0,5)),
 estado TEXT NOT NULL DEFAULT 'pendiente' CHECK(estado IN ('pendiente','completada','cancelada')),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1),
 creada_en TEXT NOT NULL,
 actualizada_en TEXT NOT NULL,
 cerrada_en TEXT,
 CHECK((estado='pendiente' AND cerrada_en IS NULL) OR (estado<>'pendiente' AND cerrada_en IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS idx_crm_agenda_estado ON crm_agenda(estado,fecha,hora,id);
CREATE INDEX IF NOT EXISTS idx_crm_agenda_cliente ON crm_agenda(cliente_id,estado,fecha,hora,id);
