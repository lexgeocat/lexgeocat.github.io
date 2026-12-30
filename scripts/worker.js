/**
 * Cloudflare Worker — Analítica first-party (D1) + Upload de imágenes (LexGeoCat Principal & Blog)
 * Sin cookies, sin IPs almacenadas (hash diario rotativo SHA-256), geolocalización vía request.cf.
 *
 * ── Bindings / Secrets ───────────────────────────────────────────────────────
 *   ANALYTICS_DB        → Cloudflare D1 (lexgeocat-analytics)
 *   GITHUB_TOKEN        → fine-grained PAT para raw-uploads/ en lexgeocat.github.io
 *   SUPABASE_URL        → URL del proyecto Supabase
 *   SUPABASE_ANON_KEY   → anon key de Supabase (valida JWT de /admin)
 *   ANALYTICS_SALT      → opcional, salt extra para hash diario de visitantes
 * ─────────────────────────────────────────────────────────────────────────────
 */

const OFFSET_BOLIVIA_SEGS = -4 * 3600; // UTC-4 fijo (Bolivia sin DST)
const VENTANA_EN_LINEA_SEGS = 300;
const MAX_DURACION_SEG = 1800;
const CACHE_PUBLICO_MS = 60_000;
const MAX_FILAS_CSV = 10_000;
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED_DESTINOS = new Set(['normativa', 'servicios']);
const ALLOWED_SITES = new Set(['main', 'blog']);
const GITHUB_OWNER = 'lexgeocat';
const GITHUB_REPO = 'lexgeocat.github.io';

const ALLOWED_CORS_ORIGINS = new Set([
  'https://lexgeocat.github.io',
]);

function isAllowedOrigin(origin) {
  if (!origin) return false;
  if (ALLOWED_CORS_ORIGINS.has(origin)) return true;
  try {
    const u = new URL(origin);
    return (u.hostname === 'localhost' || u.hostname === '127.0.0.1') && (u.protocol === 'http:' || u.protocol === 'https:');
  } catch {
    return false;
  }
}

function getCorsHeaders(request) {
  const origin = request?.headers?.get('Origin');
  if (origin && isAllowedOrigin(origin)) {
    return {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    };
  }
  return {
    'Access-Control-Allow-Origin': 'https://lexgeocat.github.io',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

const REGEX_BOT =
  /(bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegrambot|discordbot|headlesschrome|phantomjs|puppeteer|playwright|lighthouse|pagespeed|curl|wget|python-requests|go-http-client|uptime|pingdom|gtmetrix|ahrefs|semrush|mj12bot|yandex|baiduspider|bingpreview|applebot|bytespider|gptbot|claudebot|oai-searchbot|mediapartners-google|adsbot|feedfetcher|ia_archiver)/i;

const pingBuckets = new Map();
const cachePublico = new Map();

function permitirPingIp(ip, maxPorMinuto = 90) {
  const ahora = Date.now();
  const k = ip || 'anon';
  const prev = pingBuckets.get(k);
  if (!prev || ahora - prev.inicio >= 60_000) {
    if (pingBuckets.size > 4000) {
      for (const [bk, bv] of pingBuckets) {
        if (ahora - bv.inicio >= 60_000) pingBuckets.delete(bk);
      }
    }
    pingBuckets.set(k, { inicio: ahora, cuenta: 1 });
    return true;
  }
  if (prev.cuenta >= maxPorMinuto) return false;
  prev.cuenta += 1;
  return true;
}

function jsonResponse(body, status = 200, extra = {}, request = null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...getCorsHeaders(request),
      ...extra,
    },
  });
}

function obtenerFechaHoraBolivia(ahoraUnix) {
  const d = new Date((Math.floor(ahoraUnix) + OFFSET_BOLIVIA_SEGS) * 1000);
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return { fechaBo: `${yyyy}-${mm}-${dd}`, horaBo: d.getUTCHours() };
}

function sumarDiasFecha(fechaBo, dias) {
  const [y, m, d] = fechaBo.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + dias));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function esBotConocido(ua) {
  const s = String(ua || '').trim();
  return !s || s.length < 10 || REGEX_BOT.test(s);
}

function sanitizarTexto(raw, maxLen) {
  const s = String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim();
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function normalizarSitio(raw) {
  const s = String(raw || 'main').trim().toLowerCase();
  return ALLOWED_SITES.has(s) ? s : 'main';
}

function normalizarRuta(raw, sitio) {
  let s = sanitizarTexto(raw, 240);
  if (!s) return null;
  try {
    if (/^https?:\/\//i.test(s)) s = new URL(s).pathname;
  } catch {
    return null;
  }
  const qIdx = s.search(/[?#]/);
  if (qIdx >= 0) s = s.slice(0, qIdx);
  if (!s.startsWith('/')) s = '/' + s;
  s = s.replace(/\/{2,}/g, '/');
  if (s.length > 1 && s.endsWith('/')) s = s.slice(0, -1);
  if (sitio === 'main') {
    const low = s.toLowerCase();
    if (low === '/admin' || low.startsWith('/admin/')) return null;
    if (low === '/index.html') return '/';
    return low.slice(0, 140);
  }
  return s.slice(0, 160);
}

function normalizarEventoClave(raw) {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
}

function parsearUserAgent(userAgent) {
  const ua = String(userAgent || '');
  let dispositivo = 'desktop';
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) dispositivo = 'tablet';
  else if (/Mobile|iPhone|iPod|Android.*Mobile|Windows Phone|BlackBerry|IEMobile|Opera Mini/i.test(ua)) dispositivo = 'mobile';

  let os = 'Otro';
  if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Windows NT|Win64|Win32/i.test(ua)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Linux|X11|CrOS/i.test(ua)) os = 'Linux';

  let navegador = 'Otro';
  if (/EdgA?\/|Edge\//i.test(ua)) navegador = 'Edge';
  else if (/SamsungBrowser\//i.test(ua)) navegador = 'Samsung';
  else if (/OPR\/|Opera\//i.test(ua)) navegador = 'Opera';
  else if (/Firefox\/|FxiOS\//i.test(ua)) navegador = 'Firefox';
  else if (/Chrome\/|CriOS\//i.test(ua)) navegador = 'Chrome';
  else if (/Safari\//i.test(ua)) navegador = 'Safari';

  return { dispositivo, os, navegador };
}

function agruparReferrer(referrerUrl) {
  const raw = sanitizarTexto(referrerUrl, 500);
  if (!raw) return { grupo: 'Directo', host: '' };
  let host = '';
  try {
    host = new URL(raw).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return { grupo: 'Directo', host: '' };
  }
  if (!host) return { grupo: 'Directo', host: '' };
  if (host === 'lexgeocat.github.io' || host.endsWith('.lexgeocat.github.io')) {
    return { grupo: 'Directo', host: '' };
  }
  if (/(^|\.)google\.[a-z.]+$/i.test(host)) return { grupo: 'Google', host };
  if (/(^|\.)facebook\.com$|^fb\.me$|^fb\.com$/i.test(host)) return { grupo: 'Facebook', host };
  if (/(^|\.)instagram\.com$/i.test(host)) return { grupo: 'Instagram', host };
  if (/(^|\.)tiktok\.com$/i.test(host)) return { grupo: 'TikTok', host };
  if (/(^|\.)whatsapp\.com$|^wa\.me$/i.test(host)) return { grupo: 'WhatsApp', host };
  if (/(^|\.)youtube\.com$|^youtu\.be$/i.test(host)) return { grupo: 'YouTube', host };
  if (/^(t\.co|x\.com|twitter\.com)$|\.(x|twitter)\.com$/i.test(host)) return { grupo: 'X / Twitter', host };
  if (/(^|\.)linkedin\.com$|^lnkd\.in$/i.test(host)) return { grupo: 'LinkedIn', host };
  if (/(^|\.)bing\.com$/i.test(host)) return { grupo: 'Bing', host };
  if (/(^|\.)duckduckgo\.com$/i.test(host)) return { grupo: 'DuckDuckGo', host };
  if (/(^|\.)(chatgpt\.com|chat\.openai\.com)$/i.test(host)) return { grupo: 'ChatGPT', host };
  return { grupo: sanitizarTexto(host, 64), host: sanitizarTexto(host, 96) };
}

function calcularDeltaPct(actual, anterior) {
  const a = Number(actual) || 0;
  const p = Number(anterior) || 0;
  if (p <= 0 && a <= 0) return null;
  if (p <= 0 && a > 0) return 100;
  return Math.round(((a - p) / p) * 100);
}

async function calcularHashVisitante(ip, ua, fechaBo, salt) {
  const data = new TextEncoder().encode(`${salt}|${fechaBo}|${ip}|${ua}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < 8; i++) hex += bytes[i].toString(16).padStart(2, '0');
  return hex;
}

function normalizarRango(raw) {
  const s = String(raw || '7d').toLowerCase();
  return ['24h', '7d', '30d', '90d', '180d', 'todo'].includes(s) ? s : '7d';
}

function diasDeRango(rango) {
  if (rango === '24h') return 1;
  if (rango === '7d') return 7;
  if (rango === '30d') return 30;
  if (rango === '90d') return 90;
  if (rango === '180d') return 180;
  return 0;
}

function escaparCsv(val) {
  let s = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(s)) {
    s = "'" + s;
  }
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function mapearDesglose(rows) {
  return (rows || [])
    .filter((r) => r.clave && String(r.clave).trim() !== '')
    .map((r) => ({
      clave: String(r.clave),
      titulo: r.titulo ? String(r.titulo) : '',
      vistas: Number(r.vistas || 0),
      unicos: Number(r.unicos || 0),
    }));
}

// ── Validación de sesión Supabase (compartida con upload-image y /admin/visitas) ──

async function validateSupabaseSession(authHeader, env) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const jwt = authHeader.slice('Bearer '.length).trim();
  if (!jwt) return null;
  try {
    const res = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
      headers: {
        Authorization: `Bearer ${jwt}`,
        apikey: env.SUPABASE_ANON_KEY,
      },
    });
    if (!res.ok) return null;
    const user = await res.json();
    if (!user?.id) return null;
    if (user?.app_metadata?.role !== 'admin') return null;
    return user;
  } catch (err) {
    console.error('[auth] Error validando sesión Supabase', err.message);
    return null;
  }
}

// ── Analítica D1: Ingesta, Resumen Público, Popular, Panel Admin y Cron ───────

async function registrarPing(db, request, payload, env, ahora) {
  if (!payload || typeof payload !== 'object' || payload.w === true) return;
  const ua = request.headers.get('User-Agent') || '';
  if (esBotConocido(ua)) return;

  const sitio = normalizarSitio(payload.site || payload.st);
  const ruta = normalizarRuta(payload.p, sitio);
  if (!ruta) return;

  const tipoRaw = String(payload.t || 'v').toLowerCase();
  const sesionId = String(payload.s || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);

  if (tipoRaw === 'd') {
    const dur = Math.floor(Number(payload.d) || 0);
    if (!sesionId || dur < 1) return;
    const durAcotada = Math.min(MAX_DURACION_SEG, Math.max(0, dur));
    await db
      .prepare(
        `UPDATE visitas_eventos
         SET duracion_seg = MAX(duracion_seg, ?)
         WHERE id = (
           SELECT id FROM visitas_eventos
           WHERE sitio = ? AND sesion_id = ? AND ruta = ? AND tipo = 'vista' AND creado_en >= ?
           ORDER BY id DESC LIMIT 1
         )`,
      )
      .bind(durAcotada, sitio, sesionId, ruta, ahora - 3600)
      .run();
    return;
  }

  const esEvento = tipoRaw === 'e';
  const eventoClave = esEvento ? normalizarEventoClave(payload.e) : '';
  if (esEvento && !eventoClave) return;

  const { fechaBo, horaBo } = obtenerFechaHoraBolivia(ahora);
  const ip = request.headers.get('CF-Connecting-IP') || '0.0.0.0';
  const salt = env.ANALYTICS_SALT || env.SUPABASE_ANON_KEY || 'lexgeocat-salt';
  const hashVisitante = await calcularHashVisitante(ip, ua, fechaBo, salt);
  const ref = agruparReferrer(payload.r, sitio);
  const uaInfo = parsearUserAgent(ua);
  const cf = request.cf || {};
  const pais = sanitizarTexto(cf.country || 'XX', 2).toUpperCase() || 'XX';
  const region = sanitizarTexto(cf.region || '', 64);
  const ciudad = sanitizarTexto(cf.city || '', 64);
  const titulo = sanitizarTexto(payload.tt || '', 160);
  const utmSource = sanitizarTexto(payload.us, 64).toLowerCase();
  const utmMedium = sanitizarTexto(payload.um, 64).toLowerCase();
  const utmCampaign = sanitizarTexto(payload.uc, 80).toLowerCase();
  const scRaw = sanitizarTexto(payload.sc, 20);
  const pantalla = /^\d{2,5}x\d{2,5}$/.test(scRaw) ? scRaw : '';

  const insertStmt = db
    .prepare(
      `INSERT INTO visitas_eventos (
        sitio, creado_en, fecha_bo, hora_bo, tipo, ruta, titulo, evento_clave,
        hash_visitante, sesion_id, duracion_seg,
        referrer_grupo, referrer_host, utm_source, utm_medium, utm_campaign,
        pais, region, ciudad, dispositivo, os, navegador, pantalla
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      sitio,
      ahora,
      fechaBo,
      horaBo,
      esEvento ? 'evento' : 'vista',
      ruta,
      titulo,
      eventoClave,
      hashVisitante,
      sesionId,
      ref.grupo,
      ref.host,
      utmSource,
      utmMedium,
      utmCampaign,
      pais,
      region,
      ciudad,
      uaInfo.dispositivo,
      uaInfo.os,
      uaInfo.navegador,
      pantalla,
    );

  if (esEvento) {
    await insertStmt.run();
  } else {
    const metaKey = `total_vistas_${sitio}`;
    const incStmt = db
      .prepare(
        `INSERT INTO visitas_meta (clave, valor, actualizado_en)
         VALUES (?, '1', ?)
         ON CONFLICT(clave) DO UPDATE SET
           valor = CAST(CAST(valor AS INTEGER) + 1 AS TEXT),
           actualizado_en = excluded.actualizado_en`,
      )
      .bind(metaKey, ahora);
    await db.batch([insertStmt, incStmt]);
  }
}

async function obtenerResumenPublico(db, sitio) {
  const ahoraMs = Date.now();
  const cached = cachePublico.get(sitio);
  if (cached && ahoraMs < cached.expiraMs) return cached.datos;

  const ahora = Math.floor(ahoraMs / 1000);
  const { fechaBo: hoyBo } = obtenerFechaHoraBolivia(ahora);
  const kTotal = `total_vistas_${sitio}`;
  const kOffset = `offset_${sitio}`;
  const kMostrar = `mostrar_${sitio}`;

  const [metaRes, liveRes, paisesRes, totalPaisesRes] = await db.batch([
    db.prepare(`SELECT clave, valor FROM visitas_meta WHERE clave IN (?, ?, ?)`).bind(kTotal, kOffset, kMostrar),
    db
      .prepare(
        `SELECT
           COUNT(DISTINCT CASE WHEN creado_en >= ? THEN hash_visitante END) AS en_linea,
           SUM(CASE WHEN fecha_bo = ? AND tipo = 'vista' THEN 1 ELSE 0 END) AS vistas_hoy
         FROM visitas_eventos
         WHERE sitio = ? AND creado_en >= ?`,
      )
      .bind(ahora - VENTANA_EN_LINEA_SEGS, hoyBo, sitio, ahora - 90_000),
    db
      .prepare(
        `SELECT pais AS codigo, COUNT(*) AS vistas
         FROM visitas_eventos
         WHERE sitio = ? AND tipo = 'vista' AND pais != '' AND pais != 'XX'
         GROUP BY pais
         ORDER BY vistas DESC
         LIMIT 6`,
      )
      .bind(sitio),
    db
      .prepare(
        `SELECT COUNT(DISTINCT pais) AS total_paises
         FROM visitas_eventos
         WHERE sitio = ? AND tipo = 'vista' AND pais != '' AND pais != 'XX'`,
      )
      .bind(sitio),
  ]);

  const meta = new Map();
  for (const r of metaRes.results || []) meta.set(r.clave, r.valor);
  const base = Math.max(0, parseInt(meta.get(kTotal) || '0', 10) || 0);
  const offset = Math.max(0, parseInt(meta.get(kOffset) || '0', 10) || 0);
  const mostrar = (meta.get(kMostrar) ?? '1') === '1';
  const liveRow = (liveRes.results || [])[0] || {};
  const tpRow = (totalPaisesRes.results || [])[0] || {};
  const paises = (paisesRes.results || [])
    .filter((r) => r.codigo && /^[A-Z]{2}$/i.test(String(r.codigo)))
    .map((r) => ({ codigo: String(r.codigo).toUpperCase(), vistas: Number(r.vistas || 0) }));

  const datos = {
    ok: true,
    sitio,
    mostrar,
    totalVistas: base + offset,
    vistasHoy: Number(liveRow.vistas_hoy || 0),
    enLinea: Number(liveRow.en_linea || 0),
    totalPaises: Number(tpRow.total_paises || paises.length),
    paises,
  };
  cachePublico.set(sitio, { expiraMs: ahoraMs + CACHE_PUBLICO_MS, datos });
  return datos;
}

async function obtenerPopulares(db, sitio, limit = 50, prefix = '') {
  const lim = Math.max(1, Math.min(100, Number(limit) || 50));
  const cleanPrefix = sanitizarTexto(prefix, 64);
  const res = cleanPrefix
    ? await db
        .prepare(
          `SELECT ruta AS id, MAX(titulo) AS title, COUNT(*) AS count
           FROM visitas_eventos
           WHERE sitio = ? AND tipo = 'vista' AND ruta LIKE ?
           GROUP BY ruta
           ORDER BY count DESC
           LIMIT ?`,
        )
        .bind(sitio, `${cleanPrefix}%`, lim)
        .all()
    : await db
        .prepare(
          `SELECT ruta AS id, MAX(titulo) AS title, COUNT(*) AS count
           FROM visitas_eventos
           WHERE sitio = ? AND tipo = 'vista' AND ruta != '/'
           GROUP BY ruta
           ORDER BY count DESC
           LIMIT ?`,
        )
        .bind(sitio, lim)
        .all();

  return {
    stats: (res.results || []).map((r) => ({
      id: String(r.id || ''),
      title: String(r.title || ''),
      count: Number(r.count || 0),
    })),
  };
}

function construirFiltrosAdmin(url) {
  const siteRaw = String(url.searchParams.get('site') || 'all').toLowerCase();
  const sitio = siteRaw === 'web' || siteRaw === 'main' ? 'web' : siteRaw === 'blog' ? 'blog' : 'all';
  const clausulas = [];
  const binds = [];
  const activos = {};

  if (sitio === 'web') {
    clausulas.push(`sitio = 'main' AND ruta NOT LIKE '/blog%'`);
  } else if (sitio === 'blog') {
    clausulas.push(`((sitio = 'main' AND ruta LIKE '/blog%') OR sitio = 'blog')`);
  }

  const mapa = [
    ['ruta', 'ruta = ?', 160],
    ['pais', 'pais = ?', 2],
    ['ciudad', 'ciudad = ?', 64],
    ['referrer', 'referrer_grupo = ?', 64],
    ['dispositivo', 'dispositivo = ?', 16],
    ['os', 'os = ?', 24],
    ['navegador', 'navegador = ?', 24],
    ['evento', 'evento_clave = ?', 48],
  ];
  for (const [k, expr, maxLen] of mapa) {
    const val = sanitizarTexto(url.searchParams.get(k) || '', maxLen);
    if (val) {
      const fval = k === 'pais' ? val.toUpperCase() : val;
      clausulas.push(expr);
      binds.push(fval);
      activos[k] = fval;
    }
  }
  const utm = sanitizarTexto(url.searchParams.get('utm') || '', 160);
  if (utm) {
    clausulas.push(
      `(utm_source || CASE WHEN utm_medium != '' THEN ' / ' || utm_medium ELSE '' END || CASE WHEN utm_campaign != '' THEN ' / ' || utm_campaign ELSE '' END) = ?`,
    );
    binds.push(utm);
    activos.utm = utm;
  }

  return {
    sitio,
    rango: normalizarRango(url.searchParams.get('rango')),
    sqlExtra: clausulas.length ? ' AND ' + clausulas.join(' AND ') : '',
    binds,
    activos,
  };
}

async function consultarPanelAdmin(db, url) {
  const ahora = Math.floor(Date.now() / 1000);
  const { fechaBo: hoyBo, horaBo: horaActualBo } = obtenerFechaHoraBolivia(ahora);
  const f = construirFiltrosAdmin(url);
  const dias = diasDeRango(f.rango);
  const desdeUnix = f.rango === '24h' ? ahora - 86_400 : dias > 0 ? ahora - dias * 86_400 : 0;
  const prevDesde = desdeUnix > 0 ? desdeUnix - (f.rango === '24h' ? 86_400 : dias * 86_400) : 0;

  const baseWhere = `creado_en >= ?${f.sqlExtra}`;
  const baseBinds = [desdeUnix, ...f.binds];
  const sitioLiveWhere =
    f.sitio === 'web'
      ? ` AND sitio = 'main' AND ruta NOT LIKE '/blog%'`
      : f.sitio === 'blog'
        ? ` AND ((sitio = 'main' AND ruta LIKE '/blog%') OR sitio = 'blog')`
        : '';
  const sitioDiarioWhere = f.sitio === 'web' ? `AND sitio = 'main'` : f.sitio === 'blog' ? `AND sitio = 'blog'` : '';

  const res = await db.batch([
    // 0: KPIs
    db
      .prepare(
        `SELECT
           SUM(CASE WHEN tipo = 'vista' THEN 1 ELSE 0 END) AS vistas,
           COUNT(DISTINCT CASE WHEN tipo = 'vista' THEN hash_visitante END) AS unicos,
           COUNT(DISTINCT CASE WHEN tipo = 'vista' THEN COALESCE(NULLIF(sesion_id, ''), hash_visitante) END) AS sesiones,
           SUM(CASE WHEN tipo = 'evento' THEN 1 ELSE 0 END) AS conversiones,
           AVG(CASE WHEN tipo = 'vista' AND duracion_seg > 0 THEN duracion_seg END) AS duracion_media
         FROM visitas_eventos WHERE ${baseWhere}`,
      )
      .bind(...baseBinds),
    // 1: KPIs previos
    f.rango === 'todo'
      ? db.prepare(`SELECT 0 AS vistas, 0 AS unicos, 0 AS conversiones`)
      : db
          .prepare(
            `SELECT
               SUM(CASE WHEN tipo = 'vista' THEN 1 ELSE 0 END) AS vistas,
               COUNT(DISTINCT CASE WHEN tipo = 'vista' THEN hash_visitante END) AS unicos,
               SUM(CASE WHEN tipo = 'evento' THEN 1 ELSE 0 END) AS conversiones
             FROM visitas_eventos
             WHERE creado_en >= ? AND creado_en < ?${f.sqlExtra}`,
          )
          .bind(prevDesde, desdeUnix, ...f.binds),
    // 2: Rebotes
    db
      .prepare(
        `SELECT COUNT(*) AS rebotes FROM (
           SELECT COALESCE(NULLIF(sesion_id, ''), hash_visitante) AS sid
           FROM visitas_eventos WHERE tipo = 'vista' AND ${baseWhere}
           GROUP BY sid HAVING COUNT(*) = 1
         )`,
      )
      .bind(...baseBinds),
    // 3: Online & Hoy
    db
      .prepare(
        `SELECT
           COUNT(DISTINCT CASE WHEN creado_en >= ? THEN hash_visitante END) AS en_linea,
           SUM(CASE WHEN fecha_bo = ? AND tipo = 'vista' THEN 1 ELSE 0 END) AS vistas_hoy,
           COUNT(DISTINCT CASE WHEN fecha_bo = ? AND tipo = 'vista' THEN hash_visitante END) AS unicos_hoy
         FROM visitas_eventos
         WHERE creado_en >= ?${sitioLiveWhere}`,
      )
      .bind(ahora - VENTANA_EN_LINEA_SEGS, hoyBo, hoyBo, ahora - 90_000),
    // 4: Serie
    f.rango === '24h'
      ? db
          .prepare(
            `SELECT fecha_bo, hora_bo, COUNT(*) AS vistas, COUNT(DISTINCT hash_visitante) AS unicos
             FROM visitas_eventos WHERE tipo = 'vista' AND ${baseWhere}
             GROUP BY fecha_bo, hora_bo`,
          )
          .bind(...baseBinds)
      : db
          .prepare(
            `SELECT fecha_bo, COUNT(*) AS vistas, COUNT(DISTINCT hash_visitante) AS unicos
             FROM visitas_eventos WHERE tipo = 'vista' AND ${baseWhere}
             GROUP BY fecha_bo ORDER BY fecha_bo ASC`,
          )
          .bind(...baseBinds),
    // 5: Horas pico
    db
      .prepare(
        `SELECT hora_bo AS hora, COUNT(*) AS vistas
         FROM visitas_eventos WHERE tipo = 'vista' AND ${baseWhere} GROUP BY hora_bo`,
      )
      .bind(...baseBinds),
    // 6: Top páginas (con título si existe)
    db
      .prepare(
        `SELECT ruta AS clave, MAX(titulo) AS titulo, COUNT(*) AS vistas, COUNT(DISTINCT hash_visitante) AS unicos
         FROM visitas_eventos WHERE tipo = 'vista' AND ${baseWhere}
         GROUP BY ruta ORDER BY vistas DESC LIMIT 15`,
      )
      .bind(...baseBinds),
    // 7: Top eventos
    db
      .prepare(
        `SELECT evento_clave AS clave, COUNT(*) AS vistas, COUNT(DISTINCT hash_visitante) AS unicos
         FROM visitas_eventos WHERE tipo = 'evento' AND evento_clave != '' AND ${baseWhere}
         GROUP BY evento_clave ORDER BY vistas DESC LIMIT 15`,
      )
      .bind(...baseBinds),
    // 8: Referrers
    db
      .prepare(
        `SELECT referrer_grupo AS clave, COUNT(*) AS vistas, COUNT(DISTINCT hash_visitante) AS unicos
         FROM visitas_eventos WHERE tipo = 'vista' AND ${baseWhere}
         GROUP BY referrer_grupo ORDER BY vistas DESC LIMIT 15`,
      )
      .bind(...baseBinds),
    // 9: UTM
    db
      .prepare(
        `SELECT (utm_source || CASE WHEN utm_medium != '' THEN ' / ' || utm_medium ELSE '' END || CASE WHEN utm_campaign != '' THEN ' / ' || utm_campaign ELSE '' END) AS clave,
                COUNT(*) AS vistas, COUNT(DISTINCT hash_visitante) AS unicos
         FROM visitas_eventos WHERE tipo = 'vista' AND utm_source != '' AND ${baseWhere}
         GROUP BY clave ORDER BY vistas DESC LIMIT 15`,
      )
      .bind(...baseBinds),
    // 10: Países
    db
      .prepare(
        `SELECT pais AS clave, COUNT(*) AS vistas, COUNT(DISTINCT hash_visitante) AS unicos
         FROM visitas_eventos WHERE tipo = 'vista' AND ${baseWhere}
         GROUP BY pais ORDER BY vistas DESC LIMIT 15`,
      )
      .bind(...baseBinds),
    // 11: Ciudades
    db
      .prepare(
        `SELECT (ciudad || CASE WHEN region != '' THEN ', ' || region ELSE '' END || ' (' || pais || ')') AS clave,
                COUNT(*) AS vistas, COUNT(DISTINCT hash_visitante) AS unicos
         FROM visitas_eventos WHERE tipo = 'vista' AND ciudad != '' AND ${baseWhere}
         GROUP BY clave ORDER BY vistas DESC LIMIT 15`,
      )
      .bind(...baseBinds),
    // 12: Dispositivos
    db
      .prepare(
        `SELECT dispositivo AS clave, COUNT(*) AS vistas, COUNT(DISTINCT hash_visitante) AS unicos
         FROM visitas_eventos WHERE tipo = 'vista' AND ${baseWhere}
         GROUP BY dispositivo ORDER BY vistas DESC LIMIT 10`,
      )
      .bind(...baseBinds),
    // 13: OS
    db
      .prepare(
        `SELECT os AS clave, COUNT(*) AS vistas, COUNT(DISTINCT hash_visitante) AS unicos
         FROM visitas_eventos WHERE tipo = 'vista' AND ${baseWhere}
         GROUP BY os ORDER BY vistas DESC LIMIT 10`,
      )
      .bind(...baseBinds),
    // 14: Navegadores
    db
      .prepare(
        `SELECT navegador AS clave, COUNT(*) AS vistas, COUNT(DISTINCT hash_visitante) AS unicos
         FROM visitas_eventos WHERE tipo = 'vista' AND ${baseWhere}
         GROUP BY navegador ORDER BY vistas DESC LIMIT 10`,
      )
      .bind(...baseBinds),
    // 15: Actividad reciente
    db
      .prepare(
        `SELECT sitio, creado_en, tipo, ruta, titulo, evento_clave, pais, ciudad, dispositivo, navegador, referrer_grupo
         FROM visitas_eventos WHERE ${baseWhere}
         ORDER BY id DESC LIMIT 20`,
      )
      .bind(...baseBinds),
    // 16: Meta
    db.prepare(`SELECT clave, valor FROM visitas_meta`),
  ]);

  const kpiAct = (res[0].results || [])[0] || {};
  const kpiPrev = (res[1].results || [])[0] || {};
  const rebRow = (res[2].results || [])[0] || {};
  const hoyRow = (res[3].results || [])[0] || {};
  const meta = new Map();
  for (const m of res[16].results || []) meta.set(m.clave, m.valor);

  // Combinar histórico consolidado (visitas_diario) para fechas anteriores a los eventos crudos disponibles
  let historicoDiario = null;
  if (f.rango === 'todo' && !f.activos.ciudad && !f.activos.dispositivo && !f.activos.os && !f.activos.navegador && !f.activos.utm) {
    try {
      const minEvtRes = await db
        .prepare(
          `SELECT MIN(fecha_bo) AS min_fecha FROM visitas_eventos ${sitioLiveWhere ? 'WHERE 1=1' + sitioLiveWhere : ''}`,
        )
        .first();
      const minFecha = minEvtRes?.min_fecha || '9999-12-31';
      const diarioRes = await db.batch([
        db
          .prepare(
            `SELECT fecha_bo, SUM(vistas) AS vistas, SUM(unicos) AS unicos
             FROM visitas_diario
             WHERE dimension = 'resumen' AND fecha_bo < ? ${sitioDiarioWhere}
             GROUP BY fecha_bo ORDER BY fecha_bo ASC`,
          )
          .bind(minFecha),
        db
          .prepare(
            `SELECT clave, SUM(vistas) AS vistas, SUM(unicos) AS unicos
             FROM visitas_diario
             WHERE dimension = 'ruta' AND fecha_bo < ? ${sitioDiarioWhere}
             GROUP BY clave ORDER BY vistas DESC LIMIT 15`,
          )
          .bind(minFecha),
        db
          .prepare(
            `SELECT clave, SUM(vistas) AS vistas, SUM(unicos) AS unicos
             FROM visitas_diario
             WHERE dimension = 'pais' AND fecha_bo < ? ${sitioDiarioWhere}
             GROUP BY clave ORDER BY vistas DESC LIMIT 15`,
          )
          .bind(minFecha),
        db
          .prepare(
            `SELECT clave, SUM(vistas) AS vistas, SUM(unicos) AS unicos
             FROM visitas_diario
             WHERE dimension = 'referrer' AND fecha_bo < ? ${sitioDiarioWhere}
             GROUP BY clave ORDER BY vistas DESC LIMIT 15`,
          )
          .bind(minFecha),
        db
          .prepare(
            `SELECT clave, SUM(vistas) AS vistas, SUM(unicos) AS unicos
             FROM visitas_diario
             WHERE dimension = 'evento' AND fecha_bo < ? ${sitioDiarioWhere}
             GROUP BY clave ORDER BY vistas DESC LIMIT 15`,
          )
          .bind(minFecha),
      ]);
      historicoDiario = {
        minFecha,
        resumen: diarioRes[0].results || [],
        rutas: diarioRes[1].results || [],
        paises: diarioRes[2].results || [],
        referrers: diarioRes[3].results || [],
        eventos: diarioRes[4].results || [],
      };
    } catch {
      historicoDiario = null;
    }
  }

  const mergeDesglose = (actual, extra) => {
    if (!extra || !extra.length) return actual;
    const map = new Map();
    for (const item of actual) {
      map.set(item.clave, { ...item });
    }
    for (const r of extra) {
      const clave = String(r.clave || '');
      if (!clave) continue;
      const prev = map.get(clave);
      if (prev) {
        prev.vistas += Number(r.vistas || 0);
        prev.unicos += Number(r.unicos || 0);
      } else {
        map.set(clave, { clave, titulo: '', vistas: Number(r.vistas || 0), unicos: Number(r.unicos || 0) });
      }
    }
    return [...map.values()].sort((a, b) => b.vistas - a.vistas).slice(0, 15);
  };

  let extraVistas = 0;
  let extraUnicos = 0;
  if (historicoDiario && !f.activos.ruta && !f.activos.pais && !f.activos.referrer && !f.activos.evento) {
    for (const r of historicoDiario.resumen) {
      extraVistas += Number(r.vistas || 0);
      extraUnicos += Number(r.unicos || 0);
    }
  }

  const vistas = Number(kpiAct.vistas || 0) + extraVistas;
  const unicos = Number(kpiAct.unicos || 0) + extraUnicos;
  const sesiones = Number(kpiAct.sesiones || 0);
  const conversiones = Number(kpiAct.conversiones || 0);

  const horasPico = Array.from({ length: 24 }, (_, hora) => ({ hora, vistas: 0 }));
  for (const hr of res[5].results || []) {
    const h = Number(hr.hora);
    if (h >= 0 && h < 24) horasPico[h].vistas += Number(hr.vistas || 0);
  }

  const serie = [];
  if (f.rango === '24h') {
    const mH = new Map();
    for (const r of res[4].results || []) {
      mH.set(`${r.fecha_bo}|${Number(r.hora_bo)}`, { vistas: Number(r.vistas || 0), unicos: Number(r.unicos || 0) });
    }
    for (let i = 23; i >= 0; i--) {
      const { fechaBo, horaBo } = obtenerFechaHoraBolivia(ahora - i * 3600);
      const v = mH.get(`${fechaBo}|${horaBo}`) || { vistas: 0, unicos: 0 };
      serie.push({ etiqueta: `${String(horaBo).padStart(2, '0')}h`, vistas: v.vistas, unicos: v.unicos });
    }
  } else if (dias > 0) {
    const mD = new Map();
    for (const r of res[4].results || []) {
      mD.set(r.fecha_bo, { vistas: Number(r.vistas || 0), unicos: Number(r.unicos || 0) });
    }
    for (let i = dias - 1; i >= 0; i--) {
      const day = sumarDiasFecha(hoyBo, -i);
      const v = mD.get(day) || { vistas: 0, unicos: 0 };
      serie.push({ etiqueta: day.slice(5), vistas: v.vistas, unicos: v.unicos });
    }
  } else {
    if (historicoDiario && !f.activos.ruta && !f.activos.pais && !f.activos.referrer && !f.activos.evento) {
      for (const r of historicoDiario.resumen) {
        serie.push({ etiqueta: String(r.fecha_bo).slice(5), vistas: Number(r.vistas || 0), unicos: Number(r.unicos || 0) });
      }
    }
    for (const r of res[4].results || []) {
      serie.push({ etiqueta: String(r.fecha_bo).slice(5), vistas: Number(r.vistas || 0), unicos: Number(r.unicos || 0) });
    }
  }

  const totalMain = Math.max(0, parseInt(meta.get('total_vistas_main') || '0', 10) || 0);
  const totalBlog = Math.max(0, parseInt(meta.get('total_vistas_blog') || '0', 10) || 0);
  const offsetMain = Math.max(0, parseInt(meta.get('offset_main') || '0', 10) || 0);
  const offsetBlog = Math.max(0, parseInt(meta.get('offset_blog') || '0', 10) || 0);

  return {
    ok: true,
    sitio: f.sitio,
    rango: f.rango,
    horaActualBo,
    filtrosActivos: f.activos,
    incluyeHistoricoDiario: Boolean(historicoDiario?.resumen?.length),
    kpis: {
      vistas,
      unicos,
      sesiones,
      conversiones,
      tasaRebotePct: sesiones > 0 ? Math.round((Number(rebRow.rebotes || 0) / sesiones) * 100) : 0,
      paginasPorVisitante: unicos > 0 ? Number((vistas / unicos).toFixed(2)) : 0,
      duracionMediaSeg: Math.round(Number(kpiAct.duracion_media || 0)),
      enLinea: Number(hoyRow.en_linea || 0),
      vistasHoy: Number(hoyRow.vistas_hoy || 0),
      unicosHoy: Number(hoyRow.unicos_hoy || 0),
      totalHistorico: f.sitio === 'web' ? totalMain : f.sitio === 'blog' ? totalBlog : totalMain + totalBlog,
      deltaVistas: f.rango === 'todo' ? null : calcularDeltaPct(vistas, Number(kpiPrev.vistas || 0)),
      deltaUnicos: f.rango === 'todo' ? null : calcularDeltaPct(unicos, Number(kpiPrev.unicos || 0)),
      deltaConversiones: f.rango === 'todo' ? null : calcularDeltaPct(conversiones, Number(kpiPrev.conversiones || 0)),
    },
    serie,
    horasPico,
    desgloses: {
      paginas: mergeDesglose(mapearDesglose(res[6].results), historicoDiario?.rutas),
      eventos: mergeDesglose(mapearDesglose(res[7].results), historicoDiario?.eventos),
      referrers: mergeDesglose(mapearDesglose(res[8].results), historicoDiario?.referrers),
      utm: mapearDesglose(res[9].results),
      paises: mergeDesglose(mapearDesglose(res[10].results), historicoDiario?.paises),
      ciudades: mapearDesglose(res[11].results),
      dispositivos: mapearDesglose(res[12].results),
      sistemas: mapearDesglose(res[13].results),
      navegadores: mapearDesglose(res[14].results),
    },
    actividadReciente: res[15].results || [],
    config: {
      main: {
        mostrar: (meta.get('mostrar_main') ?? '1') === '1',
        offset: offsetMain,
        totalPublico: totalMain + offsetMain,
      },
      blog: {
        mostrar: (meta.get('mostrar_blog') ?? '1') === '1',
        offset: offsetBlog,
        totalPublico: totalBlog + offsetBlog,
      },
      ultimaConsolidacion: parseInt(meta.get('ultima_consolidacion') || '0', 10) || 0,
    },
  };
}

async function actualizarConfigAdmin(db, body) {
  const ahora = Math.floor(Date.now() / 1000);
  const sitio = normalizarSitio(body.sitio);
  const stmts = [];
  if (typeof body.mostrar === 'boolean') {
    stmts.push(
      db
        .prepare(
          `INSERT INTO visitas_meta (clave, valor, actualizado_en) VALUES (?, ?, ?)
           ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor, actualizado_en = excluded.actualizado_en`,
        )
        .bind(`mostrar_${sitio}`, body.mostrar ? '1' : '0', ahora),
    );
  }
  if (body.offset !== undefined && Number.isFinite(Number(body.offset))) {
    const val = Math.max(0, Math.min(100_000_000, Math.floor(Number(body.offset))));
    stmts.push(
      db
        .prepare(
          `INSERT INTO visitas_meta (clave, valor, actualizado_en) VALUES (?, ?, ?)
           ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor, actualizado_en = excluded.actualizado_en`,
        )
        .bind(`offset_${sitio}`, String(val), ahora),
    );
  }
  if (stmts.length) await db.batch(stmts);
  cachePublico.delete(sitio);
  return { ok: true, sitio };
}

async function exportarCsvAdmin(db, url) {
  const ahora = Math.floor(Date.now() / 1000);
  const f = construirFiltrosAdmin(url);
  const dias = diasDeRango(f.rango);
  const desdeUnix = dias > 0 ? ahora - dias * 86_400 : 0;
  const cols = [
    'sitio', 'fecha_bo', 'hora_bo', 'tipo', 'ruta', 'titulo', 'evento_clave',
    'pais', 'region', 'ciudad', 'referrer_grupo', 'utm_source', 'utm_medium',
    'utm_campaign', 'dispositivo', 'os', 'navegador', 'pantalla', 'duracion_seg',
  ];
  const res = await db
    .prepare(
      `SELECT ${cols.join(', ')}
       FROM visitas_eventos
       WHERE creado_en >= ?${f.sqlExtra}
       ORDER BY id DESC LIMIT ${MAX_FILAS_CSV}`,
    )
    .bind(desdeUnix, ...f.binds)
    .all();

  const lines = [cols.join(',')];
  for (const r of res.results || []) {
    lines.push(cols.map((c) => escaparCsv(r[c])).join(','));
  }
  return {
    csv: '\uFEFF' + lines.join('\r\n'),
    filename: `lexgeocat-visitas-${f.sitio}-${f.rango}.csv`,
  };
}

async function consolidarYLimpiar(db, ahoraUnix, diasRetencion = 180) {
  const { fechaBo: hoyBo } = obtenerFechaHoraBolivia(ahoraUnix);
  const diasRes = await db
    .prepare(`SELECT DISTINCT sitio, fecha_bo FROM visitas_eventos WHERE fecha_bo < ? ORDER BY fecha_bo ASC`)
    .bind(hoyBo)
    .all();

  const dims = [
    { dim: 'resumen', sql: `SELECT 'total' AS clave, COUNT(*) AS vistas, COUNT(DISTINCT hash_visitante) AS unicos FROM visitas_eventos WHERE sitio = ? AND fecha_bo = ? AND tipo = 'vista'` },
    { dim: 'ruta', sql: `SELECT ruta AS clave, COUNT(*) AS vistas, COUNT(DISTINCT hash_visitante) AS unicos FROM visitas_eventos WHERE sitio = ? AND fecha_bo = ? AND tipo = 'vista' GROUP BY ruta` },
    { dim: 'pais', sql: `SELECT pais AS clave, COUNT(*) AS vistas, COUNT(DISTINCT hash_visitante) AS unicos FROM visitas_eventos WHERE sitio = ? AND fecha_bo = ? AND tipo = 'vista' GROUP BY pais` },
    { dim: 'referrer', sql: `SELECT referrer_grupo AS clave, COUNT(*) AS vistas, COUNT(DISTINCT hash_visitante) AS unicos FROM visitas_eventos WHERE sitio = ? AND fecha_bo = ? AND tipo = 'vista' GROUP BY referrer_grupo` },
    { dim: 'evento', sql: `SELECT evento_clave AS clave, COUNT(*) AS vistas, COUNT(DISTINCT hash_visitante) AS unicos FROM visitas_eventos WHERE sitio = ? AND fecha_bo = ? AND tipo = 'evento' AND evento_clave != '' GROUP BY evento_clave` },
    { dim: 'hora', sql: `SELECT CAST(hora_bo AS TEXT) AS clave, COUNT(*) AS vistas, COUNT(DISTINCT hash_visitante) AS unicos FROM visitas_eventos WHERE sitio = ? AND fecha_bo = ? AND tipo = 'vista' GROUP BY hora_bo` },
  ];

  let diasConsolidados = 0;
  for (const row of diasRes.results || []) {
    const upserts = [];
    for (const d of dims) {
      const r = await db.prepare(d.sql).bind(row.sitio, row.fecha_bo).all();
      for (const item of r.results || []) {
        if (!item.clave || Number(item.vistas || 0) <= 0) continue;
        upserts.push(
          db
            .prepare(`INSERT OR REPLACE INTO visitas_diario (sitio, fecha_bo, dimension, clave, vistas, unicos) VALUES (?, ?, ?, ?, ?, ?)`)
            .bind(row.sitio, row.fecha_bo, d.dim, String(item.clave), Number(item.vistas || 0), Number(item.unicos || 0)),
        );
      }
    }
    for (let i = 0; i < upserts.length; i += 80) {
      await db.batch(upserts.slice(i, i + 80));
    }
    diasConsolidados += 1;
  }

  const delRes = await db
    .prepare(`DELETE FROM visitas_eventos WHERE creado_en < ?`)
    .bind(ahoraUnix - diasRetencion * 86_400)
    .run();

  await db
    .prepare(
      `INSERT INTO visitas_meta (clave, valor, actualizado_en) VALUES ('ultima_consolidacion', ?, ?)
       ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor, actualizado_en = excluded.actualizado_en`,
    )
    .bind(String(ahoraUnix), ahoraUnix)
    .run();

  return { diasConsolidados, filasPurgadas: Number(delRes.meta?.changes || 0), ultimaConsolidacion: ahoraUnix };
}

// ── Helpers de subida de imágenes (Normativa / Servicios) ────────────────────

function detectImageType(buffer) {
  const bytes = new Uint8Array(buffer.slice(0, 12));
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return 'image/png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp';
  return null;
}

function sanitizeFilename(name) {
  const lastDot = name.lastIndexOf('.');
  const base = lastDot > 0 ? name.slice(0, lastDot) : name;
  const ext = lastDot > 0 ? name.slice(lastDot) : '';
  const cleanBase = base.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9-_]/g, '-').replace(/-+/g, '-').toLowerCase();
  const cleanExt = ext.toLowerCase().replace(/[^a-z0-9.]/g, '');
  return `${cleanBase}${cleanExt}`;
}

function arrayBufferToBase64(buffer) {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

async function handleImageUpload(request, env) {
  if (!env.GITHUB_TOKEN || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    return jsonResponse({ error: 'Configuración incompleta' }, 500, {}, request);
  }
  const user = await validateSupabaseSession(request.headers.get('Authorization'), env);
  if (!user) return jsonResponse({ error: 'No autorizado' }, 401, {}, request);

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return jsonResponse({ error: 'Cuerpo de solicitud inválido (se esperaba FormData)' }, 400, {}, request);
  }

  const file = formData.get('file');
  const destinoRaw = formData.get('destino');
  const destino = ALLOWED_DESTINOS.has(destinoRaw) ? destinoRaw : 'normativa';
  if (!file || typeof file === 'string') return jsonResponse({ error: 'No se recibió ningún archivo' }, 400, {}, request);
  if (file.size > MAX_UPLOAD_BYTES) {
    return jsonResponse({ error: `Archivo demasiado grande (${(file.size / 1024 / 1024).toFixed(1)} MB). Máximo 8 MB.` }, 400, {}, request);
  }

  let buffer;
  try {
    buffer = await file.arrayBuffer();
  } catch {
    return jsonResponse({ error: 'No se pudo leer el archivo' }, 500, {}, request);
  }
  if (!detectImageType(buffer)) {
    return jsonResponse({ error: 'El archivo no es una imagen válida (PNG, JPEG o WebP).' }, 400, {}, request);
  }

  const safeName = sanitizeFilename(file.name || 'imagen');
  const githubPath = `raw-uploads/${destino}/${Date.now()}-${safeName}`;
  const base64Content = arrayBufferToBase64(buffer);
  const githubUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${githubPath}`;

  try {
    const ghResponse = await fetch(githubUrl, {
      method: 'PUT',
      headers: {
        Authorization: `token ${env.GITHUB_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'lexgeocat-image-upload-worker',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message: `chore: upload raw image for ${destino}`, content: base64Content }),
    });
    if (!ghResponse.ok) {
      return jsonResponse({ error: `No se pudo subir el archivo a GitHub (status ${ghResponse.status})` }, 502, {}, request);
    }
    const expectedSlug = safeName.replace(/\.[^.]+$/, '');
    return jsonResponse({
      ok: true,
      message: 'Imagen recibida. Estará disponible en el sitio tras el próximo despliegue (2-5 min).',
      rawPath: githubPath,
      expectedPath: `src/assets/img/${destino}/${expectedSlug}.webp`,
    }, 200, {}, request);
  } catch {
    return jsonResponse({ error: 'Error de red al subir a GitHub' }, 502, {}, request);
  }
}

// ── Handler principal ────────────────────────────────────────────────────────

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    const cors = getCorsHeaders(request);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    if (path === '/upload-image') {
      if (request.method !== 'POST') return jsonResponse({ error: 'Método no permitido, usa POST' }, 405, {}, request);
      return handleImageUpload(request, env);
    }

    // ── Ingesta de visitas / eventos / duración ──
    if (request.method === 'POST' && path === '/ping') {
      const ip = request.headers.get('CF-Connecting-IP') || 'anon';
      if (!env.ANALYTICS_DB || !permitirPingIp(ip)) {
        return new Response(null, { status: 204, headers: cors });
      }
      const len = Number(request.headers.get('content-length') || 0);
      if (len > 2048) return new Response(null, { status: 204, headers: cors });
      let payload = null;
      try {
        const raw = await request.text();
        if (raw && raw.length <= 2048) payload = JSON.parse(raw);
      } catch {
        return new Response(null, { status: 204, headers: cors });
      }
      if (payload) {
        const ahora = Math.floor(Date.now() / 1000);
        ctx.waitUntil(registrarPing(env.ANALYTICS_DB, request, payload, env, ahora).catch(() => {}));
      }
      return new Response(null, { status: 204, headers: cors });
    }

    // ── Resumen público (Principal o Blog) ──
    if (request.method === 'GET' && path === '/public') {
      if (!env.ANALYTICS_DB) {
        return jsonResponse({ ok: true, mostrar: false, totalVistas: 0, vistasHoy: 0, enLinea: 0, totalPaises: 0, paises: [] }, 200, {}, request);
      }
      const sitio = normalizarSitio(url.searchParams.get('site'));
      try {
        const data = await obtenerResumenPublico(env.ANALYTICS_DB, sitio);
        return jsonResponse(data, 200, { 'Cache-Control': 'public, max-age=60' }, request);
      } catch {
        return jsonResponse({ ok: true, mostrar: false, totalVistas: 0, vistasHoy: 0, enLinea: 0, totalPaises: 0, paises: [] }, 200, {}, request);
      }
    }

    // ── Populares (Top páginas / artículos del Blog propio) ──
    if (request.method === 'GET' && path === '/popular') {
      if (!env.ANALYTICS_DB) return jsonResponse({ stats: [] }, 200, {}, request);
      const sitio = normalizarSitio(url.searchParams.get('site') || 'main');
      const limit = parseInt(url.searchParams.get('limit') || '50', 10);
      const prefix = url.searchParams.get('prefix') || '';
      try {
        const data = await obtenerPopulares(env.ANALYTICS_DB, sitio, limit, prefix);
        return jsonResponse(data, 200, { 'Cache-Control': 'public, max-age=120' }, request);
      } catch {
        return jsonResponse({ stats: [] }, 200, {}, request);
      }
    }

    // ── Endpoints Admin (protegidos por Supabase Auth JWT) ──
    if (path.startsWith('/admin/visitas')) {
      if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
        return jsonResponse({ ok: false, error: 'Configuración de autenticación incompleta.' }, 500, {}, request);
      }
      const user = await validateSupabaseSession(request.headers.get('Authorization'), env);
      if (!user) return jsonResponse({ ok: false, error: 'No autorizado' }, 401, {}, request);
      if (!env.ANALYTICS_DB) {
        return jsonResponse({ ok: false, error: 'Base D1 ANALYTICS_DB no vinculada.' }, 503, {}, request);
      }

      if (request.method === 'GET' && path === '/admin/visitas') {
        const data = await consultarPanelAdmin(env.ANALYTICS_DB, url);
        return jsonResponse(data, 200, {}, request);
      }
      if (request.method === 'PATCH' && path === '/admin/visitas/config') {
        const body = await request.json().catch(() => ({}));
        const res = await actualizarConfigAdmin(env.ANALYTICS_DB, body);
        return jsonResponse(res, 200, {}, request);
      }
      if (request.method === 'GET' && path === '/admin/visitas/exportar') {
        const { csv, filename } = await exportarCsvAdmin(env.ANALYTICS_DB, url);
        return new Response(csv, {
          status: 200,
          headers: {
            ...cors,
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': `attachment; filename="${filename}"`,
            'Cache-Control': 'no-store',
          },
        });
      }
      if (request.method === 'POST' && path === '/admin/visitas/consolidar') {
        const res = await consolidarYLimpiar(env.ANALYTICS_DB, Math.floor(Date.now() / 1000));
        return jsonResponse({ ok: true, ...res }, 200, {}, request);
      }
    }

    return jsonResponse({
      ok: true,
      service: 'LexGeoCat Stats & Media Worker',
      endpoints: ['/ping (POST)', '/public?site=main|blog', '/popular?site=blog', '/admin/visitas', '/upload-image (POST)'],
    }, 200, {}, request);
  },

  async scheduled(_controller, env) {
    if (env.ANALYTICS_DB) {
      await consolidarYLimpiar(env.ANALYTICS_DB, Math.floor(Date.now() / 1000)).catch(() => {});
    }
  },
};
