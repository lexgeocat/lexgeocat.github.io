import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { SITE } from '../config/site'
import { TOPICS } from '../content/topics'
import { FOUNDER_PROFILE } from '../content/team'
import { DEFAULT_CONFIG_FONDOS_CANVAS } from '../shared/backgrounds/catalog'
import type {
  CmsHomeSections,
  CmsNavItem,
  EspecialidadCms,
  Profesional,
  SiteConfig,
  SitePage,
} from '../types/supabase'

export const DEFAULT_NAV_ITEMS: CmsNavItem[] = [
  { id: 'home', label: 'Inicio', icon: 'fa-house', path: '/', visible: true, group: null, orden: 1 },
  { id: 'servicios', label: 'Servicios', icon: 'fa-briefcase', path: '/pages/servicios.html', visible: true, group: null, orden: 2 },
  { id: 'derecho', label: 'Derecho', icon: 'fa-scale-balanced', path: '/pages/derecho.html', visible: true, group: 'Especialidades', orden: 3 },
  { id: 'catastro', label: 'Catastro', icon: 'fa-map', path: '/pages/catastro.html', visible: true, group: 'Especialidades', orden: 4 },
  { id: 'ordenamiento', label: 'Ord. Territorial', icon: 'fa-compass-drafting', path: '/pages/ordenamiento.html', visible: true, group: 'Especialidades', orden: 5 },
  { id: 'geografia', label: 'Geografía', icon: 'fa-earth-americas', path: '/pages/geografia.html', visible: true, group: 'Especialidades', orden: 6 },
  { id: 'topogeodesia', label: 'Topografía y Geodesia', icon: 'fa-mountain', path: '/pages/topogeodesia.html', visible: true, group: 'Especialidades', orden: 7 },
  { id: 'geomatica', label: 'Geomática', icon: 'fa-layer-group', path: '/pages/geomatica.html', visible: true, group: 'Especialidades', orden: 8 },
  { id: 'desarrollo-software', label: 'Software', icon: 'fa-code', path: '/pages/desarrollo-software.html', visible: true, group: 'Especialidades', orden: 9 },
  { id: 'normativa', label: 'Normativa', icon: 'fa-gavel', path: '/pages/normativa.html', visible: true, group: null, orden: 10 },
  { id: 'recursos', label: 'Todos los recursos', icon: 'fa-folder-open', path: '/pages/recursos.html', visible: true, group: 'Recursos', orden: 11 },
  { id: 'iuriscore', label: 'IurisCore · Legal Hub', icon: 'fa-scale-balanced', path: '/pages/iuriscore.html', visible: true, group: 'Recursos', orden: 12 },
  { id: 'blog', label: 'Blog', icon: 'fa-newspaper', path: '/blog', visible: true, group: null, orden: 13 },
  { id: 'acerca-de', label: 'Sobre Nosotros', icon: 'fa-users', path: '/pages/acerca-de.html', visible: true, group: null, orden: 14 },
  { id: 'contacto', label: 'Contacto', icon: 'fa-envelope', path: '/pages/contacto.html', visible: true, group: null, orden: 15 },
]

export const DEFAULT_HOME_SECTIONS: CmsHomeSections = {
  hero_eyebrow: 'Consultoría Técnico-Jurídica · Bolivia',
  hero_title: 'Derecho, Catastro y Geomática',
  hero_subtitle: 'con respaldo técnico y legal',
  hero_desc:
    'Plataforma especializada en consultoría técnico-jurídica, recursos normativos y sistemas de información geográfica adaptados al marco legal y territorial de Bolivia.',
  stat_servicios: '40+',
  stat_especialidades: '7',
  cta_title: '¿Listo para trabajar juntos?',
  cta_desc: 'Consulta inicial gratuita en derecho territorial, catastro, geomática o software.',
  show_iuriscore: true,
  show_blog: true,
  show_recursos: true,
  canvas_bg: DEFAULT_CONFIG_FONDOS_CANVAS,
}

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  id: 'default',
  name: SITE.name,
  tagline: SITE.tagline,
  email: SITE.email,
  whatsapp: SITE.whatsapp,
  whatsapp_number: SITE.whatsappNumber,
  location: SITE.location,
  founder: SITE.founder,
  rnt: SITE.rnt,
  rpa: SITE.rpa,
  footer_desc:
    'Consultoría profesional en derecho territorial, catastro, geomática y tecnología aplicada al territorio boliviano.',
  footer_copyright: `© ${SITE.name} 17/02/2020 — Todos los derechos reservados - It's for you ADZC`,
  social: { ...SITE.social },
  iuriscore: { ...SITE.iuriscore },
  nav_items: DEFAULT_NAV_ITEMS,
  home_sections: DEFAULT_HOME_SECTIONS,
  comentarios_habilitados: true,
  legal_privacidad_html: null,
  legal_terminos_html: null,
  updated_at: '',
}

function defaultEspecialidades(): EspecialidadCms[] {
  return TOPICS.map((t, idx) => ({
    slug: t.slug,
    route_path: t.routePath,
    icon: t.icon,
    label: t.label,
    titulo: t.title,
    descripcion: t.description,
    intro_html: '',
    features: t.features,
    blog_category: t.blogLabel,
    badge_cls: t.blogBadgeCls,
    blog_cta: t.blogCta,
    orden: idx + 1,
    activo: true,
    updated_at: '',
  }))
}

function defaultProfesionales(): Profesional[] {
  return [
    {
      id: 'founder-default',
      nombre: FOUNDER_PROFILE.name,
      cargo: FOUNDER_PROFILE.role,
      especialidad_slug: 'derecho',
      es_fundador: true,
      foto_url: FOUNDER_PROFILE.photo ?? null,
      foto_path: null,
      titulos: FOUNDER_PROFILE.degrees,
      registros: [`R.P.A. ${SITE.rpa}`, `R.N.T. ${SITE.rnt}`],
      bio: '',
      email: SITE.email,
      whatsapp: SITE.whatsappNumber,
      redes: {},
      orden: 1,
      activo: true,
      created_at: '',
      updated_at: '',
    },
  ]
}

export const useCmsStore = defineStore('cms', () => {
  const config = ref<SiteConfig>({ ...DEFAULT_SITE_CONFIG })
  const pages = ref<SitePage[]>([])
  const especialidades = ref<EspecialidadCms[]>(defaultEspecialidades())
  const profesionales = ref<Profesional[]>(defaultProfesionales())
  const loaded = ref(false)
  const loading = ref(false)

  const navItems = computed<CmsNavItem[]>(() => {
    const base =
      Array.isArray(config.value.nav_items) && config.value.nav_items.length > 0
        ? config.value.nav_items
        : DEFAULT_NAV_ITEMS
    const dynamicPages: CmsNavItem[] = pages.value
      .filter((p) => p.activo && p.mostrar_en_menu)
      .map((p) => ({
        id: `page-${p.slug}`,
        label: p.titulo,
        icon: p.icono || 'fa-file-lines',
        path: `/p/${p.slug}`,
        visible: true,
        group: null,
        orden: 100 + p.orden,
      }))
    return [...base, ...dynamicPages]
      .filter((item) => item.visible !== false)
      .sort((a, b) => a.orden - b.orden)
  })

  const homeSections = computed<CmsHomeSections>(() => ({
    ...DEFAULT_HOME_SECTIONS,
    ...(config.value.home_sections || {}),
  }))

  const fundador = computed<Profesional | null>(
    () => profesionales.value.find((p) => p.es_fundador) ?? profesionales.value[0] ?? null,
  )

  const colaboradores = computed<Profesional[]>(() =>
    profesionales.value.filter((p) => !p.es_fundador),
  )

  function getEspecialidad(slug: string): EspecialidadCms | undefined {
    return especialidades.value.find((e) => e.slug === slug)
  }

  function getProfesionalesByEspecialidad(slug: string): Profesional[] {
    return profesionales.value.filter((p) => p.especialidad_slug === slug)
  }

  async function loadPublic(force = false) {
    if ((loaded.value && !force) || loading.value) return
    loading.value = true
    try {
      const {
        fetchEspecialidadesPublic,
        fetchProfesionalesPublic,
        fetchSiteConfig,
        fetchSitePagesPublic,
      } = await import('../lib/queries/cms')
      const [cfg, pgs, esps, profs] = await Promise.all([
        fetchSiteConfig().catch(() => null),
        fetchSitePagesPublic().catch(() => [] as SitePage[]),
        fetchEspecialidadesPublic().catch(() => [] as EspecialidadCms[]),
        fetchProfesionalesPublic().catch(() => [] as Profesional[]),
      ])
      if (cfg) {
        config.value = {
          ...DEFAULT_SITE_CONFIG,
          ...cfg,
          social: { ...DEFAULT_SITE_CONFIG.social, ...(cfg.social || {}) },
          iuriscore: { ...DEFAULT_SITE_CONFIG.iuriscore, ...(cfg.iuriscore || {}) },
          home_sections: { ...DEFAULT_HOME_SECTIONS, ...(cfg.home_sections || {}) },
        }
      }
      pages.value = pgs
      if (esps.length > 0) {
        // Mezclar con defaults por si el usuario aún solo guardó algunas especialidades
        const map = new Map(defaultEspecialidades().map((d) => [d.slug, d]))
        for (const e of esps) map.set(e.slug, e)
        especialidades.value = [...map.values()].sort((a, b) => a.orden - b.orden)
      }
      if (profs.length > 0) {
        profesionales.value = profs
      }
      loaded.value = true
    } finally {
      loading.value = false
    }
  }

  return {
    config,
    pages,
    especialidades,
    profesionales,
    loaded,
    loading,
    navItems,
    homeSections,
    fundador,
    colaboradores,
    getEspecialidad,
    getProfesionalesByEspecialidad,
    loadPublic,
  }
})
