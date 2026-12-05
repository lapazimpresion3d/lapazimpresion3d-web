"""SQL de agenda ejecutado contra SQLite en memoria, sin red."""
import sqlite3,re,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
db=sqlite3.connect(":memory:")
db.execute("PRAGMA foreign_keys=ON")
for p in sorted((ROOT/"migrations").glob("*.sql")):
    db.executescript(p.read_text(encoding="utf-8-sig"))
db.execute("INSERT INTO crm_clientes(id,nombre,fecha_creacion,fecha_actualizacion) VALUES ('a','Cliente A','x','x'),('b','Cliente B','x','x')")
src=(ROOT/"src/crm-agenda.mjs").read_text()
stmts=[json.loads(m) for m in re.findall(r'\.prepare\(("(?:(?:[^"\\])|\\.)*")\)',src)]
insert=next(x for x in stmts if x.startswith("INSERT INTO crm_agenda"))
update=next(x for x in stmts if x.startswith("UPDATE crm_agenda"))
listing=next(x for x in stmts if x.startswith("SELECT a.id"))
assert db.execute(insert,("i","a","llamada","Contacto","","2026-11-29","09:00","x")).rowcount==1
assert db.execute(insert,("i","a","llamada","Contacto","","2026-11-29","09:00","x")).rowcount==0
assert len(db.execute(listing,("","vencida","2026-11-29","10:00","2026-12-06",0)).fetchall())==1
assert not db.execute(listing,("b","todos","2026-11-29","10:00","2026-12-06",0)).fetchall()
assert db.execute(update,("i","b","llamada","Cambio","","2026-11-30","","pendiente","y",1)).rowcount==0
assert db.execute(update,("i","a","llamada","Cambio","","2026-11-30","","pendiente","y",1)).rowcount==1
assert db.execute(update,("i","a","llamada","Cambio","","2026-11-30","","completada","z",1)).rowcount==0
assert db.execute(update,("i","a","llamada","Cambio","","2026-11-30","","completada","z",2)).rowcount==1
assert db.execute(update,("i","a","llamada","Cambio","","2026-11-30","","pendiente","z",3)).rowcount==0
db.execute("UPDATE crm_clientes SET estado='archivado' WHERE id='a'")
assert db.execute(insert,("j","a","visita","Visita","","2026-11-30","","x")).rowcount==0
assert db.execute("SELECT estado,version,cerrada_en FROM crm_agenda").fetchall()==[("completada",3,"z")]
assert not db.execute("PRAGMA foreign_key_check").fetchall()
assert db.execute("PRAGMA integrity_check").fetchone()==("ok",)
print("OK: agenda, filtros, aislamiento de ficha, versiones, cierre y archivo.")
