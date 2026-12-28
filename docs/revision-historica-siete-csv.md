# Revisión local del lote histórico de siete CSV — fase 1

> **Actualización de continuidad:** el usuario autorizó y se entregó la [fase 2 de diseño documental](representacion-historica-asvo.md), incluyendo Lugares/correspondencias. No se modificó código funcional o base ni se ejecutó comparación/importación. La aplicación de datos sigue pausada y `aplicable=false`.
>
> **Punto anterior cumplido:** preparar y aplicar el [prompt de diseño](../outputs/prompts-migracion-historica/02-representacion-historica.txt). El diseño recomienda archivo histórico separado, sin estados operativos inventados ni catálogo paralelo.
>
> **Continuación autorizada posterior:** [etapa 3 de revisión ampliada](revision-historica-ampliada.md) y [etapa 4 de esquema/escritor local](aplicacion-archivistica-local.md) verificadas con fixtures y bases desechables; no sobre el lote real ni beta. Siguiente paso propuesto, no ejecutado: comparación de solo lectura con destino bajo autorización independiente. Mantener decisiones cerradas, reserva fuera de aplicación y `aplicable=false`; 0010 no aplicada en destino real.

Implementada únicamente la revisión local independiente. No existe comando ni adaptador de aplicación nuevo. No se ejecutaron SQL, migraciones, importaciones, conexiones de destino, Graph, correo o despliegues. El importador DEMO permanece sin modificaciones y no es una dependencia de este flujo.

## Comando reproducible

Desde la raíz del repositorio, usar una carpeta de salida que todavía no exista; su directorio padre sí debe existir:

```sh
source scripts/local-env.zsh
node scripts/ci/check-runtime.mjs
npm run historical:review -- \
  --input '../outputs/migracion-final-asvo-2026/consolidado' \
  --output '.local-postgres/reviews/historical-final-phase1-rerun-01' \
  --namespace 'asvo-historico-2026'
```

No necesita `.env`, credenciales ni servicios. No carga dotenv. El espacio de nombres identifica el origen histórico y debe conservarse entre versiones del mismo conjunto; no cambiarlo por la fecha, la huella de un ZIP o el nombre de la carpeta. Un cambio de contenido modifica la huella del registro y del paquete, nunca su identidad de origen. No se generan fechas con el reloj del sistema.

La ejecución sobre datos reales se realizó también con una barrera explícita de imports y red:

```sh
source scripts/local-env.zsh
node --import ./tests/historical-review/deny-external.mjs \
  scripts/review-historical-csv.mjs \
  --input '../outputs/migracion-final-asvo-2026/consolidado' \
  --output '.local-postgres/reviews/historical-final-phase1-final' \
  --namespace 'asvo-historico-2026'
```

La carpeta `historical-final-phase1-final` ya existe y contiene los cuatro artefactos finales. Para repetir, elegir otro nombre. La barrera permite únicamente los módulos locales de revisión y los builtins de archivos, rutas y hashes; bloquea clientes PostgreSQL, Next, proveedores, correo y módulos de red antes de inicializarlos. Las pruebas comprueban que realmente rechaza esos imports.

## Contrato y módulos

- `lib/historical-review/contract.mjs`: formato de intercambio 1, encabezados fijos, perfil `asvo-historico-2026-v1`, catálogo documentado y límites. Los encabezados no dependen de un diccionario modificable de entrada.
- `csv.mjs`: lector CSV con estados de comillas, BOM obligatorio, UTF-8 estricto, multilineal, filas/columnas y errores localizados; presentación CSV protegida contra fórmulas.
- `plan.mjs`: decisiones y validación puras, identidad por `[namespace, entidad, referencia]`, literal original + null reversible, precisión y separación de reserva. No importa infraestructura.
- `model-compatibility.mjs`: matriz de correspondencia al esquema y formularios **del repositorio**, sin afirmar que coincidan con el destino desplegado.
- `local-read.mjs`: lectura acotada, verificación de manifiesto, diccionario y balance, rechazo de rutas/enlaces/tipos inseguros y comprobación de fuentes intactas.
- `artifacts.mjs`: solo escribe artefactos locales en una carpeta nueva fuera de la fuente, con directorio 0700 y archivos 0600.
- `scripts/review-historical-csv.mjs`: orquestación independiente y salida de ejecución reducida a conteos/estado. No admite `--apply`, snapshot, conexión o envío.

Se procesan como entidades exclusivamente los siete CSV de raíz. `diccionario-campos.csv` es contrato documental; los dos CSV de `reserva-documental/` se leen explícitamente solo para conservar y validar la reserva. No se recorre el resto de subcarpetas buscando entidades. El resto de archivos se lee como evidencia y para integridad, sin ejecutar contenido, seguir enlaces o abrir fuentes externas mencionadas.

La entrada debe ser un directorio ya extraído: esta fase no acepta ni expande ZIP. Límites actuales: 8 MiB por archivo, 64 MiB totales, 256 archivos, ocho niveles de directorios, 20.000 registros por CSV y 262.144 caracteres por celda. Solo se admiten evidencias CSV/JSON/MD/TXT; se rechazan symlinks, rutas absolutas, `..`, ejecutables anidados, archivos fuera de manifiesto y CSV de raíz no declarados. Un tamaño excesivo se rechaza, nunca se trunca.

## Artefactos y severidad

- `plan.json`: contrato/perfil, espacio de nombres, huellas de los 106 archivos, alcance y conteos, evidencia de decisiones, controles cerrados y matriz de modelo. Registros principales y reserva completos en conjuntos separados; `raw` preserva todos los literales y `values` representa vacíos con null. `aplicable=false` siempre.
- `diferencias.csv`: propuestas por campo, origen, acción y alcance. `actual_conocido=no`; no se conoce el valor actual del destino. `crear_propuesto` no es alta definitiva ni autorización. En reserva la acción es `reservado`. Neutralizar una fórmula para presentación no modifica su literal en `plan.json`.
- `validacion.json`: hallazgos `estructural`, `tecnico`, `aceptado`, `documental`, `reserva` y `advertencia`, clasificación de revisiones y comprobaciones no realizadas. Los errores estructurales, los desconocidos aceptados y los bloqueos técnicos no son equivalentes.
- `resumen-revision.md`: balance, reglas conservadas, fuentes intactas y limitaciones. Los artefactos contienen información personal del origen y permanecen ignorados por Git bajo `.local-postgres/`.

Códigos de salida: 0 = revisión estructural terminada, **no** aplicación autorizada; 2 = artefactos con fallos estructurales; 1 = rechazo de argumentos, ruta, límite o lectura insegura antes de completar revisión. Una discrepancia de hash se registra como fallo estructural; no se aplica nada. La existencia de `estado_revision=pendiente` no bloquea automáticamente; `resuelta` tampoco autoriza importación. La fecha desconocida de revisión no se rellena.

Las decisiones de campos desconocidos se contrastan por referencias exactas y documentos del perfil. Las propuestas de revisiones nunca se ejecutan. Se comprueba que las referencias de reservas coincidan con su decisión, que sean disjuntas y que los responsables principales no resuelvan contra ellas. Exclusiones/sustituciones/extensiones anteriores se controlan por las referencias documentadas y el informe retirado por su clave de fuente. Los antecedentes sustituidos se conservan como evidencia, no se recalculan agrupaciones o periodos. Los datos de fechas individuales permanecen intactos.

## Resultado real comprobado entre archivos

| Entidad | Principal | Reserva |
| --- | ---: | ---: |
| Convocatorias | 135 | — |
| Salidas | 142 | — |
| Inscripciones | 531 | 398 |
| Informes | 139 | — |
| Revisiones | 2132 | 898 |
| Asistencia | 0 | — |
| Fotos | 0 | — |

Balance: 929 inscripciones y 3030 revisiones. Los conteos provienen de CSV y del balance del lote; no son constantes universales del importador. Las 139 relaciones responsable/inscripción/identificación/salida son coherentes. Los 10 controles de responsables históricos sin estado no cambian el 70 ni fabrican confirmación. La clasificación conserva 1270 revisiones resueltas, 131 agrupaciones documentales confirmadas, 454 desconocidos/periodos aceptados y 277 evidencias de precisión horaria original; no son personas ni conteos de aplicación.

Se conservaron 41 recepciones desconocidas, 40 estados desconocidos de inscripción y 139 estados desconocidos de informes. Hay 37 controles de periodos individuales y 37 referencias de inscripción distintas, correspondientes a 31 identificaciones; 37 periodos exceden el bloque. El texto auxiliar anterior menciona 34 en un párrafo, mientras que los CSV actuales y sus controles producen 37. Se informa el cálculo vigente sin modificar fechas ni reabrir su confirmación. Otras tablas históricas mezclan 929/3030 con el subconjunto principal: se utiliza el balance estructurado vigente y se muestra la reserva por separado.

Las huellas de los 106 archivos (3.661.110 bytes) coincidieron con `MANIFIESTO.json`, antes y después de las ejecuciones. La comparación entre las huellas de la primera y la ejecución final también fue idéntica. Una segunda revisión con el código final produjo los cuatro artefactos idénticos byte a byte, en historical-final-phase1-repeat. No se verificaron los originales externos listados en `FUENTES-Y-HUELLAS.json` ni la autenticidad institucional de decisiones por el mero hecho de tener un hash. Los archivos fuente no se modificaron.

## Bloqueos técnicos que permanecen

1. Representación histórica sin estados/cupo/modalidad/visibilidad inventados y sin convertir agrupaciones documentales en solicitudes organizativas operativas. La matriz local muestra las restricciones; cualquier esquema nuevo requiere otra fase y autorización, no se crea aquí.
2. Literal de unidad confirmado fuera del catálogo documentado en 12 convocatorias y 19 salidas. Se conserva íntegro: no se crea unidad, alias ni equivalencia automática.
3. Rol de 70 histórico con inscripción sin estado operativo y conservación de precisión horaria/evidencia sin finalizar informes ni acreditar asistencia.
4. Comparación **no ejecutada** con padrón, esquema, catálogo y correspondencias actuales del destino. No se afirma que las personas existan ni que falten; no hay altas definitivas o clasificación `sin_cambio` contra el destino.
5. Persistencia, reintentos, concurrencia e idempotencia **de una aplicación futura**, permisos efectivos del destino, triggers, trabajos de fondo y recuperación no se probaron ni habilitaron.

La baseline local ya admite `registrations.received_at=null` (0001:276). No se declara necesaria una nueva migración para esa nulabilidad: sí debe evitarse el default de reloj, no inventar FIFO y verificar por separado el esquema real. La revisión no toma pólizas, no crea personas, no copia correos y no activa transiciones, cupos, asistencia, enlaces, notificaciones o fotos.

## Pruebas y límites de evidencia

Con Node 26.13.1 / npm 11.7.0 del entorno local:

- `npm run test:unit`: 127 pruebas correctas; 15 nuevas de este módulo. CSV con comas/comillas/multilineal, encabezados/UTF-8, fechas reales, límites, identificaciones de nueve/doce dígitos y ceros iniciales, referencias/70, reserva, desconocidos aprobados, decisiones cerradas, informe retirado e identidad/plan deterministas.
- `npm run test:historical:review`: seis pruebas de archivos/CLI correctas, sin DB ni proveedores; credenciales ausentes, barrera de imports/red, cuatro artefactos, repetición, conservación de fuentes, salida fuera del lote, symlinks/traversal, tamaño, CSV documental no convertido en entidad y discrepancias de manifiesto.
- `npm run ci:typecheck`, `npm run lint`, `npm run format:check`: correctos. Typecheck se ejecuta en copia limpia sin .env. Los nuevos módulos puros figuran en el denominador optativo de cobertura, sin declarar una medición nueva en esta fase.

Los fixtures sintéticos viven exclusivamente en `tests/fixtures/historical-review/`; los archivos temporales de las pruebas se eliminan en finally. Los artefactos reales no son fixtures ni se suben al repositorio. No se ejecutaron SQL, migraciones, integración PostgreSQL, build, navegador/CUA, servicios externos o CI remota: no corresponden a la comprobación local de archivos autorizada aquí. Una fase futura de destino/aplicación requiere su evidencia independiente. No se publicó ni desplegó.
