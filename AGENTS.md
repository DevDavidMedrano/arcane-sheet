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
- Publicación: Cloudflare Pages con contraseña (`functions/_middleware.ts`, secreto `SITE_PASSWORD` en Cloudflare).
  Nunca escribir contraseñas en el repo. No poner pruebas ni otros archivos dentro de `functions/` (cada archivo es una ruta).
