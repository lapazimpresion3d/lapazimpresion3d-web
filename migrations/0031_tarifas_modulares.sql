-- Catálogo de ajustes de precio: no modifica las propuestas ni las mensualidades.
CREATE TABLE IF NOT EXISTS tarifas_modulares (
 id INTEGER PRIMARY KEY CHECK(id=1),
 version INTEGER NOT NULL DEFAULT 0 CHECK(version>=0),
 borrador_json TEXT NOT NULL,
 publicada_version INTEGER NOT NULL DEFAULT 0 CHECK(publicada_version>=0 AND publicada_version<=version),
 publicada_json TEXT NOT NULL,
 fecha_actualizacion TEXT
);
INSERT OR IGNORE INTO tarifas_modulares(id,borrador_json,publicada_json) VALUES (1,'{"minimos":{"inicial":null,"mensual":null},"modulos":{}}','{"minimos":{"inicial":null,"mensual":null},"modulos":{}}');
