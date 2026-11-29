-- Historial desde la activación; no reconstruye revisiones perdidas.
CREATE TABLE IF NOT EXISTS propuestas_economicas_historial (
 propuesta_id TEXT NOT NULL REFERENCES propuestas_economicas(propuesta_id) ON DELETE CASCADE,
 version INTEGER NOT NULL CHECK(version>=1),
 paquete TEXT NOT NULL,
 alcance TEXT NOT NULL,
 implementacion INTEGER NOT NULL,
 fabricacion INTEGER NOT NULL,
 extras INTEGER NOT NULL,
 mensualidad INTEGER NOT NULL,
 iva_pct INTEGER NOT NULL,
 total_inicial INTEGER NOT NULL,
 total_mensual INTEGER NOT NULL,
 fecha_actualizacion TEXT NOT NULL,
 fecha_aceptacion TEXT,
 descuento_json TEXT NOT NULL,
 archivada_en TEXT NOT NULL,
 motivo TEXT NOT NULL CHECK(motivo IN ('edicion','aceptacion')),
 PRIMARY KEY(propuesta_id,version)
);
CREATE TRIGGER IF NOT EXISTS archivar_propuesta_economica
BEFORE UPDATE OF version ON propuestas_economicas
WHEN OLD.fecha_aceptacion IS NULL AND NEW.version>OLD.version
BEGIN
 INSERT INTO propuestas_economicas_historial(propuesta_id,version,paquete,alcance,implementacion,fabricacion,extras,mensualidad,iva_pct,total_inicial,total_mensual,fecha_actualizacion,fecha_aceptacion,descuento_json,archivada_en,motivo)
 VALUES(OLD.propuesta_id,OLD.version,OLD.paquete,OLD.alcance,OLD.implementacion,OLD.fabricacion,OLD.extras,OLD.mensualidad,OLD.iva_pct,OLD.total_inicial,OLD.total_mensual,OLD.fecha_actualizacion,OLD.fecha_aceptacion,OLD.descuento_json,NEW.fecha_actualizacion,CASE WHEN NEW.fecha_aceptacion IS NOT NULL THEN 'aceptacion' ELSE 'edicion' END);
END;
