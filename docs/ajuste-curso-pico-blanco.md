# Corrección confirmada: curso en Pico Blanco, 17/05/2026

## Decisión del usuario

El registro de Álvaro del 17/05/2026 corresponde a un curso en Pico Blanco, Zona Protectora Cerros de Escazú, ACC. El lugar deja de ser desconocido por confirmación expresa del usuario. La inscripción conserva su cancelación; esa cancelación individual no demuestra que el curso no se realizó y no autoriza otra salida de voluntariado no concretada.

La categoría **Curso** debe ser independiente de la unidad responsable, el lugar y el estado del evento. La formación debe distinguirse de las participaciones de voluntariado en filtros, fichas y estadísticas; no acreditar asistencia, certificación, horas o finalización por esta sola reclasificación. No etiquetar como cursos todos los demás registros con lugar desconocido.

## Jerarquía y fuentes oficiales

Área de Conservación Central (ficha existente) → Zona Protectora Cerros de Escazú (área silvestre protegida) → Cerro Pico Blanco (sitio/cumbre; no afirmar que es un sector administrativo oficial).

- SINAC, catálogo de planes de manejo de ACC: https://www.sinac.go.cr/ES/planmanejo/Paginas/pmacc.aspx — incluye el plan de la Zona Protectora Cerros de Escazú. La indexación actual fue consultada; el acceso directo del navegador de investigación devolvió un error.
- SINAC, Plan General de Manejo 2015–2025, figura 1, p. 21: https://www.sinac.go.cr/ES/planmanejo/Plan%20Manejo%20ACC/Zona%20Protectora%20Cerros%20de%20Escaz%C3%BA%202015-2025.pdf#page=21 — mapa que identifica Cerro Pico Blanco. El documento antiguo menciona ACOPAC; no se utiliza esa referencia antigua para sustituir la adscripción del catálogo actual.
- Municipalidad de Escazú, acta 73-25, 08/04/2025, p. 181: https://escazu.go.cr/wp-content/uploads/2026/01/Acta-73-25-Ord.-49-25-08-04-2025.pdf#page=181 — la oficina de turismo identifica Pico Blanco como uno de los tres sitios visitados dentro de la Zona Protectora Cerros de Escazú.

## Cotejo de solo lectura

Consulta productiva con transacción REPEATABLE READ READ ONLY y destino verificado: inscripción `INS-9C9A78BE9C049045`, cancelada por voluntariado, sin asociación ni corrección de gestión. La base contiene ACC, pero no fichas llamadas Cerros de Escazú o Pico Blanco. No se encontró una convocatoria/salida con el literal «Lugar no especificado», ni una salida de curso el 17/05/2026, incluidos los periodos que abarcan ese día y búsquedas de curso en título/actividad. No se equipararon otras salidas de la misma fecha.

La revisión inicial no identificó una convocatoria/salida de curso que pudiera corregirse. Posteriormente el usuario autorizó implementar la categoría y asociar directamente la inscripción a Pico Blanco. Esa decisión sustituye la necesidad de encontrar o inventar una salida; el registro original se conserva.

## Implementación de categoría y asociación

La categoría compartida admite `curso`, `voluntariado` o desconocido. No se clasifica automáticamente ningún registro existente. Se presenta en altas y editores de convocatorias, bloques y datos comunes de series, listados y filtros de Coordinación, detalle público y Trayectoria. Los parámetros se conservan mediante el contexto de navegación existente. Los consumidores anteriores que omiten el campo conservan una categoría ya informada.

La migración **0019_activity_category** agrega únicamente `outings.category`, nullable y restringida a los dos literales. Los datos comunes reutilizan `requests.outing_defaults`; no hay un segundo catálogo ni una unidad «Curso». La gestión histórica reutiliza el campo `categoria` de su capa de correcciones, con validación por campo, versión, auditoría e intención idempotente.

Las inscripciones de reserva pueden recibir una asociación explícita de lugar a través del selector existente, solo con Coordinación general; los destinos de inscripciones principales continúan gestionándose desde su salida. La corrección de Álvaro agrega categoría y copia de la jerarquía directamente en su inscripción. No necesita crear una convocatoria, salida, otra inscripción, informe ni asistencia. El estado cancelado y las fechas originales permanecen.

Las participaciones de curso no se incluyen en los contadores de asistencia de voluntariado ni en el reconocimiento de las 327 participaciones históricas completadas. La clasificación no acredita asistencia, horas, certificado o aprobación de un curso. No implementa un módulo de programas formativos, instructores ni diplomas.

### Pruebas locales

Node 26.13.1 y PostgreSQL 18.7 desechable. Cinco unitarias nuevas de categoría, formato, borrado explícito, filtros y separación de asistencia; regresiones unitarias de gestión/lectura histórica y formularios; 20 unitarias aisladas de navegación. SQL real: 21 controles nuevos de curso/lugar/cancelación, 43 de lectura histórica, 20 de finalización histórica y 51 de asociaciones de lugares (incluida creación de curso, rechazo de categoría inválida y compatibilidad de editores anteriores). Suites afectadas de editor y formularios correctas. TypeScript, lint y compilación aislada de producción correctos. Fixtures y bases temporales retirados.

### Aplicación

Datos aplicados y verificados el **29/12/2026 a las 05:20 UTC** (28/12 en Costa Rica): respaldo privado previo de 6.567.222 bytes, SHA256 `0398c7e6066a0d3a7abe040b407e0349f436912186b515bd9aada5fb29b1785e`; estructura legible mediante `pg_restore --list`, sin afirmar una nueva prueba de restauración. Migración `0019_activity_category`, checksum `9d7ff948c251ffaa9ca37e8fefad921ad34da5368f4de52e1af8ec6a22b254a5`. Las huellas de filas anteriores se cotejaron omitiendo únicamente la columna nueva nullable de outings para comparar los valores previos.

Se reutilizó ACC y se crearon **Zona Protectora Cerros de Escazú** (tipo área silvestre protegida) y **Cerro Pico Blanco** (sitio/cumbre), ambas activas para la asociación autorizada. Total actual: **95 lugares**. La inscripción quedó en categoría `curso`, asociada al lugar, con fechas y cancelación conservadas, versión de gestión 1 y un único evento. Se verificaron 68 tablas protegidas y todas las fichas anteriores de lugares. Permanecen 36 convocatorias/36 salidas operativas, 11 inscripciones operativas, cero informes nuevos, 55 asociaciones a salidas y 327 participaciones históricas completadas. No se creó una salida para el curso.

El ejecutor se detuvo inicialmente antes de crear fichas por un alias de fecha reservado, corregido en el script privado. La creación y corrección siguientes sí se confirmaron; un alias de conteo del informe de verificación se corrigió mediante una ejecución exclusivamente de lectura, sin repetir escritores. El diario privado y las intenciones duraderas confirman dos fichas y un evento, sin duplicados.

Vercel confirmó el despliegue `4b7958796e820a3db79ac7b1d0d1fdee1063871f`. CUA de producción en Chrome autenticado comprobó:

- Detalle de inscripción: **Categoría Curso**, 17/05/2026, cancelada por voluntariado y la cadena ACC → Zona Protectora Cerros de Escazú → Cerro Pico Blanco.
- Filtro de solicitudes históricas `categoria=curso`: exactamente un registro, el autorizado, conservando cancelación y fecha.
- Nueva convocatoria: selector Categoría con Sin documentar, Voluntariado y Curso. No se guardó un formulario ni se creó una salida durante la verificación.

Con ello queda resuelto el pendiente anterior de lugar/categoría de Álvaro. Sigue sin una salida de voluntariado asociada por diseño: se trata de un curso, no de una solicitud de voluntariado no concretada. Cada creación utiliza su intención duradera y la corrección conjunta de categoría/lugar reutiliza el contrato y la transacción de gestión histórica. No se trata la cancelación individual como un curso no concretado.

Mantener independientes lectores hablados, dispositivos físicos y la matriz visual completa; una inspección DOM no los reemplaza.
