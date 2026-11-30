"""Adaptador independiente; no abre ni modifica la BD del cotizador existente."""
import json, sqlite3, uuid, hashlib
from pathlib import Path

def cargar(ruta):
    with Path(ruta).open("rb") as f:
        raw=f.read(262145)
    if len(raw)>262144:
        raise ValueError("Archivo demasiado grande")
    d=json.loads(raw.decode("utf-8-sig"))
    if not isinstance(d,dict) or d.get("formato")!="lapaz-solicitud-cotizador" or type(d.get("version")) is not int or d["version"]!=1:
        raise ValueError("Formato o versión no compatible")
    ident=d.get("solicitud_id")
    if not isinstance(ident,str) or str(uuid.UUID(ident))!=ident.lower():
        raise ValueError("Identificador inválido")
    for k in ("folio","fecha","estado","servicio_id"):
        if not isinstance(d.get(k),str) or len(d[k])>120:
            raise ValueError("Campo inválido: "+k)
    for k in ("contacto","requisitos"):
        if not isinstance(d.get(k),dict):
            raise ValueError("Campo inválido: "+k)
    c=d["contacto"]
    for k,n in (("nombre",100),("proyecto",120),("telefono",20)):
        if not isinstance(c.get(k),str) or len(c[k])>n:
            raise ValueError("Contacto inválido")
    refs=d.get("referencias")
    if not isinstance(refs,list) or len(refs)>3:
        raise ValueError("Referencias inválidas")
    indices=set()
    for r in refs:
        if not isinstance(r,dict) or type(r.get("indice")) is not int or not 0<=r["indice"]<=2 or r["indice"] in indices or r.get("tipo") not in ("image/png","image/jpeg","image/webp") or not isinstance(r.get("nombre"),str) or len(r["nombre"])>120:
            raise ValueError("Referencia inválida")
        indices.add(r["indice"])
    return d

def registrar(db,d):
    """Usar únicamente una conexión a una BD auxiliar propiedad de la integración."""
    payload=json.dumps(d,ensure_ascii=False,sort_keys=True,separators=(",",":"))
    huella=hashlib.sha256(payload.encode()).hexdigest()
    ident=str(uuid.UUID(d["solicitud_id"]))
    with db:
        db.execute("CREATE TABLE IF NOT EXISTS intercambio_solicitudes(id TEXT PRIMARY KEY, folio TEXT NOT NULL, huella TEXT NOT NULL, documento TEXT NOT NULL)")
        r=db.execute("INSERT INTO intercambio_solicitudes VALUES (?,?,?,?) ON CONFLICT(id) DO NOTHING",(ident,d["folio"],huella,payload))
        if r.rowcount==1:
            return "nueva"
        anterior=db.execute("SELECT huella FROM intercambio_solicitudes WHERE id=?",(ident,)).fetchone()
        return "repetida" if anterior[0]==huella else "conflicto"
