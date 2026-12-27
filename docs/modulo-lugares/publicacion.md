# Publicación autorizada de Lugares

El usuario autorizó publicar el módulo después del cierre local de etapa 8, manteniendo **PAUSADA la migración histórica de datos**. Este registro posterior actualiza el contexto operativo de los informes previos: sus afirmaciones de «solo local/no publicación» corresponden a las etapas de implementación y auditoría, no a esta autorización posterior.

## Esquema y conservación comprobados

Aplicadas únicamente las migraciones numeradas **0006_places, 0007_outing_place_snapshots, 0008_place_information y 0009_place_photos** a la base de la aplicación, previamente identificada con registro hasta 0005 y PostgreSQL `server_version_num=180007` (18.7 con sufijo de compilación de Neon). Plan final sin pendientes.

Antes de escribir se creó respaldo lógico privado en formato custom, permisos restringidos y SHA-256. Se verificó su índice con `pg_restore --list`; no se afirma una restauración completa ensayada. Archivo y manifiestos quedan fuera del repositorio, bajo `outputs/respaldos-privados-lugares/2026-12-27T15-27-21.775Z/` del espacio de trabajo, no del proyecto Git. No contiene información que deba subirse a GitHub.

Los conteos y hashes de las columnas anteriores de las **35 tablas públicas preexistentes** permanecieron idénticos antes/después (excluyendo el registro de migraciones, que debe cambiar). Las columnas nuevas de snapshots se excluyen de esa comparación; sus defaults y restricciones ya fueron verificados localmente. `places`, `place_photos` y `place_changes` quedaron en **cero filas**: no se cargaron ejemplos, contactos ni lugares reales. No se ejecutaron correo, Graph, limpieza de fotos, semillas o transformaciones históricas.

El pg_dump local de pruebas no incluye SSL. Para el respaldo final se instaló el cliente independiente Homebrew libpq 19.0 y se utilizó por ruta absoluta, con TLS nativo `verify-full`, hostname/CA verificados y channel binding requerido. No se cambió el PATH de Node/PostgreSQL fijado por `scripts/local-env.zsh` ni los proveedores. Los intentos previos de respaldo fallaron antes de migrar; sus diagnósticos y archivos incompletos permanecen privados. No se redujeron las protecciones de la conexión remota.

## Artefacto de código

La copia exacta preparada para publicar excluye el revisor histórico, sus pruebas/fixtures, comandos nuevos y documentación no publicada de aquella tarea. Las modificaciones compartidas de README, TODO, package.json y denominador unitario se seleccionan por contenido, preservando esas diferencias históricas en el árbol de trabajo. `.codex`, entornos privados y respaldos no se incluyen.

Comprobaciones de esa copia: tipos, lint (1000 archivos), formato configurado, contratos y **136 unitarias** correctas; build Next/Webpack/HTTP aislado correcto. Son 136 frente a las 151 del árbol local de auditoría porque las **15 pruebas del revisor histórico no forman parte de esta publicación**. Las 15 suites de integración y los 150 controles específicos de Lugares de la auditoría anterior siguen documentados en [el cierre](auditoria-final.md); no se ejecutaron sus fixtures contra la base remota.

Código preparado para `main`, rama de producción conectada a Vercel. El estado del despliegue se comprueba después del push mediante el estado del commit y lecturas HTTP sin mutaciones. Este documento registra el esquema aplicado y la preparación verificada; no sustituye la comprobación posterior del proveedor ni una prueba de inicio de sesión institucional.

## Pendientes preservados

Funcionarios/contactos sigue bloqueado por el módulo maestro ausente. Matriz CUA restante, lectores hablados, dispositivos, otros motores/zoom y decisiones institucionales de galería/retención permanecen independientes. No se modifican permisos efectivos para facilitar acceso al nuevo menú.

La migración histórica continúa **PAUSADA**. Publicar Lugares y aplicar su esquema no autoriza importar el lote, crear registros históricos ni resolver sus decisiones de datos.
