# Historia conciliada en las vistas habituales

**Etapa posterior publicada:** [Gestión y edición histórica](gestion-historica-local.md) habilita cambios versionados sin alterar originales. Publicada con 0015 aplicada y respaldo previo. Las descripciones de solo consulta y evidencia de producción de este documento corresponden al despliegue anterior.

## Publicación autorizada

El usuario autorizó publicar esta integración de consulta sin repetir la importación, alterar datos conciliados ni crear salidas para la reserva. Se publica únicamente la interfaz, sus lectores, navegación, pruebas y evidencia ficticia. Los preparadores y aplicadores experimentales de escritura anteriores quedan fuera de esta publicación. Despliegue confirmado por Vercel para `21cc51b`: [registro](https://vercel.com/asvo-coordinacion/coordinacion-asvo/4hDUZ9iayuiqS5L568YMqYm8qETd). La verificación de interfaz posterior se registra abajo.

## Resultado

Las vistas habituales de Coordinación incorporan los registros ya cargados, sin copiarlos a tablas que exigen datos inexistentes. No hay una nueva importación o migración de esquema. Se conservan los desconocidos, identificaciones, responsables, relaciones y Lugares múltiples del lote.

| Sección                    | Historia accesible                                                                                                         |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Resumen                    | Balance del lote y enlaces a cada familia y ámbito, separado de los pendientes actuales                                    |
| Convocatorias de salida    | 142 salidas, 135 convocatorias y revisiones; cada relación es la del lote, sin inferir series                              |
| Solicitudes de inscripción | 531 principales y 398 de reserva, con filtros por ámbito y detalle                                                         |
| Informes de salida         | 139 informes, sus responsables e inscripciones enlazadas; los estados desconocidos no se convierten en borrador/finalizado |
| Revisiones                 | 2132 principales y 898 reservadas, desde Convocatorias y los registros relacionados                                        |
| Trayectoria                | Mantiene principal/reserva y enlaza a las fichas históricas dentro de las secciones habituales                             |

«Actividad actual» conserva las consultas y acciones anteriores. «Historia conciliada» consulta el mismo archivo inmutable, sin acciones operativas sobre esos documentos. Si no existe actividad actual y no se solicitan filtros operativos, Coordinación general entra directamente a la historia; puede cambiar de vista explícitamente. La historia no aparece en el catálogo público ni acredita asistencia. No se crean fotos, pólizas, personas, unidades, tokens o comunicaciones.

Los detalles conservan los identificadores SHA del archivo, con rutas de Convocatorias/Salidas/Inscripciones/Informes/Revisiones. Las acciones operativas existentes siguen exigiendo UUID y su autorización. No se amplían permisos: consulta completa para Coordinación general; Administración conserva únicamente Trayectoria resumida y Coordinación por unidad no obtiene acceso al lote por similitud de literales.

## Verificación mínima ejecutada

- Lectura local del lote real y huellas antes/después: **135 / 142 / 531 / 139 / 2132**, asistencia **0**, fotos **0**; reserva **398 / 898**. Sin cargar datos reales a una base local o remota.
- **7 unitarias afectadas:** familias, ámbitos, selección de vista, rutas internas, filtros/página y privacidad de búsquedas.
- **43 controles SQL** de lectura histórica en PostgreSQL **18.7** desechable. Incluyen balance por familia/ámbito, relaciones y responsables, desconocidos, permisos, versión reciente y comparación completa de tablas antes/después de consultar.
- CUA con consumidores reales y datos ficticios, Chrome **1440×900** y **390×844**: menú → Convocatorias → salida → informe → regreso; convocatoria madre → regreso → página 2; Solicitudes/reserva → inscripción → revisión → regreso con ámbito conservado; Informes históricos y cambio a Actividad actual. Enter abre la inscripción reservada; no hay desbordamiento horizontal en el listado y detalle móvil comprobados. Se revisó una captura móvil en sesión y se conservó `tests/historical-reading-visual/integrated/convocatorias-desktop.png`.
- SQL después de CUA: **99 documentos principales y 4 reservados ficticios**, cero solicitudes/salidas/inscripciones/informes operativos, asistencia, enlaces y outbox. Evidencia en `tests/historical-reading-visual/integrated/sql-after-ui.json`. Fixture, copia y clúster retirados.
- TypeScript, lint de los archivos afectados y diff comprobados. Las páginas recorridas compilaron con Next **16.4.5 webpack**, Node **26.13.1** mediante `scripts/local-env.zsh`. No se repitió build completo ni suites ajenas a este cambio.

Repetición mínima: `source scripts/local-env.zsh`; `node --test --import ./tests/unit/register.mjs tests/unit/historical-reading.test.mjs`; `node tests/registry-import/run-local.mjs historical-reading`. Revisión asistida opcional: `node tests/historical-reading-visual/fixture.mjs`; usa una copia ficticia y se limpia con Ctrl+C.

## Alcance y pendientes

La implementación y pruebas anteriores corresponden a la etapa local. Tras la autorización posterior se publicó y verificó representativamente la interfaz en producción; no se ejecutaron importadores ni migraciones. La integración es consulta de los registros conciliados en las secciones habituales; no habilita editar documentos históricos ni los convierte en actividades actuales. No queda una decisión de cupo, modalidad, estado o unidad que deba inventarse para mostrar el lote.

La propuesta anterior de borradores privados/cupo provisional/modalidad fija/correspondencia automática de unidad está **retirada**. Se retiró su generación del preparador; los ensayos de escritura previos son antecedentes locales y no forman parte de esta integración.

La publicación y comprobación representativa están completas. Permanecen los controles independientes ya documentados: matriz visual exhaustiva, lectores hablados, dispositivos físicos, otros motores, zoom/forced-colors, CI remota e infraestructura/retención. La nueva tarjeta de Resumen y los enlaces actualizados de Trayectoria están cubiertos por tipos y las consultas compartidas; no se repitió su recorrido CUA completo. No se presenta este ensayo representativo como comprobación de cada documento o accesibilidad global.

## Verificación posterior al despliegue

CUA en Chrome, sesión existente de Coordinación general y dominio `voluntariado.asvocr.org`, sin acciones de escritura. Convocatorias mostró **142 salidas**; su balance mostró **135 convocatorias, 531 inscripciones principales, 139 informes, 2132 revisiones principales, 398 inscripciones reservadas y 898 revisiones reservadas**. Solicitudes con ámbito reserva mostró **398**, y una ficha reservada indicó explícitamente «Sin salida asociada; se conserva como documento de reserva». Informes mostró **139**. No se repitió la importación, alteraron datos conciliados o crearon salidas para la reserva.

Se observaron contadores y estados DOM de las páginas reales; no se guardaron capturas, nombres, identificaciones o fichas reales en el repositorio. [Evidencia agregada](verificacion-publicacion-vistas-habituales.json). Esta sesión no incluye un nuevo cotejo SQL antes/después, ni una nueva matriz móvil, otros roles o revisión documento por documento. La evidencia local de esos otros alcances conserva su alcance original.

## Etapa posterior local: listados unificados

La [unificación de listados](coordinacion-registros-unificados.md) sustituye el selector «Actividad actual / Historia conciliada» para Coordinación general. Reutiliza gestión versionada y vínculos operativos, sin materializar ni inventar los campos históricos desconocidos. Archivo conserva originales y relaciones pendientes. Esta etapa es local y sus límites de publicación/verificación están documentados por separado.
