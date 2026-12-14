# Tema de Blogger (`blogspot.xml`)

Guía para cambiar cualquier cosa relacionada con el blog
(`https://lexgeocat17.blogspot.com/`): textos, colores, menú, secciones,
estadísticas, enlaces al sitio principal o el dominio.

---

## Mapa rápido

```
scripts/blogger-template.xml   ← FUENTE del tema (se edita aquí)
            +
src/config/site.ts             ← datos globales (nombre, redes, URLs, worker…)
            │
            ▼
scripts/build-blogger-theme.mjs
  1. inyecta los {{PLACEHOLDERS}}
  2. valida el XML
            │
            ▼
dist/blogspot.xml              ← artefacto generado (NO se edita)
            │
            ▼  (subida MANUAL)
Blogger → Tema → ⋮ → Restaurar
```

Regla de oro: **se edita `scripts/blogger-template.xml` y/o `src/config/site.ts`**;
`dist/blogspot.xml` se regenera siempre.

---

## 1. Dos mundos separados

| Qué | Dónde vive | ¿Requiere build/deploy? |
|---|---|---|
| **Posts, páginas, comentarios, etiquetas** | Panel de Blogger | No |
| **Diseño del blog** (HTML, CSS, JS) | Repo → `scripts/blogger-template.xml` | Sí (`npm run build:blogger`) + subida manual |
| **Datos globales** (nombre, redes, correo, WhatsApp, worker, GoatCounter) | Repo → `src/config/site.ts` | Sí (`npm run build:blogger`) + subida manual |

El sitio de GitHub Pages **no copia los posts**: los lee en vivo por JSONP desde
`https://lexgeocat17.blogspot.com/feeds/posts/default`
(`src/features/blog/useBloggerFeed.ts`). Por eso publicar un post no exige
tocar el repo.

---

## 2. Archivos que importan

| Archivo | Rol | ¿Se edita? |
|---|---|---|
| `scripts/blogger-template.xml` | Tema completo del blog: `<head>`, `<b:skin>` (CSS), widgets y scripts inline | **Sí** |
| `src/config/site.ts` | Datos que se inyectan con placeholders | **Sí** (solo datos globales) |
| `scripts/build-blogger-theme.mjs` | Compila y valida. Solo si cambias las reglas de validación | Casi nunca |
| `dist/blogspot.xml` | Salida generada y validada | **No** (se sobrescribe) |
| `../blogspot.xml` (fuera del repo) | Copia maestra opcional: si existe, el script también la escribe | No |
| `src/shared/utils/categories.ts` | Mapea etiquetas de Blogger → badge del sitio | Sí, si cambian categorías |
| `src/content/topics.ts` | `blogLabel`, `blogLimit` y `blogCtaHref` de cada página de tema | Sí, si cambian etiquetas o enlaces |

`dist/` está en `.gitignore`: el XML **no se commitea**. En cada deploy del CI
(`.github/workflows/deploy.yml`, que corre `npm run build`) se regenera y queda
publicado en `https://lexgeocat.github.io/blogspot.xml`.

---

## 3. Placeholders disponibles

El script reemplaza estos tokens dentro de `scripts/blogger-template.xml` con
valores extraídos de `src/config/site.ts`:

| Placeholder | Valor en `site.ts` |
|---|---|
| `{{SITE_NAME}}` | `name` |
| `{{SITE_TAGLINE}}` | `tagline` |
| `{{SITE_URL}}` | `url` |
| `{{SITE_EMAIL}}` | `email` |
| `{{SITE_WHATSAPP}}` | `whatsapp` |
| `{{SITE_WHATSAPP_NUMBER}}` | `whatsappNumber` (disponible, hoy sin uso en el tema) |
| `{{SITE_LOCATION}}` | `location` |
| `{{SITE_FOUNDER}}` | `founder` |
| `{{SOCIAL_FACEBOOK}}` | `social.facebook` |
| `{{SOCIAL_LINKEDIN}}` | `social.linkedin` |
| `{{SOCIAL_YOUTUBE}}` | `social.youtube` |
| `{{SOCIAL_WHATSAPP}}` | `social.whatsapp` |
| `{{BLOG_URL}}` | `blog.url` (sin `/` final) |
| `{{GOATCOUNTER_WORKER}}` | `worker` (sin `/` final) |
| `{{ISOTIPO_URL}}` | `${url}/isotipo.webp` |

> **Importante:** el extractor usa la regex `clave: 'valor'` (comillas
> **simples**). Si en `site.ts` cambias un valor a comillas dobles o backticks,
> el build falla con `No se pudo extraer "…" desde src/config/site.ts`.
> Tampoco agregues otra clave `worker:` o `url:` antes de las existentes: se
> toma la primera coincidencia.

---

## 4. Proceso para hacer un cambio

1. **Ubica la sección** en `scripts/blogger-template.xml` (ver §10, anclas de búsqueda).
2. **Edita** el template o `src/config/site.ts`.
3. **Compila y valida:**
   ```bash
   npm run build:blogger
   ```
4. **Revisa el resultado** en `dist/blogspot.xml` (busca el texto que cambiaste).
5. **Sube a Blogger** (§6).
6. **Verifica** con el checklist (§7).

### 4.1 Cambios de datos globales

Si cambias el nombre, correo, WhatsApp, redes o URLs en `src/config/site.ts`,
**no toques el template**: los placeholders ya están puestos. Solo recompila.

### 4.2 Cambios de diseño o texto del blog

Van directo en `scripts/blogger-template.xml`:

- **CSS:** dentro de `<b:skin><![CDATA[ … ]]>` (variables en `:root` y
  `[data-theme="dark"]`).
- **HTML del menú, sidebar y widgets:** en el `<body>`.
- **JS:** bloques `<script>` al final (buscador, GoatCounter, etc.).

### 4.3 Colores

El tema define sus propios tokens en el CDATA (no importa el SCSS del sitio):

```css
:root{ --bg:#f1f5f9; --text:#0f172a; --primario:#1d4ed8; … }
[data-theme="dark"]{ --bg:#080f21; … }
```

Si quieres paridad visual con el sitio, replica los mismos valores en ambos
lugares. Cambiar el SCSS del sitio **no** cambia el blog.

### 4.4 Nuevo enlace en el menú

Sigue el patrón existente en `<nav aria-label='Navegación principal'>`:

```xml
<a class='nav-link' href='{{SITE_URL}}/pages/recursos.html'>Recursos</a>
```

Los enlaces al sitio deben apuntar a rutas registradas en
`src/router/index.ts` (`/pages/servicios.html`, `/pages/normativa.html`,
`/pages/recursos.html`, `/pages/acerca-de.html`, `/pages/contacto.html`, etc.).
Un enlace a una ruta inexistente cae en `404`.

### 4.5 Cambiar el orden o la cantidad de posts

El tema tiene sus propios llamados al feed (`/feeds/posts/…?max-results=N`).
Búscalos con `max-results=` y ajusta cada sección por separado: portada,
sidebar, archivo, búsqueda y "Más leídos" usan valores distintos.

---

## 5. Reglas del XML de Blogger

El script valida antes de escribir. Para que pase:

1. **Debe empezar exactamente** con:
   ```xml
   <?xml version="1.0" encoding="UTF-8"?>
   ```
2. **No elimines los bloques requeridos** (el validador exige estas cadenas
   literales, con comillas simples):
   - `id='Header1'`
   - `id='Blog1'`
   - `id='PopularPosts1'`
   - `<b:skin><![CDATA[`
3. **Escapa `&` como `&amp;`** fuera de CDATA. Aplica también dentro de
   `<script>`, atributos y textos:
   ```xml
   <script>if (a &amp;&amp; b) { … }</script>
   ```
   El CSS dentro de `b:skin` sí puede usar `&` normal porque está en CDATA
   (no lo cierres con `]]>`).
4. **No dejes placeholders sin resolver** (`{{ALGO}}`): el build falla.
5. **No introduzcas cadenas legadas** que el validador rechaza:
   `Viacha`, `Sobre Mí`, `/pages/geomantica.html`, `lexgeocat.png`.
   Si de verdad necesitas una, actualiza también
   `scripts/build-blogger-theme.mjs` y documenta el motivo.
6. **Mantén el XML balanceado**: cierra todas las etiquetas, self-cierra las
   vacías (`<meta … />`) y no rompas las etiquetas de Blogger
   (`<b:if>`, `<b:includable>`, `data:…`, `expr:…`).
7. **Conserva el script de tema en `<head>`** (antes del CSS): evita el
   parpadeo de color al cargar. Usa la clave `lgc-theme` (`dark`/`light`) y
   acepta `?tema=dark|light`. El sitio principal lee esa misma clave como
   respaldo si no existe su config nueva (`lgc_tema_config_v2`).

---

## 6. Compilar, validar y subir a Blogger

### Compilar

```bash
npm run build:blogger
```

Equivale a `node scripts/build-blogger-theme.mjs`. Escribe:

- `dist/blogspot.xml` (siempre).
- `../blogspot.xml` (solo si ese archivo existe fuera del repo).
- Una ruta extra si pasas `--out`:
  ```bash
  npm run build:blogger -- --out ..\blogspot.xml
  ```

`npm run build` (el del CI) también ejecuta este paso al final. Si la validación
falla, **el deploy no se publica**.

### Subir (manual, no hay API)

1. Blogger → **Tema**.
2. Menú **⋮** → **Copia de seguridad** → descargar el tema actual.
   Guarda ese XML: es tu rollback.
3. Menú **⋮** → **Restaurar** → subir `dist/blogspot.xml`.
4. Confirmar. Si Blogger advierte que se eliminarán widgets, revisa que el XML
   incluya `Header1`, `Blog1` y `PopularPosts1` (debería).
5. Abrir el blog y verificar.

### Rollback

**Tema → ⋮ → Restaurar** y subir la copia de seguridad descargada en el paso 2.

---

## 7. Checklist después de publicar

- [ ] Portada carga con estilos (si no, revisar `<b:skin><![CDATA[`).
- [ ] Un post individual abre bien (título, fecha, imagen, comentarios).
- [ ] Navegación por etiqueta funciona.
- [ ] Buscador del blog abre y devuelve resultados.
- [ ] "Más leídos" muestra datos (requiere worker + GoatCounter).
- [ ] Widget de estadísticas/banderas carga.
- [ ] Toggle claro/oscuro funciona y persiste al recargar.
- [ ] Menú móvil abre y cierra.
- [ ] Enlaces al sitio principal llevan a rutas existentes.
- [ ] Sin errores en la consola del navegador.

---

## 8. Posts y etiquetas (sin build)

Al publicar en Blogger:

- El post debe estar **publicado** (no borrador).
- Debe tener **imagen destacada** para que aparezca miniatura en el sitio.
- La **etiqueta** define la categoría. El sitio la mapea en
  `src/shared/utils/categories.ts` (coincidencia por texto, sin distinguir
  mayúsculas): `derecho`/`legal` → Derecho; `gis`/`geomática`/`sig`/
  `geoinformacion` → GIS; `catastro` → Catastro. Si no coincide, usa la
  primera etiqueta tal cual.
- Las páginas de tema del sitio filtran por `blogLabel` exacto
  (`src/content/topics.ts`): `Derecho`, `Catastro`, `Ordenamiento Territorial`,
  `Geografía`, `Topografía y Geodesia`, `Geomática`,
  `Desarrollo de Software`, `Recursos`. Si renombras una etiqueta en Blogger,
  actualízala también ahí.
- El tema del blog tiene secciones que dependen de etiquetas propias:
  `Libros`, `Recursos` y `Gaceta Normativa`. Si las renombras, actualiza el
  template.
- El feed puede tardar unos minutos en reflejar cambios (caché de Blogger).

---

## 9. Analítica

- El blog reporta a **GoatCounter** `lexgeocatblog.goatcounter.com`
  (script async en el template) y a **GA4** `G-W05G6DYXCG` en el `<head>`.
- El worker (`src/config/site.ts` → `worker`) expone
  `…/popular?site=blog` y `…/total?site=blog`. El parámetro `site` se resuelve
  en `scripts/worker.js`:
  ```js
  const ALLOWED_SITES = { main: 'lexgeocat', blog: 'lexgeocatblog' };
  ```
- Si cambias el subdominio de GoatCounter, actualiza `ALLOWED_SITES` en el
  worker **y** el script de conteo del template.
- Si cambias el dominio del worker, solo `src/config/site.ts` (`worker`) +
  recompilar; el template lo toma del placeholder.

---

## 10. Cambiar el dominio del blog

Checklist (varios lugares siguen con `lexgeocat17.blogspot.com`):

1. **Blogger:** Configuración → Dominio personalizado + DNS (y redirect 301 del
   dominio anterior si aplica).
2. **`src/config/site.ts`:** `blog.url` y `blog.feed`.
3. **`src/content/topics.ts`:** `blogCtaHref` está hardcodeado en 4 temas
   (Derecho, Catastro, Ordenamiento Territorial, Recursos).
4. **`scripts/jsonld/organization.json`:** URL del blog en `sameAs`.
5. **`scripts/worker.js`:** `ALLOWED_SITES` si cambia el subdominio de
   GoatCounter (no si solo cambia el dominio del blog).
6. **Recompilar** (`npm run build`) y **volver a subir** el XML a Blogger,
   porque `{{BLOG_URL}}` se inyecta en el template.

---

## 11. Errores comunes

| Error del build | Causa | Solución |
|---|---|---|
| `No se pudo extraer "X" desde src/config/site.ts` | Valor con comillas dobles/backticks o clave eliminada | Usar `clave: 'valor'` |
| `Placeholders sin resolver: {{X}}` | Placeholder nuevo sin valor en `site.ts` | Agregarlo a `site.ts` o quitarlo del template |
| `Se encontraron N símbolos "&" sin escapar…` | `&` fuera de CDATA | Cambiar a `&amp;` |
| `Desbalance XML: se esperaba </X>` | Etiqueta mal cerrada o no self-cerrada | Corregir el marcado |
| `Contenido obsoleto detectado: …` | Cadena legada prohibida | Quitarla o actualizar el validador |
| `Falta bloque requerido de Blogger: …` | Se borró un widget obligatorio | Restaurar `Header1`, `Blog1`, `PopularPosts1` o `b:skin` |

| Síntoma en el blog | Causa probable |
|---|---|
| Sin estilos | Falta `b:skin`/CDATA o el XML se subió incompleto |
| Parpadeo claro→oscuro | Script de tema movido después del CSS |
| "Más leídos" vacío | Worker caído, token inválido o `?site=blog` mal |
| Posts no aparecen en el sitio | Borrador, sin etiqueta, feed cacheado o bloqueador de scripts |
| Badge de categoría incorrecto | Etiqueta no mapeada en `categories.ts` |

---

## 12. Anclas de búsqueda en el template

Las líneas cambian; busca estas cadenas en `scripts/blogger-template.xml`:

| Sección | Buscar |
|---|---|
| Metadatos / SEO | `<b:include data='blog' name='all-head-content' />` |
| CSS completo | `<b:skin><![CDATA[` |
| Variables de color | `:root{` y `[data-theme="dark"]{` |
| Menú principal | `<nav aria-label='Navegación principal'` |
| Widget de cabecera | `id='Header1'` |
| Widget de posts | `id='Blog1'` |
| Sidebar / más leídos | `id='PopularPosts1'` |
| Toggle de tema | `var THEME_KEY='lgc-theme';` |
| Buscador | `var BLOG_URL='{{BLOG_URL}}';` |
| Widget GoatCounter | `var WORKER_BASE='{{GOATCOUNTER_WORKER}}';` |
| Fetch de populares | `{{GOATCOUNTER_WORKER}}/popular?site=blog` |
| GA4 | `G-W05G6DYXCG` |
