# MEMORY.md — Arcane Sheet (DnD web)

Estado y decisiones del proyecto. Léelo junto con `AGENTS.md` antes de tocar nada.

## Origen

- Especificación: `../inf/Arcane_Sheet_Guia_Desarrollo_Mobile_First.pdf` (v2.0, mobile first).
- Referencia de reglas: https://5e.tools/ con reglas **D&D 5.5e (2024)**.
- Requisitos del usuario: todo en español; hechizos y habilidades con nombre en inglés y español.

## Decisiones

- **2026-12-04 — Stack solo frontend.** La guía pedía React + FastAPI + PostgreSQL, pero en la PC no hay
  Python. El usuario eligió React 19 + TypeScript + Tailwind 4 + Vite + Dexie (IndexedDB) como PWA.
  Respaldo/traspaso de datos con exportar/importar JSON. Un backend futuro se conectaría en `src/application/`.
- Contenido del catálogo: resúmenes propios en español (SRD 5.2, CC BY 4.0, y nombres del PHB 2024).
  No copiar texto literal de 5e.tools ni de los libros.
- Biblioteca = catálogo base en código (`src/data/`) + registros propios en IndexedDB. Las asignaciones a un
  personaje guardan `libraryId` + `override` mínimo, para que editar uno no afecte a otros.
- Nombres bilingües `{ es, en }`; el modo de visualización (ambos / español / inglés) está en Configuración.

- **2026-12-04 — Publicación.** Repo **público** en GitHub; sitio en **GitHub Pages cifrado con StatiCrypt** y una
  contraseña sencilla (secreto `SITE_PASSWORD` de Actions). El usuario rechazó Cloudflare. Build `pages` = archivo único
  (vite-plugin-singlefile, fuentes solo latinas) sin service worker. Cada amigo guarda sus personajes en su navegador.

- **2026-12-04 — Habilidad especial de la casa.** Cada personaje de la mesa tiene UNA habilidad homebrew
  (`Character.houseAbility`, reglas en `src/domain/house.ts`, UI en `components/HouseAbility.tsx`): nombre, cita,
  reglas, contador con umbral decreciente (auto +1 en ataques de conjuro), tabla para tirar, resultados y rasgos extra.
  Se muestra arriba en «Habilidades» y compacta en «Resumen».
- **Eduard real** (`src/data/examples.ts`) cargado de `Desktop/Eduard/` (ficha PDF + pptx): Horror Cósmico (SHC manual,
  Fobias y Manías 1d100 con 100 entradas numeradas como el PDF «pdf warlock Eduard 2-1.pptx.pdf», Cunning Profana). Migraciones `seedVersion` 2 (reemplaza el Eduard de ejemplo de la guía)
  3 (repara Explosión Agonizante) 4 (1d100 y SHC sin suma automática: el jugador lleva la cuenta) 5 (tabla corregida: la 4 es «Horror Cósmico», la 99 Teratofobia, la 100 «Se repite») y 6 (nota: Brujo 7 confirmado).

- **2026-12-24 — Servidor de la mesa.** El usuario quiere que los personajes de sus amigos se guarden en su servidor
  de casa. Eligió **abrir a internet** (DuckDNS + puertos 80/443 en el módem + HTTPS con Caddy) y **una contraseña compartida**
  (todos ven y editan todo). Implementado: API Hono + SQLite en `server/`, sincronización con IndexedDB local
  (pendientes + sondeo cada 10 s, gana el último), respaldo diario. Desplegado en `~/arcane-sheet` del servidor; primero
  solo en la red de casa (http://192.168.1.27). Falta confirmar que el módem no
  está detrás de CGNAT. En modo servidor no se crea el Eduard de ejemplo: el usuario debe exportar su Eduard desde GitHub Pages e importarlo.

- **2026-12-24 — Dotes y subrazas.** A petición del usuario: las 75 dotes del PHB 2024 (`src/data/feats.ts` + las de
  origen en `features.ts`, campo `featType`, filtros por tipo en la biblioteca) y subrazas (`Character.lineage`,
  `SpeciesInfo.lineages` en `rules2024.ts`; se muestran como «Elfo (Drow)»). Las dotes no aplican sus efectos solas:
  son registros asignables, como los demás rasgos.

## Estado (2026-12-04)

- Hecho: Fase 1 completa y gran parte de la Fase 2 de la guía (PG, ranuras normales y de pacto,
  concentración, usos de rasgos, descansos 2024, dados con ventaja/desventaja, críticos, historial).
- Verificado: 22 pruebas Vitest; build OK; navegador a 360/390/430/1280 px sin scroll horizontal ni errores;
  criterios de aceptación de la guía (2 personajes, override aislado, persistencia tras recargar).
- Personaje de ejemplo: Eduard Bruen (Humano, Brujo 7, Gran Antiguo) se crea en la primera carga.

## Pendiente

- Confirmar con el usuario: qué es «Conocimiento Prohibido»; percepción pasiva 10 en su ficha (con SAB 13 sería 11).
- Confirmado por el usuario: Eduard es Brujo nivel 7 (7d8); él lleva la cuenta de SHC y decide cuándo tirar en la tabla.

- Fase 3: importación de fichas PDF (en el menú «Más» aparece como pendiente).
- Fase 4: backend/sincronización, cuentas, offline completo.
- Validar con el usuario/DM los datos de Eduard: habilidades con competencia, trasfondo, escalado de
  Shillelagh (2024 a nivel 7 = 1d10+4; la ficha dice 1d8+4), reglas homebrew Cunning Profana y SHC.
- Ampliar catálogo: más hechizos, subclases, objetos mágicos.
- El bundle JS pasa de 500 kB (aviso de Vite); se puede dividir con `import()` si hace falta.

- Servidor: falta que el usuario cree el subdominio DuckDNS, abra 80/443 en el módem hacia 192.168.1.27 y pase el
  token; después poner SITE_ADDRESS=<sub>.duckdns.org, COOKIE_SECURE=1 y `docker compose --profile internet up -d`.
  Decidir si se retira la versión de GitHub Pages (dos sitios con datos distintos confunden).

## Trucos aprendidos

- El puerto 5173 lo ocupa otro proyecto (Barbería): Arcane Sheet usa 5180 (dev) y 5181 (preview), fijados en `vite.config.ts`.

- En el login cifrado, el error de contraseña sale como alerta del navegador (plantilla de StatiCrypt).
- Tailwind 4: las clases propias que se usan dentro de `@apply` (`btn`, `card`, `chip`...) deben declararse
  con `@utility`, no en `@layer components`.
- Para probar en navegador sin instalar Chromium: `playwright-core` con
  `executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'`.
- Probar sincronización: dos contextos de navegador (playwright-core + Edge) contra `npm start` local; comprobar que
  la revisión del servidor sube exactamente una vez por cambio (sin "ecos" de lo bajado).
