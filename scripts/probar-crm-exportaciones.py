"""Regresión SQL de exportación; sin datos reales ni conexión de red."""
import sqlite3,re,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
db=sqlite3.connect(":memory:")
db.row_factory=sqlite3.Row
db.execute("PRAGMA foreign_keys=ON")
for p in sorted((ROOT/"migrations").glob("*.sql")):
    db.executescript(p.read_text(encoding="utf-8-sig"))
db.execute("INSERT INTO crm_clientes(id,nombre,negocio,telefono,correo,notas,fecha_creacion,fecha_actualizacion) VALUES ('a','Cliente A','Negocio','0000000000','x@example.com','privado','x','x'),('b','Cliente B','','','','','x','x')")
db.execute("UPDATE crm_clientes SET estado='archivado' WHERE id='b'")
for id in ('1','2'):
    db.execute("INSERT INTO quiz_propuestas(id,folio,fecha,nombre,telefono,servicio_id,ficha_json) VALUES (?,?,?,?,?,?,?)",(id,'F-'+id,'2026-11-01','Prueba','0000000000','web','{}'))
    db.execute("INSERT INTO crm_cliente_solicitudes VALUES (?,'a','x')",(id,))
    db.execute("INSERT INTO propuestas_economicas(propuesta_id,paquete,alcance,implementacion,fabricacion,extras,mensualidad,total_inicial,total_mensual,fecha_actualizacion,fecha_aceptacion) VALUES (?,'web','Prueba',10000,0,0,1000,11600,1160,'x','2026-11-01')",(id,))
for id in ('p1','p2'):
    db.execute("INSERT INTO pagos_propuesta(id,propuesta_id,importe,fecha,metodo,fecha_registro) VALUES (?,'1',1000,'2026-11-01','efectivo','x')",(id,))
db.execute("INSERT INTO suscripciones_cliente(propuesta_id,inicio,mensualidad,total_mensual,fecha_actualizacion) VALUES ('1','2026-11-01',1000,1160,'x')")
for id,inicio,fin in [('m1','2026-11-01','2026-12-01'),('m2','2026-12-01','2027-01-01')]:
    db.execute("INSERT INTO pagos_mensualidad(id,propuesta_id,inicio,fin,dia_ancla,importe,fecha,metodo,fecha_registro) VALUES (?,'1',?,?,1,1160,?,'efectivo','x')",(id,inicio,fin,inicio))
src=(ROOT/"src/crm-exportaciones.mjs").read_text(encoding="utf-8")
sql=next(json.loads(m) for m in re.findall(r'\.prepare\(("(?:(?:[^"\\])|\\.)*")\)',src) if 'WITH inicial' in m)
r=[dict(x) for x in db.execute(sql,('todos',2001))]
assert len(r)==2
a,b=r
assert (a['solicitudes'],a['aceptadas'],a['aceptado_inicial'],a['cobrado_inicial'],a['cobrado_mensual'],a['mensual_activo'])==(2,2,23200,2000,2320,1160)
assert not {'telefono','correo','notas','referencia','id'} & a.keys()
assert b['solicitudes']==0 and b['aceptado_inicial']==0
assert len(db.execute(sql,('activo',2001)).fetchall())==1
assert len(db.execute(sql,('archivado',2001)).fetchall())==1
assert not db.execute("PRAGMA foreign_key_check").fetchall()
print("OK: exportación agregada, sin multiplicar pagos, filtros y proyección privada.")
