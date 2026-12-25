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

Hay dos formas de usarla:

- **Solo navegador** (`npm run build`, y la versión de GitHub Pages): los datos viven en IndexedDB de cada
  navegador. Respaldo: *Configuración → Exportar todo / Importar JSON*.
- **Con servidor** (`npm run build:server` + `npm start`): los personajes de la mesa se guardan en el servidor
  (SQLite) y se sincronizan entre todos los jugadores. Ver «Servidor de la mesa».

## Qué incluye

- **Mis personajes**: crear, editar, duplicar, archivar y eliminar (con confirmación). Retrato,
  campaña, especie con subraza 2024 (linaje élfico/gnómico, legado infernal, ascendencia gigante o dracónica), trasfondo, multiclase con subclases, PX, idiomas.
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
- **Biblioteca**: catálogo base (~78 hechizos, 38 armas, rasgos, las 75 dotes del PHB 2024 —origen, generales,
  estilos de combate y dones épicos— con filtros por tipo, objetos) + registros propios.
  Las asignaciones guardan solo los cambios del personaje (*override*), así editar un hechizo de un
  personaje no afecta a otros.
- **Dados**: botón flotante, ventaja/desventaja, fórmulas (`2d6+3`, sin ejecutar código) e historial por personaje.

## Publicar con contraseña (GitHub Pages)

El repositorio es público y el sitio se publica en GitHub Pages **cifrado**: el workflow
`.github/workflows/pages.yml` compila la app en un solo `index.html` (`npm run build:pages`), lo cifra con
[StatiCrypt](https://github.com/robinmoisson/staticrypt) (AES + PBKDF2) usando el secreto `SITE_PASSWORD` y lo
publica. Al abrir la página se pide la contraseña; con «Recordarme» no se vuelve a pedir en ese dispositivo.

- La contraseña vive solo en *Settings → Secrets and variables → Actions → `SITE_PASSWORD`*; nunca en el código.
- Para cambiarla: edita el secreto y vuelve a ejecutar el workflow (*Actions → Publicar en GitHub Pages → Run workflow*).
- Sin el secreto, el workflow falla y no publica nada.
- Limitación: el cifrado se resuelve en el navegador, así que una contraseña muy corta se podría adivinar probando
  muchas. Como el código ya es público y los personajes se guardan en cada navegador, el riesgo es bajo.

Cada `git push` a `main` vuelve a publicar automáticamente.

## Servidor de la mesa (Docker)

`server/` es una API pequeña (Hono + `node:sqlite`, Node 24 la ejecuta sin compilar) que sirve la app compilada en
modo `server` y guarda personajes y registros propios de la biblioteca como documentos JSON con revisión global.

- **Entrada:** una contraseña compartida (`APP_PASSWORD`). La sesión es una cookie HttpOnly firmada (HMAC con
  `SESSION_SECRET`) que dura 180 días; cambiar la contraseña cierra todas las sesiones. Máx. 10 intentos fallidos
  por IP cada 15 min.
- **Sincronización** (`src/infrastructure/sync.ts`): IndexedDB sigue siendo la copia local (funciona sin conexión).
  Los hooks de Dexie marcan cada cambio local como pendiente y se sube; cada 10 s (y al volver a la pestaña)
  se bajan los cambios de los demás. Conflictos: gana el último que guarda (documento completo). Las tiradas y
  los ajustes no se sincronizan.
- **Respaldos:** al arrancar y cada 24 h en `/data/backups` (se conservan 14).

Despliegue (`deploy/`): `docker compose` con la app, Caddy (HTTPS automático) y un actualizador de DuckDNS.

```bash
cd deploy
cp .env.example .env    # llenar contraseña, secreto y dirección; nunca se versiona
docker compose up -d --build                       # en casa: SITE_ADDRESS=http://IP
docker compose --profile internet up -d --build    # internet: dominio DuckDNS + puertos 80/443 abiertos en el módem
```

Desarrollo: `APP_PASSWORD=x SESSION_SECRET=<32+ caracteres> COOKIE_SECURE=0 npm start` (puerto 8080) y
`npm run dev:server` (Vite con proxy de `/api`).

## Arquitectura

```
src/
  domain/          entidades y reglas puras (sin React ni BD) + pruebas
  data/            catálogo 2024: clases, especies, trasfondos, hechizos, armas, rasgos, ejemplo Eduard
  infrastructure/  IndexedDB (Dexie) y sincronización con el servidor
server/            API (Hono + SQLite), sesión con contraseña compartida + pruebas
deploy/            docker compose + Caddy + DuckDNS para el servidor de casa
  application/     casos de uso: personajes, biblioteca, tiradas, ajustes, avisos
  presentation/    React: pantallas, pestañas de la ficha y componentes
.github/workflows/ publicación cifrada en GitHub Pages
```

Stack: React 19 + TypeScript + Tailwind CSS 4 + Vite + Dexie + vite-plugin-pwa; servidor opcional con Hono +
SQLite. Se eligió esto en lugar del FastAPI + PostgreSQL de la guía.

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
