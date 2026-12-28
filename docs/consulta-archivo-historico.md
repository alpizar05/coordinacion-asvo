# Consulta del archivo histórico

Implementación local del 28/12/2026, posterior a la carga archivística. **Sin publicación, acceso a beta, migraciones reales ni importación de datos reales durante esta etapa.** No cambia la representación histórica ni habilita conversiones a operaciones.

## Publicación autorizada

El 28/12/2026 el usuario autorizó publicar esta consulta, incluida la reserva, sin repetir importaciones ni convertir documentos en operaciones. La comprobación previa ejecutó los servicios reales con la identidad general existente en conexión y transacciones **READ ONLY**, con TLS verificado: 4375 documentos, 3079 principales, 1296 reservados, 531 inscripciones principales y 398 reservadas; detalle, Trayectoria y página2 correctos. Los conteos anteriores/posteriores coinciden: cero salidas/inscripciones/informes operativos, asistencia y outbox. No se ejecutaron migradores, aplicadores o proveedores. [Evidencia agregada](verificacion-publicacion-consulta-historica.json). Vercel confirmó el despliegue del commit `e2d2b0a`: [registro del despliegue](https://vercel.com/asvo-coordinacion/coordinacion-asvo/CXHL1qFihWzux3GEQmc8FkYE75e8). Consulta disponible en [Archivo histórico](https://voluntariado.asvocr.org/coordinacion/archivo). No se repitió la importación ni se ejecutaron migraciones. La comprobación remota fue SQL de solo lectura; no se presenta como una nueva prueba CUA en producción.

## Recorridos

- Coordinación general → **Archivo histórico** (`/coordinacion/archivo`): búsqueda por título, referencia, persona vinculada o identificación; tipo de documento, principal/reserva y periodo documentado. Páginas de 25 filas, con corrección de página fuera de rango y criterios en URL. Los periodos excluyen explícitamente documentos sin fechas, sin inventar valores.
- Documento (`/coordinacion/archivo/[id]`): literal de estado, fechas desconocidas, campos originales/procedencia, padres e hijos archivísticos y múltiples Lugares con sus snapshots. Los contactos históricos de terceros (correo/teléfono) no se reproducen. No hay edición, exportación, envío ni botones de gestión operativa.
- Ficha → Participaciones → **Trayectoria histórica documentada**: inscripciones principales y reservadas mediante las correspondencias UUID guardadas al importar. Se consulta por `volunteer_id`, sin volver a vincular por nombre/correo o identificación actual. No agrega registros a los indicadores operativos, días/horas, asistencia o informes pendientes actuales.
- La responsabilidad de un informe histórico y el `es_70` de una inscripción se presentan como evidencia documental; no equivalen a informe operativo finalizado. La unidad de una salida padre se muestra expresamente como contexto «En la salida», conservando su literal; no se convierte en permiso.

Se muestran los lotes principales y reservados más recientes **por namespace**, seleccionados independientemente por `namespace_version`. Las versiones anteriores siguen inmutables en PostgreSQL; esta primera consulta no incorpora un selector de revisiones anteriores. Una nueva versión del lote no duplica filas en la consulta.

La reserva puede tener destinos conocidos o desconocidos, una persona vinculada o pendiente, y revisiones relacionadas. Ninguno de esos casos crea una salida, acredita asistencia o modifica la ficha actual. Los enlaces apuntan al archivo; nunca se utilizan identificadores SHA archivísticos como UUID de salidas operativas.

## Permisos y minimización

| Operación | General | Administración sola | Unidad sola |
| --- | --- | --- | --- |
| `history.read`: archivo completo y documento directo | Sí | No | No |
| `history.trajectory`: resumen de inscripciones desde una ficha existente | Sí | Sí | No |

La segunda política sigue el acceso existente al registro/Trayectoria. Su resultado es una proyección resumida: no entrega raw, observaciones ni contactos originales; Administración tampoco obtiene enlaces al documento completo. Las concesiones se vuelven a consultar en PostgreSQL antes de leer, incluso si quien invoca el servicio presenta un objeto con permisos falsos/obsoletos. El layout y el menú no sustituyen esa comprobación. No se alteran concesiones reales ni permisos de proveedores.

Los literales históricos de unidad no tienen correspondencia operativa aprobada. Por eso no se concede acceso al archivo por similitud con una unidad actual. Un alcance de lectura para Coordinación por unidad necesita una decisión y correspondencias explícitas posteriores.

## Implementación

- `lib/historical-reading.ts`: criterios, identificadores, fechas/estados y presentación pura; reutiliza las reglas de fechas existentes.
- `lib/historical-queries.ts`: consultas parametrizadas dentro de `REPEATABLE READ READ ONLY`, selección de lotes, relaciones, matches persistidos y snapshots. Exclusivo del servidor; sin dependencias de escritores/migradores/proveedores.
- `app/coordinacion/archivo/`: listado, filtros compartidos, detalle y tabla reutilizada por Trayectoria. Tabla desktop/lista compacta móvil, colores y componentes vigentes.
- Ficha de persona: bloque separado, paginación `archivoPagina`; mantiene el cálculo anterior de participación operativa.
- Navegación compartida: rutas/anchors SHA acotados, criterios explícitos, etiquetas de regreso y restauración existente. Búsquedas libres siguen solo en memoria; no se almacenan fichas, datos originales o respuestas en el navegador. `NavigationPageBoundary` admite `archivoPagina` de forma opcional, manteniendo `pagina` como valor anterior. Los enlaces de página de la ficha reutilizan `ContextStateLink`, conservando la cadena de procedencia.

No se requieren migraciones nuevas: depende de 0010–0014. Un destino sin esquema o un fallo de acceso/conexión muestra error de consulta, no un archivo vacío ficticio. No hay resultados de guardado ni franja de éxito para estas lecturas.

## Evidencia ejecutada

Runtime: Node **26.13.1**, npm **11.7.0**, PostgreSQL **18.7**, activando `scripts/local-env.zsh`.

- **206 unitarias**: reglas puras, normalización repetida de criterios, fechas/desconocidos, permisos, anchors SHA y búsquedas no persistibles, junto con la suite anterior.
- **35 controles SQL nuevos**, con fixture sintético en base desechable: anónimo/unidad/Admin y permiso revocado, UUID ajeno/inexistente, reserva con cuatro destinos y reserva desconocida, matches exactos, filtros/literales SQL, página 2, límites/página fuera de rango, relaciones, última versión sin duplicados y snapshots completos de todas las tablas antes/después de consultar.
- Regresión SQL de **autorización**: acciones/handlers reales, unidades, perfiles/pólizas, enlaces y aislamiento de usuarios; base desechable retirada.
- Contratos/inventarios, tipos, lint, formato y nueve controles CI locales. La nueva suite SQL es `localOnly`, con destino protegido; no constituye ejecución CI remota.
- Build de producción en copia protegida, sin `.env` reales, base de aplicación o proveedores; HTTP de seguridad y rechazo real del compilador a importación de DB desde cliente.
- **CUA nueva**, Chrome, consumidores reales, desktop **1440×900** y celular **390×844**: archivo/reserva, cuatro destinos sin salida, archivo → documento → persona → documento → archivo con filtro/foco, Trayectoria separada de asistencia, resumen de Administración y 404 del archivo directo, filtros móviles/Escape, error junto a Hasta con resumen/ARIA/foco y corrección sin perder Desde, ausencia de desbordamiento y paginación con teclado.
- CUA detectó que la segunda normalización de criterios descartaba páginas numéricas. Corregido sin casts; unitaria y SQL de regresión. Repetición visual: página 2 → documento → regreso mantiene página/foco; Enter en Siguiente móvil abre página 3.
- SQL posterior a CUA: **99 documentos principales, 4 reservados y 100 vínculos ficticios**, cero salidas/inscripciones/informes operativos, cero asistencia y cero outbox. No se cambiaron datos para resolver defectos visuales.

Evidencia reproducible en `tests/historical-reading-visual/`: fixture, observaciones iniciales/finales, capturas y `sql-after-ui.json`. El fixture y su clúster de ejecución fueron retirados; se conservan solo generadores y evidencia ficticia.

```sh
source scripts/local-env.zsh
npm run test:unit
node tests/registry-import/run-local.mjs historical-reading authorization
npm run test:contracts
npm run test:ci
npm run check
npm run lint
npm run format:check
npm run test:security:build
# Revisión asistida opcional, solo fixture nuevo y local:
node tests/historical-reading-visual/fixture.mjs
# Abrir http://localhost:3048/audit/history; Ctrl+C retira copia y clúster.
```

## Límites pendientes

La evidencia local anterior conserva su alcance; la comprobación real posterior fue exclusivamente de lectura, separada de la publicación y sin modificar datos. Lectores de pantalla hablados, dispositivos físicos, otros motores, zoom/forced-colors, la matriz visual exhaustiva y CI remota permanecen separados. El selector de versiones anteriores, exportaciones, acceso de unidades y estadísticas históricas son alcances posteriores; no se presentan como implementados. La política de retención y la infraestructura mantienen sus pendientes institucionales.
