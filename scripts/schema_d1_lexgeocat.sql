-- Esquema de analítica first-party multi-sitio para LexGeoCat (Principal + Blog)
-- Cloudflare D1 (SQLite) — Aislado de Supabase, sin cookies ni IPs almacenadas.

CREATE TABLE IF NOT EXISTS visitas_eventos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sitio TEXT NOT NULL DEFAULT 'main',
    creado_en INTEGER NOT NULL,
    fecha_bo TEXT NOT NULL,
    hora_bo INTEGER NOT NULL,
    tipo TEXT NOT NULL,
    ruta TEXT NOT NULL,
    titulo TEXT NOT NULL DEFAULT '',
    evento_clave TEXT NOT NULL DEFAULT '',
    hash_visitante TEXT NOT NULL,
    sesion_id TEXT NOT NULL DEFAULT '',
    duracion_seg INTEGER NOT NULL DEFAULT 0,
    referrer_grupo TEXT NOT NULL DEFAULT 'Directo',
    referrer_host TEXT NOT NULL DEFAULT '',
    utm_source TEXT NOT NULL DEFAULT '',
    utm_medium TEXT NOT NULL DEFAULT '',
    utm_campaign TEXT NOT NULL DEFAULT '',
    pais TEXT NOT NULL DEFAULT 'XX',
    region TEXT NOT NULL DEFAULT '',
    ciudad TEXT NOT NULL DEFAULT '',
    dispositivo TEXT NOT NULL DEFAULT 'desktop',
    os TEXT NOT NULL DEFAULT 'Otro',
    navegador TEXT NOT NULL DEFAULT 'Otro',
    pantalla TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_lg_creado ON visitas_eventos(creado_en);
CREATE INDEX IF NOT EXISTS idx_lg_sitio_fecha ON visitas_eventos(sitio, fecha_bo, tipo);
CREATE INDEX IF NOT EXISTS idx_lg_sitio_creado ON visitas_eventos(sitio, creado_en);
CREATE INDEX IF NOT EXISTS idx_lg_hash_creado ON visitas_eventos(hash_visitante, creado_en);
CREATE INDEX IF NOT EXISTS idx_lg_sesion ON visitas_eventos(sitio, sesion_id, ruta, creado_en);

CREATE TABLE IF NOT EXISTS visitas_diario (
    sitio TEXT NOT NULL,
    fecha_bo TEXT NOT NULL,
    dimension TEXT NOT NULL,
    clave TEXT NOT NULL,
    vistas INTEGER NOT NULL DEFAULT 0,
    unicos INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (sitio, fecha_bo, dimension, clave)
);

CREATE INDEX IF NOT EXISTS idx_lgd_sitio_dim ON visitas_diario(sitio, dimension, fecha_bo);

CREATE TABLE IF NOT EXISTS visitas_meta (
    clave TEXT PRIMARY KEY,
    valor TEXT NOT NULL,
    actualizado_en INTEGER NOT NULL
);

INSERT OR IGNORE INTO visitas_meta (clave, valor, actualizado_en) VALUES
    ('total_vistas_main', '0', 0),
    ('total_vistas_blog', '0', 0),
    ('offset_main', '0', 0),
    ('offset_blog', '0', 0),
    ('mostrar_main', '1', 0),
    ('mostrar_blog', '1', 0),
    ('ultima_consolidacion', '0', 0);
