# Contratos y revisión histórica local ampliada — etapa 3

Implementada exclusivamente la proyección de revisión local prevista en [el diseño](representacion-historica-asvo.md). **Sin base, esquema nuevo, SQL, importación o publicación.** Se probaron únicamente fixtures ficticios; no se ejecutó el comando sobre el lote real ni se consultaron padrón, catálogo de Lugares o proveedores.

## Comportamiento y compatibilidad

El comando existente conserva el modo de cuatro artefactos. La opción explícita **`--extended`** añade tres anexos; no admite conexión, snapshot, `--apply`, aprobación de catálogo o escritura de datos. `aplicable=false` y `comparisonPerformed=false` se validan en ejecución.

```sh
source scripts/local-env.zsh
# Reemplazar por una entrada ficticia preparada; no crea el directorio fuente.
npm run historical:review -- \
  --input /RUTA/AL/LOTE_FICTICIO \
  --output /RUTA/PADRE/REVISION_NUEVA \
  --namespace asvo-fixture-test-v1 \
  --extended
```

El directorio padre de salida debe existir. La salida debe ser nueva y fuera del lote; origen inalterado y permisos 0700/0600. Se mantiene el lector acotado, manifest/diccionario, BOM/UTF-8/CSV multilineal y protección de symlinks/rutas/límites. La barrera reproducible `--import ./tests/historical-review/deny-external.mjs` sigue bloqueando red, clientes DB, Next, proveedores y módulos escritores. Las pruebas de CLI ejecutan esa barrera realmente; no simulan una conexión.

| Artefacto | Alcance |
| --- | --- |
| plan.json | Contrato anterior de revisión, raw/valores originales, decisiones, principal/reserva y diagnóstico del modelo operativo; no se sobrescribe con entidades operativas ficticias. |
| validacion.json | Hallazgos de la revisión anterior. La validez estructural no significa que la representación histórica, destinos o lugares estén aprobados. |
| diferencias.csv | Diferencias propuestas sin destino conocido, conservando neutralización de fórmulas para presentación. |
| resumen-revision.md | Resumen anterior más sección que distingue la extensión y sus límites. |
| **representacion-historica.json** | Proyección archivística versionada, campos con literal/valor/conocimiento/precisión, relaciones entre archivos, incidencias y referencias de reserva; sin filas operativas. |
| **lugares-propuestos.json** | Nodos candidatos, padres, evidencias, vínculos terminales por campo y problemas de rutas. Ningún lugar creado ni coincidencia actual afirmada. |
| **correspondencias-lugares.csv** | Vista de esas correspondencias pendientes: texto/ruta/nodo, UUID destino vacío, decisión pendiente y avisos. No es un archivo de aplicación ni se relee como decisiones aprobadas. |

Se comprobaron idénticos plan.json/validacion.json/diferencias.csv entre ambos modos con un mismo fixture; el resumen ampliado conserva el anterior como prefijo. No se afirma identidad byte a byte de resultados producidos por cualquier versión antigua del programa. La nueva salida de ejecución añade únicamente indicador extended y conserva conteos/no aplicación, sin nombres, identificaciones o rutas de lugares del contenido.

## Contratos y proyección

- [archive-review.mjs](../lib/historical-review/archive-review.mjs): consume planReview sin mutarlo; no invoca el importador DEMO ni componentes de negocio actuales.
- [extended-contract.mjs](../lib/historical-review/extended-contract.mjs) y declaraciones `.d.mts`: envolventes cerradas `asvo-archive-review-v1`, transformador `asvo-archive-projection-v1`, validación runtime y contratos TypeScript. Consultas/resultados CLI no se convierten artificialmente a FormResult.
- [place-review.mjs](../lib/historical-review/place-review.mjs): propuestas documentales y huella del contenido de candidatos/correspondencias/incidencias; no adaptador de base o servicio de creación.

La identidad originId SHA-256 existente conserva namespace/entidad/referencia. revisionKey liga esa identidad, hash del raw y versión del transformador; cambiar el paquete por otro registro no crea otra revisión de un registro intacto. No se usa reloj técnico para fabricar recepción, fecha de decisión o estado histórico.

Cada campo conserva literal y valor tipado: vacío→null desconocido; si/no→boolean sin confundir false; enteros seguros; fechas reales y timestamps con zona conforme al contrato anterior. Un literal no interpretable se conserva con valor null/no_resuelto y aviso, sin redondear, truncar o inventar hora. La proyección no reemplaza raw ni las revisiones que conservan precisión original auxiliar.

Unidad y estados son documentales; `operationalUnit` y `operationalStatus` quedan null, `operationalEffects` y `attendanceAccredited` false. Se conserva completada/confirmada cuando la fuente lo declara sin reserva de cupo, póliza, asistencia o transición. Persona se mantiene por identificación textual original (incluyendo ceros/doce dígitos), `volunteerId=null`, no comprobada contra destino.

Las relaciones principales resuelven por entidad y referencia exacta, nunca por nombre; se comprueba responsabilidad por salida e identificación. Varios informes/responsables son posibles. Dependencia de reserva, duplicidad, ausencia o incompatibilidad se muestran, no se reparan. La reserva completa sigue en plan.json; el anexo archivístico solo conserva conteos/IDs de reserva y nunca la incluye como principal. El anexo de revisión no es un conjunto listo para persistir: si el origen contiene duplicados puede conservar esas alternativas con diagnóstico, sin autoridad para escoger una.

## Lugares y correspondencias

Una cadena ficticia «Área ficticia A — Parque ficticio B — Sector ficticio C» propone tres nodos con padres y una correspondencia al terminal. Otra ruta del informe produce su propia correspondencia: no se reemplaza lugar_visitado por el convocado.

- Se comparan candidatos por ruta completa exacta normalizada (NFC/espacios), manteniendo el literal. No se eliminan acentos ni se fusionan nombres por parecido.
- ` — ` propone jerarquía; variantes espaciadas ` - ` y ` – ` se proponen con aviso de revisión. Guiones internos y comas se preservan; rayas sin separación se conservan y señalan, no se dividen indiscriminadamente.
- Homónimos/rutas incompletas se mantienen distintos con aviso en nodos y correspondencias. No se decide si una agrupación organizativa es lugar: tipo/estado/identidad requieren revisión.
- Segmentos ambiguos, nombres mayores al límite actual de catálogo y más de 64 segmentos no se truncan: el literal permanece y no se propone vínculo terminal cuando no es seguro. El límite 64 es de preparación acotada, no una restricción nueva de profundidad del módulo de Lugares.
- Un origen duplicado no produce una propuesta de lugar elegida arbitrariamente: queda diagnosticado, con alternativas en los otros artefactos.
- Todos los candidatos tienen `kind=null`, `active=null`, `placeId=null`. Las correspondencias no tienen UUID/versión de destino; su estado es no comprobado y decisión pendiente.

candidateRef es una clave de **propuesta de ruta**, no un UUID maestro. Cambiar un nombre/ruta puede generar otro candidato; la correspondencia de origen permanece estable y sigue sin resolver. La persistencia futura de decisiones deberá conservar equivalencias revisadas en lugar de asumir una ficha nueva o renombrar automáticamente una existente. El anexo no permite editarlo y enviarlo a un comando de aplicación: ese flujo no existe.

No se crean padres/hijos reales, unidades, aliases, funcionarios o personas. No se consulta siquiera si un lugar existe/está activo, ni se copian fotos o logística. La huella del anexo detecta cambios de sus datos; no demuestra aprobación institucional ni coincidencia con el destino.

## Verificación ejecutada

Node **26.13.1**, npm **11.7.0**, scripts/local-env.zsh. PostgreSQL no se inició ni se utilizó. Registro sin datos reales: [verificación de etapa 3](verificacion-revision-historica-ampliada.json). Logs locales ignorados bajo `.local-postgres/reviews/historical-extended-verification/`.

- **165 unitarias** del árbol local, incluidas **14 nuevas** de proyección/contrato/Lugares: null/false/cero, precisión, textos largos, identificación, estados, informes complementarios, reserva, conflictos/duplicados, determinismo, rutas, separadores, homónimos, límites y respuestas malformadas. No es cobertura global.
- **11 pruebas de archivos/CLI**, incluidas **5 nuevas**: siete archivos privados, repetición byte a byte, fuentes ficticias intactas, compatibilidad de modos, rechazo de opciones de escritura/destino, diagnóstico estructural y fórmulas del CSV de correspondencias sin alterar JSON.
- Tipos, lint, formato configurado y contratos existentes correctos. Pruebas negativas de tipado prohíben aplicar, asignar UUID maestro o acreditar asistencia mediante estos contratos.
- Fixtures de ejecución eliminados en finally; código de fixtures reproducible conservado. No se generaron anexos reales ni se fabricó evidencia contra destino.

No corresponde build de Next/CUA o integración PostgreSQL: no se cambiaron rutas/UI ni adaptadores persistentes. No se ejecutaron despliegue, red, correo o Graph. No hay migraciones nuevas o comando de aplicación. La inclusión de los módulos puros en el denominador optativo de cobertura no equivale a una nueva medición de cobertura.

## Límites y siguiente etapa

Esta entrega implementa **contratos/revisión**, no tablas archivísticas ni repositorios, decisiones humanas persistentes, comparación de destino, control concurrente de escrituras o aplicación real. Los bloqueos del esquema operativo se mantienen visibles incluso si la proyección puede representar los desconocidos.

Siguiente etapa propuesta: esquema y aplicación exclusivamente en PostgreSQL local desechable, con fixtures, privilegios y pruebas de integridad/versiones/rollback/ausencia de efectos, solo cuando se autorice. Comparación remota de solo lectura y revisión/autorización del plan real son fases posteriores separadas. El catálogo de Lugares y funcionarios no se completa por preparar este anexo. **La importación real sigue pausada.**

## Continuación posterior autorizada

La [etapa 4 local](aplicacion-archivistica-local.md) implementó esquema/escritor en PostgreSQL desechable y verificó idempotencia/integridad/ausencia de efectos con fixtures. Este informe conserva su alcance original sin DB; la evidencia SQL está en la etapa posterior. La comparación/aplicación real siguen pendientes y `aplicable=false`.
