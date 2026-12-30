# Auditoría integral y cierre local de Reuniones — etapa 6

29/12/2026. **Cerrado el alcance local implementado de las etapas 1–6.** No es publicación ni certificación de accesibilidad o infraestructura. Retención institucional expresamente pendiente; no se habilitaron borrados ni se utilizaron datos reales.

Se contrastaron AGENTS.md, diseño D1–D7, código actual (incluidos archivos nuevos sin seguimiento), diff local, pruebas y evidencia de cada etapa. Se conservaron cambios ajenos del workspace. Se leyeron las guías instaladas de Next.js; no se instalaron dependencias ni se consultaron proveedores.

## Balance por familia

| Familia | Implementación localizada | Evidencia nueva de cierre | Evidencia previa todavía aplicable / límites |
| --- | --- | --- | --- |
| Modelo y migración | 0027, meeting-store/management | 54 controles de `meetings`: upgrade desde 0026 poblada, huellas anteriores idénticas, repetición vacía, FK/duplicados, rollback y concurrencia | Tres tablas aditivas, sin backfill. No aplicada a base real. |
| Autorización | authorization, meetingPrincipal, consultas y acciones | Regresión real de `authorization`; grants vigentes, otra unidad, Administración, revocación, aislamiento entre peticiones. Selectores/roles en suites de reuniones | General global; unidad solo propia; Administración proyección mínima, sin gestión. Matriz de todos los roles por navegador pendiente. |
| Gestión y selectores | editor, filters, RowActionPanel, meeting-editor/presentation | Editor 21 controles después de ampliación; CUA nueva de alta virtual, filtro y consulta del guardado; menú compacto desktop/panel móvil | Etapa 3: alta de catálogo/cross-unit, errores múltiples y generales, resumen, campo revelado, ARIA, selección conservada, descartes, páginas y roles. Archivos no aplican: módulo sin adjuntos. |
| Asistencia y estados | meeting-decision-input/decisions/management, attendance | 35 controles SQL; CUA nueva de doble clic, pending/Escape bloqueado, realización parcial y foco correcto al desaparecer disparador | Etapa 4: errores/reintentos, cancelación con motivo/impacto y corrección sin reapertura; evidencia conservada. No hay horas ni asistencia inferida. |
| Trayectoria | meeting-trajectory y componente de ficha | 27 controles SQL y regresión `volunteer-participation`; CUA nueva: una acreditación única y retorno multinivel | Etapa 5: inclusiones/exclusiones, correcciones/cancelación, DTO mínimo de Administración sin enlaces/secretos y 404 de unidad; celular/desktop. No altera cursos/historia/días/horas. |
| Contratos y efectos | FormResult, checkedMeetingResult, ActionModal | Contratos completos y prueba nueva de fallo posterior al commit + recuperación durable; sin éxito falso ni duplicados | No se promete exactamente una vez global ni que una respuesta fallida implique rollback. |
| Navegación y presentación | ContextDetailLink, SectionWorkspace, CSS acotado | CUA desktop 1366×900 / móvil 390×844: filtros, menú/panel, detalle, persona, sección de Participaciones, retorno a reunión y fila filtrada | No nuevo almacén, tokens o formularios en navegador. Lectores hablados, dispositivos, otros motores y zoom separados. |
| Configuración y operación | módulos server-only, runner local, no-network, CI manifest | Tipos/lint/formato, inventarios de contratos y build aislado; ninguna llamada a proveedores/base de aplicación | Workflows preparados no equivalen a CI remota ejecutada. Retención e infraestructura pendientes. |

Los informes previos describen su etapa histórica; no se interpretaron las frases «pendiente etapa 4/5» como defectos actuales. La comparación estática no se presentó como CUA ni como persistencia.

## Hallazgos y cambios de esta auditoría

**No se encontró un defecto funcional nuevo que justificara cambiar el producto.** No se alteraron estilos, firmas, reglas, permisos, contratos globales o migración. No se eliminaron pruebas ni se creó otra arquitectura.

Se cerró una laguna de pruebas: el fallo posterior al commit. En `scripts/test-meeting-editor.mjs`, una excepción simulada en la invalidación posterior a la transacción rechaza la respuesta, pero SQL confirma una creación durable. Un reintento explícito con la misma intención devuelve `replayed` y conserva una única reunión y auditoría. El grupo pasa de 17 a **21 controles**, sin perder casos anteriores.

El fixture de navegador admite `fault=after-commit`: ejecuta la acción real y, después de un guardado confirmado, simula una respuesta de error. Se verificó que el modal conserva título/fecha/modalidad, recupera controles y no cierra, redirige ni muestra éxito. Descartar el formulario no elimina el guardado. La consulta explícita por título permite localizarlo. Este es un fallo controlado posterior, **no** una interrupción de red física ni un caso sin escritura.

Se corrigió el lector de delimitadores del contador auxiliar de `verify-attendance.mjs` para aceptar tanto saltos reales como delimitadores literales de fixtures previos. El `eventRecords: 1` del artefacto histórico de etapa 4 no demuestra cantidad de invocaciones y se conserva como dato histórico no fiable; sus conteos SQL y observaciones siguen separados. El nuevo verificador final sí parsea JSON y exige exactamente tres eventos: una creación, una asistencia y una realización. No se reescribió evidencia antigua para aparentar una ejecución nueva.

## Resultados automatizados nuevos

Entorno activado con `source scripts/local-env.zsh`: **Node 26.13.1, npm 11.7.0, PostgreSQL 18.7**.

- TypeScript, lint, formato y diff sin errores.
- **254 unitarias aisladas, 0 fallos**, ejecutadas con cobertura; no dependen de base, red o credenciales.
- Cobertura por módulo puro de reuniones:

| Módulo | Líneas | Ramas | Funciones |
| --- | ---: | ---: | ---: |
| meeting-validation.ts | 100 % | 83,87 % | 88,89 % |
| meeting-presentation.ts | 100 % | 87,50 % | 100 % |
| meeting-decision-input.ts | 100 % | 98 % | 100 % |

El denominador explícito de la suite es de 64 módulos: 99,70 % líneas, 92,64 % ramas y 98,98 % funciones. **No es cobertura global del módulo ni del producto**: React, SQL, adaptadores y proveedores quedan fuera de esa medición. Las ramas restantes no se declaran verificadas por tener líneas cubiertas.

- Integración real: `meetings` **54**, `meeting-editor` **21** (17 iniciales + cuatro nuevos), `meeting-decisions` **35**, `meeting-trajectory` **27**: **137 controles de las familias de reuniones**, sin sumar otra vez las regresiones. Además `volunteer-participation`, `authorization` y `place-associations` (51 controles) correctos, con sus reglas reales.
- Contratos completos: frontera funcional/servidor, inventario de **90 acciones/handlers en 29 archivos**, diagnóstico Auth.js y correo/Graph simulados correctos. El inventario estático no reemplaza autorización ejecutada.
- Compilación Next webpack aislada sin archivos de entorno/base de aplicación, HTTP local, cabeceras, Auth.js/cron sin sesión y rechazo de importación cliente→base correctos. Sin efectos implícitos al compilar.
- Los runners validan destino local desechable y PostgreSQL antes de preparar datos. Upgrade/fixtures se ejecutan únicamente allí y los clústeres se retiran.

## CUA nueva y persistencia confirmada

[Artefacto final con huellas SHA-256 de fuentes](../../tests/meetings-visual/final-verification.json). Capturas en la sesión CUA de cierre local; no se guardaron fichas reales ni URLs privadas.

| Recorrido | Desktop | Celular | Evidencia/método |
| --- | --- | --- | --- |
| Alta virtual con respuesta posterior al commit fallida | Verificado: doble clic, una invocación, no éxito/cierre | Verificado: datos y controles conservados, descarte | Acción real + respuesta controlada + SQL; una creación, versión 1, un evento |
| Consultar el guardado sin reenviar | Verificado: menú compacto sin X | Verificado: filtro y panel inferior con X | Título localizado y detalle; descartar preparación no borra reunión |
| Asistencia pendiente y doble clic | Verificado: cierre deshabilitado y Escape ignorado durante la demora | Evidencia de etapa 4 aplicable; no repetida aquí | Una invocación/una mutación; roster conserva un presente y un pendiente |
| Realizar y devolver foco al encabezado | Verificado | Evidencia de etapa 4 aplicable | Estado realizada versión 3; foco «Asistencia y estado», acción oculta |
| Lista → reunión → persona → Participaciones → reunión → lista | Inicio desktop y continuación móvil | Verificado | Una reunión en Trayectoria; vuelve con búsqueda original y fila enfocada; sin desbordamiento |
| Errores múltiples/ocultos, cancelación, corrección, roles y DTO | Evidencia previa aplicable | Evidencia previa aplicable | Artefactos de etapas 3–5; no promovidos como pruebas nuevas |

Balance SQL de esta ejecución: **32 reuniones, 6 participantes, 3 eventos de reunión, una creación y dos actualizaciones globales**. Una reunión nueva programada/virtual, sin participantes; reunión original realizada con un presente y un pendiente. **Cero salidas, inscripciones, informes y correos**. Ningún dato real consultado o modificado. Los hashes/verificador vinculan la revisión a las fuentes actuales.

## Pendientes que permanecen abiertos

1. **Retención institucional:** definir plazos, responsables, acceso a acuerdos/URLs/auditoría, excepciones y disposición de respaldos antes del uso real. No hay eliminación física ni automatizada. Esta auditoría no aprueba esa política.
2. **Matriz ampliada de navegador:** combinaciones exhaustivas de roles/estados/catálogo, fallos y concurrencia de buscadores por UI, fallo de conexión de la consulta de Trayectoria. La concurrencia SQL está probada; no se sustituye por ello la interacción entre dos navegadores.
3. **Accesibilidad y entornos:** lectores hablados, dispositivos físicos, otros motores, zoom y forced-colors. ARIA/teclado/foco observados no equivalen a certificación integral.
4. **Infraestructura/CI:** primera ejecución remota con estos cambios, configuración y privilegios reales de infraestructura. Sin consulta a proveedores en este cierre.
5. **Publicación posterior:** requiere autorización expresa, respaldo y plan de aplicar 0027 si todavía está pendiente en el destino; consultar el estado real solo entonces. No se ejecuta automáticamente ni se reimporta historia. Confirmar retención antes de usar datos reales.

Detalle de producto: el contador presente/ausente/pendiente se muestra en el **detalle**; la lista conserva datos/estado sin contador de asistentes. La mención orientativa de ese contador en el listado del diseño no se implementó como funcionalidad nueva durante la auditoría; queda como mejora opcional de presentación. Adjuntos, invitaciones, horas y seguimiento de acuerdos siguen fuera de la primera versión.

## Reproducción

```sh
source scripts/local-env.zsh
npm run test:unit:coverage
npm run test:contracts
npm run check
npm run lint
npm run format:check
node tests/registry-import/run-local.mjs meetings meeting-editor meeting-decisions meeting-trajectory volunteer-participation authorization place-associations
npm run test:security:build
```

Solo si hace falta repetir CUA: `node tests/meetings-visual/fixture.mjs --attendance`, abrir `http://localhost:3047/audit/meetings?case=final-postcommit&fault=after-commit`, realizar el recorrido documentado y ejecutar `node tests/meetings-visual/verify-final.mjs`. El verificador corresponde a ese escenario, no automatiza el navegador. Al terminar, SIGTERM retira servidor, copia y PostgreSQL; conservar scripts/evidencia ficticia, no fixtures activos. Los archivos de prueba de etapas anteriores permanecen para reproducibilidad.
