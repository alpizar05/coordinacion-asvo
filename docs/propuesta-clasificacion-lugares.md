# Propuesta de clasificación y estado de los 93 lugares

**Estado vigente:** las 93 clasificaciones y el estado inicial activo de los 93 lugares están confirmados por el usuario para la propuesta local. Los apartados anteriores de inactividad preventiva o estados pendientes se conservan como antecedentes superados. Esto no autoriza altas ni importación y no acredita vigencia externa.

Documento de propuesta para revisión del usuario. **No es una aprobación de altas ni una importación.** Solo se consultaron archivos locales; no se comprobó la situación operativa actual en base ni con proveedores o fuentes externas.

## Qué ya está confirmado

- Niveles geográficos como fichas padre: 17 nodos.
- Estaciones de Conservación de ASVO como ficha padre de sus tres estaciones.
- Instituto de Psicopedagogía Integral y Colegio Isaac Martin como una sede compartida, con ambos nombres.
- Centenario unificado y las correspondencias históricas ya conciliadas.

No se reabren esas decisiones. Los 93 identificadores de candidato y sus rutas se conservan. La numeración siguiente solo facilita la revisión.

## Tipos propuestos

Se usan los siete tipos actuales de `lib/place-types.ts` y sus etiquetas en `lib/place-presentation.ts`. No se agregan tipos ni se modifican modelos o validaciones.

| Tipo | Código existente | Cantidad |
| --- | --- | ---: |
| Área de conservación | conservation_area | 10 |
| Área silvestre protegida | protected_area | 32 |
| Sector | sector | 13 |
| Estación o proyecto | station_project | 4 |
| Centro educativo | education_site | 8 |
| Sitio comunitario | community_site | 4 |
| Otro | other | 22 |
| **Total** | | **93** |

«Otro» es el encaje técnico propuesto para las 17 fichas geográficas, la agrupación padre de estaciones, dos oficinas y dos fincas. No implica que hayan perdido su función de padre o la identidad confirmada. La provincia, cantón o localidad permanece en su ruta y descripción; no se inventan categorías nuevas de aplicación.

Las 31 sugerencias de ASP se basan en la denominación documental. **No certifican su categoría legal o situación actual.** Todas las clasificaciones requieren aprobación; once casos se destacan para revisión específica en la tabla.

## Estado activo/inactivo: propuesta separada de la vigencia

**Estado actual conocido: desconocido en los 93.** No se ha deducido de visitas históricas, nombres, hijos, fotografías o registros de 2026. No hay estados activos o inactivos confirmados.

Como política inicial de catálogo, propongo **inactivo preventivo para los 93**, exclusivamente si el usuario aprueba esa política antes de una eventual creación. Significa «todavía no habilitado para nuevas selecciones», no que el lugar esté cerrado, haya desaparecido o no opere. Es una recomendación operativa reversible, no un dato extraído de las fuentes. `proposedInitialActive=false` y `knownCurrentActive=null` se mantienen en campos diferentes; `stateConfirmed=false` en todos.

El usuario puede aprobar otra selección de activos para el primer uso, sin tener que afirmar una vigencia histórica. Para activar un destino deben estar activos también sus padres. Por ejemplo, habilitar Centenario requiere habilitar San José y Goicoechea; un padre inactivo impide nuevas selecciones de sus descendientes. Según las reglas actuales, eso no elimina lugares, documentos o vínculos anteriores ni cambia automáticamente el estado propio de los hijos.

No se recomienda activar padres automáticamente por tener hijos o por su carácter geográfico. Si se aprueba una activación por rama, debe indicarse expresamente. Esta propuesta no se copia a decisiones confirmadas ni al escritor archivístico.

## Tabla completa

En **todas las filas**, el estado actual es desconocido y el estado inicial propuesto es **inactivo preventivo, pendiente de aprobación**. «Sí» en revisión específica señala una decisión de clasificación particular; las demás clasificaciones también pueden aprobarse o corregirse, por grupos si se prefiere.

| Nº | Ruta completa | Tipo propuesto | Revisión específica |
| ---: | --- | --- | --- |
| 01 | Cartago | Otro | No: confirmada |
| 02 | Cartago → Oreamuno | Otro | No: confirmada |
| 03 | Cartago → Oreamuno → Escuela San Pablo | Centro educativo | No: confirmada |
| 04 | Cartago → Oreamuno → San Juan de Chicuá | Otro | No: confirmada |
| 05 | Estaciones de Conservacion de ASVO | Otro | No: confirmada |
| 06 | Estaciones de Conservacion de ASVO → Estación Robles-Kaufman en Tortuguero | Estación o proyecto | No: confirmada |
| 07 | Estaciones de Conservacion de ASVO → La Estación de Conservación de Tortugas Marinas en Playa Buena Vista | Estación o proyecto | No: confirmada |
| 08 | Estaciones de Conservacion de ASVO → La Estación de Conservación e Investigación de Tortugas Marinas en Playa Montezuma | Estación o proyecto | No: confirmada |
| 09 | Guanacaste | Otro | No: confirmada |
| 10 | Guanacaste → Bagaces | Otro | No: confirmada |
| 11 | Guanacaste → Bagaces → Parque Medardo Guido Acevedo | Sitio comunitario | No: confirmada |
| 12 | Heredia | Otro | No: confirmada |
| 13 | Heredia → Santo Domingo | Otro | No: confirmada |
| 14 | Heredia → Santo Domingo → Parque Ecológico del Sistema Nacional de Áreas de Conservación, Santa Rosa | Sitio comunitario | No: confirmada |
| 15 | Limón | Otro | No: confirmada |
| 16 | Limón → Pococí | Otro | No: confirmada |
| 17 | Limón → Pococí → Pueblo de Tortuguero | Sitio comunitario | No: confirmada |
| 18 | Puntarenas | Otro | No: confirmada |
| 19 | Puntarenas → Quepos | Otro | No: confirmada |
| 20 | Puntarenas → Quepos → Centro Educativo El Pasito | Centro educativo | No: confirmada |
| 21 | Puntarenas → Quepos → Centro Educativo El Silencio | Centro educativo | No: confirmada |
| 22 | Puntarenas → Quepos → Centro Educativo Finca La Mona | Centro educativo | No: confirmada |
| 23 | Puntarenas → Quepos → Centro Educativo Finca Marítima | Centro educativo | No: confirmada |
| 24 | San José | Otro | No: confirmada |
| 25 | San José → Alajuelita | Otro | No: confirmada |
| 26 | San José → Alajuelita → Centro de Educación Salesiana Don Bosco | Centro educativo | No: confirmada |
| 27 | San José → Goicoechea | Otro | No: confirmada |
| 28 | San José → Goicoechea → Parque Municipal Centenario, Guadalupe | Sitio comunitario | No: confirmada |
| 29 | San José → Montes de Oca | Otro | No: confirmada |
| 30 | San José → Montes de Oca → Universidad de Costa Rica, Ciudad Universitaria Rodrigo Facio Brenes, San Pedro | Centro educativo | No: confirmada |
| 31 | San José → Moravia | Otro | No: confirmada |
| 32 | San José → Moravia → Instituto de Psicopedagogía Integral y Colegio Isaac Martin | Centro educativo | No: confirmada |
| 33 | San José → San José | Otro | No: confirmada |
| 34 | San José → San José → Oficinas de la Asociación de Voluntarios para el Servicio en Áreas Protegidas | Otro | No: confirmada |
| 35 | Área de Conservación Arenal Huetar Norte | Área de conservación | No: confirmada |
| 36 | Área de Conservación Arenal Huetar Norte → Oficina administrativa en Pital | Otro | No: confirmada |
| 37 | Área de Conservación Arenal Huetar Norte → Parque Nacional del Agua Juan Castro Blanco | Área silvestre protegida | No: confirmada |
| 38 | Área de Conservación Arenal Huetar Norte → Parque Nacional del Agua Juan Castro Blanco → Sector Volcán Viejo | Sector | No: confirmada |
| 39 | Área de Conservación Arenal Huetar Norte → Parque Nacional Volcán Arenal | Área silvestre protegida | No: confirmada |
| 40 | Área de Conservación Arenal Huetar Norte → Refugio Nacional de Vida Silvestre Mixto Caño Negro | Área silvestre protegida | No: confirmada |
| 41 | Área de Conservación Arenal Huetar Norte → Refugio Nacional de Vida Silvestre Mixto Maquenque | Área silvestre protegida | No: confirmada |
| 42 | Área de Conservación Arenal Tempisque | Área de conservación | No: confirmada |
| 43 | Área de Conservación Arenal Tempisque → Parque Nacional Palo Verde | Área silvestre protegida | No: confirmada |
| 44 | Área de Conservación Arenal Tempisque → Parque Nacional Volcán Tenorio | Área silvestre protegida | No: confirmada |
| 45 | Área de Conservación Arenal Tempisque → Refugio Nacional de Vida Silvestre Cipancí | Área silvestre protegida | No: confirmada |
| 46 | Área de Conservación Arenal Tempisque → Reserva Biológica Lomas de Barbudal | Área silvestre protegida | No: confirmada |
| 47 | Área de Conservación Arenal Tempisque → Zona Protectora Abangares | Área silvestre protegida | No: confirmada |
| 48 | Área de Conservación Arenal Tempisque → Zona Protectora Abangares → Sitio: Finca Experimental Cerritos | Otro | No: confirmada |
| 49 | Área de Conservación Central | Área de conservación | No: confirmada |
| 50 | Área de Conservación Central → Finca Cerro Rayo, Turrubares | Otro | No: confirmada |
| 51 | Área de Conservación Central → Monumento Nacional Guayabo | Área silvestre protegida | No: confirmada |
| 52 | Área de Conservación Central → Parque Nacional Braulio Carrillo | Área silvestre protegida | No: confirmada |
| 53 | Área de Conservación Central → Parque Nacional Braulio Carrillo → Sector Volcán Barva | Sector | No: confirmada |
| 54 | Área de Conservación Central → Parque Nacional La Cangreja | Área silvestre protegida | No: confirmada |
| 55 | Área de Conservación Central → Parque Nacional Los Quetzales | Área silvestre protegida | No: confirmada |
| 56 | Área de Conservación Central → Parque Nacional Volcán Irazú | Área silvestre protegida | No: confirmada |
| 57 | Área de Conservación Central → Parque Nacional Volcán Irazú → Cráteres | Sector | No: confirmada |
| 58 | Área de Conservación Central → Parque Nacional Volcán Irazú → Sector Prusia | Sector | No: confirmada |
| 59 | Área de Conservación Central → Parque Nacional Volcán Poás | Área silvestre protegida | No: confirmada |
| 60 | Área de Conservación Central → Parque Nacional Volcán Turrialba | Área silvestre protegida | No: confirmada |
| 61 | Área de Conservación Central → Parque Natural Urbano Lorne Ross Ashley | Área silvestre protegida | No: confirmada |
| 62 | Área de Conservación Central → Reserva Forestal Grecia | Área silvestre protegida | No: confirmada |
| 63 | Área de Conservación Central → Reserva Forestal Grecia → Sector Bosque del Niño | Sector | No: confirmada |
| 64 | Área de Conservación Guanacaste | Área de conservación | No: confirmada |
| 65 | Área de Conservación Guanacaste → Parque Nacional Guanacaste | Área silvestre protegida | No: confirmada |
| 66 | Área de Conservación Guanacaste → Parque Nacional Guanacaste → Sector Pocosol | Sector | No: confirmada |
| 67 | Área de Conservación Guanacaste → Parque Nacional Rincón de la Vieja | Área silvestre protegida | No: confirmada |
| 68 | Área de Conservación Guanacaste → Parque Nacional Rincón de la Vieja → Sector Las Pailas | Sector | No: confirmada |
| 69 | Área de Conservación Guanacaste → Parque Nacional Santa Rosa | Área silvestre protegida | No: confirmada |
| 70 | Área de Conservación Guanacaste → Parque Nacional Santa Rosa → Sector Marino, Archipiélago Islas Murciélago | Sector | No: confirmada |
| 71 | Área de Conservación Guanacaste → Parque Nacional Santa Rosa → Sector Marino, Archipiélago Islas Murciélago → Estación Biológica Isla San José | Estación o proyecto | No: confirmada |
| 72 | Área de Conservación Guanacaste → Parque Nacional Santa Rosa → Sector Murciélago | Sector | No: confirmada |
| 73 | Área de Conservación Guanacaste → Refugio Nacional de Vida Silvestre Bahía Junquillal | Área silvestre protegida | No: confirmada |
| 74 | Área de Conservación La Amistad Caribe | Área de conservación | No: confirmada |
| 75 | Área de Conservación La Amistad Caribe → Parque Nacional Cahuita | Área silvestre protegida | No: confirmada |
| 76 | Área de Conservación La Amistad Caribe → Parque Nacional Cahuita → Sector Puerto Vargas | Sector | No: confirmada |
| 77 | Área de Conservación La Amistad Caribe → Refugio Nacional de Vida Silvestre Mixto Gandoca-Manzanillo | Área silvestre protegida | No: confirmada |
| 78 | Área de Conservación La Amistad Caribe → Reserva Biológica Hitoy Cerere | Área silvestre protegida | No: confirmada |
| 79 | Área de Conservación La Amistad Pacífico | Área de conservación | No: confirmada |
| 80 | Área de Conservación La Amistad Pacífico → Parque Nacional Chirripó | Área silvestre protegida | No: confirmada |
| 81 | Área de Conservación La Amistad Pacífico → Parque Nacional Tapantí Macizo de la Muerte | Área silvestre protegida | No: confirmada |
| 82 | Área de Conservación Osa | Área de conservación | No: confirmada |
| 83 | Área de Conservación Osa → Parque Nacional Corcovado | Área silvestre protegida | No: confirmada |
| 84 | Área de Conservación Osa → Parque Nacional Corcovado → Sector La Leona | Sector | No: confirmada |
| 85 | Área de Conservación Osa → Parque Nacional Corcovado → Sector San Pedrillo | Sector | No: confirmada |
| 86 | Área de Conservación Osa → Parque Nacional Corcovado → Sector Sirena | Sector | No: confirmada |
| 87 | Área de Conservación Pacífico Central | Área de conservación | No: confirmada |
| 88 | Área de Conservación Pacífico Central → Parque Nacional Carara | Área silvestre protegida | No: confirmada |
| 89 | Área de Conservación Tempisque | Área de conservación | No: confirmada |
| 90 | Área de Conservación Tempisque → Parque Nacional Barra Honda | Área silvestre protegida | No: confirmada |
| 91 | Área de Conservación Tempisque → Refugio Nacional de Vida Silvestre Privado Karen Mogensen | Área silvestre protegida | No: confirmada |
| 92 | Área de Conservación Tortuguero | Área de conservación | No: confirmada |
| 93 | Área de Conservación Tortuguero → Parque Nacional Tortuguero | Área silvestre protegida | No: confirmada |

## Casos de clasificación que requieren atención particular

- **05. Estaciones de Conservacion de ASVO → Otro:** Otro como ficha padre de estaciones; no confundir la agrupación con una estación física.
- **11. Parque Medardo Guido Acevedo → Sitio comunitario:** Sitio comunitario por propuesta funcional de parque; confirmar clasificación operativa.
- **14. Parque Ecológico del Sistema Nacional de Áreas de Conservación, Santa Rosa → Sitio comunitario:** Sitio comunitario propuesto; el nombre Parque Ecológico no demuestra por sí solo una categoría legal ASP.
- **28. Parque Municipal Centenario, Guadalupe → Sitio comunitario:** Sitio comunitario para el parque confirmado; no reabre la identidad unificada de Centenario.
- **34. Oficinas de la Asociación de Voluntarios para el Servicio en Áreas Protegidas → Otro:** Otro para oficinas; el nombre de la organización no convierte la sede en ASP.
- **36. Oficina administrativa en Pital → Otro:** Otro para oficina administrativa; ser hija de un área de conservación no determina su tipo.
- **48. Sitio: Finca Experimental Cerritos → Otro:** Otro para finca experimental; no heredar automáticamente el tipo ASP de Abangares.
- **50. Finca Cerro Rayo, Turrubares → Otro:** Otro para finca; su ubicación bajo ACC no prueba una categoría legal de protección.
- **61. Parque Natural Urbano Lorne Ross Ashley → Sitio comunitario:** Sitio comunitario como clasificación operativa propuesta; confirmar si corresponde usar ASP con respaldo vigente.
- **70. Sector Marino, Archipiélago Islas Murciélago → Sector:** Sector para el nodo marino/archipiélago ya conciliado; mantiene separación de Sector Murciélago.
- **71. Estación Biológica Isla San José → Estación o proyecto:** Estación o proyecto para estación biológica; confirmar adecuación de esta categoría técnica.

## Confirmaciones necesarias

1. **Aprobar o corregir la clasificación propuesta**, incluyendo «Otro» para fichas geográficas y el padre de estaciones. Esa elección técnica no reabre su existencia como fichas padre.
2. **Resolver las once clasificaciones destacadas**, sin heredar el tipo del padre a una finca/oficina ni equiparar cualquier nombre «parque» a una ASP.
3. **Aprobar la política inicial de estado**: inactivo preventivo para todos, o indicar qué lugares/ramas habilitar para nuevas selecciones. En la segunda opción revisar también la cadena de padres. No se presupone ninguna respuesta.

Permanece abierto `CAT_ALTAS`. Preparar esta propuesta no completa esa tarea ni autoriza crear fichas. No se requiere volver a confirmar Centenario, sedes, jerarquías o desconocidos históricos.

## Archivos para revisar

- [CSV de los 93 lugares](anexos/propuesta-clasificacion-lugares-2026.csv): incluye ruta, propuesta, motivo, estado actual/propuesto y columnas vacías para tipo elegido, estado elegido y comentario del usuario. Las columnas vacías no son instrucciones de borrado. Este CSV no es compatible ni está habilitado como comando de aplicación.
- [JSON de propuesta](anexos/propuesta-clasificacion-lugares-2026.json): identificadores estables, nombres originales, ambos nombres de la sede educativa, razones y separación de hechos/propuestas. `aplicable=false` y sin autorización de escritura.
- [Verificación estática](verificacion-propuesta-clasificacion-lugares.json).

Comprobaciones locales de archivos: 93 candidatos únicos y coincidentes con el anexo vigente; todas las rutas/padres y nombres intactos; suma de tipos 93 y códigos dentro de los siete admitidos; 17 fichas geográficas conservadas, padre ASVO y sede compartida intactos; 93 estados actuales desconocidos y cero aprobaciones; CSV y JSON concordantes. No se ejecutaron suites funcionales, SQL, builds ni CUA porque esta etapa solo agrega documentación de propuesta. No se modificó el revisor, el anexo confirmado, los archivos del lote ni la base, ni se importó o publicó.

## Confirmación posterior: Lorne Ross Ashley

El usuario confirmó **Área silvestre protegida** para Parque Natural Urbano Lorne Ross Ashley. JSON y CSV actualizados: una clasificación confirmada y diez casos particulares restantes. Los apartados anteriores que describen once revisiones o todas las clasificaciones sin aprobar corresponden a la propuesta inicial. Su estado actual permanece desconocido y el estado inicial propuesto sigue sin aprobar. No se certifica externamente categoría legal o vigencia; se registra la decisión del usuario. Sin cambios de base, importación o publicación.

## Confirmación posterior: diez clasificaciones particulares restantes

El usuario aprobó las diez clasificaciones propuestas de los nodos 5, 11, 14, 28, 34, 36, 48, 50, 70 y 71. Se conservaron tipos, nombres, rutas e identidades; JSON y CSV reflejan la confirmación. Junto con Lorne Ross Ashley son **11 clasificaciones confirmadas y cero revisiones particulares pendientes**. Los otros 82 tipos siguen siendo propuestas: esta confirmación se limita a los diez casos indicados, no constituye aprobación global. El estado activo/inactivo de los 93 permanece pendiente y desconocido; el inactivo preventivo continúa como política propuesta, no aprobada. No se modificó el revisor, la base ni el lote fuente; no se importó ni publicó.

## Aprobación final de las clasificaciones

El usuario confirmó las 82 clasificaciones restantes. Con las 11 aprobadas previamente, los **93 tipos están confirmados**. No se cambian categorías propuestas, identidades, rutas o nombres; se registra su aprobación en JSON y CSV. Quedan **93 estados activo/inactivo pendientes**, sin vigencia deducida de documentos históricos. `knownCurrentActive=null`, `stateConfirmed=false`, `catalogueApproved=false` y `aplicable=false` se mantienen: confirmar tipos no autoriza crear fichas, importar ni escribir en base.

## Estado activo de los 93 lugares: confirmado para la propuesta

El usuario aprobó marcar los 93 candidatos como activos en la propuesta. JSON y CSV actualizados: `proposedInitialActive=true` y `stateConfirmed=true` en todos, incluidos los padres. La propuesta de inactivo preventivo queda sustituida. `knownCurrentActive=null` permanece porque no se consultó la base ni se verificó vigencia externa. Las 93 clasificaciones, rutas, nombres e identidades no cambian. `aplicable=false`, `catalogueApproved=false` y la ausencia de autorización de escritura se mantienen. No se crean ni activan fichas reales.
