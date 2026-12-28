"""Fictitious ZIP/XML workbooks only; no production sources or services."""
import importlib.util
import unittest
import tempfile
import zipfile
import json
import hashlib
import subprocess
import sys
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / 'scripts/recover-historical-place-evidence.py'
spec = importlib.util.spec_from_file_location('extract', SCRIPT)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class RecoveryTests(unittest.TestCase):
    def test_inline_shared_unicode_multiline_and_text_identification(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / 'source.xlsx'
            with zipfile.ZipFile(p, 'w') as z:
                z.writestr('xl/sharedStrings.xml', '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><si><t>Área ficticia</t></si></sst>')
                z.writestr('xl/worksheets/sheet1.xml', '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="2"><c r="C2" t="inlineStr"><is><t>001234567</t></is></c><c r="I2" t="s"><v>0</v></c><c r="J2" t="inlineStr"><is><t>Texto, &quot;otro&quot;\nsegunda línea</t></is></c></row></sheetData></worksheet>')
            row = module.workbook(p)[2]
            self.assertEqual(row['C'], '001234567')
            self.assertEqual(row['I'], 'Área ficticia')
            self.assertIn('\n', row['J'])

    def test_exact_references_recovery_and_no_output_on_invalid_source(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            paths = ['outputs/conciliacion-salidas/Solicitudes de salida FINAL.xlsx', 'outputs/conciliacion-salidas/Informe de salidas 2026 FINAL.xlsx']
            manifest = {}
            for name in paths:
                p = root / name
                p.parent.mkdir(parents=True, exist_ok=True)
                cells = {'A': 'fecha ficticia', 'C': '001234567', 'I': 'Zona ficticia — Destino ficticio', 'J': ''} if name == paths[0] else {'A': '42', 'F': 'Destino del informe ficticio'}
                xml = ''.join(f'<c r="{k}2" t="inlineStr"><is><t>{escape(v)}</t></is></c>' for k, v in cells.items())
                with zipfile.ZipFile(p, 'w') as z:
                    z.writestr('xl/worksheets/sheet1.xml', f'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="2">{xml}</row></sheetData></worksheet>')
                manifest[name] = {'sha256': hashlib.sha256(p.read_bytes()).hexdigest()}
            (root / 'manifest.json').write_text(json.dumps(manifest))
            (root / 'authorization.json').write_text(json.dumps({'decision': 'autorizacion_explicita_de_coordinacion', 'tipo': 'inscripcion_historica_derivada_de_informe_no_formulario_original'}))
            references = ['Solicitudes de salida!A2:Q2; Timestamp=fecha ficticia; identificación=001234567; decisión ya confirmada', 'Informes 2026!A2:M2; Fila exportación=42; identificación documental=001234567']
            review = {'sourceFingerprint': 'ficticio', 'assignments': [{'originId': str(i), 'status': 'ASIGNACION_ORIGINAL_NO_DISPONIBLE'} for i in range(2)], 'records': [{'originId': str(i), 'reference': f'I-{i}', 'raw': {'identificacion': '001234567', 'fuente_registro': ref}} for i, ref in enumerate(references)]}
            (root / 'review.json').write_text(json.dumps(review))
            def run(name):
                return subprocess.run([sys.executable, '-B', str(SCRIPT), '--review', str(root / 'review.json'), '--sources-root', d, '--manifest', str(root / 'manifest.json'), '--authorization', str(root / 'authorization.json'), '--output', str(root / name)], capture_output=True)
            self.assertEqual(run('out.json').returncode, 0)
            result = json.loads((root / 'out.json').read_text())
            self.assertEqual([r['kind'] for r in result['rows']], ['request', 'report'])
            self.assertEqual(result['rows'][0]['identification'], '001234567')
            self.assertIsNone(result['rows'][1]['other'])
            self.assertNotEqual(run('out.json').returncode, 0)
            review['records'][0]['raw']['identificacion'] = '000000000'
            (root / 'review.json').write_text(json.dumps(review))
            self.assertNotEqual(run('bad-key.json').returncode, 0)
            self.assertFalse((root / 'bad-key.json').exists())
            (root / paths[0]).write_bytes(b'corrupt')
            self.assertNotEqual(run('bad-hash.json').returncode, 0)
            self.assertFalse((root / 'bad-hash.json').exists())

if __name__ == '__main__':
    unittest.main()
