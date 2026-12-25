# AGENTS.md — Arcane Sheet (DnD web)

Lee también `MEMORY.md` (estado, decisiones y pendientes) y `README.md` (uso y arquitectura).

- App web React 19 + TypeScript + Tailwind 4 + Vite, **solo frontend** (IndexedDB via Dexie). Decisión del usuario
  (2026-12-04) frente al FastAPI + PostgreSQL de la guía `../inf/Arcane_Sheet_Guia_Desarrollo_Mobile_First.pdf`.
- Reglas: D&D 5.5e (2024). UI en español; nombres de hechizos/armas/rasgos como `{ es, en }`.
- Comandos: usa `C:\Program Files\nodejs\npm.cmd` (npm.ps1 bloqueado). `npm test` (vitest), `npm run build`.
- Tailwind 4: las clases reutilizables (`btn-*`, `card`, `chip`...) se definen con `@utility` en `src/index.css`,
  no en `@layer components` (si no, `@apply` falla).
- Las reglas van en `src/domain/rules.ts` (puras y con pruebas en `rules.test.ts`). No ejecutar fórmulas de usuario:
  usar `src/domain/dice.ts`.
- Asignaciones de biblioteca = `libraryId` + `override` mínimo (`diffOverride`). Nunca copiar el registro completo.
- No copiar texto literal de 5e.tools ni de libros: resúmenes propios.
- Verificar a 360/390/430 px sin scroll horizontal.
- Repositorio git público en GitHub (`DevDavidMedrano/arcane-sheet`, rama `main`). Commits solo si el usuario lo pide.
- Publicación: GitHub Pages **cifrado** con StatiCrypt vía `.github/workflows/pages.yml` (`npm run build:pages` = un solo
  index.html con todo incrustado). Contraseña en el secreto de Actions `SITE_PASSWORD`; nunca en el repo. Sin Cloudflare
  (decisión del usuario). Si se agregan assets nuevos, deben quedar incrustados en el index.html para quedar cifrados.
- **Servidor de la mesa** (2026-12-24): `server/` (Hono + `node:sqlite`, `node server/index.ts` sin compilar; imports con
  extensión `.ts`, solo sintaxis borrable: nada de `enum` ni propiedades en el constructor) + `src/infrastructure/sync.ts`.
  Solo se activa en el build `--mode server` (`SERVER_MODE`); el build normal y el de Pages siguen siendo solo navegador.
  Pruebas en `server/app.test.ts`; `npm run typecheck` revisa también `server/tsconfig.json`.
- Desplegado en el servidor de casa del usuario (`ssh serverpapu@192.168.1.27`, Ubuntu, Docker) en `~/arcane-sheet`,
  con `deploy/docker-compose.yml` (app + Caddy + DuckDNS). La contraseña y el secreto viven solo en `~/arcane-sheet/deploy/.env`
  del servidor. Actualizar: copiar el código (tar por ssh o git pull) y `docker compose up -d --build` en `deploy/`.
  `sudo` en el servidor lo corre el usuario.
