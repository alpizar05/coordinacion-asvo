# Coordinación de Voluntariado de ASVO

Plataforma de coordinación e inscripción de voluntariado. La beta está desplegada en [coordinacion-asvo.vercel.app](https://coordinacion-asvo.vercel.app), con autenticación institucional, PostgreSQL en Neon, fotos en SharePoint y correo mediante Exchange Online.

## Informe diario del 70

Participación y horas enteras por persona/fecha, acciones del grupo por día, navegación con índice abreviado, observaciones opcionales y revisión completa. Se precargan únicamente las fechas individuales autorizadas con 8 h; participar requiere 1–24 h para nuevas duraciones. Los borradores no acreditan asistencia y los informes finalizados permanecen bloqueados. Se conservan informes anteriores y originales históricos sin inventar días ni horas. [Definición vigente](docs/rediseno-informe-diario-70.md) y [publicación autorizada con respaldo](docs/publicacion-informe-diario-70.md).

Los informes de etapas locales enlazados más abajo conservan su evidencia y estado al momento de cada revisión; la publicación posterior y las decisiones más recientes se documentan en los enlaces anteriores.

## Módulo de reuniones

El [diseño y contrato de reuniones](docs/modulo-reuniones/diseno.md) documenta gestión desde Coordinación, unidad/lugar, participantes previstos, asistencia y proyección separada en Trayectoria. D1–D7 confirmadas con retención pendiente. El [modelo, persistencia y autorización de etapa 2](docs/modulo-reuniones/base-y-permisos.md) está implementado y verificado en PostgreSQL local desechable mediante 0027, sin aplicar cambios a bases reales. La [gestión local de etapa 3](docs/modulo-reuniones/gestion-coordinacion.md) incorpora listado, filtros, detalle y edición de reuniones programadas con participantes previstos; CUA desktop/celular y persistencia ficticia verificadas. La [etapa 4 de asistencia, estados y correcciones](docs/modulo-reuniones/asistencia-estados.md) está implementada localmente: 35 controles SQL nuevos, 254 unitarias y CUA desktop/celular con seis cambios ficticios confirmados. La [etapa 5 de Trayectoria](docs/modulo-reuniones/trayectoria.md) agrega reuniones asistidas sin duplicados ni impacto en salidas/días/horas, con proyección mínima de Administración; 27 controles SQL y CUA desktop/celular con dos cambios ficticios confirmados. La [auditoría final de etapa 6](docs/modulo-reuniones/auditoria-final.md) cierra el alcance local con regresiones, cobertura y respuesta fallida posterior al commit verificadas. La [publicación autorizada y aplicación de 0027](docs/modulo-reuniones/publicacion.md) están confirmadas con respaldo/restauración y 77 tablas anteriores intactas. Retención institucional, matriz ampliada e infraestructura/CI remota permanecen pendientes.

## Migración histórica de la beta

El [cotejo de anotaciones históricas y pendientes actuales](docs/estado-anotaciones-historicas.md) distingue las 1024 anotaciones originales etiquetadas pendiente, cuyos tratamientos ya fueron atendidos, de los informes y controles actuales pendientes. Conserva los desconocidos y las etiquetas originales; no equivale a 1024 tareas ni a una nueva verificación de producción.

El [reconocimiento de participaciones históricas completadas](docs/participaciones-historicas-completadas.md) muestra las 327 inscripciones documentadas como completadas, distinguiendo actualmente 311 participaciones de voluntariado y 16 de curso en Resumen, listados y Trayectoria, conservando el lote y excluyendo vínculos operativos para evitar doble conteo.

La [asignación de 70 en salidas completadas](docs/asignacion-70-salidas-completadas.md) permite gestionar el responsable de un informe pendiente sin reabrir la salida, conservando los informes finalizados y los originales conciliados.

La [regularización de once confirmadas](docs/regularizacion-once-confirmadas.md) incorpora siete salidas reales autorizadas, con vínculos duraderos al archivo original y sin duplicar participaciones en Trayectoria. Estado de ejecución y evidencia en ese informe.

La [gestión y edición de registros históricos](docs/gestion-historica-local.md) cuenta con implementación y pruebas locales: formularios, decisiones de inscripción/cupo/70 y auditoría conservan los originales y desconocidos. Incluye reserva editable sin salida. La migración **0015** fue aplicada con respaldo previo y huellas originales intactas; el despliegue está confirmado por Vercel y se verificó la apertura de edición en producción sin guardar datos reales.

La [integración de la historia en las vistas habituales](docs/historia-en-vistas-habituales.md) incorpora las 135 convocatorias, 142 salidas, inscripciones, informes y revisiones principales/reservados a sus secciones de Coordinación, manteniendo los desconocidos. Publicada con despliegue Vercel confirmado y verificación representativa de los conteos y la reserva en producción; conserva las pruebas locales acotadas y los controles pendientes documentados. Sustituye la propuesta anterior de valores operativos provisionales, que fue retirada.

La [consulta de Archivo histórico y Trayectoria](docs/consulta-archivo-historico.md) permite leer principal/reserva, documentos, relaciones y destinos múltiples. Mantiene separados los indicadores operativos y conserva los permisos por rol. Incluye pruebas SQL/CUA ficticias, cotejo SQL remoto de solo lectura y verificación representativa de la interfaz publicada: archivo principal/reserva, detalles y Trayectoria con ambos ámbitos. Los [controles pendientes de producción](docs/consulta-archivo-historico.md#controles-pendientes-de-producción) permanecen explícitos. Publicada con despliegue confirmado por Vercel, sin repetir importaciones ni ejecutar migraciones.

**Estado actual (28/12/2026):** [ejecución autorizada completada](docs/ejecucion-produccion-historia.md): migraciones 0010–0014, 93 lugares, 4375 documentos principales/reservados y 1352 vínculos persistidos, con respaldo/restauración y cotejo SQL real. Personas/pólizas y operaciones conservadas. El archivo no se muestra automáticamente en las listas operativas: su [interfaz de consulta está publicada](docs/consulta-archivo-historico.md). Su evidencia combina pruebas locales y cotejo remoto de solo lectura. Las etapas siguientes describen evidencia histórica previa.

La [guía de migración histórica 2026](docs/migracion-historica-2026.md) documenta el contrato de importación, los supuestos del demo, los informes pendientes, la asignación de portadas y las comprobaciones de integridad. Los archivos de datos originales se mantienen privados y fuera del repositorio.

Las [plantillas para preparar la migración final](docs/preparacion-migracion-final.md) incluyen siete CSV vacíos, ejemplos ficticios relacionados, un diccionario de campos y un ZIP descargable. Son un formato de revisión: no ejecutan ni autorizan importaciones y requieren adaptar el antiguo importador DEMO antes de su uso.

El [modo de revisión local de los siete CSV](docs/revision-historica-siete-csv.md) ya está implementado como `npm run historical:review`: genera plan, diferencias, validación y resumen sin credenciales, red ni SQL. Conserva la reserva documental y los desconocidos históricos; siempre informa `aplicable=false` y no incluye aplicación.

La [fase 2 de representación histórica](docs/representacion-historica-asvo.md) entrega solo diseño documental: archivo separado de operaciones, correspondencias exactas con personas y jerarquía de Lugares revisable, sin catálogo paralelo. No implementa esquema ni aplicación, no compara destino ni altera los siete CSV. La ejecución posterior está documentada en el [cierre de producción](docs/ejecucion-produccion-historia.md). La [etapa 3 de contratos y revisión ampliada](docs/revision-historica-ampliada.md) incorpora `--extended` y tres anexos de archivo/Lugares, verificados solo con fixtures ficticios, sin DB ni coincidencias actuales; el modo anterior de cuatro archivos se conserva. La [etapa 4 de esquema/aplicación archivística local](docs/aplicacion-archivistica-local.md) implementa 0010 y un escritor exclusivo de bases temporales, con pruebas SQL de integridad, idempotencia y ausencia de efectos. En esa etapa no se aplicó 0010 en beta; su ejecución posterior consta en el cierre de producción.

La [comparación autorizada de solo lectura con el destino](docs/comparacion-historica-destino.md) contrastó el lote real con padrón, lugares, esquema y marcas anteriores: 145 identificaciones con coincidencia única, catálogo de Lugares vacío, 0001–0009 coincidentes y 0010 pendiente. Los artefactos detallados permanecen privados; `aplicable=false`, sin importación ni escrituras remotas.

El módulo de Lugares tiene [prompts de implementación local por etapas](docs/modulo-lugares/prompts-implementacion.md), con gestión por Coordinación general, jerarquía e integración con convocatorias. La [etapa 1 de diseño y contrato](docs/modulo-lugares/diseno.md) está documentada y la [base local de modelo, jerarquía y permisos (etapa 2)](docs/modulo-lugares/base-y-permisos.md) está implementada y probada exclusivamente en PostgreSQL desechable. La [gestión de Lugares en Coordinación (etapa 3)](docs/modulo-lugares/gestion-coordinacion.md) ya incluye catálogo, ficha, alta, edición, estructura y estado, con CUA y persistencia ficticia local. La [integración local con convocatorias (etapa 4)](docs/modulo-lugares/integracion-convocatorias.md) permite elegir un lugar y conservar vínculo, ruta/versiones y etiqueta aprobada, con herencia por `location`. La [etapa 5 de logística y snapshots](docs/modulo-lugares/logistica-y-snapshots.md) incorpora revisión por campo y origen, aprobación pública y copias con procedencia, conservando personalizaciones y condiciones antiguas de bloques. La [etapa 6 local de fotografías](docs/modulo-lugares/fotografias.md) añade galería propia, reutilización explícita desde superiores, snapshots y protección de originales compartidos, con Graph simulado y CUA acotada. La [etapa 7 documenta la dependencia de funcionarios/contactos](docs/modulo-lugares/dependencia-funcionarios.md): falta el módulo maestro; la asociación no está implementada. La [auditoría integral local de etapa 8](docs/modulo-lugares/auditoria-final.md) registra 151 unitarias, 15 grupos de integración y CUA acotada sobre consumidores reales, sin cambios funcionales nuevos. La matriz visual ampliada y los contactos siguen pendientes. La ejecución archivística posterior consta en el [cierre de producción](docs/ejecucion-produccion-historia.md).

## Manual de despliegue y configuración

Las recomendaciones de producto y experiencia de uso están en la **[lista de mejoras pendientes](TODO.md)**, ordenadas por prioridad. La [auditoría de estado del TODO](docs/auditoria-estado-todo.md) contrasta pendientes, implementación y evidencia al 17/11/2026; distingue trabajo técnico completado de verificación visual, remota y decisiones institucionales pendientes.

Consultá el **[How to: desplegar y configurar la plataforma](docs/despliegue-y-configuracion.md)**. Incluye GitHub, Vercel, Neon, Entra ID, SharePoint, Microsoft Graph, Exchange Online, PowerShell, variables de entorno, permisos, diagnóstico de errores y el procedimiento futuro para dominio y remitente definitivo.

El manual registra qué se verificó en la beta y la configuración de reintentos de correo, además de los pendientes de aceptación, separación de bases por entorno y lanzamiento. El subdominio `voluntariado.asvocr.org` queda reservado para esa etapa.

## Configuración y seguridad

La [revisión de controles locales](docs/configuracion-y-seguridad.md) documenta validación por funcionalidad, diagnóstico sin secretos, módulos de servidor, demo local, enlaces revocables, límites de intentos y cabeceras. `npm run config:check` comprueba configuración local sin conectarse a base ni proveedores. Las [decisiones de retención y verificaciones de infraestructura](docs/seguridad-infraestructura-y-retencion.md) permanecen separadas: no hay borrado automático ni cambios de permisos efectivos.

La **migración 0004** se verificó primero en bases desechables y se aplicó a Neon de la beta el 13 de noviembre de 2026, durante la publicación autorizada. El demo exige Next en desarrollo, PostgreSQL/APP_URL loopback y ausencia de indicadores de despliegue; `npm run dev` escucha en 127.0.0.1. Un build de producción debe usar `ASVO_DEMO=0`, no las credenciales ficticias de las pruebas.

## Arquitectura

Next.js App Router y PostgreSQL. Las mutaciones pasan por acciones de servidor y las asignaciones se serializan por convocatoria. Auth.js usa Microsoft Entra ID de un solo directorio y permisos operativos en PostgreSQL vinculados al identificador del objeto del usuario. Vercel ejecuta Node.js y se conecta a Neon. Exchange Online transporta el correo mediante Graph con autorización limitada al buzón de beta. Los originales de fotos se guardan en una biblioteca privada de SharePoint; PostgreSQL conserva sus referencias y las versiones optimizadas que entrega la aplicación.

El módulo futuro de capacitaciones vinculará cada curso completado al UUID de la persona y a un catálogo. Guardará fecha, entidad, evidencia en SharePoint, verificador y vigencia. SCI y CBF de BRIF son ejemplos pendientes de confirmar con las unidades.

## Contratos heredados de operaciones

El [inventario y plan por familias](docs/inventario-contratos-heredados.md) distingue contratos activos, compatibilidad y resultados legítimamente distintos de FormResult. La auditoría inicial fue documental; la [etapa del informe del 70](docs/contratos-informe-70.md) ya se implementó y verificó localmente; C01 reauditada sin cambios funcionales adicionales. También se implementó la [etapa de enlaces privados del 70](docs/contratos-enlaces-70.md); las revisiones específicas de generación C05 y revocación C06 confirmaron que no requieren otra migración funcional. También quedó completada la frontera de [ActionModal y wrappers](docs/contratos-action-modal.md), con pruebas locales y CUA acotada. También se migró [PhotoDialog: preparación y persistencia](docs/contratos-fotografias.md), incluyendo C04 (errores de persistencia), reauditada sin requerir cambios funcionales adicionales. También se documenta la [etapa de destacada de portada](docs/contratos-destacada-portada.md). Se migraron también las [decisiones de inscripción y 70](docs/contratos-decisiones-inscripcion-70.md), conservando FIFO y los efectos de negocio vigentes. Se completaron además los [contratos de gestión antigua y compatibilidad](docs/contratos-gestion-antigua.md). También se completó [Crear serie manual](docs/contratos-serie-manual.md), conservando la semántica de repetición existente. La [auditoría final local E7](docs/auditoria-final-contratos-heredados.md) está ejecutada; las matrices visuales completas, CI remota y verificaciones de infraestructura siguen pendientes.

## Versiones soportadas

Next.js **16.x (Active LTS)**, con parche reproducible **16.4.5** fijado en package.json y lockfile. Webpack es la referencia del despliegue observado; CI conserva build/arranque Webpack y comprobación adicional de Turbopack. Los parches se revisan y validan antes de actualizar el pin; LTS no significa congelarlo indefinidamente. Ver [política de versiones](docs/politica-de-versiones.md).

## Decisiones del piloto

- Definir copias de seguridad, prueba de restauración, retención y exportaciones de Neon, y separar Preview de Production.
- Preparar dominio y buzón definitivos para lanzamiento; el acceso institucional y el buzón de beta ya están configurados.
- Confirmar vencimiento y datos accesibles para el 70, relevos y permisos de las administraciones de estación.
- Confirmar regla de traslape, cupo diario o por salida, cómputo de cancelación y excepciones de póliza.
- Revisar muestras anonimizadas del registro, Polizas y fuente de vigencias. Nombre Completo BD será derivado. Column 13 queda pendiente.

## Despliegue local

Ejecutá estos comandos desde la carpeta `coordinacion-asvo`. La validación local usa **Node.js 26.13.1, npm 11.7.0 y PostgreSQL 18.7**, con pines preparados para CI manual. Ver [versiones efectivas, comandos y límites](docs/validacion-node26-postgres18.md). Vercel está configurado en 26.x y el build observado usó 26.13.1 según el registro aportado por el usuario; el parche de las funciones no se comprobó. La primera CI remota y la matriz visual CUA siguen pendientes. El entorno de prueba funciona con `ASVO_DEMO=1` y `npm run dev`.

### Primera instalación en Mac con Apple Silicon

El entorno persistente usa Node 26.13.1, npm 11.7.0 y PostgreSQL 18.7 instalados dentro del proyecto. En una instalación nueva, prepará esos runtimes según [la guía de entorno local](docs/entorno-local-versiones.md). No se modifica el Node global. En esta Mac, el hook de `~/.zshrc` activa el entorno al entrar al proyecto y restaura PATH al salir. En otra instalación, o para activarlo manualmente:

```sh
source scripts/local-env.zsh
node scripts/ci/check-runtime.mjs
npm ci --ignore-scripts --no-audit --no-fund
```

Si todavía no existe `.env.local`, crealo:

```sh
cp .env.example .env.local
```

Si ya existe, editá el archivo conservando su configuración. Para la instalación persistente y el puerto 3031, usá:

```dotenv
DATABASE_URL=postgres://asvo:asvo@127.0.0.1:55431/postgres
APP_URL=http://localhost:3031
ASVO_DEMO=1
```

Iniciá PostgreSQL y aplicá el esquema:

```sh
npm run db:start
npm run db:setup
```

`db:start` usa `.local-postgres/runtime-18.7`, inicializa la base en el primer uso y comprueba la versión y el directorio del servidor activo. No usa silenciosamente el runtime anterior 18.6. Los datos quedan en `.local-postgres/data/` y el registro del servidor en `.local-postgres/postgres.log`. Conservá esa carpeta entre sesiones. Una instalación en `/private/tmp` puede desaparecer después de reiniciar el equipo.

### Datos de prueba

Prepará el registro ficticio, sus pólizas de prueba y los permisos de administrador y Coordinación general:

```sh
npm run db:seed:demo
```

Podés cargar además el calendario de noviembre de 2026 y el ejemplo de agrupaciones flexibles:

```sh
npm run db:seed:calendar
npm run db:seed:groups
```

Estos scripts requieren una base demo local y pueden repetirse sin duplicar los ejemplos identificados. El calendario también actualiza los bloques coincidentes de Robles-Kaufman. Las fechas y las vigencias de las pólizas están fijadas en los scripts. Las convocatorias vencidas siguen visibles en Coordinación y dejan de aparecer en el catálogo público.

### Iniciar la aplicación

```sh
npm run dev -- --port 3031
```

Abrí [Convocatorias](http://localhost:3031/) o [Coordinación](http://localhost:3031/coordinacion). En Coordinación podés usar **Entrar como coordinación** o **Entrar como administrador**. El script `demo-registro.mjs` asigna los permisos a ambas cuentas.

Para probar una inscripción:

1. Abrí una convocatoria vigente en una ventana privada. Usá una identificación de `scripts/registro-ficticio.csv`, como las del CSV. Los ejemplos legados con identificación `DEMO…` no satisfacen el formulario público actual de nueve dígitos; para ese flujo necesitás una ficha ficticia con identificación de nueve dígitos y cobertura adecuada. La póliza ficticia debe cubrir las fechas elegidas.
2. La inscripción queda **En revisión** y reserva cupo si hay disponibilidad. Si los cupos están cubiertos, queda en **Lista de espera**.
3. En la sesión de Coordinación abrí **Bandeja de prueba · Demo**. El mensaje muestra el estado y el enlace privado para consultar, editar o cancelar la inscripción. Abrí ese enlace en la ventana privada.
4. Coordinación puede confirmar sin motivo. Mover a espera, rechazar o cancelar requieren justificación. Al liberar un cupo, la siguiente solicitud en espera pasa a revisión y recibe un aviso. La persona movida manualmente a espera queda excluida de esa promoción inmediata.

### Volver a iniciar después de reiniciar el equipo

```sh
npm run db:start
npm run dev -- --port 3031
```

El esquema y los ejemplos se conservan. Cuando una actualización agregue tablas o columnas, ejecutá `npm run db:setup` con PostgreSQL activo.

Para detener Next.js, pulsá **Ctrl+C** en su terminal. Para detener también PostgreSQL:

```sh
.local-postgres/runtime-18.7/bin/pg_ctl -D .local-postgres/data -m fast stop
```

### Alternativa con Docker u otro PostgreSQL

Si elegís Docker Desktop, iniciá Docker antes de ejecutar:

```sh
docker compose up -d
```

El archivo `docker-compose.yml` usa PostgreSQL en `127.0.0.1:5432`, usuario y contraseña `asvo`, base `asvo` y PostgreSQL 18.7 y volumen persistente nuevo `asvo-data-pg18` montado en `/var/lib/postgresql`. El volumen antiguo `asvo-data` se conserva: sus datos de PostgreSQL 17 requieren migración explícita y no se montan directamente en 18. Docker no fue instalado ni ejecutado en esta actualización. Configurá:

```dotenv
DATABASE_URL=postgres://asvo:asvo@127.0.0.1:5432/asvo
APP_URL=http://localhost:3031
ASVO_DEMO=1
```

Después ejecutá `npm run db:setup`, cargá los ejemplos necesarios y levantá Next.js. Si usás otro servidor, seleccioná PostgreSQL 18.7 para coincidir con el pin y configurá `DATABASE_URL` con una base dedicada a pruebas y aplicá el mismo esquema. El comando `db:start` corresponde a la instalación integrada para Mac con Apple Silicon.

### Problemas habituales

| Mensaje o situación                   | Cómo continuar                                                                                                                                    |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ECONNREFUSED 127.0.0.1:55431`        | Ejecutá `npm run db:start`. Si falla, revisá `.local-postgres/postgres.log` y el puerto de `DATABASE_URL`.                                        |
| `command not found: docker`           | Usá la instalación persistente para Mac indicada arriba, o instalá e iniciá Docker Desktop si elegís esa alternativa.                             |
| Puerto 3031 ocupado                   | Elegí otro con `npm run dev -- --port PUERTO` y actualizá `APP_URL` para que coincida.                                                            |
| Catálogo sin convocatorias            | Revisá que las salidas estén abiertas, sean públicas y tengan inscripción vigente.                                                                |
| Faltan tablas o columnas              | Revisá `npm run db:plan`. Una base vacía usa `db:setup`; un esquema existente parcial necesita revisión antes de adoptar, sin forzar la baseline. |
| Desapareció la base de `/private/tmp` | Restaurá un respaldo o reconstruí los ejemplos con los scripts. Los cambios manuales requieren un respaldo para recuperarse.                      |

### Verificación y acceso institucional

`npm run check` verifica TypeScript y `npm run build` compila la aplicación. Las identidades ficticias y la bandeja de prueba funcionan en desarrollo. Para Entra, configurá un registro de aplicación de un solo directorio, el callback `/api/auth/callback/microsoft-entra-id` y su emisor. Aprovisioná el identificador de objeto aprobado con rol `admin` y configurá Graph para el buzón y la biblioteca de SharePoint autorizados.

## Operaciones independientes de base y correo

Ver [comandos, compatibilidad y verificación local](docs/operaciones-base-datos.md) y [migraciones numeradas, adopción y recuperación](docs/migraciones-numeradas.md). La fuente de verdad es `migrations/*.sql`; el antiguo `schema.sql` fue retirado. `npm run test:db:migrations` verifica el ejecutor en bases locales desechables. Las pruebas de esta separación se ejecutan con `npm run test:db:commands`: crean y eliminan una base local desechable y bloquean solicitudes externas. No requieren credenciales Graph.

## Pruebas separadas y cobertura

- `npm run test:unit`: 103 pruebas en la última evidencia registrada, incluidas las 20 de navegación; sin `.env`, base, red ni credenciales.
- `npm run test:unit:coverage`: LCOV y resumen por módulo en `coverage/`, sobre un denominador explícito de 36 módulos puros; no mide toda la plataforma.
- `npm run test:contracts`: cinco inventarios/contratos (fronteras, autorización, Auth.js y correo), sin proveedores reales.
- `npm run test:ci`: siete comprobaciones de la pipeline, separadas de las unitarias del dominio.
- `npm run test:integration`: 23 grupos sobre bases locales desechables, con destino protegido y limpieza al finalizar. Requiere `.env.local` demo local y permiso para crear bases.
- `npm run test:integration -- --only=summary`: ejecuta un grupo concreto con el mismo aislamiento.

Ver [inventario y comandos](tests/README.md) y [medición inicial, exclusiones y umbrales propuestos](docs/pruebas-y-cobertura.md). Los scripts antiguos de integración ya no aceptan la base de uso diario: ejecutalos mediante el grupo correspondiente. TypeScript, compilación y navegador siguen siendo comprobaciones separadas.

## Correos de inscripción

Los mensajes nuevos usan una plantilla HTML con el logo de ASVO, los colores de la plataforma, saludo por nombre, estado, detalles de participación y botón **Ver mi inscripción**. El texto se adapta a revisión, espera, confirmación, rechazo y cancelación. Los correos de cancelación conservan estado y motivo, pero no incluyen botón ni enlace privado y no generan un nuevo enlace de gestión. El logo usa la URL pública de `APP_URL`; algunos clientes pueden bloquear imágenes externas, por lo que se incluye texto alternativo. La cola conserva también el texto plano y los mensajes anteriores siguen enviándose como texto. Aplicá el esquema antes de desplegar esta versión para agregar `registration_mail_outbox.html_body`. La bandeja demo sigue mostrando la versión de texto. Verificá la plantilla con `node scripts/test-mail-template.mjs`.

Cada recepción y actualización genera un correo con estado, mensaje y enlace privado. En modo demo se consulta en **Bandeja de prueba · Demo**. En producción se usa Exchange Online mediante Graph. Los mensajes quedan en una cola persistente dentro de la misma transacción que cambia la inscripción.

La aplicación intenta enviarlos después de cada operación. Si falla Graph, quedan pendientes de reintento. Para procesar la cola cada minuto, mantené un proceso de correo activo con `npm run mail:worker`, usando las variables de entorno del despliegue. En un servicio que ya inyecta las variables, usá `node scripts/mail-outbox.mjs --watch`. En Vercel, `vercel.json` programa `/api/cron/correos` diariamente a las 12:00 UTC (6:00 a. m. de Costa Rica), compatible con Hobby. Para activarlo, configurá `CRON_SECRET` en Production y desplegá el código. La ruta exige autorización Bearer y rechaza demo/Preview. Consultá la [configuración y verificación del cron](docs/despliegue-y-configuracion.md#10-cola-y-reintentos-de-correo). La ejecución diaria es de respaldo; un envío fallido puede esperar al siguiente día. Para un reintento local puntual, usá `npm run mail:retry`. Los intentos de envío mantienen el orden por inscripción; esto no garantiza el orden de entrega en el buzón. La evidencia de aceptación se registra antes de proyectar `sent_at`; si esa proyección falla se recupera sin reenviar. Los resultados inciertos quedan detenidos para revisión explícita (`npm run mail:review`), sin reintento ciego. Aceptación no significa entrega. Ver [intentos, recuperación y revisión de correo](docs/resultados-de-correo.md). Requiere la migración 0003 antes del despliegue, con los workers antiguos detenidos.

`npm run db:setup` y `db:migrate` ejecutan únicamente las migraciones numeradas de estructura y catálogo operativo. Usá `db:status` o `db:plan` para consultar sin escrituras; una base existente sin registro requiere `db:adopt -- --apply` después de verificar su compatibilidad. No transforma inscripciones, carga ejemplos, crea avisos/enlaces ni procesa correo. Para una base anterior, las transformaciones históricas se ejecutan por separado con `npm run db:migrate:history -- --apply`, previa revisión de la [guía de operaciones de base](docs/operaciones-base-datos.md); conservan sus marcas y no generan comunicaciones. `--demo` en `db:setup` ahora se rechaza antes de conectar: usá `npm run db:seed:demo`. La prueba local `npm run test:registration` comprueba concurrencia, reservas, promociones, motivos, correos demo y enlaces privados, y elimina sus propios datos al terminar. Requiere Node.js 22.18 o posterior con soporte de TypeScript nativo.

Cuando una persona cancela su inscripción desde el enlace privado, se encola un aviso al buzón `GRAPH_SENDER` (el mismo remitente configurado; en beta, el buzón de Coordinación de pruebas). Incluye persona, salida, fechas, motivo y enlace institucional que exige iniciar sesión. El aviso usa la cola persistente y sus reintentos. La persona recibe su cancelación sin enlace privado.

Coordinación puede confirmar una inscripción cancelada desde **Gestionar → Confirmar cupo**. Se vuelven a revisar póliza, unidad, duplicados y disponibilidad, respetando la lista de espera existente. La salida debe estar abierta o confirmada; no se reactivan inscripciones rechazadas por esta vía. La operación se audita y envía una nueva confirmación a la persona con enlace privado; no recupera automáticamente una asignación anterior de 70.

## Criterios provisionales y alcance

El cupo se cuenta por salida. Las solicitudes en revisión y confirmadas ocupan cupo. Las solicitudes en espera, rechazadas o canceladas quedan fuera del contador. Las sugerencias enlazan periodos inclusivos por cadena de traslapes. El registro de decisiones de agrupación guarda una nota auditada. La advertencia de cancelación usa horas hacia atrás desde la medianoche de la fecha de llegada solicitada en Costa Rica. Una póliza solo habilita confirmación si su verificación cubre ambas fechas. Los enlaces de gestión duran al menos 72 horas y permanecen vigentes hasta siete días después del fin de participación o de la salida, lo que sea posterior.

La importación inicial usa CSV de identidad básica. La ficha tiene campos adicionales para ampliar el mapeo con la muestra de ASVO. La hoja Polizas se concilia a partir de un CSV con encabezados provisionales. Los grupos pueden separarse en salidas propias. Si una persona cambia las fechas de una inscripción confirmada, vuelve a revisión y conserva su reserva. La plataforma incluye fotos en SharePoint, asignación del 70, resumen privado e informe de salida; las pruebas de aceptación pendientes se registran en el manual.

## Identidad visual

La interfaz usa la paleta principal ASVO del libro de marca, página 1. Los colores se centralizan en `app/style.css`. El logotipo, la fotografía de portada y el tratamiento tipográfico toman como referencia el portal de pólizas. El gris verdoso de superficies secundarias es una adaptación de interfaz.

## Administración

La pestaña **Administración** (`/coordinacion/administracion`) aparece únicamente para usuarios con rol `admin` y concentra accesos del personal, importación del registro y conciliación de pólizas. Está separada de Convocatorias de salida y Voluntariado. Las cuentas solo administradoras se redirigen allí desde `/coordinacion`; las que también coordinan conservan ambas opciones de navegación.

## Modales de Coordinación

Actualizar unidades, Corregir ficha, Verificar póliza y Crear salida para un grupo usan modales en desktop y celular, con Cancelar y Guardar, confirmación al descartar cambios y conservación de datos ante errores. Corregir ficha agrupa identidad/contacto, ubicación, emergencia y trayectoria. Los permisos se verifican en el servidor. Transporte, restricciones, informes y solicitud de apoyo conservan el desplegable en desktop y el modal en celular; los filtros y acciones de tablas mantienen su presentación por dispositivo.

## Fotos de convocatorias

Si ya tenés una base local, ejecutá `npm run db:setup` para agregar la tabla de fotos. En Coordinación, abrí una salida y buscá **Fotos de la convocatoria**. Pulsá **Agregar foto** para abrir el mismo modal en desktop y celular: elegí Galería o Subir nueva, revisá la miniatura y completá descripción y crédito. Al agregarse correctamente se cierra; si falla conserva la selección y los datos. **Editar foto** reutiliza ese modal para corregir los datos. En una convocatoria nueva las fotos quedan seleccionadas en el formulario hasta publicar; en una existente se guardan al agregarlas. Los cambios de descripción y crédito de una copia de galería no modifican su origen. Adjuntá entre una y seis fotos autorizadas para publicación, una por vez. Se aceptan JPG, PNG y WebP de hasta 3 MB por archivo. La primera es la portada. Podés cambiarla, ordenar las fotos o retirarlas desde la misma sección.

El modo de prueba conserva en PostgreSQL las versiones WebP para tarjeta y ficha. Fuera de ese modo, configurá `SHAREPOINT_PHOTO_DRIVE_ID` y `SHAREPOINT_PHOTO_FOLDER_ID` junto con las credenciales Graph. La identidad de Graph necesita permiso de escritura en la carpeta privada asignada. El portal entrega las versiones optimizadas de las fotos vigentes de convocatorias abiertas. Retirar una foto la oculta del portal y conserva el original en SharePoint. Las convocatorias que ya estaban abiertas siguen disponibles y pueden recibir su portada desde Coordinación.

### Agregar inscripciones desde Coordinación

En el detalle de una salida abierta o confirmada, elegí **Inscripciones → Agregar persona**. Buscá por nombre, identificación o correo, seleccioná la persona y completá sus fechas y logística. Las fechas se precargan con el periodo de la salida y se pueden ajustar cuando es flexible.

La incorporación verifica unidad, correo, póliza vigente para todo el periodo y ausencia de otra inscripción activa. Se registra en revisión cuando hay cupo o en lista de espera cuando está completo, respetando el orden de recepción. Se envía el correo habitual con el enlace privado y se registra al coordinador responsable. La confirmación posterior se realiza desde **Gestionar**. Coordinación puede incorporar personas después de la fecha límite pública mientras la salida esté abierta o confirmada.

### Editar una inscripción desde Coordinación

En **Gestionar → Editar inscripción**, abrí el modal para modificar fechas y datos de transporte, alimentación, interés en ser 70 y observaciones. Disponible en el detalle de la salida y en Solicitudes de inscripción para registros en revisión, espera o confirmados de salidas abiertas o confirmadas. La identidad y el estado se gestionan por separado.

Si cambian las fechas de una inscripción confirmada, conserva su cupo y vuelve a revisión; se retira la asignación de 70 y se revoca su enlace de resumen hasta que se vuelva a confirmar y asignar. La edición verifica unidad y cobertura de póliza, conserva el orden en lista de espera, registra al coordinador y notifica por correo. No permite sobrescribir una inscripción modificada mientras el modal estaba abierto.

### Resumen de Coordinación

`/coordinacion` es la entrada principal para personas con permisos de coordinación. **Convocatorias de salida** se encuentra en `/coordinacion/convocatorias`; Administración conserva su acceso independiente.

Resumen reúne **Requiere atención** (inscripciones en revisión, próximas salidas sin 70 e informes pendientes) y **Próximas salidas**. Las acciones de inscripción regresan al dashboard conservando filtros. El filtro por unidad respeta los permisos; el periodo de 7, 14 o 30 días afecta las salidas próximas y sin 70. Las revisiones y los informes incluyen todos los pendientes, con hasta 100 registros visibles por categoría y conteo total. La pestaña inicial prioriza salidas que comienzan hoy/mañana y luego informes; si hay preferencias guardadas, se restaura la selección del coordinador.

Los informes se consideran pendientes desde el día siguiente al final de la salida, sin calificarlos como atrasados: se espera un informe por cada 70 confirmado asignado, conforme al modelo actual. Las salidas finalizadas sin 70 ni informes señalan que falta definir responsable. Se excluyen canceladas y borradores. Las preferencias de unidad, periodo y pestaña se guardan en este navegador por usuario, sin almacenar datos de voluntariado.

Prueba local del dashboard: `npm run test:integration -- --only=summary`. Usa registros temporales y verifica permisos, periodos, estados, asignación de 70 e informes.

### Seguimiento de informes y recordatorios

En **Resumen → Informes pendientes** se muestran los 70 confirmados de cada salida, quién presentó el informe, vigencia del enlace y último recordatorio (fecha, identificador del coordinador y estado enviado/pendiente/cancelado). Las salidas sin responsable se distinguen y no ofrecen envío. **Enviar recordatorio** abre un modal con destinatario, asunto y mensaje para revisión; no envía nada hasta confirmar.

La cola habitual registra los correos y reintenta los fallidos. No se permite otro recordatorio mientras uno esté pendiente. Antes del envío se comprueba que la salida terminó, el 70 y su correo continúan vigentes, el enlace sigue habilitado y el informe no se presentó. Si dejó de corresponder, el correo se marca cancelado sin enviarlo. Un recordatorio posterior puede reutilizar un enlace recuperable con más de un día de vigencia; de lo contrario crea uno de siete días sin revocar otros enlaces válidos. En demo se registra en Bandeja de prueba, sin enviar correos reales.

**Estructura requerida:** `report_reminders` y `registration_mail_outbox.cancelled_at`, incluidas en la baseline numerada. Para una base existente, seguí el plan y la adopción verificada de la [guía de migraciones](docs/migraciones-numeradas.md). No se actualiza Neon automáticamente desde la aplicación.

### Borrador y finalización del informe del 70

**Guardar borrador** conserva campos incompletos y la selección provisional de asistentes para retomarlos con un enlace privado vigente. No confirma asistencia ni completa la tarea: el dashboard y los recordatorios siguen considerando pendiente el informe. **Finalizar informe** exige todos los campos obligatorios y la confirmación de asistencia, registra la fecha definitiva y bloquea futuras ediciones, incluso desde pestañas antiguas o con `?editar=1`. En la guía del 70 aparece «Continuar borrador» o «Consultar informe», según el estado.

La baseline numerada incorpora `outing_reports.status` y permite fechas vacías solo durante el borrador. Los informes existentes conservan su estado; los que precedían a esa columna fueron tratados como finalizados por la actualización original. Las bases existentes requieren el plan y la adopción verificada antes de futuras migraciones; no se aplica esta actualización automáticamente a beta.

En el detalle de una salida terminada, **Inscripciones → Gestionar** ofrece **Recordar informe de salida** para una persona confirmada y asignada como 70 cuyo informe aún no esté finalizado. Reutiliza el modal y el envío de Resumen; bloquea duplicados cuando hay correo pendiente y muestra el acceso **Ver informe finalizado** cuando corresponde. Funciona también para salidas completadas sin habilitar la edición de inscripciones cerradas.

### Logística específica de cada bloque

Crear y editar una convocatoria incluye **Transporte**, **Alimentación** y **Hospedaje**: textos opcionales de hasta 5000 caracteres cada uno, públicos para las personas voluntarias. Se guardan por bloque y se copian al clonar o separar una agrupación. No se sobrescriben al editar datos comunes de la serie. La logística general existente se conserva como indicaciones adicionales.

Los campos se muestran en la convocatoria pública, en Logística e Información de Coordinación, en la guía privada del 70 y en el comunicado para WhatsApp. Las condiciones de la salida se distinguen de las ofertas de transporte y restricciones alimentarias personales. Los campos no completados indican «Por confirmar con Coordinación».

Esta versión agrega `outings.transport_details`, `food_details` y `lodging_details`. Estos campos y la estructura de borradores forman parte de la baseline numerada; una base anterior incompatible requiere una actualización revisada antes de poder adoptarla.

### Historial de inscripción

**Gestionar → Ver inscripción** muestra el detalle y su historial desde la salida, Solicitudes de inscripción y Resumen. Está disponible también en registros cancelados y salidas cerradas, como consulta sin habilitar edición. Se carga al abrir el panel, verificando permisos de la unidad en el servidor.

La línea de tiempo reutiliza auditoría: fecha/hora de Costa Rica, responsable registrado, acción, motivo y cambios anteriores/nuevos para ediciones posteriores a esta versión. Los correos se presentan por separado con destinatario, fecha, estado pendiente/enviado/cancelado e intentos. «Enviado» significa aceptación de Microsoft, no lectura. El historial no devuelve cuerpos de correo, enlaces privados ni tokens.

Los datos antiguos no se reconstruyen por suposición. Los correos demo nuevos quedan vinculados por `demo_mail.registration_id` y `created_at`; los anteriores pueden no tener vínculo o fecha. Las columnas y los índices de consulta están en la baseline numerada; consultá el plan antes de aplicar cambios a una base existente.

### Trayectoria y participaciones de voluntariado

La ficha incluye salidas, fechas inscritas, estado de inscripción, asistencia según informes finalizados y responsabilidad como integrante o 70. Presenta totales por salida única: participación confirmada, salidas con informe finalizado como 70, informes pendientes a su cargo y última salida con participación acreditada. Los borradores no acreditan asistencia ni completan informes pendientes. Las asignaciones actuales de 70 se distinguen de responsabilidades documentadas en informes finalizados.

Si los informes discrepan para una misma persona y salida, se muestra «Asistencia por conciliar» y la salida se excluye del total acreditado. Varias inscripciones o informes coincidentes no duplican el conteo. Las fechas inscritas y publicadas no se presentan como fechas reales individuales ni se convierten en horas o días trabajados.

Coordinación general puede abrir la salida y consultar la inscripción e historial desde la ficha. Administración conserva la consulta de trayectoria sin enlaces a operaciones para las que no tenga permiso. La tabla se convierte en lista compacta en celular. La ausencia de registros históricos no equivale a ausencia de participación previa en ASVO. Esta función no requiere migración de base de datos.

Prueba local: `npm run test:integration -- --only=volunteer-participation`.

### Conciliación de asistencia

En **Salida → Herramientas → Asistencia**, Coordinación revisa los casos con informes finalizados contradictorios. El modal muestra responsables de los informes, sus periodos, fechas de finalización y observaciones. Permite **Participó**, **No participó** o **Mantener pendiente**, con motivo obligatorio. Se puede revisar una resolución previa: se agrega una versión nueva y se conserva el historial de decisiones, motivos, responsables y fechas.

La resolución se guarda por persona y salida, con la evidencia revisada, sin modificar informes originales. Participó acredita una sola salida; No participó no la acredita; Mantener pendiente la deja fuera del total. Si llega otro informe finalizado concordante, se conserva la resolución. Un informe nuevo contradictorio o una modificación de la evidencia revisada vuelve a exigir revisión. Se comprueba también que los informes no hayan cambiado mientras el modal estaba abierto. La resolución queda auditada en la salida y en sus inscripciones.

Requiere `attendance_resolutions`, la vista `volunteer_attendance_evidence` y la función de vigencia de resoluciones, incluidas en la baseline numerada. Verificá el plan y la compatibilidad de la base antes de un despliegue. Las pruebas están en `scripts/test-volunteer-participation.mjs`.

## Editor de un bloque de convocatoria

«Editar salida» abre un editor de cinco secciones: Información general, Fechas y cupos, Participación y logística, Fotos y Publicación. En desktop se navega desde la columna lateral; en celular, desde un selector en modal. La barra fija permite guardar o descartar el conjunto de cambios.

Los campos heredados indican su origen y pueden personalizarse por bloque. La solicitud de apoyo y el plan de trabajo son datos comunes; si afectan varios bloques, requieren confirmación y permiso sobre todos ellos. Las fotos nuevas, selección de galería, portada y metadatos permanecen pendientes hasta guardar. Completar, cancelar o eliminar se encuentran en Publicación → Acciones de la convocatoria y requieren guardar o descartar antes los cambios pendientes.

El servidor valida conjuntamente fechas, cierre, cupos, motivos, permisos, herencia y fotos antes de actualizar la base en una transacción. Una versión de la ficha detecta ediciones concurrentes. Los errores conservan el formulario y seleccionan la sección que requiere corrección. No requiere una migración de base de datos. Prueba local: `npm run test:integration -- --only=outing-editor`.

El formulario de nueva convocatoria y de nuevo bloque utiliza las mismas cinco secciones, navegación lateral/selector móvil y barra fija para publicar o descartar. Conserva la vinculación a convocatoria de origen, los periodos múltiples, las fotos y el resumen de publicación. Los errores abren su sección y conservan los datos. Guardar como borrador permanece como alternativa opcional dentro de Publicación.

## Navegación por secciones en Coordinación y el informe del 70

El patrón de secciones se replica en la edición de datos comunes de una convocatoria en serie, la creación de series manuales, Administración y la ficha de voluntariado. En desktop se usa navegación lateral (pasos compactos en las importaciones); en celular, un selector en modal. Las secciones permanecen montadas para conservar los datos y las selecciones al navegar.

- **Convocatoria en serie:** información general, solicitud de apoyo, participación/logística, fotos y bloques/revisión. Guardado único con selección explícita de campos y alcance de herencia. Los errores mantienen el formulario.
- **Serie manual nueva:** información de la serie, selección de salidas y revisión. Conserva búsqueda y selección entre secciones.
- **Administración:** accesos, importación de voluntariado y conciliación de pólizas. Cada importación separa cargar, revisar y confirmar; no escribe datos en la previsualización. Tras aplicar, limpia la carga y muestra una franja de confirmación. Los permisos se verifican en servidor.
- **Ficha de voluntariado:** información personal, participaciones, unidades, pólizas e incidentes. Conserva los permisos y acciones existentes; no agrega un guardado global a una ficha de consulta.
- **Informe del 70:** datos de la gira, labores/acciones, asistencia, observaciones y revisión final. La barra fija conserva Guardar borrador y Finalizar informe. Los errores abren su sección. Un borrador sigue pendiente y no acredita asistencia; el informe finalizado conserva el bloqueo de edición.

Estos cambios no requieren migración de base de datos. Se verificaron navegación desktop/celular, conservación de campos tras errores y cambio de sección, un borrador del 70, y previsualización/aplicación de un CSV ficticio en la base demo local.

## Confirmaciones de Coordinación

El layout monta `ConfirmationProvider`, que mantiene una sola franja superior durante cinco segundos. Los componentes existentes publican mensajes mediante `StatusRibbon`; fuera de Coordinación conserva su funcionamiento independiente. Una confirmación nueva reemplaza la anterior y reinicia el temporizador. El proveedor permanece montado al cerrar modales o navegar dentro del portal.

`ActionModal` acepta `successMessage` y muestra la confirmación únicamente al recibir `saved: true`. Los modales de ficha, unidades, póliza y asistencia tienen mensajes específicos. Los flujos existentes de inscripciones, importaciones, fotos y recordatorios reutilizan la misma franja. Las acciones con redirección pueden usar el parámetro `confirmacion`, interpretado por `ConfirmationFromUrl` mediante una lista cerrada de mensajes; se consume conservando los demás parámetros y el ancla. Los resultados de redirección ya existentes mantienen sus confirmaciones.

Se revisaron creación individual y por periodos, clonación, edición individual/común, fotos, agrupaciones, completar/cancelar/eliminar, portada, gestión/edición/alta de inscripciones, ficha, unidades, pólizas, incidentes, permisos, importaciones, recordatorios y enlaces privados. La creación de una serie manual vuelve a su vista de Coordinación para mostrar la confirmación. Los mensajes de correo distinguen registro para envío de entrega efectiva. Los fallos de guardado o copia permanecen como errores; no se convierten en confirmaciones temporales. No se notifican como guardado los cambios locales de fotos que todavía requieren guardar la convocatoria.

Verificación local: guardado de ficha ficticia sin cambiar sus datos, modal cerrado tras éxito, una sola región de confirmación, ocultamiento automático y repetición del mismo mensaje. Un año inválido conserva el modal y su valor, sin confirmación de éxito. Revisado en desktop y celular; TypeScript y compilación de producción correctos. No se enviaron correos reales ni se modificó la base beta durante estas pruebas.

## Base compartida de errores por campo

Implementada la primera etapa en **Corregir ficha**, con validación compartida entre navegador y servidor, errores múltiples, mensajes accesibles junto al control, resumen navegable y conservación de datos. `ActionModal` mantiene compatibilidad con los demás formularios. El contrato, la integración y las comprobaciones se documentan en [Errores de formularios](docs/errores-de-formularios.md). Prueba: `node scripts/test-form-feedback.mjs`. Los demás formularios se migrarán en etapas posteriores.

La segunda etapa extiende los errores por campo a inscripción pública, edición y cancelación mediante enlace privado. Conserva datos ante errores y los avisos importantes de identificación/póliza, mantiene la recepción en modal sobre la PDP y evita nuevas notificaciones ante reintentos idénticos de edición o cancelación. Prueba local con rollback y sin red real: `npm run test:integration -- --only=public-registration`. Ver detalles en la misma guía.

Errores por campo en Coordinación: agregar/editar inscripciones, decisiones, recuperación y creación desde agrupaciones usan la base compartida. Patrón y pruebas locales en [Errores de formularios](docs/errores-de-formularios.md).

Registro y Administración también usan errores por campo: pólizas, unidades, incidentes, conciliación de asistencia, permisos e importaciones CSV. Las importaciones requieren previsualización y confirmación explícita; ver el [patrón y comprobaciones](docs/errores-de-formularios.md).

Los editores de convocatorias, bloques, series, fotos, informe del 70 e invitaciones también comparten los errores por campo y el resumen navegable. Ver [patrón y pruebas de formularios](docs/errores-de-formularios.md).

### Revisión de formularios y errores

El [inventario de formularios activos y auditoría integral](docs/auditoria-errores-formularios.md) registra qué se verificó, las correcciones de teclado/foco/celular, los filtros de fechas y las limitaciones pendientes. El [patrón compartido](docs/errores-de-formularios.md) explica cómo integrar formularios nuevos.

Verificación local de esta revisión: `npm run test:integration -- --only=form-audit`. Exige una base demo en localhost, bloquea red real y revierte sus cambios. Complementar con las regresiones enumeradas en la auditoría, `npm run check` y `npm run build`. No ejecutar estas pruebas contra beta/producción.

La [conservación del contexto de navegación](docs/contexto-de-navegacion.md) cubre Resumen (bandejas y próximas salidas), Logística (transporte y alimentación), Solicitudes, Convocatorias y series, Voluntariado, Informes, inscripciones de una salida y participaciones de una persona. Resumen conserva sus criterios existentes y Logística recupera su desglose abierto, también en el modal móvil. Conserva criterios y posición en recorridos de varios niveles; incluye conservación tras guardados confirmados, selección del siguiente registro si desaparece y corrección de páginas fuera de rango.

La [auditoría integral de navegación](docs/auditoria-contexto-navegacion.md) documenta los recorridos cubiertos, pendientes y límites. Pruebas aisladas: `npm run test:navigation:unit`; cobertura de los módulos puros: `npm run test:navigation:coverage`. La suite de navegador usa CUA y tiene [instrucciones propias](tests/navigation/README.md). Por privacidad, los regresos que contienen búsquedas libres viven solo en memoria y no sobreviven a recargar el detalle.

La [guía de validación de entradas y resultados](docs/validacion-de-entradas.md) documenta las reglas compartidas entre inscripción pública, gestión privada y Coordinación, además de los límites de confianza de FormData, fotografías, CSV y Graph. Verificada con las suites locales aisladas; no requiere cambios de esquema.

La [matriz de autorización](docs/autorizacion.md) documenta rol, unidad, recurso y capacidades privadas, con inventario verificable de acciones/handlers (`npm run test:authorization:inventory`). Las políticas compartidas conservan la separación entre Administración y Coordinación y se verifican con datos ficticios locales.

La [guía de transiciones](docs/transiciones-de-estado.md) describe estados, actores, motivos, auditorías y avisos de convocatorias, inscripciones e informes. Las decisiones compartidas mantienen las transacciones existentes y se prueban con fallos de outbox/auditoría en bases locales desechables (`npm run test:integration -- --only=workflow-transitions`). No se añaden restricciones ni conversiones automáticas de estados históricos.

### Carga y compensación de fotografías

Creación y edición separan autorización, preparación, Graph y confirmación corta con revalidación. Consultá [flujo, reintentos, limpieza y pruebas](docs/carga-de-fotografias.md). **Aplicar la migración 0002 antes de desplegar el flujo original; la extensión local de Lugares requiere además 0009 antes del código y del compensador actualizado** (ver [etapa 6](docs/modulo-lugares/fotografias.md)). `npm run photos:cleanup:plan` consulta la bitácora; `npm run photos:cleanup` ejecuta compensación explícita de originales nuevos no referenciados. No se activó un cron de fotos ni se cambió el proveedor o la caché pública.

### Acciones por funcionalidad

La interfaz de Coordinación usa `app/actions/{outings,series,registrations,reports,volunteers,communications,session,administration}.ts`. `app/staff-actions.ts` conserva únicamente adaptadores compatibles. Consultá [organización, transacciones, compatibilidad y pruebas](docs/organizacion-por-funcionalidad.md). La reorganización no requiere migración ni cambia la cola/cron. `npm run test:integration -- --only=functional-actions` verifica los casos de uso; la suite completa incluye la auditoría de límites y ciclos.

## Integración continua preparada y equivalencia

La [auditoría de CI y equivalencia](docs/ci-y-equivalencia.md) inventaría la refactorización, las pruebas ejecutadas y sus límites. El workflow local `.github/workflows/ci.yml` separa calidad, unitarias, contratos, integración, build y seguridad; tiene únicamente disparo manual. **Publicado posteriormente con autorización, manteniendo solo disparo manual; primera ejecución remota pendiente.** La suite de navegador conserva su dependencia de CUA y no se presenta como CI autónomo.

Comandos adicionales: `npm run lint`, `npm run format:check`, `npm run test:ci`, `npm run ci:typecheck`, `npm run ci:install:verify`, `npm run security:secrets` y `npm run security:dependencies`. Para CI sin dotenv: `npm run test:integration:ci`, con `CI_DATABASE_URL` exclusivamente local y sin variables Auth/Graph/SharePoint heredadas. No usar credenciales beta. La primera ejecución Linux/contenedor, runtime LTS y verificación visual completa siguen pendientes antes de activar protecciones de repositorio.

## Evolución de arquitectura y próximas solicitudes

La [reevaluación de refactorización](docs/reevaluacion-refactorizacion.md) contrasta implementación, evidencia histórica y pendientes concretos; evita repetir como deuda las bases ya resueltas. Los [lineamientos de implementación](docs/lineamientos-implementacion.md) indican qué reutilizar y cuándo extender o crear una pieza. Las [plantillas breve y completa](docs/plantillas-solicitudes-codigo.md) sirven para solicitar cambios y módulos nuevos, con un ejemplo de Lugares que todavía requiere decisiones de producto.

Esta revisión fue documental: solo repitió tres auditorías estáticas, sin DB, builds, navegador ni proveedores. Los resultados de pruebas indicados arriba pertenecen a las etapas registradas; CI remoto, runtime LTS, CUA/lectores e infraestructura conservan sus pendientes. No se modificaron AGENTS.md ni reglas de Codex.

La [revisión de consumidores compartidos](docs/consumidores-compartidos-resultados.md) documenta tipos, ocho productores activos, compatibilidad conservada y evidencia local del 16/11/2026.

La [auditoría de utilidades y acciones de formularios](docs/auditoria-utilidades-formularios.md) evalúa abstracciones, usos indirectos y simplificaciones futuras. Recomienda conservar `updateFieldError`; las propuestas no modifican la implementación ni implican publicación.

Auditoría E7: 104 unitarias, 23 grupos SQL protegidos, tipos/contratos, instalación reproducible, builds Turbopack/Webpack y CUA acotada desktop/móvil. El [informe final](docs/auditoria-final-contratos-heredados.md) separa evidencia, compatibilidad y pendientes antes de publicar.

Se implementó localmente la [frontera de Agregar/Editar inscripción](docs/contratos-agregar-editar-inscripcion.md): alta con estado requerido, resultados validados y errores conjuntos, con pruebas SQL y CUA acotadas. Las restantes propuestas se siguen por etapa en TODO; la reducción de superficie interna se documenta debajo.

La [auditoría de comportamiento de Agregar/Editar](docs/auditoria-agregar-editar-inscripcion.md) amplía la evidencia con fallos posteriores al commit, doble clic, foco y posición desktop/móvil. No encontró otro defecto funcional confirmado; conserva pendientes la matriz de listados reales, lectores/dispositivos y CI remota. Una respuesta rechazada no garantiza que el guardado no haya ocurrido.

La [etapa 2 de superficie interna](docs/superficie-interna-formularios.md) retira un import sin uso y hace internas focusFormField/FieldError, conservando su implementación, los contratos de tipos y la compatibilidad. La auditoría posterior confirmó equivalencia, referencias y nueve módulos intactos; repitió tipos, 107 unitarias, contratos, calidad y build aislado sin hallazgos funcionales. Sin nueva prueba visual (composición intacta) ni publicación.

La [etapa 3 de ActionModal](docs/feedback-action-modal.md) consume directamente los errores ya validados, sin cambiar contratos ni flujos de éxito. Verificada con 108 unitarias, tipos/contratos/calidad/build y CUA local/controlado desktop/móvil, incluidos archivo, reintento y posición en lista sintética; límites de accesibilidad y persistencia documentados. Sin publicación.

Su auditoría posterior confirmó equivalencia exacta fuera de esa expresión, sin hallazgos funcionales adicionales. Repitió las comprobaciones y CUA con 75 observaciones nuevas, separadas de la evidencia anterior; mantiene explícitos los controles no ejecutados.

La [auditoría UI/UX de Coordinación](docs/auditoria-uiux-coordinacion.md) reproduce los botones amarillos de PhotoDialog por pérdida del alcance visual en su portal. Incluye comparación con componentes actuales, marca, inventario, medidas, accesibilidad y plan acotado. La [actualización local del modal de fotos](docs/actualizacion-modal-fotos.md) implementa UX01/UX02 y documenta pruebas, capturas y límites; no completa la matriz de todos los consumidores.

La [revisión de otros modales y paneles](docs/revision-modales-paneles.md) conserva las variantes vigentes, homologa los campos del panel y corrige foco y bloqueo del descarte; incluye inventario, capturas, pruebas y cobertura pendiente.

La [reauditoría del bloqueo de fotos del 17/11/2026](docs/actualizacion-modal-fotos.md#reauditoría-del-bloqueo--17-de-noviembre-de-2026) confirma pending, conservación y reintentos con evidencia nueva, sin otra modificación funcional.

La [evaluación de contraste de controles de Coordinación](docs/contraste-controles-coordinacion.md) confirma 1,43:1 antes y 4,89:1 después en campos sobre blanco; conserva bordes decorativos, errores, controles nativos y portal público, con criterios W3C y límites explícitos.

La [auditoría de foco de Gestionar](docs/auditoria-foco-gestionar.md) verifica consumidores reales de inscripciones y series, edición y recordatorios. Corrige el reemplazo de un foco válido tras guardar, conservando posición, criterios y fallbacks; incluye evidencia CUA y pruebas separadas de restauración.

La [matriz visual de consumidores de Coordinación](docs/matriz-visual-consumidores.md) organiza 43 recorridos y 86 combinaciones desktop/celular, con [celdas detalladas](docs/matriz-visual-consumidores.json), evidencia histórica por método y orden de ejecución por riesgo. Está en ejecución parcial por familias: no completa la matriz visual, lectores hablados, dispositivos físicos ni infraestructura.

La [ejecución visual de registro, asistencia y Administración](docs/matriz-visual-registro-administracion.md) cubre ocho recorridos desktop/celular con rutas, autorización y persistencia locales reales, fallos externos simulados y evidencia por celda. Corrige CSV multipart y navegación de etapas; conserva pendientes explícitos de contexto extendido, teclado exhaustivo, PostgreSQL 18.7 y matrices externas. Sin publicación.

La [ejecución visual de convocatorias, series y fotografías](docs/matriz-visual-convocatorias-series-fotos.md) incorpora 164 observaciones en rutas reales, 111 capturas, guardados PostgreSQL locales y Graph simulado. Verifica periodos, edición directa/herencia, alcance común, series manuales, fotos y acciones; distingue preparación de persistencia y corrige el inventario de AttachPhotos sin cambiar código funcional. Incluye pendientes por variante, teclado/contexto extendidos y PostgreSQL 18.7; no completa la matriz general ni lectores hablados/dispositivos físicos. Sin publicación.

La [ejecución visual de inscripciones, comunicaciones y 70](docs/matriz-visual-inscripciones-comunicaciones-70.md) aporta 393 observaciones CUA en rutas reales, 323 capturas y persistencia local de altas/decisiones/agrupaciones/enlaces/recordatorios e informes. Corrige destino ausente al separar grupo y restauración tras doble clic; distingue borrador/finalización, respuestas UI y commit. Documenta ocho grupos SQL, regresiones, PostgreSQL 18.6 y variantes pendientes; sin beta, correo real ni publicación.

La [auditoría de cierre de la matriz visual](docs/cierre-matriz-visual.md) revisa las 1032 celdas: 349 verificadas con alcance explícito, 478 pendientes, 204 no aplicables y una bloqueada. Conserva la evidencia histórica y suma 92 observaciones CUA/57 capturas sobre PostgreSQL 18.7, con commits ficticios y proveedores simulados. Corrige pérdida de origen al pulsar Escape durante pending; no declara completa la matriz ni accesibilidad global, lectores, dispositivos o infraestructura.

La [auditoría del TODO](docs/auditoria-estado-todo.md) aclara que las referencias a PostgreSQL 18.6/18.7 de los informes por familia son históricas: el cierre posterior ya aporta integración 18.7 y algunos commits CUA, sin repetir ni completar todas sus variantes.

### Verificación inmediata de identificación en inscripción pública

Al completar los nueve dígitos, el formulario consulta el registro y muestra el nombre debajo del campo o un mensaje si no se encuentra. Las respuestas antiguas se descartan al corregir la cédula. Esta consulta solo verifica identidad: póliza, unidad y cupos se validan al enviar como antes. [Implementación local, controles de consulta y pruebas](docs/consulta-identificacion-inscripcion.md). Pendiente verificación visual desktop/celular por indisponibilidad de CUA; sin publicación.

### Importación ampliada del padrón

El importador administrativo admite ambos apellidos, teléfono principal y adicionales internacionales, nacimiento ISO y pólizas declaradas pendientes. Previsualiza valores actuales/propuestos/fuente, permite elegir filas y campos y evita borrar vacíos sin selección explícita. Los CSV de revisión y exclusiones protegen las reservas y datos dudosos. [Guía, plantillas ficticias, migración 0005 y pruebas](docs/importacion-ampliada-voluntariado.md). Migración 0005 aplicada en Neon por autorización posterior, con respaldo privado, contenido anterior conservado y cero lotes importados. No se cargó el paquete real.

La [publicación autorizada de Lugares](docs/modulo-lugares/publicacion.md) aplica exclusivamente el esquema 0006–0009, con respaldo privado y conservación comprobada de las tablas previas. El catálogo comienza vacío; la ejecución archivística posterior consta en el [cierre de producción](docs/ejecucion-produccion-historia.md).

El [soporte local de múltiples lugares por salida](docs/lugares-multiples-por-salida.md) conserva una salida con varios destinos, jerarquías y snapshots, herencia de series y correspondencias archivísticas múltiples. Migración 0011 verificada solo en bases desechables; 173 unitarias, 11 suites SQL y CUA del editor individual desktop/móvil, con commit ficticio comprobado. No se modificó el lote conciliado ni se aplicaron 0010/0011 en la base real.

El [anexo conciliado de Lugares](docs/anexo-lugares-conciliados.md) aplica las decisiones confirmadas sin alterar los CSV: 76 nodos documentales, 416 correspondencias y 434 vínculos terminales, sin UUID ni altas aprobadas. Incluye jerarquía corregida, evidencia de nombres de centros y solo pendientes de catálogo; procesamiento local sin base o red.

La [reevaluación CSV/importador](docs/reevaluacion-csv-migracion.md) distingue estructura válida de cobertura completa: 531 inscripciones principales y 398 reservadas; el inventario auxiliar conserva asignaciones omitidas del anexo de Lugares. Recomienda anexo versionado y revisión de alcance antes de una migración final, sin mover registros ni tocar fuentes.

La [revisión documental de historia completa](docs/revision-historia-completa.md) agrega `--all-history`: conserva 929 inscripciones (incluidas 398 reservadas sin salida inventada), 3030 revisiones y un anexo de lugares asignados por referencia/evidencia, con destinos múltiples. Solo revisión de archivos; sin cambios de base o aplicación real. Los modos anteriores se conservan.

La [persistencia local de reserva](docs/persistencia-local-reserva-historica.md) añade 0012 y revisión/confirmación de documentos sin salida inventada, con versiones inmutables, ámbitos protegidos y asignaciones conservadas. Verificada solo con fixtures y PostgreSQL desechable; no habilita importación real ni cambia el escritor principal.

La [revisión actual del lote completo y jerarquía de lugares asignados](docs/revision-lote-completo-lugares-asignados.md) incluye principal y reserva: 92 nodos documentales, sin extraer destinos de hospedajes narrativos ni crear salidas. Expone procedencia y pendientes de catálogo/evidencia, sin escrituras de base.

La [auditoría de recuperación de asignaciones](docs/recuperacion-asignaciones-originales.md) localiza evidencia para las 466 inscripciones ausentes del inventario auxiliar: 426 asignaciones de solicitudes originales y 40 lugares de informes para inscripciones derivadas autorizadas. La [incorporación al revisor y al anexo](docs/evidencia-original-incorporada.md) ya fue verificada localmente: 857 originales, 40 de informes y 32 desconocidos, con fuentes intactas y sin importación ni cambios de base.

La propuesta de Lugares se actualizó a **93 nodos** tras la [confirmación de identidad del Parque Municipal Centenario](docs/decisiones-lugares-historicos.md#parque-municipal-centenario-identidad-confirmada): ambos nombres originales se conservan y apuntan a San José → Goicoechea → Parque Municipal Centenario, Guadalupe. Solo revisión local, sin importación.

Los niveles geográficos de la propuesta histórica están confirmados como fichas padre del módulo de lugares: 17 nodos anotados dentro de los 93 candidatos. [Decisión y verificación local](docs/verificacion-fichas-padre-geograficas.json). Persisten los demás pendientes de catálogo, sin cambios de base ni importación.

Estaciones de Conservación de ASVO está confirmada como ficha padre de sus tres estaciones en la propuesta histórica local. [Verificación](docs/verificacion-padre-estaciones.json). La jerarquía conserva 93 nodos; quedan pendientes la sede educativa conjunta y tipos/estado activo de las fichas, sin cambios de base.

El Instituto de Psicopedagogía Integral y el Colegio Isaac Martin están confirmados como una sede física compartida en la propuesta histórica: ambos nombres conservados, 93 nodos. [Verificación local](docs/verificacion-sede-educativa-compartida.json). Solo queda pendiente aprobar clasificación y vigencia de las fichas; no se modificó la base.

La [propuesta de clasificación y estado para los 93 lugares](docs/propuesta-clasificacion-lugares.md) incluye tabla completa, CSV y JSON revisables. Todas las clasificaciones y estados propuestos requieren confirmación; no se deduce vigencia de registros históricos y `CAT_ALTAS` permanece abierta.

Las [93 clasificaciones de Lugares](docs/propuesta-clasificacion-lugares.md) están confirmadas por el usuario. Solo queda pendiente el estado activo/inactivo de los 93 candidatos; la política de inactivo preventivo sigue sin aprobar. Sin escritura en base ni importación.

Los 93 candidatos de Lugares tienen clasificación y estado inicial activo confirmados para la propuesta local. [Verificación](docs/verificacion-estados-activos-propuesta.json). No se activaron fichas reales ni se autorizaron altas, importación o publicación.

El [revisor y anexo vigentes](docs/evidencia-original-incorporada.md#incorporación-de-tipos-y-estados-confirmados-al-revisor) incorporan los 93 tipos y estados activos confirmados, con cero pendientes de catálogo. Revisión completa y 71 pruebas, sin escritura; cotejo de UUID/destino y aplicación siguen pendientes.

El [cotejo actual de los 93 lugares](docs/cotejo-actual-93-lugares.md), mediante transacción de solo lectura, encontró el catálogo maestro vacío: 93 candidatos sin ficha y ningún UUID/versión para vincular. Sin altas ni importación.

La [preparación y ensayo local de creación de 93 lugares](docs/preparacion-creacion-local-93-lugares.md) genera un plan sin escrituras y verifica los servicios con 93 fichas ficticias en PostgreSQL desechable: 108 controles, padres/reintentos/concurrencia y vínculos históricos múltiples. No habilita aplicación real.

El [aplicador local duradero de Lugares](docs/aplicador-local-duradero-lugares.md) añade 0013 y verifica 93 fichas/1345 correspondencias ficticias, recuperación de commits inciertos, rollback y reanudación entre actores. 116 controles locales; sin ejecución del lote real ni habilitación para beta.

La [integración local de Lugares con historia principal y reserva](docs/integracion-local-lugares-historia-reserva.md) añade fases revisables y 0014: verificada con 93 lugares ficticios, 95 correspondencias y 100 vínculos, recuperación e idempotencia. No habilita importación real ni cambia lectores operativos.

El [plan final de producción de Lugares e historia](docs/plan-final-produccion-historia.md) incluye ejecutor con autorización acotada, previsualización real solo lectura y procedimiento de respaldo/publicación/fases. 93 fichas nuevas, 929 coincidencias de inscripción exactas, 4375 documentos y migraciones 0010–0014 pendientes. Borrador deshabilitado: no se modificó producción ni se importó.

Las [asociaciones explícitas de cancelaciones históricas](docs/vinculos-cancelaciones-historicas.md) conservan originales y estados, sin crear inscripciones ni consumir cupos.

Las [solicitudes históricas no concretadas](docs/salidas-no-concretadas.md) agrupan periodos superpuestos autorizados, preservan cancelaciones y desconocidos y no acreditan participación.

La [categoría Curso y la corrección Pico Blanco](docs/ajuste-curso-pico-blanco.md) separan formación de voluntariado, conservando originales y cancelaciones individuales.

El [curso de cartografía y el retiro de cuatro documentos sin estado](docs/curso-cartografia-y-retiros.md) mantienen los originales, separan formación de voluntariado y documentan los conteos activos.

La [persistencia diaria local parcial](docs/participacion-diaria-persistencia-local.md) prepara borradores diarios con 0021; finalización, UI y métricas siguen deshabilitadas o pendientes.

La [etapa 3 local del formulario diario](docs/participacion-diaria-formulario-local.md) incorpora registros diarios en borrador, sin activar finalización/acreditación hasta integrar conciliación; verificación visual pendiente.

La [etapa 4 de conciliación diaria](docs/conciliacion-diaria-local.md) está integrada localmente: finalización, resoluciones por dimensión y compatibilidad con asistencia anterior verificadas con SQL y CUA representativa; matriz ampliada pendiente.

La [etapa 5 local de Trayectoria y métricas diarias](docs/trayectoria-metricas-diarias-local.md) integra días-persona, días únicos y horas validadas parciales, sin sumar superposiciones ni inventar duración histórica. Verificación unitaria, SQL y CUA representativa; sin publicación.

La [auditoría integral y cierre local del registro diario](docs/auditoria-final-participacion-diaria.md) reúne equivalencia, defectos corregidos, pruebas SQL/contratos y CUA del 70 desde borrador hasta finalización. Mantiene separados matriz ampliada, dispositivos/lectores y publicación; no modifica datos reales.

El [rediseño local del informe diario del 70](docs/rediseno-informe-diario-70.md) organiza datos y equipo, acciones y participación por fecha, observaciones y revisión completa. Incluye compatibilidad, migración 0024 y evidencia local; todavía sin publicar.
El informe diario usa filas compactas con casilla de participación y 8 horas sugeridas editables, sin observación individual obligatoria. El [ajuste local](docs/rediseno-informe-diario-70.md#ajuste-posterior-filas-compactas-de-participación) requiere además la migración 0025; no aplicada a datos reales.
La navegación por jornadas del informe utiliza el [índice abreviado](docs/rediseno-informe-diario-70.md#índice-abreviado-aplicado), con selector de cualquier fecha y conservación de datos al alternar días; verificado localmente con una gira ficticia de 15 días.
La [precarga de participación diaria](docs/rediseno-informe-diario-70.md#precarga-según-fechas-individuales-y-mínimo-de-una-hora) propone 8 h solo en fechas individuales autorizadas y exige mínimo 1 h para nuevas duraciones; migración local 0026 conserva la evidencia histórica sin backfill.

## Selectores de Lugares

Búsqueda inmediata por nombre y jerarquía en convocatorias, reuniones y selección de superior. Coordinación general puede crear una ficha desde el selector, revisar coincidencias y recuperarla sin guardar el formulario original. No requiere migraciones ni carga de datos. [Búsqueda compartida](docs/selector-lugares-busqueda-inmediata.md) y [creación contextual, pruebas y límites](docs/selector-lugares-creacion-contextual.md). Código publicado y [verificación en producción desde Nueva convocatoria](docs/verificacion-produccion-selectores-lugares.md): búsqueda y apertura/cancelación sin crear fichas ni guardar cambios; matriz restante pendiente. Funcionarios/contactos siguen en pausa; no se retoma la migración histórica.

## Salidas de diciembre sin informe

[Corrección operativa acotada](docs/salidas-diciembre-sin-informe.md): cinco salidas confirmadas con 18 inscripciones ya archivadas, reconocimiento histórico conservado y listado inicial con todos los estados. Sin importar de nuevo el lote ni enviar correos.

- [Enlace vigente del 70 y WhatsApp](docs/enlace-vigente-70-whatsapp.md): recuperación al cargar, generación solo cuando no existe enlace vigente y mensaje preparado; migración 0028 aplicada con respaldo previo para la publicación autorizada; enlaces originales conservados y sin correo.

- [Listados unificados de Coordinación](docs/coordinacion-registros-unificados.md): registros actuales y conciliados en las mismas vistas, con gestión existente, originales y cómputo único. Publicación autorizada sin importaciones ni migraciones.

- [Agrupaciones históricas aprobadas y Curso de Pico Blanco: alcance, aplicación y evidencia](docs/agrupaciones-historicas-aprobadas.md).
