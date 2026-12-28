# Preparación y ensayo local de creación de Lugares

## Alcance y resultado

Se preparó un plan de archivos para los **93 candidatos confirmados**, con padres ordenados antes de sus hijos, tipos y estados aprobados, nombres compartidos y **1345 correspondencias documentales**. Las **32 asignaciones sin lugar especificado** conservan cero destinos. Dos preparaciones produjeron los mismos archivos byte a byte.

**No se insertaron los 93 lugares reales en ninguna base.** El ensayo de persistencia usó 93 lugares completamente ficticios y documentos/personas ficticios en PostgreSQL 18.7 desechable. No se accedió al destino real, no se importó el lote, no se publicaron cambios ni se consultaron proveedores.

## Implementación

- `lib/historical-review/place-creation-plan.mjs`: planificación pura, valida aprobaciones, tipos, identidades derivadas del namespace/ruta, unicidad, cobertura de padres, cadenas activas y referencias históricas. La intención de creación es un UUID determinista por namespace y candidato, distinto del UUID de ficha de destino. No depende de la huella de una versión del paquete.
- `preparePlaceCreation`: devuelve nodos ordenados y correspondencias con sus originales/procedencias y destinos múltiples; no crea UUID de destino, no llama servicios ni asigna campos desconocidos.
- `bindPlaceCorrespondences`: asocia referencias a UUID/versiones provistos explícitamente, rechazando cobertura incompleta, duplicados o versiones inválidas. Es una transformación local, no una autorización ni una verificación de existencia; el servicio archivístico vuelve a comprobar el destino.
- `scripts/prepare-historical-places.mjs`: solo lee el anexo y genera una carpeta nueva de plan; no admite `--apply`, base ni credenciales y no sobrescribe salidas.
- `scripts/test-historical-place-creation.mjs`: ensayo únicamente con fixtures. Usa `createPlace`, `getPlace`, permisos y auditoría reales del proyecto. Cada creación es una transacción existente; no se introduce un segundo escritor de `places`.
- `tests/fixtures/historical-review/places-creation.mjs`: 93 lugares sintéticos (una raíz, cuatro padres y 88 hojas), con nombres y referencias ficticios, dos nombres para una sede y una correspondencia de cuatro destinos. No se transforma el lote real en un fixture.

No se necesita una migración nueva para este ensayo: usa el esquema existente. La auditoría normal de Lugares se conserva. Los comandos nuevos no se ejecutan al iniciar Next.js, compilar o migrar.

## Verificación local con persistencia real

Destino verificado antes de escribir: localhost, base `asvo_integration_test_<32 hex>` creada por el ejecutor, versión 18.7 y directorio temporal `asvo-registry-import-*/pg`. El guard rechaza un destino remoto. El ejecutor elimina base y clúster al terminar, incluso ante fallo.

**108 controles de integración** y aserciones adicionales comprobaron:

- Creación y lectura de 93 fichas activas con padres, tipos, versiones y elegibilidad esperados.
- Secuencia interrumpida después de diez commits y reanudación sin duplicados.
- Dos llamadas concurrentes con la misma intención producen una ficha, con un único resultado de creación.
- Repetición completa conserva UUID/versiones y no añade eventos `place_changes`.
- Rechazo de permisos falsificados y de cadena de padre obsoleta.
- Un cambio posterior de la ficha impide un replay silencioso en el harness.
- Asociación de cuatro fichas creadas a un campo de salida histórica mediante `reviewLocalArchive`/`applyLocalArchive`, con cuatro filas `asvo_history.place_matches` y replay sin duplicación.
- Conservación de desconocidos en el plan y en sus vínculos: cero destinos para la correspondencia de reserva sin lugar.
- Tablas operativas, pólizas, personas, informes y cola comparadas antes/después sin alteraciones no previstas; las personas de la prueba archivística se preparan explícitamente antes de esa comparación.

La reserva desconocida se verifica aquí en la planificación, **no como una nueva prueba de persistencia de reserva**; la suite de reserva previa conserva su evidencia independiente. No se acreditó asistencia ni se crearon salidas operativas desde estos documentos.

El harness tiene commits por ficha: **no promete atomicidad del lote de 93**. Su estrategia es recuperar commits confirmados y reanudar con la misma intención/actor. El contrato existente deduplica por actor e intención; cambiar el actor no garantiza idempotencia entre actores. Un aplicador real necesitará revisión duradera de lote/correspondencias y política explícita de recuperación; no está habilitado aquí.

## Comandos reproducibles

Desde el repositorio:

```sh
source scripts/local-env.zsh

# Archivos solamente, no base: la carpeta debe ser nueva.
node scripts/prepare-historical-places.mjs \
  --annex .local-postgres/reviews/full-lot-confirmed-catalogue-01/anexo-lugares-asignados.json \
  --output .local-postgres/reviews/places-creation-prepared-nueva

# PostgreSQL local desechable, fixtures únicamente.
node tests/registry-import/run-local.mjs historical-place-creation
```

El grupo es explícitamente `localOnly` y no se añadió a la CI remota por defecto. La prueba de inventario CI exige que solo los dos grupos archivísticos expresamente permitidos sean locales. La red restringida impidió inicialmente iniciar PostgreSQL; la ejecución autorizada fuera de esa restricción completó la prueba y retiró el clúster.

## Artefactos y comprobaciones

Salida privada de preparación: `.local-postgres/reviews/places-creation-prepared-01/`:

- `plan-creacion.json`: 93 nodos, orden, intenciones estables y correspondencias.
- `lugares-ordenados.csv`: orden/padre/tipo/activo, sin UUID o versión de destino inventados.
- `correspondencias-historicas.json`: 1345 correspondencias con originales y referencias.

La salida `places-creation-prepared-02` es idéntica. Archivos 0600 y carpetas 0700. No se guardan UUID ficticios como correspondencias del lote real.

Comprobaciones ejecutadas con Node 26.13.1 y PostgreSQL 18.7:

- 198 unitarias, 15 CLI históricas, nueve comprobaciones de CI local.
- 108 controles de integración en el grupo nuevo, base/clúster retirados.
- TypeScript, lint, formato y contratos correctos. Se corrigió el formato de la prueba de inventario CI.
- CLI bajo guardia de módulos/red: preparación offline, determinismo, rechazo de aplicar o sobrescribir.

No se repitieron build Next/CUA: no cambia aplicación, UI, Server Actions o estilos. No hubo servicios externos, correo ni cargas. [Verificación resumida](verificacion-preparacion-creacion-lugares.json).

## Pendientes reales

1. Diseñar y verificar el aplicador real, su autorización explícita, registro duradero de lote/correspondencias, recuperación de commits parciales y deduplicación entre actores si se necesita. Este ensayo no agrega un bypass al guard local.
2. Releer destino y permisos antes de una eventual escritura: el catálogo vacío de la instantánea anterior no garantiza que siga vacío. Comparar por identidad y revisión, nunca fusionar por parecido.
3. Preparar plan final de creación/vinculación, respaldo y recuperación; obtener autorización separada para escribir. Las clasificaciones y estados ya están aprobados y no se reabren.
4. Verificar de extremo a extremo el consumo de estas correspondencias ampliadas en aplicación de historia principal y reserva. La prueba nueva demuestra persistencia principal con destinos múltiples; no demuestra aplicación real de los 1345 vínculos.

El plan mantiene `aplicable=false` y `authorizesDatabaseWrite=false`. Ninguna conclusión de este documento autoriza modificar beta o importar datos reales.
