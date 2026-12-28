"""Read-only extraction from explicitly referenced FINAL workbooks; no DB or services."""
import argparse
import hashlib
import json
import re
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

NS = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}

def workbook(path):
    with zipfile.ZipFile(path) as z:
        strings = [''.join(t.itertext()) for t in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('m:si', NS)] if 'xl/sharedStrings.xml' in z.namelist() else []
        result = {}
        for row in ET.fromstring(z.read('xl/worksheets/sheet1.xml')).findall('.//m:sheetData/m:row', NS):
            cells = {}
            for c in row:
                v = c.find('m:v', NS)
                value = strings[int(v.text)] if c.get('t') == 's' and v is not None else ''.join(c.find('m:is', NS).itertext()) if c.get('t') == 'inlineStr' else v.text if v is not None else ''
                cells[re.sub(r'\d', '', c.attrib['r'])] = value
            result[int(row.attrib['r'])] = cells
        return result

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ['review', 'sources-root', 'manifest', 'authorization', 'output']:
        parser.add_argument('--' + name, required=True)
    args = parser.parse_args()
    review = json.loads(Path(args.review).read_text())
    manifest = json.loads(Path(args.manifest).read_text(encoding='utf-8-sig'))
    root = Path(args.sources_root).resolve()
    sources, sheets = {}, {}
    names = {'request': 'outputs/conciliacion-salidas/Solicitudes de salida FINAL.xlsx', 'report': 'outputs/conciliacion-salidas/Informe de salidas 2026 FINAL.xlsx'}
    def source(path):
        p = Path(path).resolve()
        if not p.is_relative_to(root) or not p.is_file():
            raise ValueError('FUENTE_FUERA_DE_RAIZ')
        key = str(p.relative_to(root))
        digest = hashlib.sha256(p.read_bytes()).hexdigest()
        sources[key] = digest
        return key, digest
    for kind, name in names.items():
        key, digest = source(root / name)
        if digest != manifest[key]['sha256']:
            raise ValueError('HUELLA_ORIGINAL_NO_COINCIDE')
        sheets[kind] = workbook(root / name)
    auth_key, _ = source(args.authorization)
    auth = json.loads((root / auth_key).read_text(encoding='utf-8-sig'))
    if auth.get('tipo') != 'inscripcion_historica_derivada_de_informe_no_formulario_original' or auth.get('decision') != 'autorizacion_explicita_de_coordinacion':
        raise ValueError('AUTORIZACION_DERIVADAS_INVALIDA')
    # The supplemental source fills gaps only; existing inventory evidence is preserved.
    missing = {a['originId'] for a in review['assignments'] if a['status'] == 'ASIGNACION_ORIGINAL_NO_DISPONIBLE'}
    rows = []
    for record in review['records']:
        if record['originId'] not in missing:
            continue
        raw = record['raw']
        ref = raw['fuente_registro']
        item = {'registrationRef': record['reference'], 'originId': record['originId'], 'sourceReference': ref, 'identification': raw['identificacion']}
        if ref.startswith('Solicitudes de salida!'):
            m = re.fullmatch(r'Solicitudes de salida!A(\d+):Q\1; Timestamp=(.*?); identificación=([^;]+)(?:;.*)?', ref)
            if not m:
                raise ValueError('REFERENCIA_SOLICITUD_INVALIDA')
            row = sheets['request'][int(m[1])]
            if row.get('A') != m[2] or row.get('C') != raw['identificacion'] or m[3] != raw['identificacion']:
                raise ValueError('CLAVE_SOLICITUD_NO_COINCIDE')
            item.update(kind='request', file=names['request'], row=int(m[1]), place=row.get('I', ''), other=row.get('J', ''))
        elif ref.startswith('Informes 2026!'):
            m = re.fullmatch(r'Informes 2026!A(\d+):M\1; Fila exportación=(\d+); identificación documental=([^;]+)', ref)
            if not m:
                raise ValueError('REFERENCIA_INFORME_INVALIDA')
            row = sheets['report'][int(m[1])]
            if row.get('A') != m[2] or m[3] != raw['identificacion']:
                raise ValueError('CLAVE_INFORME_NO_COINCIDE')
            item.update(kind='report', file=names['report'], row=int(m[1]), place=row.get('F', ''), other=None, authorizationFile=auth_key)
        else:
            raise ValueError('FUENTE_NO_SOPORTADA')
        rows.append(item)
    if any(hashlib.sha256((root / k).read_bytes()).hexdigest() != v for k, v in sources.items()):
        raise ValueError('FUENTE_CAMBIO_DURANTE_LECTURA')
    result = {'version': 'asvo-original-place-evidence-v1', 'sourceFingerprint': review['sourceFingerprint'], 'aplicable': False, 'sources': sources, 'rows': rows}
    output = Path(args.output)
    if output.resolve().is_relative_to(root / 'outputs/migracion-final-asvo-2026/consolidado'):
        raise ValueError('SALIDA_DENTRO_DEL_LOTE')
    with output.open('x', encoding='utf-8') as f:
        output.chmod(0o600)
        json.dump(result, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print(json.dumps({'records': len(rows), 'requests': sum(r['kind'] == 'request' for r in rows), 'reports': sum(r['kind'] == 'report' for r in rows), 'sourceFilesUnchanged': True}))

if __name__ == '__main__':
    main()
