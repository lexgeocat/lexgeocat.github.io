import type { RouteRecordRaw } from 'vue-router'

const adminRoutes: RouteRecordRaw[] = [
  { path: '', name: 'admin-dashboard', component: () => import('./views/DashboardAdmin.vue') },
  { path: 'login', name: 'admin-login', component: () => import('./views/Login.vue'), meta: { public: true } },
  { path: 'blog', name: 'admin-blog', component: () => import('./views/BlogAdmin.vue') },
  { path: 'paginas', name: 'admin-paginas', component: () => import('./views/PaginasAdmin.vue') },
  { path: 'especialidades', name: 'admin-especialidades', component: () => import('./views/EspecialidadesAdmin.vue') },
  { path: 'profesionales', name: 'admin-profesionales', component: () => import('./views/ProfesionalesAdmin.vue') },
  { path: 'configuracion', name: 'admin-configuracion', component: () => import('./views/ConfiguracionAdmin.vue') },
  { path: 'servicios', name: 'admin-servicios', component: () => import('./views/ServiciosAdmin.vue') },
  { path: 'cotizaciones', name: 'admin-cotizaciones', component: () => import('./views/CotizacionesAdmin.vue') },
  { path: 'factores', name: 'admin-factores', component: () => import('./views/FactoresAdmin.vue') },
  { path: 'normativa', name: 'admin-normativa', component: () => import('./views/NormativaAdmin.vue') },
  { path: 'visitas', name: 'admin-visitas', component: () => import('./views/VisitasAdmin.vue') },
]

export default adminRoutes
