# Selectores de Lugares: verificación en producción sin guardados

Registro documental del **31/12/2026**, basado en la sesión CUA del turno anterior. Esta actualización no repite la prueba ni consulta la base o proveedores.

## Publicación y alcance comprobado

Código publicado: [`951c1453ced9022cf7453c7950483d0810c53ef1`](https://github.com/alpizar05/coordinacion-asvo/commit/951c1453ced9022cf7453c7950483d0810c53ef1). Vercel informó `success` para [este despliegue](https://vercel.com/asvo-coordinacion/coordinacion-asvo/H6qP4aXUYMw3MfW2VfkzaXYnfCai), según la comprobación de publicación anterior. No hubo migraciones ni ejecución de importadores.

La verificación posterior usó Chrome y la sesión institucional existente en **[Nueva convocatoria de salida](https://voluntariado.asvocr.org/coordinacion/salidas/nueva)**. Se comprobó únicamente búsqueda y apertura/cancelación de creación contextual; no se probó una creación real en producción. No se cambiaron permisos.

| Control | Resultado y evidencia observada | Límite |
| --- | --- | --- |
| Coincidencias al escribir | Al ingresar `prusia`, sin pulsar Buscar, apareció «Sector Prusia», con ruta «Área de Conservación Central › Parque Nacional Volcán Irazú › Sector Prusia». | Un término representativo; no toda la paginación ni todos los nombres. |
| Jerarquía, tildes y mayúsculas | `IRAZU` devolvió Cráteres, Parque Nacional Volcán Irazú y Sector Prusia, con sus rutas. | Demuestra este caso, no equivalencia lingüística universal ni orden exacto/prefijo. |
| Teclado del buscador | Flecha abajo asignó un `aria-activedescendant` a la opción mientras el foco permanecía en el combobox; Escape cerró los resultados. | No se seleccionó una ficha con Enter ni se probó teclado exhaustivo. |
| Apertura contextual | «Crear lugar “IRAZU”…» abrió «Crear lugar desde la selección» con Nombre precargado, Tipo y Estado sin elegir y «Sin lugar superior». | No se completaron campos ni se ejecutó «Revisar coincidencias antes de crear». |
| Guardado protegido | «Crear y seleccionar lugar» permaneció deshabilitado en el formulario incompleto. | No acredita validación, concurrencia o persistencia en producción; esas pruebas siguen siendo locales. |
| Cancelación y retorno | Cancelar cerró el diálogo, mantuvo la consulta `IRAZU` y devolvió el foco al buscador original. | Un consumidor, sin archivos preparados ni cambios de selección. |
| Desktop/celular | Desktop 1366×900; diálogo inspeccionado a 390×844: `scrollWidth <= clientWidth`, cero formularios HTML anidados y color principal computado `rgb(82,106,61)`. Se restauró el viewport. | Inspección DOM/AX y estilos computados; no hubo una nueva captura persistida ni certificación de accesibilidad. |
| Salida del formulario original | Se usó «Descartar» y se confirmó «Descartar y salir» para el estado temporal; no se pulsó Publicar convocatoria. | No se hicieron conteos, huellas SQL ni una revisión independiente de auditoría remota. |

Las búsquedas y la comprobación de capacidad usan consultas de servidor; que una petición sea POST de Server Action no significa que se haya guardado una ficha. En el recorrido no se invocó alta, revisión de duplicados, selección confirmada, publicación ni guardado. No se crearon fichas ni convocatorias, ni se enviaron mensajes o cargaron archivos. Esta conclusión corresponde a las acciones de UI ejecutadas; no se presenta como una auditoría de todas las escrituras concurrentes del sistema.

## Evidencia local que conserva su alcance

- [Búsqueda inmediata — etapa 1](selector-lugares-busqueda-inmediata.md): integración SQL, permisos, paginación y CUA local representativa.
- [Creación contextual — etapa 2](selector-lugares-creacion-contextual.md): altas ficticias desde individual, serie, reunión y padre; homónimos, intención durable, auditoría, concurrencia y recuperación después del commit en PostgreSQL desechable. Incluye unitarias negativas, contratos y build protegido.

Esta verificación remota complementa esa evidencia; no transforma los commits ficticios o servicios simulados en pruebas de guardado real. Tampoco completa reuniones, series, padre, edición o bloques en producción por compartir componente.

## Controles pendientes

- Matriz local ampliada por consumidor: nuevas variantes de alta/bloque, edición de reunión y reubicación, todos los roles/viewports, filtros y regreso multinivel. Reutilizar la evidencia representativa de reuniones/series ya disponible cuando siga vigente.
- Archivo de fotografía realmente preparado atravesando apertura, error, cancelación y regreso contextual por CUA. La conservación de DOM y fotos existentes en SQL no demuestra por sí sola conservación de un `File` en memoria.
- Paginación por UI, retrasos/fallos y respuestas fuera de orden en búsqueda; permisos revocados, cambios de padre, homónimos y fallos de escritura a través de consumidores UI. Sus pruebas SQL locales se mantienen separadas.
- Escape observado durante pending de creación, no después de terminar la demora. Los controles disabled y doble clic tienen evidencia local; no atribuirles esta comprobación adicional.
- Lectores de pantalla hablados, dispositivos físicos, otros motores, zoom/forced-colors, CI remota e infraestructura: pendientes independientes.

No se exige crear fichas reales para completar esta revisión sin guardados. Una eventual prueba remota de persistencia o de otros recorridos requeriría su alcance autorizado; no se da por ejecutada ni se programa aquí.

**Migración histórica y funcionarios/contactos permanecen en pausa.** Retención institucional pendiente. La actualización documental original se preparó solo localmente, sin publicar, ejecutar migraciones ni modificar datos. Su publicación fue autorizada posteriormente, exclusivamente para documentación y TODO; no repite la verificación ni habilita operaciones de datos.
