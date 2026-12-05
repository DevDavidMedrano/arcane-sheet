# Arcane Sheet — Fichas de D&D 5.5e (2024)

Aplicación web *mobile-first* (PWA) para guardar y usar en partida varios personajes de
Dungeons & Dragons con las reglas de 2024. Interfaz en español; hechizos, armas, rasgos y
habilidades muestran el nombre en español y el original en inglés (configurable).

Basada en la guía `../inf/Arcane_Sheet_Guia_Desarrollo_Mobile_First.pdf` (Fase 1 + parte de la Fase 2).

## Uso

```powershell
& "C:\Program Files\nodejs\npm.cmd" install
& "C:\Program Files\nodejs\npm.cmd" run dev        # desarrollo: http://localhost:5180
& "C:\Program Files\nodejs\npm.cmd" test           # pruebas del motor de reglas
& "C:\Program Files\nodejs\npm.cmd" run build      # compila a dist/ (sitio estático + PWA)
& "C:\Program Files\nodejs\npm.cmd" run preview    # sirve dist/
```

Los datos se guardan **solo en el navegador** (IndexedDB). Para respaldarlos o pasarlos a otro
dispositivo: *Configuración → Exportar todo / Importar JSON*.

## Qué incluye

- **Mis personajes**: crear, editar, duplicar, archivar y eliminar (con confirmación). Retrato,
  campaña, especie, trasfondo, multiclase con subclases, PX, idiomas.
- **Resumen**: PG actuales/máximos/temporales con daño/curación, salvaciones contra la muerte,
  CA, iniciativa, velocidad, competencia, inspiración heroica, 6 atributos, salvaciones,
  18 habilidades y pasivas (todo se tira tocando), acciones rápidas, condiciones y agotamiento 2024,
  descanso corto (Dados de Golpe) y largo.
- **Hechizos**: CD y ataque, ranuras normales y de pacto, búsqueda y filtros (nivel, preparados,
  concentración, ritual, ataque, salvación, daño), detalle completo, lanzar gastando ranura del nivel
  elegido, escalado automático (trucos 5/11/17, ranuras superiores), concentración.
- **Acciones**: armas con ataque/daño calculados, versátil, crítico 2024, maestría de armas,
  acciones estándar de combate.
- **Habilidades**: rasgos de clase/subclase, invocaciones, dotes, especie; usos con recuperación
  por descanso, contadores homebrew.
- **Más**: inventario con peso y monedas, familiar, notas.
- **Biblioteca**: catálogo base (~60 hechizos, 38 armas, rasgos, dotes, objetos) + registros propios.
  Las asignaciones guardan solo los cambios del personaje (*override*), así editar un hechizo de un
  personaje no afecta a otros.
- **Dados**: botón flotante, ventaja/desventaja, fórmulas (`2d6+3`, sin ejecutar código) e historial por personaje.

## Publicar con contraseña (Cloudflare Pages)

El repositorio es público, pero el sitio se publica en Cloudflare Pages protegido con usuario y
contraseña. La revisión la hace `functions/_middleware.ts` en el servidor de Cloudflare; la contraseña
vive en una variable secreta de Cloudflare y **nunca** en el código.

1. Cloudflare → *Workers & Pages* → *Create* → *Pages* → *Connect to Git* → elige este repositorio.
2. Build: comando `npm run build`, carpeta de salida `dist`.
3. *Settings → Variables and Secrets*: `SITE_PASSWORD` (tipo **Secret**) y, opcional, `SITE_USER`.
   Añade también `NODE_VERSION` = `22`.
4. Vuelve a desplegar. Sin `SITE_PASSWORD` el sitio responde "Sitio cerrado" (falla segura).

Cada `git push` a `main` vuelve a publicar automáticamente.

## Arquitectura

```
src/
  domain/          entidades y reglas puras (sin React ni BD) + pruebas
  data/            catálogo 2024: clases, especies, trasfondos, hechizos, armas, rasgos, ejemplo Eduard
  infrastructure/  IndexedDB (Dexie)
  application/     casos de uso: personajes, biblioteca, tiradas, ajustes, avisos
  presentation/    React: pantallas, pestañas de la ficha y componentes
functions/         Cloudflare Pages Functions (contraseña del sitio)
tests/             pruebas de las funciones de Cloudflare
```

Stack: React 19 + TypeScript + Tailwind CSS 4 + Vite + Dexie + vite-plugin-pwa. Se eligió
**solo frontend** en lugar del FastAPI + PostgreSQL de la guía; la capa `application/` es el punto
donde se conectaría una API más adelante.

## Contenido y licencias

El contenido base son resúmenes propios en español del SRD 5.2 (CC BY 4.0) y referencias a
nombres del Player's Handbook 2024. Para el texto completo de reglas consulta https://5e.tools/
o tus libros. No se copian textos protegidos.

## Pendiente (siguientes fases)

- Importación de fichas PDF (Fase 3).
- Sincronización/backend, cuentas y offline completo (Fase 4).
- Validar datos de Eduard marcados como pendientes (habilidades, trasfondo, escalado de Shillelagh)
  y reglas homebrew exactas (Cunning Profana, SHC) con el DM.
- Ampliar el catálogo (más hechizos, subclases, objetos mágicos).
