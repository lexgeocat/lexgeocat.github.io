import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { trackPageView } from '../shared/composables/useSiteStats'
import adminRoutes from '../admin/routes'
import { ROUTES, seo } from '../routes.meta'

let extraIconsLoaded = false
function ensureExtraIcons() {
  if (extraIconsLoaded) return
  extraIconsLoaded = true
  void import('../assets/css/icons-extra.css')
}

// Cloudflare Workers Static Assets (auto-trailing-slash) quita `.html` de la URL;
// redirigir al path canónico `.html` mantiene compatibilidad total con GitHub Pages.
const cleanHtmlRedirects: RouteRecordRaw[] = ROUTES.filter((r) => r.path.endsWith('.html')).map(
  (r) => ({
    path: r.path.slice(0, -5),
    redirect: (to) => ({
      path: r.path,
      query: to.query,
      hash: to.hash,
    }),
  }),
)

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior(to) {
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    return { top: 0 }
  },
  routes: [
    {
      path: '/admin',
      component: () => import('../admin/AdminApp.vue'),
      children: adminRoutes,
    },
    // HOME
    {
      path: '/',
      name: 'home',
      component: () => import('../views/Home.vue'),
      meta: { ...seo('/'), navLabel: 'Inicio', navIcon: 'fa-house' },
    },
    {
      path: '/pages/servicios.html',
      name: 'servicios',
      component: () => import('../views/Servicios.vue'),
      meta: {
        ...seo('/pages/servicios.html'), navLabel: 'Servicios', navIcon: 'fa-briefcase'
      }
    },
    {
      path: '/pages/derecho.html',
      name: 'derecho',
      component: () => import('../views/Derecho.vue'),
      meta: {
        ...seo('/pages/derecho.html'),
        navLabel: 'Derecho',
        navIcon: 'fa-scale-balanced',
        navGroup: 'Especialidades',
      },
    },
    {
      path: '/pages/catastro.html',
      name: 'catastro',
      component: () => import('../views/Catastro.vue'),
      meta: {
        ...seo('/pages/catastro.html'),
        navLabel: 'Catastro',
        navIcon: 'fa-map',
        navGroup: 'Especialidades',
      },
    },
    {
      path: '/pages/ordenamiento.html',
      name: 'ordenamiento',
      component: () => import('../views/Ordenamiento.vue'),
      meta: {
        ...seo('/pages/ordenamiento.html'),
        navLabel: 'Ord. Territorial',
        navIcon: 'fa-compass-drafting',
        navGroup: 'Especialidades',
      },
    },
    {
      path: '/pages/geografia.html',
      name: 'geografia',
      component: () => import('../views/Geografia.vue'),
      meta: {
        ...seo('/pages/geografia.html'),
        navLabel: 'Geografía',
        navIcon: 'fa-earth-americas',
        navGroup: 'Especialidades',
      },
    },
    {
      path: '/pages/topogeodesia.html',
      name: 'topogeodesia',
      component: () => import('../views/TopoGeodesia.vue'),
      meta: {
        ...seo('/pages/topogeodesia.html'),
        navLabel: 'Topografía y Geodesia',
        navIcon: 'fa-mountain',
        navGroup: 'Especialidades',
      },
    },
    {
      path: '/pages/geomatica.html',
      name: 'geomatica',
      component: () => import('../views/Geomatica.vue'),
      meta: {
        ...seo('/pages/geomatica.html'),
        navLabel: 'Geomática',
        navIcon: 'fa-layer-group',
        navGroup: 'Especialidades',
      },
    },
    {
      path: '/pages/desarrollo-software.html',
      name: 'desarrollo-software',
      component: () => import('../views/DesarrolloSoftware.vue'),
      meta: {
        ...seo('/pages/desarrollo-software.html'),
        navLabel: 'Software',
        navIcon: 'fa-code',
        navGroup: 'Especialidades',
      },
    },
    {
      path: '/pages/acerca-de.html',
      name: 'acerca-de',
      component: () => import('../views/AcercaDe.vue'),
      meta: {
        ...seo('/pages/acerca-de.html'),
        navLabel: 'Sobre Nosotros',
        navIcon: 'fa-users',
      },
    },
    {
      path: '/pages/contacto.html',
      name: 'contacto',
      component: () => import('../views/Contacto.vue'),
      meta: {
        ...seo('/pages/contacto.html'),
        navLabel: 'Contacto',
        navIcon: 'fa-envelope',
      },
    },
    {
      path: '/pages/recursos.html',
      name: 'recursos',
      component: () => import('../views/Recursos.vue'),
      meta: {
        ...seo('/pages/recursos.html'),
        navLabel: 'Todos los recursos',
        navIcon: 'fa-folder-open',
        navGroup: 'Recursos',
      },
    },
    {
      path: '/pages/normativa.html',
      name: 'normativa',
      component: () => import('../views/Normativa.vue'),
      meta: {
        ...seo('/pages/normativa.html'),
        navLabel: 'Normativa',
        navIcon: 'fa-gavel',
      },
    },
    {
      path: '/pages/iuriscore.html',
      name: 'iuriscore',
      component: () => import('../views/IurisCore.vue'),
      meta: {
        ...seo('/pages/iuriscore.html'),
        navLabel: 'IurisCore · Legal Hub',
        navIcon: 'fa-scale-balanced',
        navGroup: 'Recursos',
      },
    },
    {
      path: '/blog',
      name: 'blog',
      component: () => import('../views/BlogList.vue'),
      meta: {
        ...seo('/blog'),
        navLabel: 'Blog',
        navIcon: 'fa-newspaper',
      },
    },
    {
      path: '/blog/:slug',
      name: 'blog-post',
      component: () => import('../views/BlogPost.vue'),
      meta: {
        title: 'Artículo | Blog LexGeoCat',
        description: 'Artículo técnico del blog de LexGeoCat.',
      },
    },
    {
      path: '/p/:slug',
      name: 'custom-page',
      component: () => import('../views/CustomPage.vue'),
      meta: {
        title: 'LexGeoCat',
        description: 'Página institucional de LexGeoCat.',
      },
    },
    {
      path: '/pages/privacidad.html',
      name: 'privacidad',
      component: () => import('../views/Privacidad.vue'),
      meta: {
        ...seo('/pages/privacidad.html'),
      },
    },
    {
      path: '/pages/terminos.html',
      name: 'terminos',
      component: () => import('../views/Terminos.vue'),
      meta: {
        ...seo('/pages/terminos.html'),
      },
    },
    ...cleanHtmlRedirects,
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../views/NotFound.vue'),
      meta: {
        title: 'Página no encontrada | LexGeoCat',
        description: 'La página que buscas no existe o fue movida.',
        noindex: true,
      },
    },
  ],
})

router.beforeEach(async (to) => {
  if (to.path !== '/' && to.path !== '/index.html') {
    ensureExtraIcons()
  }
  if (to.path.startsWith('/admin')) {
    const { getSupabase } = await import('../lib/supabase/client')
    const { data } = await getSupabase().auth.getSession()
    const hasSession = Boolean(data.session)
    if (to.matched.some((r) => r.meta?.public)) {
      if (hasSession && to.name === 'admin-login') return { name: 'admin-dashboard' }
      return true
    }
    if (!hasSession) return { name: 'admin-login' }
  }
  return true
})

router.afterEach((to) => {
  if (to.path.startsWith('/admin')) return
  const metaTitle = typeof to.meta?.title === 'string' ? to.meta.title : document.title
  trackPageView(to.fullPath, metaTitle)
})

export default router
