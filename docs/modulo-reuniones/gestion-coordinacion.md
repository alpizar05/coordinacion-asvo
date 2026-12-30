# Reuniones: gestión en Coordinación — etapa 3 local

29/12/2026. Implementación y pruebas exclusivamente locales, sobre la [base de etapa 2](base-y-permisos.md) y D1–D7 confirmadas. Sin publicación, datos reales, envíos, cargas o consultas a proveedores. No se agregó migración: la copia desechable preparó 0027 mediante el ejecutor existente.

## Funcionalidad entregada

- Entrada **Reuniones** en el menú de Coordinación para roles operativos. Administración no obtiene acceso por su rol de fichas/pólizas.
- `/coordinacion/reuniones`: tabla desktop y filas compactas móviles, búsqueda por título, unidad, estado y rango de fechas; criterios en URL, etiquetas removibles, orden estable por fecha/ID y paginación propia de 25 registros. Hasta invertido recibe error junto al control y foco, conservando criterios; cambiar filtros reinicia página y posición mediante la base compartida.
- `/coordinacion/reuniones/[id]`: datos, lugar/snapshot, objetivo/acuerdos autorizados, participantes e historial mínimo. Fichas de voluntariado y Lugares solo se enlazan cuando la política existente lo permite. El enlace virtual opcional se mantiene en un desplegable restringido; no aparece en listas ni auditoría y se abre sin referrer.
- Crear/editar reuniones **programadas** en ActionModal/CoordinationModal, sin duplicar el sistema visual o de feedback. Título, unidad, fecha, modalidad, lugar de catálogo o texto, enlace virtual opcional y participantes previstos; objetivo/acuerdos en sección opcional que se revela al enfocar errores.
- Selección mínima de personas de cualquier unidad: nombres/IDs, sin ficha completa, identificación, contacto o póliza. Búsqueda paginada con selección conservada. Catálogo de lugares con ruta y versión de cadena, sin crear fichas implícitas.
- Menú Gestionar compacto sin X en desktop y panel inferior con X en móvil. El menú abre detalle o edición; no ofrece transiciones, asistencia, eliminación o comunicaciones.
- Retorno contextual lista → reunión → persona → reunión → lista, con rutas/anclas/criterios añadidos al contrato existente. No se creó almacenamiento independiente ni se guardan formularios, acuerdos o participantes en navegador.

**Límite deliberado:** las reuniones realizadas/canceladas se consultan; sus correcciones y la gestión de asistencia/transiciones pertenecen a etapa 4. La lista de participantes previstos no acredita asistencia y Trayectoria no se modificó. El servicio del editor también impide editar reuniones no programadas, aunque se invoque directamente la acción.

## Fronteras y autorización

[app/actions/meetings.ts](../../app/actions/meetings.ts) contiene tres acciones pequeñas: guardado del editor, búsqueda de personas y búsqueda de lugares. Autentican mediante staff; la autorización por recurso y unidad se revalida en los servicios SQL. Se ampliaron inventarios de acciones y fronteras server-only, sin cambiar permisos de módulos existentes.

[meeting-editor.ts](../../lib/meeting-editor.ts) y [meeting-presentation.ts](../../lib/meeting-presentation.ts) separan adaptación de FormData y caso de uso. El formulario solo transmite IDs seleccionados; estado y asistencia se obtienen del servidor. Campos no admitidos, archivos donde se espera texto y escalares duplicados se rechazan. Editar conserva la asistencia existente; una persona nueva siempre queda pendiente. Fechas, catálogo, roster, versiones, unidad e intención durable siguen siendo autoridad de la base de etapa 2.

La frontera runtime exige saved:true e id/version/outcome válidos antes de cerrar, navegar o confirmar. No supone que checkedFormResult conserve payloads especializados. Crear admite created/replayed; editar admite updated/unchanged del mismo recurso. No se cambió FormResult ni se infiere éxito por mensajes. Un fallo posterior al commit podría dejar una escritura confirmada con respuesta incierta: el mensaje invita a revisar y no reenvía automáticamente.

Al editar se congela el estado de apertura del formulario: una revalidación no reemplaza datos preparados o su versión mientras está abierto. ActionModal conserva inFlight/pending/finally y bloqueo de cierre durante guardado; las búsquedas no escriben y un envío durante búsqueda se rechaza sin perder selección. Las personas y lugares seleccionados usan controles de identidad estable para conservar foco.

## Hallazgos corregidos dentro de esta etapa

1. **Selección perdía foco:** los resultados elegidos pasaban entre contenedores distintos. Se unificó cada lista con claves estables y nombres accesibles sin cambios; el checkbox enfocado siguió siendo el mismo después de seleccionarlo.
2. **Enlaces de Gestionar pegados:** se agregó distribución al selector propio de reuniones, con enlaces separados de 44 px. Se volvió a inspeccionar en ambos viewports; RowActionPanel no cambió.
3. **Filtros desktop demasiado verticales:** los wrappers del feedback tomaban todo el ancho. Se agregó grid de tres columnas solo a los filtros de reuniones y una columna en celular. Sin CSS global ni alteraciones del portal público.
4. **Mensajes técnicos de campos:** el validador de reuniones usaba title/unit en algunos textos; ahora usa etiquetas en español. Se corrigió el singular de los conteos. Sin cambios en reglas de validación.

## Evidencia nueva

Entorno: Node 26.13.1, npm 11.7.0, PostgreSQL 18.7 y Next 16.4.5/webpack. La aplicación se copió a directorio temporal, sin env reales, con red externa bloqueada y base local de fixtures. Rutas de prueba y decoración de fallos existen únicamente en la copia; los éxitos delegan a acciones y servicios reales.

| Recorrido | Desktop 1366×900 | Celular 390×844 | Método/límite |
| --- | --- | --- | --- |
| Listado, filtros, rango invertido y paginación | Verificado | Verificado | CUA real; Hasta recibe foco y ARIA, criterios conservados, página reiniciada tras cambio. Grid y distribución finales inspeccionados. |
| Crear: datos, catálogo jerárquico y dos personas de distintas unidades | Verificado | Composición/validación del editor inspeccionadas | La creación se realizó en desktop. SQL confirma una sola reunión programada y dos asistentes pendientes. No se presenta como una segunda alta móvil. |
| Respuesta sin payload, general+errores múltiples, sección oculta y rechazo | Verificado en creación | Verificado en edición | Fallos simulados antes de persistir; conservan título, lugar, seleccionados y modal. Resumen revela objetivo y lo enfoca con asociaciones ARIA; corregir un campo no borra el otro. |
| Doble clic, pending y reintento | Creación | Edición | Botón deshabilitado y una operación real por recorrido. SQL demuestra una creación/una actualización; no se promete idempotencia global. |
| Modalidad y descarte | Patrón compartido sin nueva matriz exhaustiva | Verificado | Alternar virtual/presencial conserva ubicación y enlace preparados. Escape abre descarte; confirmar vuelve al disparador sin guardar. |
| Gestionar | Compacto sin X | Panel inferior con X | CUA y capturas de sesión; enlaces separados tras corrección, Escape devuelve foco al disparador. |
| Regreso contextual | Reunión → persona → reunión | Lista filtrada página 2 → editar → lista | Filtros/página conservados y foco en la fila editada. Sin prueba nueva exhaustiva de Atrás/Adelante, pestañas o recarga de búsquedas libres. |
| Roles | Backend real mediante integración | General, unidad, admin y sin sesión en CUA | Unidad solo BRIF; participantes sin enlaces a fichas completas. Admin/sin sesión muestran 404. Reunión realizada consultada sin editor; no se alteró para probarla. |

Las capturas se emitieron durante la sesión de CUA; no se guardaron como archivos del repositorio. La evidencia agregada está en [verification.json](../../tests/meetings-visual/verification.json), asociada al fixture reproducible y al verificador SQL, no a una inspección DOM presentada como lector hablado.

SQL tras CUA: 32 reuniones (31 semillas + una creada), cuatro relaciones de participantes (dos semillas + dos nuevas), dos cambios auditados (una creación/una edición), 28 personas sin altas desde el editor y cero correos, salidas, inscripciones o informes. La reunión descartada mantuvo modalidad, enlace nulo y versión original. El esquema, datos y copia de ejecución se retiraron al finalizar.

### Comprobaciones automatizadas

- 250 unitarias aisladas correctas, incluidas cuatro nuevas de FormData, payload runtime y navegación de reuniones. Cobertura del subconjunto explícito: meeting-presentation.ts 100% líneas / 90,57% ramas / 100% funciones; meeting-validation.ts 100% / 83,87% / 88,89%. No es cobertura global ni de React/SQL.
- Integración `meeting-editor`: 17 controles sobre **acciones reales**, permisos sin sesión/admin/otra unidad, revocación, unidades visibles, feedback múltiple, reintento, versión obsoleta, protección de estado/asistencia y ausencia de revalidación ante fallo. `meetings`: 54 controles de persistencia/concurrencia. Regresión `authorization` correcta.
- TypeScript, lint, formato configurado y contratos correctos: 89 acciones/handlers en 29 archivos, 26 fronteras server-only y 22 servicios inventariados. Sin ciclos nuevos.
- Compilación de producción aislada y pruebas HTTP/cabeceras/Auth.js/cron/server-only correctas, sin DB de aplicación ni proveedores. No se desplegó ni activó CI remota.

## Reproducción local

Desde la raíz, con entorno fijado:

```sh
source scripts/local-env.zsh
node tests/meetings-visual/fixture.mjs
```

Abrir localhost:3047/audit/meetings. El fixture verifica PostgreSQL, host local, base y data_directory antes de escribir y genera únicamente personas ficticias con emails .test. `?role=unit` configura el principal ficticio con BRIF; role=admin/none prueba denegaciones. Son rutas exclusivas de la copia temporal, sin cambios al sistema de autenticación de producto.

Para respuestas negativas usar `?case=desktop-create&fault=sequence`: cada bundle de ruta simula primero saved sin payload, luego general+campos, después rechazo y finalmente delega a persistencia real local. Los contadores de simulación no son durables ni representan el mecanismo de idempotencia de producto. Este último sigue en PostgreSQL.

El verificador [tests/meetings-visual/verify.mjs](../../tests/meetings-visual/verify.mjs) corresponde al recorrido registrado: crear «Reunión visual ficticia revisada» con Ana/Beto y Sala Ficticia, editar «Mesa ficticia 26» a «Mesa ficticia 26 editada», descartar los cambios virtuales de Mesa 01. No volver a sembrar sobre datos reales. Tras el recorrido:

```sh
node tests/meetings-visual/verify.mjs
```

Ctrl+C retira clúster y copia temporal; se conservan scripts y datos agregados ficticios. Integración y comprobaciones sin navegador:

```sh
node tests/registry-import/run-local.mjs meeting-editor meetings authorization
npm run check
npm run lint
npm run format:check
npm run test:unit
npm run test:unit:coverage
npm run test:contracts
npm run test:security:build
```

## Pendientes separados

Etapa 4: formularios de asistencia, transiciones y correcciones con confirmación de impacto. Etapa 5: proyección en Trayectoria y recuentos separados. Etapa 6: cierre integral y matriz ampliada.

No se ejecutó una prueba válida de Escape **durante** guardado: el intento llegó cuando ya había terminado; el código usa el bloqueo compartido, pero no se presenta como nueva evidencia visual. También quedan matrices exhaustivas de concurrencia por UI, fallos de búsqueda, resultados perdidos después del commit, otros tamaños, lectores hablados, dispositivos físicos, motores alternativos, zoom y forced-colors. No hay controles de archivos porque esta versión no admite adjuntos.

Retención institucional pendiente antes de datos reales. Sin automatismos de eliminación, comunicaciones, importación o publicación. Reuniones requiere 0027 en el destino futuro, únicamente con autorización y respaldo; esta etapa no la aplicó a una base persistente.

## Continuidad de etapa 4

La [asistencia, estados y correcciones](asistencia-estados.md) amplía esta gestión local y permite corregir reuniones realizadas/canceladas con motivo, preservando estado y evidencia. Los límites anteriores describen la etapa 3 histórica; consultar la evidencia nueva para el alcance posterior.
