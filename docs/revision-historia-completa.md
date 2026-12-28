# Revisión local de toda la historia y anexo de lugares asignados

Implementada a petición del usuario: incluir la reserva **como documentos históricos**, sin inventar salidas ni promoverla a inscripciones operativas. Solo archivos locales, sin conexión a base, SQL, importaciones, migraciones, correo, Graph o publicación. Los siete CSV y los 106 archivos del paquete siguen intactos.

## Contrato y compatibilidad

`--all-history` es una opción explícita del revisor existente. Genera un contrato complementario `asvo-all-history-review-v1`, separado del contrato archivístico que solo admite principal. `plan.json` y los artefactos de los modos anteriores conservan su significado y contenido; no aparentan admitir reserva cambiando una bandera. El escritor local existente no se modifica ni acepta automáticamente este nuevo contrato.

`historia-completa.json` contiene todos los registros principales y reservados, sus raw/identidades/huellas/procedencia y revisiones, sin recortar campos. Cada registro conserva su ámbito original, marca de intención documental y ausencia de efectos operativos/asistencia. Las referencias existentes se resuelven documentalmente entre registros; las 398 inscripciones reservadas mantienen salida_ref vacío y vínculo nulo. No hay agrupación por nombre, lugar, fecha o proximidad. No se crean salidas, responsables, estados, pólizas o asistencia.

El alcance de migración completa queda elegido para futuras etapas. Esto no es autorización para aplicar ni implementar persistencia remota; el contrato siempre devuelve `aplicable=false` y comparación de destino no realizada.

## Anexo de lugares

Se generan dos capas separadas:

- **Asignación original por inscripción:** principal/reserva, identificación por inscripción_ref, literal lugar y campo otro, archivo y referencia de fuente, resultado documental y destinos candidatos sin UUID. Se usa el inventario auxiliar de 464, mediante referencia exacta y comprobación de identificación/periodo; duplicidad o incompatibilidad no se transforma en match. No se extraen asignaciones de relatos o alojamiento.
- **Asignaciones de convocatorias/salidas/informes:** sus campos lugar/lugar_visitado y las decisiones explícitas de [Lugares](anexos/decisiones-lugares-2026.json). Admite varios destinos por campo, conserva literal y decisión, y separa actividad de lugar.

La ausencia de evidencia original de una inscripción **no** se rellena con el lugar de la salida. Ese contexto se conserva en `linkedOutingContext`, marcado como contexto y no como asignación original. Lugares no indicados/no especificados producen cero candidatos, conservando el texto. No se crean fichas con nombres de marcadores de desconocidos.

Las decisiones se ligan a la huella del paquete. No hay correspondencia por semejanza o división automática por comas/punto y coma; las divisiones explícitas mantienen una sola salida y sus inscripciones. El límite es 32 destinos por campo, sin UUID o aprobación de catálogo.

## Resultado sobre el lote real, solo lectura local

| Medida | Resultado |
| --- | ---: |
| Documentos totales | 4375 |
| Inscripciones principales / reservadas | 531 / 398 |
| Inscripciones totales | 929 |
| Revisiones principales y reservadas | 3030 |
| Convocatorias / salidas / informes | 135 / 142 / 139 |
| Reserva sin salida inventada | 398 |
| Asignaciones originales identificadas | 431 |
| Lugar vacío o no especificado | 32 |
| Asignación original no disponible en ese inventario | 466 |
| Conflictos de identidad/periodo con el inventario | 0 |
| Correspondencias de entidades / vínculos terminales | 416 / 434 |

Las 431 asignaciones identificadas se reparten en 65 principales y 366 reservadas. Las otras 32 reservadas tienen lugar vacío/no especificado; no son 32 lugares ausentes del catálogo. Las 466 sin evidencia original son del principal: conservan sus salidas/contexto y datos históricos, pero no se declara un lugar original de inscripción sin respaldo. No se afirma que el inventario de 464 sea una exportación de todas las solicitudes originales.

**Sector Murciélago:** siete asignaciones directas en reserva, con ruta ACG → Parque Nacional Santa Rosa → Sector Murciélago. Independiente del archipiélago. **Robles-Kaufman:** 28 asignaciones directas en reserva; se incluye por esa asignación, no por el relato de hospedaje de otra salida.

Un registro del inventario es el antecedente expresamente excluido de 196 (`ANTECEDENTE_DE_196_NO_MIGRAR_INDEPENDIENTE`): se informa como evidencia, no como inscripción perdida ni alta nueva. No hay otras referencias documentales irresueltas en la revisión generada. La conservación de ese antecedente no autoriza migrarlo como inscripción independiente.

## Artefactos finales

Directorio privado `.local-postgres/reviews/all-history-review-2026-12-28-04/`, fuera del lote, directorio 0700 y archivos 0600. Versiones `-01`/`-02`/`-03` fueron revisiones intermedias; usar `-04`.

Además de los siete archivos de `--extended`:

1. `historia-completa.json`: contrato documental completo.
2. `lugares-asignados.json`: ambas capas del anexo y hallazgos.
3. `lugares-asignados.csv`: asignaciones/evidencia por inscripción, principal/reserva; conserva una fila sin destino cuando se desconoce. No son instrucciones de aplicación.
4. `lugares-asignados-entidades.csv`: destinos múltiples de convocatoria/salida/informe y decisiones.
5. `resumen-historia-completa.md`: balance y límites.

Los JSON contienen datos personales: no publicarlos ni subirlos a GitHub. Los CSV neutralizan fórmulas sin alterar los literales de los JSON. La [evidencia agregada](verificacion-revision-historia-completa.json) no incluye fichas o identificaciones.

## Repetición

```zsh
source scripts/local-env.zsh
node --import ./tests/historical-review/deny-external.mjs scripts/review-historical-csv.mjs \
  --input '../outputs/migracion-final-asvo-2026/consolidado' \
  --output '.local-postgres/reviews/all-history-review-NUEVA' \
  --namespace asvo-historico-2026 \
  --extended --all-history \
  --place-decisions docs/anexos/decisiones-lugares-2026.json
```

Sin `.env` o credenciales; salida nueva fuera del lote y bajo un padre existente. El guard prohíbe módulos de infraestructura/escritores y red. Las decisiones son opcionales para una revisión literal, necesarias para reproducir los destinos conciliados múltiples de este paquete. No hay comando apply.

## Pruebas y límites

- 183 unitarias correctas: reserva completa/raw/identidad, vínculo vacío, referencias de revisiones, asignación directa versus contexto, desconocidos, duplicados/conflictos, decisiones ligadas a paquete y destinos múltiples sin crear salidas.
- 13 pruebas archivos/CLI correctas: modo nuevo bajo guard sin red/base, reserva completa, fuentes intactas, archivos privados, opciones repetidas y compatibilidad byte a byte de artefactos antiguos.
- TypeScript, lint, formato y contratos correctos con Node 26.13.1 mediante local-env. No se midió cobertura; módulo añadido al denominador unitario.
- Comando real sobre el lote ejecutado bajo guard, fuentes intactas. Fixtures ficticios de prueba retirados por los ejecutores.
- No se ejecutaron integración SQL, build o CUA: no se cambió esquema, escritor, UI o Next; esta etapa es el revisor de archivos. No acredita persistencia de reserva.

Siguiente etapa: esquema/servicio documental para conservar reserva sin FK obligatoria de salida, verificado solo en base desechable y con fixtures ficticios. Mantener referencias y separación de ámbitos, revalidación e idempotencia, sin cambiar registros reservados en principal. Después se necesitará una nueva revisión autorizada del destino, correspondencias de catálogo, respaldo y autorización específica de aplicación real. Las 466 evidencias originales no disponibles requieren cobertura de fuentes si se quiere completar esas asignaciones, sin reabrir las conciliaciones existentes ni impedir conservar los documentos conocidos.

## Etapa posterior completada localmente

La [persistencia de reserva](persistencia-local-reserva-historica.md) ya está implementada y probada con fixtures y base desechable. La limitación anterior de escritor solo principal se refería a aquella etapa; el escritor principal sigue acotado y ahora hay funciones separadas para reserva, sin aplicación real habilitada.
