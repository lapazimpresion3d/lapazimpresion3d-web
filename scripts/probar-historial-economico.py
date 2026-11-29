"""Regresión SQLite aislada de historial comercial."""
import sqlite3
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
db=sqlite3.connect(":memory:")
db.execute("PRAGMA foreign_keys=ON")
for p in ("0003_propuestas.sql","0005_control_economico.sql","0030_descuentos_propuestas.sql","0032_historial_propuestas_economicas.sql"):
    db.executescript((ROOT/"migrations"/p).read_text())
db.execute("INSERT INTO quiz_propuestas(id,folio,fecha,nombre,telefono,servicio_id,ficha_json) VALUES ('x','TEST','2026-11-29','Prueba','0000000000','WEB','{}')")
db.execute("INSERT INTO propuestas_economicas(propuesta_id,paquete,alcance,implementacion,fabricacion,extras,mensualidad,total_inicial,total_mensual,fecha_actualizacion) VALUES ('x','presencia-digital','Original',75000,0,0,14900,87000,17284,'2026-11-29T10:00:00Z')")
assert db.execute("SELECT COUNT(*) FROM propuestas_economicas_historial").fetchone()==(0,)
assert db.execute("UPDATE propuestas_economicas SET alcance='Revisada',implementacion=67500,total_inicial=78300,descuento_json=?,fecha_actualizacion='2026-11-29T11:00:00Z',version=version+1 WHERE propuesta_id='x' AND version=1 AND fecha_aceptacion IS NULL",('{"version":1,"bruto":{"implementacion":75000,"fabricacion":0,"extras":0,"mensualidad":14900},"inicial":1000,"mensual":0,"motivo":"Prueba"}',)).rowcount==1
assert db.execute("UPDATE propuestas_economicas SET version=version+1 WHERE propuesta_id='x' AND version=1").rowcount==0
assert db.execute("SELECT version,alcance,total_inicial,descuento_json,motivo FROM propuestas_economicas_historial").fetchall()==[(1,"Original",87000,"{}","edicion")]
assert db.execute("UPDATE propuestas_economicas SET fecha_aceptacion='2026-11-29',fecha_actualizacion='2026-11-29T12:00:00Z',version=version+1 WHERE propuesta_id='x' AND version=2 AND fecha_aceptacion IS NULL").rowcount==1
assert db.execute("SELECT version,total_inicial,motivo FROM propuestas_economicas_historial ORDER BY version").fetchall()==[(1,87000,"edicion"),(2,78300,"aceptacion")]
assert db.execute("SELECT descuento_json FROM propuestas_economicas_historial WHERE version=2").fetchone()[0].find("Prueba")>=0
assert db.execute("UPDATE propuestas_economicas SET version=version+1 WHERE propuesta_id='x' AND fecha_aceptacion IS NULL").rowcount==0
assert db.execute("SELECT version,total_inicial FROM propuestas_economicas WHERE propuesta_id='x'").fetchone()==(3,78300)
assert db.execute("PRAGMA foreign_key_check").fetchall()==[]
assert db.execute("PRAGMA integrity_check").fetchone()==("ok",)
db.execute("DELETE FROM propuestas_economicas WHERE propuesta_id='x'")
assert db.execute("SELECT COUNT(*) FROM propuestas_economicas_historial").fetchone()==(0,)
print("OK: archivo de ediciones y aceptación, descuentos, control de versión, integridad y eliminación asociada.")
