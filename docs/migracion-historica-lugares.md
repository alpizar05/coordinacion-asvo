# Evaluación de Lugares en la migración histórica

## Conclusión

El revisor actual conserva `convocatorias.lugar`, `salidas.lugar` e `informes.lugar_visitado` como literales. No interpreta jerarquías, busca fichas, crea nodos o produce correspondencias con `places`. Eso respeta el contrato de fase 1, pero es insuficiente para una aplicación futura que quiera aprovechar el módulo de Lugares publicado.

Se recomienda ampliar **el diseño y el plan de revisión**, manteniendo intactos los siete CSV y su contrato. No implementar creación automática ni modificar el esquema operativo por esta evaluación. La incorporación de un plan de lugares es otra etapa local futura; crear/asociar fichas reales exige plan revisado y autorización posterior.

## Regla aclarada por el usuario

Para el ejemplo confirmado:

```text
Área de Conservación Central
└── Parque Nacional Volcán Irazú
    └── Sector Prusia
```

Cada segmento representa un lugar; el hijo referencia al superior mediante `parent_id`. Una convocatoria con esa ruta se vincularía al nodo **Sector Prusia**, preservando también la ruta completa como evidencia/contexto. No necesita tres vínculos independientes con la misma convocatoria. Tipos correspondientes al ejemplo: área de conservación, área protegida y sector.

La aclaración establece cómo interpretar el ejemplo y el patrón jerárquico documentado, no demuestra la identidad de todas las fichas del lote ni aprueba su creación, estado activo, correspondencias con destino o difusión.

## Lectura de archivos realizada

Se leyeron exclusivamente las columnas de lugar de los tres CSV de raíz, con `csv.DictReader`, UTF-8 BOM y sin escrituras. No se ejecutó el revisor ni se consultó la base. Las cifras describen este lote, no constantes del importador:

| Campo | Filas | Literales distintos | Con `—` | Con ` - ` |
| --- | ---: | ---: | ---: | ---: |
| convocatorias.lugar | 135 | 48 | 126 | 8 |
| salidas.lugar | 142 | 48 | 126 | 15 |
| informes.lugar_visitado | 139 | 48 | 127 | 11 |

No hubo vacíos en esas columnas. Se encontró un literal con guion interno no espaciado en cada conjunto y ninguna raya `–` en esta lectura. Los conteos de separadores no son categorías necesariamente excluyentes ni nodos únicos.

Separar **solo la raya larga espaciada** de convocatorias/salidas produce 76 candidatos de ruta/nodo y 75 nombres distintos. Es un diagnóstico mecánico, **no** un catálogo de 76 lugares aprobado: hay rutas con ` - ` todavía no interpretadas y nombres en contextos distintos. No se deben publicar esos números como altas definitivas.

Casos de revisión localizados:

- Las dos rutas que empiezan por «Estaciones de Conservacion de ASVO - …» usan guion espaciado. Revisar si el primer segmento es un lugar superior real o una agrupación organizativa; no crear un lugar ficticio para una categoría.
- «Pueblo de Tortuguero» aparece como literal independiente y bajo «Limón — Pococí». Puede ser una ruta incompleta del mismo sitio o dos referencias distintas; no crear dos lugares ni fusionarlos automáticamente. La resolución debe quedar explícita.
- «Parque Municipal Centenario, Guadalupe, Goicoechea» tiene comas dentro de un único campo. No tratarlas como delimitadores jerárquicos: pueden describir ubicación del mismo lugar.

No se inspeccionaron personas o datos de contacto para este análisis. Las fuentes permanecieron en lectura; no se afirma una nueva comprobación integral de sus manifiestos ni del destino.

## Actualización mínima propuesta

### 1. Conservar el literal y proponer segmentos

Mantener siempre `lugar_original`, campo/entidad/referencia de origen y separador detectado. Una normalización para comparar puede ajustar espacios y Unicode sin cambiar el literal. No eliminar acentos, puntuación o fragmentos para fusionar identidades.

- ` — `: proponer cadena jerárquica según la convención aclarada.
- ` - ` y ` – `: reconocerlos como variantes posibles con regla explícita y casos de prueba; no tratar todo guion como separador.
- Guiones internos del nombre y comas: conservar por defecto.
- Segmentos vacíos, repetidos, rutas contradictorias o tipo ambiguo: marcar revisión; no corregirlos silenciosamente.

La propuesta debe tener ID técnico estable y su decisión de revisión separada. No usar la huella del ZIP como identidad. Una ruta ayuda a detectar candidatos; no reemplaza el UUID maestro ni decide si una corrección de nombre/reubicación crea otro lugar.

### 2. Plan de catálogo y correspondencias fuera de los CSV fuente

Proponer un anexo versionado local, generado fuera del lote: nodos candidatos (referencia, nombre literal/normalizado, padre candidato, tipo propuesto, evidencias) y correspondencias (entidad/ref/campo original, ruta candidata, nodo terminal, decisión revisada). Su nombre/formato se definirá en la implementación posterior, sin alterar los encabezados de los siete CSV.

Cada candidato debe poder clasificarse como coincidencia propuesta, nuevo propuesto, ruta incompleta, conflicto o no resuelto. Sin instantánea autorizada del destino, la coincidencia con la plataforma es **no comprobada**: no afirmar que falta ni existe una ficha. No usar similitud de nombre como equivalencia.

Las coincidencias se revisan por nombre **y contexto jerárquico completo**, aliases autorizados y evidencia. Un nombre de sector puede repetirse bajo parques distintos. Un candidato con ruta incompleta tampoco debe convertirse automáticamente en un lugar raíz nuevo. Si una ficha existente tiene otro padre, no reubicarla por importar la ruta histórica.

### 3. Aplicación posterior separada

Una futura aplicación deberá revisar catálogo/correspondencias, permisos general, estado activo explícito y tipos; no inferirlos de una salida pasada. Crear padres antes de hijos mediante servicios/invariantes equivalentes a Lugares, con IDs/operaciones persistentes, versiones, revalidación, auditoría y reintentos sin duplicados.

Una vez aprobada la ficha terminal, asociar la entidad histórica correspondiente y conservar literal, ruta histórica y momento/actor técnico de la incorporación. **No insertar una salida operativa artificial solo para usar `place_id`**: la representación archivística todavía debe diseñarse. Si reutiliza el contrato de snapshot operativo, demostrar su compatibilidad sin inventar disponibilidad/estados históricos; de lo contrario, diseñar una referencia histórica compatible, sin otra ficha maestra.

Se puede autorizar cargar historia sin lugar resuelto solo si el diseño lo permite y la revisión lo aprueba: conservar literal y correspondencia pendiente, sin presentar la asociación como completada. Crear catálogo y cargar historia deben tener selección/confirmación propias; aprobar una fase no autoriza la otra.

### 4. Separar lugares convocados y visitados

`informes.lugar_visitado` es evidencia del lugar real declarado en el informe. No reemplazarlo por el de convocatoria/salida ni asumir igualdad por compartir referencia de salida. Mantener alternativas/discrepancias para revisión y, cuando se autorice, vínculo propio del informe o de su representación histórica.

### 5. No ampliar efectos

Asociar un lugar no copia automáticamente fotos, logística, contactos, estado, unidad o permisos. Los CSV de fotos/asistencia de este perfil están vacíos y siguen vacíos. No asignar galerías del catálogo ni acreditar participación. La clasificación de unidad confirmada fuera del catálogo sigue siendo un problema separado de representación histórica.

## Evidencia de código y alcance

- `lib/historical-review/contract.mjs` conserva los campos originales; `plan.mjs` no tiene parser de rutas de lugares.
- `lib/historical-review/model-compatibility.mjs` necesita en una implementación posterior incluir la correspondencia explícita de lugares y los límites del archivo histórico. No se cambió código en esta evaluación.
- `lib/place-types.ts`, `place-management.ts` y `place-queries.ts` tienen IDs, tipos, padre, estado y versiones; los nombres no son únicos globalmente y la jerarquía no concede permisos.
- `lib/place-association.ts` y 0007 preservan identidad/ruta/etiqueta para entidades operativas; no resuelven por sí solos la representación archivística.
- La publicación de 0006–0009 dejó el catálogo vacío en aquella comprobación. Eso no prueba su contenido actual: no se consultó ahora.

## Pruebas futuras y seguimiento

Probar el ejemplo de tres niveles, variantes de separador, guion dentro del nombre, comas, espacios/Unicode, segmentos vacíos, homónimos en padres distintos, ruta parcial del mismo sitio, padre discrepante existente, cambios de catálogo/versiones, reintento sin duplicados y diferencia entre lugar convocado/visitado. Confirmar que no se copian fotos/logística, no se amplían permisos ni se crean entidades operativas artificiales.

Se incorpora esta evaluación a [el prompt de diseño](../outputs/prompts-migracion-historica/02-representacion-historica.txt). Siguiente paso: diseñar la representación y el plan de correspondencias; luego implementar/verificar revisión local, comparar con destino solo con autorización y presentar el plan concreto antes de escribir. **Esta evaluación no implementa ni autoriza importación, SQL, publicación o creación de lugares.**
