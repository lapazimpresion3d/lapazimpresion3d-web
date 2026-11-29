"""Regresión aislada de tarifas: no accede a producción."""
import json
import sqlite3
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
db=sqlite3.connect(":memory:")
db.executescript((ROOT/"migrations"/"0031_tarifas_modulares.sql").read_text())
leer=lambda:db.execute("SELECT version,borrador_json,publicada_version,publicada_json FROM tarifas_modulares WHERE id=1").fetchone()
v,b,publicada,p=leer()
assert v==publicada==0 and json.loads(b)==json.loads(p)
sql="UPDATE tarifas_modulares SET version=?1,borrador_json=?2,publicada_version=?3,publicada_json=?4,fecha_actualizacion=?5 WHERE id=1 AND version=?6"
assert sql in (ROOT/"src/index.js").read_text()
config=json.dumps({"minimos":{"inicial":75000,"mensual":14900},"modulos":{"historico-16":{"agregar_inicial":20000,"agregar_mensual":3000,"retirar_inicial":10000,"retirar_mensual":1500}}})
assert db.execute(sql,(1,config,0,p,"prueba",0)).rowcount==1
assert leer()==(1,config,0,p)
assert db.execute(sql,(2,config,2,config,"prueba",1)).rowcount==1
assert db.execute(sql,(2,config,2,config,"prueba",1)).rowcount==0
assert leer()==(2,config,2,config)
borrador=json.dumps({"minimos":{"inicial":80000,"mensual":14900},"modulos":{}})
assert db.execute(sql,(3,borrador,2,config,"prueba",2)).rowcount==1
assert leer()==(3,borrador,2,config)
assert db.execute(sql,(4,borrador,0,p,"prueba",3)).rowcount==1
assert leer()==(4,borrador,0,p)
db.executescript((ROOT/"migrations"/"0031_tarifas_modulares.sql").read_text())
assert leer()==(4,borrador,0,p)
assert db.execute("PRAGMA integrity_check").fetchone()==("ok",)
print("OK: migración 0031, borrador separado, publicación, concurrencia, retiro e idempotencia.")
