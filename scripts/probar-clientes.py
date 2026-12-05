"""Pruebas CRM con datos ficticios y SQLite local."""
import sqlite3
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
db=sqlite3.connect(":memory:")
db.execute("PRAGMA foreign_keys=ON")
for n in ("0003_propuestas.sql","0004_proyectos_materiales.sql","0005_control_economico.sql","0006_mensualidades.sql","0007_entrega_proyectos.sql","0033_directorio_clientes.sql"):
    db.executescript((ROOT/"migrations"/n).read_text())
for id in ("a","b"):
    db.execute("INSERT INTO quiz_propuestas(id,folio,fecha,nombre,telefono,servicio_id,ficha_json) VALUES (?,?,?,?,?,?,?)",(id,id,"2026-11-29","Prueba","6120000000","WEB","{}"))
    db.execute("INSERT INTO crm_clientes(id,nombre,telefono,fecha_creacion,fecha_actualizacion) VALUES (?,?,?,?,?)",(id,id+" prueba","6120000000","2026-11-29","2026-11-29"))
assert db.execute("SELECT COUNT(*) FROM crm_cliente_solicitudes").fetchone()==(0,)
db.execute("INSERT INTO crm_cliente_solicitudes VALUES ('a','a','2026-11-29')")
try:
    db.execute("INSERT INTO crm_cliente_solicitudes VALUES ('a','b','2026-11-29')")
    raise AssertionError("Doble vínculo permitido")
except sqlite3.IntegrityError:
    pass
db.execute("INSERT INTO propuestas_economicas(propuesta_id,paquete,alcance,implementacion,fabricacion,extras,mensualidad,total_inicial,total_mensual,fecha_actualizacion,fecha_aceptacion) VALUES ('a','presencia-digital','Prueba',75000,0,0,14900,87000,17284,'2026-11-29','2026-11-29')")
db.execute("INSERT INTO pagos_propuesta(id,propuesta_id,importe,fecha,metodo,referencia,fecha_registro) VALUES ('p','a',10000,'2026-11-29','efectivo','','2026-11-29')")
# Execute the actual summary query from source.
import re
source=(ROOT/"src/index.js").read_text()
sql=re.search(r'const totales=await db.prepare\("(SELECT COUNT\(\*\) AS solicitudes,[^"]+)"\)',source).group(1)
assert db.execute(sql,("a",)).fetchone()==(1,1,87000,10000,0,0,1)
assert db.execute(sql,("b",)).fetchone()==(0,0,0,0,0,0,0)
desvincular=re.search(r'\.prepare\("(DELETE FROM crm_cliente_solicitudes WHERE cliente_id=\?1 AND propuesta_id=\?2[^"]+)"\)',source).group(1)
db.execute("UPDATE crm_clientes SET estado='archivado' WHERE id='a'")
assert db.execute(desvincular,("a","a")).rowcount==0
assert db.execute("SELECT COUNT(*) FROM crm_cliente_solicitudes").fetchone()==(1,)
db.execute("UPDATE crm_clientes SET estado='activo' WHERE id='a'")
assert db.execute(desvincular,("a","a")).rowcount==1
assert db.execute("SELECT total_inicial FROM propuestas_economicas WHERE propuesta_id='a'").fetchone()==(87000,)
assert db.execute("SELECT importe FROM pagos_propuesta WHERE propuesta_id='a'").fetchone()==(10000,)
db.execute("INSERT INTO crm_cliente_solicitudes VALUES ('b','a','2026-11-29')")
db.execute("DELETE FROM quiz_propuestas WHERE id='b'")
assert db.execute("SELECT COUNT(*) FROM crm_cliente_solicitudes").fetchone()==(0,)
assert db.execute("SELECT COUNT(*) FROM crm_clientes").fetchone()==(2,)
assert db.execute("PRAGMA foreign_key_check").fetchall()==[]
print("OK: identidad explícita, vínculo exclusivo, totales, desvinculación y eliminación sin alterar otros registros.")
