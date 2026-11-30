"""Indicadores sobre datos sintéticos, SQL real extraído del módulo."""
import sqlite3,re,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
db=sqlite3.connect(":memory:")
db.row_factory=sqlite3.Row
db.execute("PRAGMA foreign_keys=ON")
for p in sorted((ROOT/"migrations").glob("*.sql")):
    db.executescript(p.read_text(encoding="utf-8-sig"))
db.execute("INSERT INTO crm_clientes(id,nombre,fecha_creacion,fecha_actualizacion) VALUES ('a','Cliente A','x','x'),('b','Cliente B','x','x')")
for id,fecha,estado,serv in [('1','2026-11-01T10:00:00Z','nueva','web'),('2','2026-11-02T10:00:00Z','cotizado','web'),('3','2026-11-03T10:00:00Z','cerrado','web'),('4','2026-11-04T10:00:00Z','cerrado','web'),('5','2026-10-01T10:00:00Z','contactado','qr')]:
    db.execute("INSERT INTO quiz_propuestas(id,folio,fecha,nombre,telefono,servicio_id,ficha_json,estado) VALUES (?,?,?,?,?,?,?,?)",(id,'F-'+id,fecha,'Prueba','0000000000',serv,'{}',estado))
for id,aceptada in [('2',None),('3','2026-11-10'),('4',None)]:
    db.execute("INSERT INTO propuestas_economicas(propuesta_id,paquete,alcance,implementacion,fabricacion,extras,mensualidad,total_inicial,total_mensual,fecha_actualizacion,fecha_aceptacion) VALUES (?,?,?,?,?,?,?,?,?,?,?)",(id,'web','Prueba',10000,0,0,1000,11600,1160,'2026-11-10',aceptada))
db.execute("INSERT INTO crm_cliente_solicitudes VALUES ('2','a','x')")
def contacto(id,cliente,propuesta,fecha,corrige=None):
    db.execute("INSERT INTO crm_interacciones(id,cliente_id,fecha,canal,direccion,resultado,asunto,detalle,propuesta_id,folio,corrige_id,motivo_correccion,fecha_registro) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",(id,cliente,fecha,'whatsapp','saliente','contactado','Prueba','Prueba',propuesta,'F-'+propuesta,corrige,'Motivo' if corrige else '',fecha))
contacto('i1','a','2','2026-11-20')
contacto('i2','a','2','2026-11-15','i1')
contacto('i3','b','2','2026-11-29')
src=(ROOT/"src/crm-indicadores.mjs").read_text()
stmts=[json.loads(m) for m in re.findall(r'\.prepare\(("(?:(?:[^"\\])|\\.)*")\)',src)]
summary=next(x for x in stmts if x.startswith("WITH base") and "GROUP BY etapa" in x)
listing=next(x for x in stmts if x.startswith("WITH base") and "LIMIT ?6" in x)
r={x['etapa']:dict(x) for x in db.execute(summary,('2026-11-01','web'))}
assert set(r)=={'nueva','cotizado','aceptada','cerrada_sin_aceptar'}
assert sum(x['solicitudes'] for x in r.values())==4
assert r['cotizado']['inicial']==11600 and r['aceptada']['inicial']==11600
assert r['cerrada_sin_aceptar']['inicial']==11600
assert r['nueva']['con_importe']==0 and r['nueva']['sin_cliente']==1
l=[dict(x) for x in db.execute(listing,('2026-11-01','web','abiertas','',0,51))]
assert [x['folio'] for x in l]==['F-1','F-2']
assert l[1]['ultimo_contacto_vinculado']=='2026-11-15'
assert len(db.execute(listing,('','qr','todos','',0,51)).fetchall())==1
assert len(db.execute(listing,('','','todos','F-3',0,51)).fetchall())==1
assert len(db.execute(listing,('','','todos','',50,51)).fetchall())==0
assert not db.execute("PRAGMA foreign_key_check").fetchall()
assert db.execute("PRAGMA integrity_check").fetchone()[0]=="ok"
print("OK: cohorte, etapas excluyentes, importes, solicitudes no vinculadas, correcciones y paginación.")
