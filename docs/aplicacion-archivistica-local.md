# Esquema y aplicación archivística local — etapa 4

**Implementada y verificada únicamente con fixtures ficticios en PostgreSQL 18.7 desechable.** Se creó [0010_historical_archive.sql](../migrations/0010_historical_archive.sql), sin aplicar ninguna migración en beta o en la base local persistente. No se leyó/importó el lote real, no se ejecutó su revisor, no hubo correo/Graph/cargas ni publicación. La aplicación histórica real continúa pausada.

Esta etapa continúa [el diseño](representacion-historica-asvo.md) y [los contratos de revisión ampliada](revision-historica-ampliada.md). No cambia los siete CSV, los defaults/estados del dominio operativo o la política de correspondencias reales. No habilita un comando de aplicación en el revisor ni un botón, Server Action o endpoint de producción.

## 1. Esquema preparado

0010 crea el namespace **asvo_history**, con 13 tablas y funciones/triggers propios; sin seeds, backfill, importación, contactos o tablas de asistencia/fotos. No modifica 0001–0009, schema.sql ni sus checksums.

| Tabla | Responsabilidad |
| --- | --- |
| namespaces | Versión técnica del archivo por namespace, bloqueada durante el guardado. No estado histórico. |
| batches | Identidad de aplicación, hash de confirmación, paquete/contenido, contrato/perfil, actor/momento técnico, reserva resumida, decisiones/hallazgos de fuente, anexo de lugares y revisión local confirmada. |
| records | Identidad textual estable origen/namespace/entidad/ref, sin ID dependiente del lote. |
| revisions | Raw, campos normalizados/precisión y versión del transformador, inmutables. |
| members | Revisión exacta y entidad de cada registro del lote; solo principal. FKs compuestas impiden cruzar namespace/tipo/revisión. |
| convocatorias | Agrupación documental, sin requests organizativos ficticios. |
| salidas | Padre histórico, fechas y campos operativos desconocidos nullable; sin defaults de estado/cupo/visibilidad/modalidad. |
| inscripciones | Salida histórica, identificación textual, periodo/estado/recepción; sin FK a registrations o pólizas. |
| informes | Salida y responsable histórico por FK compuesta: inscripción, misma salida e identificación. Varios informes/responsables permitidos. |
| revisiones | Sujeto histórico/campo/estado de revisión y clasificación documental; no ejecutar propuestas. |
| person_matches | Correspondencia exacta, obligatoria por inscripción aplicada localmente, hacia una persona ficticia existente. No copia ni actualiza la ficha. |
| place_matches | Vínculo explícito por campo a ficha existente, con snapshot de cadena/versiones y destino terminal. Sin catálogo paralelo. |
| events | Un evento técnico archivístico atómico por lote; no simula eventos de inscripción/finalización. |

La proyección relacional es un índice inmutable de campos aprobados: triggers comprueban su igualdad con los valores de la revisión. Raw y normalización cumplen funciones diferentes, pero las columnas indexadas no son otro conjunto editable. El diseño de fase 2 se concreta así, con validación de consistencia, en lugar de mantener copias independientes corregibles por distintas rutas.

Las FKs de padres/responsables son del **mismo lote**, no de la última versión de otra entidad. Un trigger diferido exige proyección completa para cada miembro y match de persona para cada inscripción. No se puede incluir reserva por un flag diferente, ni eludir un padre principal ausente. Las tablas documentales rechazan UPDATE/DELETE; solo la versión técnica del namespace cambia. No cascadas destructivas ni borrado/retención automáticos.

Recepción e informe desconocidos permanecen null. La equivalencia histórica confirmada no confirma una inscripción operativa ni finaliza informes. Los periodos individuales no se recortan al bloque por una restricción archivística. La unidad literal confirmada permanece en el documento; no existe FK que la transforme en unidad operativa.

## 2. Servicio y contratos

[lib/historical-archive.ts](../lib/historical-archive.ts), exclusivo del servidor, sin imports de cliente DB configurado, dotenv, mail, Graph o acciones de producto. Recibe una conexión del ejecutor y principal de servidor, no los obtiene del navegador.

- **reviewLocalArchive**: revalida el contrato ampliado y relaciones; consulta solo identificadores necesarios del padrón ficticio y lugares explícitamente seleccionados. Devuelve revisión/diferencias, matches, versiones y hashes sin escribir. Una identidad ausente o no única bloquea, sin alta o fusión.
- **applyLocalArchive**: exige `confirmed=true`, hash de revisión, versión esperada de namespace y selección exacta. Revalida permisos y datos; confirma en transacción única o devuelve error general mediante **FormResult**, sin falso éxito. Un `saved=true` aquí indica commit/replay **del fixture local**, no aplicabilidad o autorización del lote real.
- La revisión pura y su `aplicable=false` no se alteran. Se añadió un type guard sobre el validador existente para estrechar unknown sin casts amplios o any.

Las operaciones nuevas **history.local.review / history.local.apply** usan general y releen grants por sujeto en cada llamada. Admin sola, unidad, sin principal y grants falsificados sin respaldo se deniegan. El guardado toma locks compartidos de grants y catálogo, y exclusivo del namespace, en orden. No crea/actualiza permisos reales. Estas políticas son explícitamente locales; no aprueban un permiso institucional de lectura/importación real ni una UI de administración de historia.

Un futuro adaptador público tendría que obtener el principal de la sesión y sus permisos; no aceptar subject del cliente. No existe ese adaptador en esta etapa.

## 3. Destino local obligatorio

Antes de toda escritura del servicio se comprueba:

1. Conexión loopback, sin configuración/remoto por env.
2. Nombre **asvo_integration_test_** seguido de 32 hexadecimales creado por el ejecutor.
3. current_database igual al configurado, current_schema public y server_version_num **180007**.
4. data_directory dentro de un clúster temporal **asvo-registry-import-…/pg** del runner.

La API no tiene una opción para omitir el guard, activar producción o importar un archivo real. No se agrega conexión al revisor puro; su barrera de imports/red ahora comprueba también el rechazo de historical-archive.ts.

El ejecutor de integración verifica su clúster antes de crear bases, usa entorno limpio y elimina bases/clúster en finally. No se cargó `.env.local` o `.env.production.local`. La función del servicio solo es accesible programáticamente desde servidor; **no hay CLI de aplicación real**. La migración numerada sí quedará disponible para un futuro db:migrate autorizado: no ejecutarlo contra una base persistente como parte de esta entrega.

## 4. Revisión, idempotencia y transacciones

Se distinguen dos identidades:

- **Hash de revisión/confirmación**: liga contenido, target temporal, namespace/version, diferencias y correspondencias revisadas. Un plan modificado, versión obsoleta o lugar cambiado requiere otra revisión.
- **ID de aplicación**: liga namespace/contenido/perfil/target y correspondencias, sin incluir la versión técnica que la propia aplicación incrementa. Esto evita crear otro lote/evento al volver a previsualizar el mismo paquete con los mismos vínculos.

La transacción bloquea el namespace y comprueba reintento antes de escribir. Dos escritores con la misma confirmación producen un commit y un replay. Repetir una confirmación o una nueva revisión idéntica no duplica registros, revisiones, lote o eventos. Cambiar lugares usando una confirmación anterior se rechaza. Un resultado incierto se puede comprobar/reintentar por estas claves; no se promete idempotencia global para cualquier operación de la plataforma.

Una versión autorizada con contenido distinto conserva records y añade solo las revisions nuevas; sus members apuntan a la revisión exacta. El contenido y los campos de una revisión existente se comprueban, no se sobrescriben por reutilizar su ID. Modificar la normalización futura requiere versionar el transformador.

Fallo de persistencia antes del commit revierte archivo, matches, evento y versión técnica. El mismo plan válido puede reintentar después del rollback. Las decisiones y clasificaciones documentales quedan almacenadas junto con el historial, no solo como hashes imposibles de consultar.

## 5. Personas, lugares y ausencia de efectos

Personas se enlazan por igualdad de identificación textual, manteniendo ceros/doce dígitos. El trigger verifica que el UUID corresponde a la identificación revisada y mantiene el lock de esa comprobación. No alta, corrección, renovación/selección de póliza, recepción inventada o enlace privado.

Los lugares se seleccionan mediante correspondenceRef + UUID de destino explícitos en la revisión local, no nombres ni similitud. El servicio lee la cadena actual, rechaza ciclos/ausencias y guarda snapshot mínimo/versiones. Se permite una referencia **histórica** a un lugar inactivo sin activarlo ni modificar el selector operativo de nuevas convocatorias. Un cambio de versión después de revisar invalida el guardado. Ninguna ficha de lugar se crea por aplicar archivo; se conserva también el texto original, que puede diferir del nombre actual.

No se copian fotos, logística o contactos. Los informes mantienen lugar_visitado independiente. La galería/compensador y el módulo maestro de funcionarios ausente no son dependencias del escritor archivístico.

Se compararon antes/después **todas las tablas de public capturadas por el test**, excluyendo el registro de migraciones. El fixture tiene personas, tres lugares jerárquicos y auditoría; además una salida/inscripción operativa confirmada con 70, una póliza y un correo pendiente ficticios ya existentes. Se conservaron sus valores íntegros. El escritor solo ejecuta INSERT/UPDATE en asvo_history (el UPDATE es la versión técnica), y lecturas/locks en las fuentes mínimas. No llamó servicios de inscripción, finalización, asistencia, outbox, envío, enlaces, creación de Lugares o Graph.

No hay nuevas pantallas o UNION con consultas de Resumen, trayectoria, PDP o informes operativos. Mantener aislados esos lectores se verifica por fronteras estáticas/regresiones, no por CUA nueva. La integración de lectura del archivo sigue pendiente y no debe sumar documentos como asistencia o duplicar participaciones.

## 6. Pruebas ejecutadas y evidencia

Runtimes activados con scripts/local-env.zsh: **Node 26.13.1, npm 11.7.0, PostgreSQL 18.7 desechable**. [Registro con hashes y límites](verificacion-aplicacion-archivistica-local.json). Logs ignorados en `.local-postgres/reviews/historical-archive-verification/`.

| Método | Resultado |
| --- | --- |
| Escritor/SQL reales | **58 controles**: revisión sin escrituras, permisos/destino, confirmación, unknowns/texto largo/unidad literal, 12 dígitos, reserva, informes complementarios, cadena de tres lugares con terminal inactivo, snapshots/versiones, reintentos/revisión nueva idéntica, versiones nuevas y dos escritores. |
| Constraints directas | Copias manipuladas en transacciones desechables verifican rechazo de proyección distinta, identidad/responsable/sujeto incompatible, match de persona incorrecto, miembro sin proyección/match, scope reserva, namespace incorrecto, padre en otro lote y snapshot vacío. UPDATE/DELETE documentales rechazados. No se sustituyeron las reglas por dobles. |
| Fallos/recuperación | Trigger ficticio falla al insertar el evento después de los demás INSERT: rollback integral comprobado. Reintento válido posterior correcto. Revocación de permiso/versión de lugar invalida revisión. |
| Regresiones SQL | Migraciones/adopción/checksums/repetición/concurrencia/rollback, autorización y transiciones (cupos/FIFO/borrador/finalizado/outbox), **4 grupos** en total incluyendo archivo. Bases temporales retiradas. |
| Unitarias y CLI | **165 unitarias** y **11 archivos/CLI** correctas, sin base/proveedores. Se fortaleció el test de barrera para rechazar el nuevo escritor. No es medición global de cobertura. |
| Tipos/lint/formato/contratos | Correctos; 16 barreras server-only, 18 servicios, 83 entrypoints existentes/27 archivos. No nueva acción HTTP. |
| CI estática local | **9 pruebas correctas**; una nueva comprueba clasificación local-only. No CI remota o workflow activado. |
| Build aislado | Next/Webpack + HTTP de seguridad y rechazo server-only correctos; sin DB de aplicación o proveedores. No equivale a despliegue. |
| Secretlint acotado | Sin hallazgos en servicio y SQL nuevos. No auditoría global de secretos/PII ni lectura de entornos privados. |

No se debilitaron ni eliminaron pruebas/snapshots. Se actualizaron únicamente las listas de migraciones esperadas a 0010, conservando comprobaciones de datos previos. Los fixtures permanecen como código sintético reproducible; las bases y temporales de ejecución se retiraron. No se produjeron archivos con datos reales o nuevas capturas privadas.

## 7. Comandos reproducibles

```sh
source scripts/local-env.zsh
npm run test:historical:archive
npm run check
npm run lint
npm run format:check
npm run test:unit
npm run test:historical:review
npm run test:contracts
npm run test:ci
npm run test:security:build
```

El primer comando inicia su propio clúster 18.7, valida directorio/host/versión, prepara cada base temporal y la retira. Requiere permiso local de memoria compartida/puertos; no sustituir por db:setup en la base de trabajo.

La suite historical-archive tiene **localOnly=true** y se solicita explícitamente por este comando. La integración predeterminada conserva todos los grupos anteriores y omite este nuevo escritor local; no se debilitó su guard para que parezca CI autónoma. Ejecutarlo en otra instancia local/CI exige otra etapa de diseño del destino protegido, no modificar una variable para permitir producción.

## 8. Límites y siguiente punto de control

- La separación de privilegios SQL de un escritor institucional no está terminada: la prueba usa la cuenta propietaria del clúster temporal y permisos de aplicación releídos. Los locks de grants/personas y lectura de data_directory requieren privilegios. PUBLIC tiene revocado acceso al namespace/tablas/funciones, pero eso no demuestra mínimo privilegio de la conexión propietaria. Diseñar/verificar roles mínimos antes de otro destino; no se tocaron roles reales.
- No hay UI, CUA o autenticación de un nuevo endpoint; principal/confirmación se suministran por el harness ficticio. Futuro adaptador debe usar sesión de servidor, errors/foco/contexto y proyecciones por audiencia vigentes.
- No se implementó crear lugares, aceptar anexo editado como aprobación ni persistir catálogo/funcionarios/reserva documental. Solo matches explícitos a fichas ficticias existentes; no retención/borrado automático.
- No se comprobó esquema/padrón/catálogo/marcas/triggers/jobs o permisos **actuales del destino real**. Sus correspondencias siguen no comprobadas; `aplicable=false` del revisor se mantiene. Ninguna prueba local levanta esos bloqueos.
- Próxima etapa propuesta: comparación de solo lectura con evidencia mínima de destino, únicamente con autorización explícita independiente; después revisión del plan concreto, respaldo/recuperación y autorización de escritura si se decide avanzar. El escritor implementado aquí **no puede usarse directamente contra beta**: su guard la rechaza.

Etapa local terminada en el alcance probado. **Sin beta, datos reales, publicación, despliegue, GitHub o automatizaciones.**
