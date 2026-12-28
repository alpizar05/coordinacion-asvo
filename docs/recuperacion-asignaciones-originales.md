# Recuperación documental de las 466 asignaciones

## Alcance y resultado

Auditoría local de lectura del lote completo y sus fuentes. Sin base de datos, importación, red, proveedores ni publicación. No se modifica el anexo ni el revisor en esta etapa.

| Casos | Evidencia | Resultado |
| --- | --- | --- |
| 426 | Fila exacta de `Solicitudes de salida FINAL.xlsx`, contrastando número de fila, timestamp e identificación textual | Asignación original recuperable en columna I; columna J «otro» conservada separadamente |
| 40 | Fila exacta de `Informe de salidas 2026 FINAL.xlsx`, contrastando fila de hoja, Fila exportación y referencia de identificación documental | Lugar del informe disponible en columna F; no existió formulario original, según autorización explícita |
| 0 | Dentro de estas 466 | Filas referenciadas no localizadas, claves contradictorias o lugares fuente vacíos |

El informe anterior describía una ausencia en el **inventario auxiliar**, no una pérdida comprobada de las fuentes. Esta auditoría resuelve esa incertidumbre documental. No completa automáticamente el mapeo o la persistencia.

Las 426 asignaciones contienen 45 literales distintos. Los 40 documentos derivados contienen 12 literales de lugar de informe. Los 114 valores no vacíos de «otro» se conservan literalmente: no se interpretan automáticamente como destinos adicionales. No se extraen lugares de hospedaje ni narraciones.

## Fuentes y trazabilidad

Fuentes locales fuera del consolidado, en `outputs/conciliacion-salidas/`, con huellas iguales a `consolidado/FUENTES-Y-HUELLAS.json`:

- `Solicitudes de salida FINAL.xlsx`: `f8f9fa89366ac0c9a67393c4a0593fa8268c0427759583d74935c2841ee43863`.
- `Informe de salidas 2026 FINAL.xlsx`: `cff285faaa03ad86e70f2579f6aff8a18257629ade7152bfc586a79eaddf177b`.

Las referencias de solicitud se comprobaron por fila A:Q, timestamp e identificación, sin coincidencias por nombre. Las referencias derivadas se comprobaron por fila A:M, número de exportación e identificación documental de la referencia; esto no constituye una nueva validación de identidad de participantes ni de asistencia.

La autorización `antecedentes/decisiones/Autorizacion inscripciones historicas derivadas de informes.json` clasifica expresamente las inscripciones derivadas como `inscripcion_historica_derivada_de_informe_no_formulario_original`. Para esas 40 no corresponde pedir un formulario que no existió ni presentar el lugar del informe como asignación recuperada de una solicitud.

Se usó lectura ZIP/XML de los Excel, sin ejecutar macros o fórmulas ni instalar dependencias. Los originales examinados y la entrada de revisión mantienen sus huellas después de la lectura. Exportaciones CSV anteriores contienen diferencias respecto de los FINAL referenciados: no se usan para sobrescribirlos.

## Qué falta realmente

1. **Integración técnica pendiente:** ampliar explícitamente la entrada de evidencia del revisor/anexo para incluir las 426 filas verificadas y distinguir los 40 documentos derivados con procedencia de informe. La salida actual conserva el diagnóstico previo hasta esa implementación; esta auditoría no altera datos fuente ni resultados existentes.
2. **Correspondencias de catálogo:** contrastar los literales recuperados con el anexo y las decisiones cerradas antes de proponer fichas o vínculos. Preservar el texto original aunque la correspondencia canónica tenga una corrección confirmada, por ejemplo Cipancí bajo ACAT. No crear nuevos padres a partir del literal antiguo.
3. **Verificación posterior:** repetir revisión completa, balance e idempotencia al incorporar esta evidencia. Comparación actual con destino y aplicación siguen pendientes de su autorización correspondiente.
4. **Fuera de estas 466:** permanecen las 32 inscripciones de reserva cuyo original está vacío/no especificado. No hay lugar original confirmado que rellenar en ellas; conservar el desconocido. Esta auditoría no las convierte en 32 decisiones obligatorias ni en bloqueos de conservación archivística.

No se detectó entre las 466 una decisión nueva que requiera adivinar o confirmar dónde ocurrió la salida. No se reabren decisiones conciliadas, fechas, responsables, estados ni asistencia. Tampoco se certifica una jerarquía nueva o una correspondencia de catálogo completa mediante esta lectura.

## Evidencia privada reproducible

En `.local-postgres/reviews/original-assignment-recovery-2026-12-28/`:

- `audit.py`: lectura y comprobaciones por referencia; ejecución `python3 .local-postgres/reviews/original-assignment-recovery-2026-12-28/audit.py` desde el repositorio.
- `summary.json`: conteos y huellas.
- `recovery.json` y `recovery.csv`: valores y referencias por inscripción; contienen identificadores documentales, se mantienen privados fuera del repositorio, con permisos 0600.

Evidencia de análisis de archivos, no prueba de persistencia, importación ni existencia actual de personas en plataforma. No se ejecutaron pruebas de aplicación o SQL porque no hubo cambios funcionales y este alcance excluye escrituras a bases.

## Seguimiento de implementación

La [incorporación al revisor y al anexo](evidencia-original-incorporada.md) se implementó y verificó después de esta auditoría. Sus apartados de integración pendiente describen el estado anterior, no un pendiente actual. Persistencia y destino real siguen fuera de alcance.
