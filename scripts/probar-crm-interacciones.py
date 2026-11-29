"""Prueba SQL de bitácora CRM con datos ficticios, sin D1 remoto."""
import sqlite3,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
db=sqlite3.connect(":memory:")
db.execute("PRAGMA foreign_keys=ON")
for n in ("0003_propuestas.sql","0033_directorio_clientes.sql","0034_crm_interacciones.sql"):
    db.executescript((ROOT/"migrations"/n).read_text())
for i in ("a","b"):
    db.execute("INSERT INTO crm_clientes(id,nombre,fecha_creacion,fecha_actualizacion) VALUES (?,?,?,?)",(i,"Prueba "+i,"2026-11-29","2026-11-29"))
    db.execute("INSERT INTO quiz_propuestas(id,folio,fecha,nombre,telefono,servicio_id,ficha_json) VALUES (?,?,?,?,?,?,?)",(i,i.upper(),"2026-11-29","Prueba","6120000000","WEB","{}"))
    db.execute("INSERT INTO crm_cliente_solicitudes VALUES (?,?,?)",(i,i,"2026-11-29"))
s=(ROOT/"src/index.js").read_text()
sql=re.search(r'db.prepare\("(INSERT INTO crm_interacciones[^"]+)"\)',s).group(1)
def add(i,cliente="a",folio="A",corrige=None,motivo=""):
    return db.execute(sql,(i,cliente,"2026-11-29","whatsapp","saliente","contactado","Asunto","Detalle",folio,corrige,motivo,"2026-11-29")).rowcount
assert add("i")==1
assert add("i")==0
assert add("otro",folio="B")==0
assert add("otro",cliente="b",folio="B",corrige="i",motivo="Corrección")==0
assert add("j",corrige="i",motivo="Corrección")==1
assert add("k",corrige="i",motivo="Corrección")==0
assert db.execute("SELECT COUNT(*) FROM crm_interacciones").fetchone()==(2,)
db.execute("DELETE FROM crm_cliente_solicitudes WHERE propuesta_id='a'")
assert add("k",corrige="j",motivo="Corrección")==1
assert db.execute("SELECT propuesta_id,folio FROM crm_interacciones WHERE id='k'").fetchone()==(None,"A")
assert add("nuevo")==0
db.execute("UPDATE crm_clientes SET estado='archivado' WHERE id='a'")
assert add("archivado",folio="")==0
db.execute("DELETE FROM quiz_propuestas WHERE id='a'")
assert db.execute("SELECT propuesta_id,folio FROM crm_interacciones WHERE id='i'").fetchone()==(None,"A")
assert db.execute("PRAGMA foreign_key_check").fetchall()==[]
assert db.execute("PRAGMA integrity_check").fetchone()==("ok",)
print("OK: vínculo de cliente, reintentos, correcciones, ficha archivada e historial tras desvinculación.")
