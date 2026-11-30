import unittest,tempfile,json,sqlite3
from pathlib import Path
from intercambio import cargar,registrar
class IntercambioTest(unittest.TestCase):
    def test_validacion_y_duplicados(self):
        d={"formato":"lapaz-solicitud-cotizador","version":1,"solicitud_id":"aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa","folio":"LLA-PRUEBA","fecha":"2026-11-29","estado":"nueva","servicio_id":"LLA","contacto":{"nombre":"Prueba","proyecto":"","telefono":"0000000000"},"requisitos":{},"referencias":[]}
        with tempfile.TemporaryDirectory() as t:
            p=Path(t)/"entrada.json"
            p.write_text(json.dumps(d),encoding="utf-8")
            db=sqlite3.connect(":memory:")
            self.assertEqual(registrar(db,cargar(p)),"nueva")
            self.assertEqual(registrar(db,cargar(p)),"repetida")
            self.assertEqual(registrar(db,{**d,"folio":"otro"}),"conflicto")
            self.assertEqual(db.execute("SELECT COUNT(*) FROM intercambio_solicitudes").fetchone()[0],1)
            p.write_text(json.dumps({**d,"version":2}),encoding="utf-8")
            with self.assertRaises(ValueError): cargar(p)
