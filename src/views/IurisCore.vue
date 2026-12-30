<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { SITE } from '../config/site'
import { useReveal } from '../shared/composables/useReveal'
import IurisCoreLogo from '../shared/components/IurisCoreLogo.vue'

interface PlanCatalogo {
  id: string
  nombre: string
  duracion_dias: number | null
  gracia_offline_dias: number | null
  precio_base_bs: number
  activo: boolean
}

interface ModalidadCatalogo {
  id: string
  nombre: string
  max_equipos: number
  descuento_pct: number
}

interface AdornoPromoItem {
  id: string
  nombre: string
  ubicacion: 'esq_izq' | 'esq_der' | 'borde_sup' | 'guirnalda' | 'flotante'
  aplicarA: string
  url?: string
  escala?: number
}

interface CuponPromoInfo {
  codigo: string
  descuento_pct: number
  ilimitado: boolean
  usos_maximos: number | null
  usos_actuales: number
  restantes: number | null
  expira_en: number | null
  promo: {
    titulo?: string
    mensaje?: string
    tema?: string
    vigenteDesde?: string
    vigenteHasta?: string
    planesAplicables?: string[]
    descuentoEstudiantesPct?: number | null
    descuentosPorPlan?: Record<string, number>
    adornos?: AdornoPromoItem[]
  } | null
}

interface RespuestaCatalogoApi {
  ok?: boolean
  planes?: PlanCatalogo[]
  modalidades?: ModalidadCatalogo[]
  cuponesDestacados?: CuponPromoInfo[]
}

interface ArchivoDescargaInfo {
  nombreArchivo: string
  url: string
  tamanoMb: number | null
}

interface InfoActualizacion {
  ok: boolean
  version: string | null
  url_descarga?: string
  tamano_mb?: number | null
  notas?: string
  descargas?: Partial<
    Record<'win10_64' | 'win10_32' | 'win7_64' | 'win7_32' | 'android_apk', ArchivoDescargaInfo>
  >
}

interface MediaGaleriaItem {
  id: string
  key: string
  tipo: 'portada_pc' | 'portada_movil' | 'captura_pc' | 'captura_movil' | 'hero_video'
  slot?: string
  titulo: string
  descripcion: string
  orden: number
  url: string
}

interface RespuestaMediaApi {
  ok?: boolean
  items?: MediaGaleriaItem[]
}

const PLANES_RESPALDO: PlanCatalogo[] = [
  {
    id: 'pro_mensual',
    nombre: 'Pro Mensual',
    duracion_dias: 30,
    gracia_offline_dias: 15,
    precio_base_bs: 59,
    activo: true,
  },
  {
    id: 'pro_trimestral',
    nombre: 'Pro Trimestral',
    duracion_dias: 90,
    gracia_offline_dias: 20,
    precio_base_bs: 149,
    activo: true,
  },
  {
    id: 'pro_semestral',
    nombre: 'Pro Semestral',
    duracion_dias: 180,
    gracia_offline_dias: 30,
    precio_base_bs: 269,
    activo: true,
  },
  {
    id: 'pro_anual',
    nombre: 'Pro Anual',
    duracion_dias: 365,
    gracia_offline_dias: 30,
    precio_base_bs: 449,
    activo: true,
  },
  {
    id: 'perpetua',
    nombre: 'Licencia Permanente v2.x',
    duracion_dias: null,
    gracia_offline_dias: 365,
    precio_base_bs: 1590,
    activo: true,
  },
  {
    id: 'est_mensual',
    nombre: 'Estudiante Mensual',
    duracion_dias: 30,
    gracia_offline_dias: 15,
    precio_base_bs: 41,
    activo: true,
  },
  {
    id: 'est_semestral',
    nombre: 'Estudiante Semestral',
    duracion_dias: 180,
    gracia_offline_dias: 30,
    precio_base_bs: 188,
    activo: true,
  },
  {
    id: 'est_anual',
    nombre: 'Estudiante Anual',
    duracion_dias: 365,
    gracia_offline_dias: 30,
    precio_base_bs: 314,
    activo: true,
  },
]

const MODALIDADES_RESPALDO: ModalidadCatalogo[] = [
  { id: 'individual', nombre: 'Individual', max_equipos: 1, descuento_pct: 0 },
  { id: 'estudio_3', nombre: 'Estudio 2–3 puestos', max_equipos: 3, descuento_pct: 10 },
  { id: 'estudio_5', nombre: 'Estudio 4–6 puestos', max_equipos: 5, descuento_pct: 20 },
  { id: 'estudio_10', nombre: 'Bufete 7+ puestos', max_equipos: 7, descuento_pct: 25 },
]

const planes = ref<PlanCatalogo[]>(PLANES_RESPALDO)
const modalidades = ref<ModalidadCatalogo[]>(MODALIDADES_RESPALDO)
const tipoTarifa = ref<'profesional' | 'estudiante'>('profesional')
const modSelId = ref<string>('individual')
const infoVer = ref<InfoActualizacion | null>(null)
const galeriaMedia = ref<MediaGaleriaItem[]>([])
const filtroGaleria = ref<'todas' | 'pc' | 'movil'>('todas')
const lightboxItem = ref<MediaGaleriaItem | null>(null)
const faqAbierta = ref<number | null>(0)
const cuponesDestacados = ref<CuponPromoInfo[]>([])
const promoBannerIdx = ref<number>(0)
const cuponInput = ref<string>('')
const cuponActivo = ref<CuponPromoInfo | null>(null)
const cuponError = ref<string>('')
const validandoCupon = ref<boolean>(false)
let cuponDebounce: ReturnType<typeof setTimeout> | null = null
let promoRotateTimer: ReturnType<typeof setInterval> | null = null

const reveal = useReveal()

const modalidadesVisibles = computed(() => modalidades.value)

const modalidadActiva = computed(
  () => modalidadesVisibles.value.find((m) => m.id === modSelId.value) ?? modalidadesVisibles.value[0],
)

const ORDEN_PRO = ['pro_mensual', 'pro_trimestral', 'pro_semestral', 'pro_anual', 'perpetua']
const ORDEN_EST = ['est_mensual', 'est_semestral', 'est_anual']

const promoVisualActiva = computed<CuponPromoInfo | null>(() => {
  if (cuponActivo.value?.promo) return cuponActivo.value
  const lista = cuponesDestacados.value
  if (!lista.length) return null
  return lista[promoBannerIdx.value % lista.length] ?? lista[0] ?? null
})

function avanzarPromoBanner(delta: number, manual = true) {
  if (manual && promoRotateTimer) {
    clearInterval(promoRotateTimer)
    promoRotateTimer = null
  }
  const n = cuponesDestacados.value.length
  if (n <= 1) return
  promoBannerIdx.value = (promoBannerIdx.value + delta + n) % n
}

function etiquetaTemaBanner(tema: string | undefined): string {
  switch (tema) {
    case 'anonuevo':
      return 'AÑO NUEVO'
    case 'navidad':
      return 'TEMPORADA'
    case 'blackfriday':
      return 'EDICIÓN DORADA'
    case 'cyber':
      return 'FLASH SALE'
    case 'esmeralda':
      return 'BENEFICIO ACTIVO'
    case 'azul':
      return 'ESTUDIOS'
    case 'morado':
      return 'EXCLUSIVO'
    case 'fuego':
      return 'TIEMPO LIMITADO'
    default:
      return 'PROMOCIÓN'
  }
}

function parsearFechaVigencia(valor: string | undefined, finDeDia: boolean): Date | null {
  const txt = String(valor || '').trim()
  if (!txt) return null
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(txt)
    ? `${txt}T${finDeDia ? '23:59:59.999' : '00:00:00.000'}-04:00`
    : txt
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
}

function esTemaPromoVigente(promo: CuponPromoInfo['promo'] | null | undefined): boolean {
  if (!promo) return false
  const ahora = new Date()
  const hasta = parsearFechaVigencia(promo.vigenteHasta, true)
  if (hasta && ahora > hasta) return false
  return true
}

function sonAdornosVigentes(promo: CuponPromoInfo['promo'] | null | undefined): boolean {
  if (!promo?.adornos?.length) return false
  return esTemaPromoVigente(promo)
}

const bannerPromoVisible = computed(() =>
  Boolean(promoVisualActiva.value && esTemaPromoVigente(promoVisualActiva.value.promo)),
)

const guirnaldasActivas = computed(() => {
  const promo = promoVisualActiva.value?.promo
  if (!sonAdornosVigentes(promo)) return []
  return (promo?.adornos ?? []).filter((a) => a.ubicacion === 'guirnalda' && a.url)
})

const descuentoEstudiantePct = computed(() => {
  const pares: Array<[string, string]> = [
    ['pro_mensual', 'est_mensual'],
    ['pro_semestral', 'est_semestral'],
    ['pro_anual', 'est_anual'],
  ]
  const pcts: number[] = []
  for (const [proId, estId] of pares) {
    const pro = planes.value.find((p) => p.id === proId)?.precio_base_bs
    const est = planes.value.find((p) => p.id === estId)?.precio_base_bs
    if (pro && est && pro > 0) {
      pcts.push((1 - est / pro) * 100)
    }
  }
  if (!pcts.length) return 30
  const promedio = pcts.reduce((acc, x) => acc + x, 0) / pcts.length
  return Math.max(0, Math.round(promedio))
})

const ahorroPerpetuaVs3AniosPct = computed(() => {
  const proM = planes.value.find((p) => p.id === 'pro_mensual')?.precio_base_bs ?? 59
  const perp = planes.value.find((p) => p.id === 'perpetua')?.precio_base_bs ?? 1590
  if (proM <= 0) return 25
  return Math.max(0, Math.round((1 - perp / (proM * 36)) * 100))
})

function coincideAplicarCard(aplicarA: string | undefined, esDest: boolean, planId: string): boolean {
  if (!aplicarA || aplicarA === 'alternado') return false
  if (aplicarA === 'todas') return true
  if (aplicarA === 'destacado') return esDest
  if (aplicarA === `plan:${planId}`) return true
  if (aplicarA.startsWith('planes:')) {
    return aplicarA
      .slice(7)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .includes(planId)
  }
  return false
}

function obtenerPlanesElegiblesCupon(cupon: CuponPromoInfo | null | undefined): string[] | null {
  if (!cupon?.promo) return null
  const exp = cupon.promo.planesAplicables
  if (Array.isArray(exp) && exp.length > 0) {
    const limp = exp.map((s) => String(s || '').trim()).filter(Boolean)
    if (!limp.length || limp.includes('todos')) return null
    return limp
  }
  const set = new Set<string>()
  for (const a of (cupon.promo.adornos ?? []).filter((x) => x.ubicacion !== 'guirnalda')) {
    const ap = String(a.aplicarA || '')
    if (ap.startsWith('plan:') && ap.slice(5).trim()) set.add(ap.slice(5).trim())
    else if (ap.startsWith('planes:')) {
      ap.slice(7)
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean)
        .forEach((x) => set.add(x))
    }
  }
  return set.size > 0 ? Array.from(set) : null
}

function cuponAplicaAPlan(cupon: CuponPromoInfo | null | undefined, planId: string): boolean {
  if (!cupon) return false
  const lista = obtenerPlanesElegiblesCupon(cupon)
  if (!lista) return true
  return lista.includes(planId)
}

function esCardOfertaSeleccionada(planId: string, esDest: boolean): boolean {
  const fuente = cuponActivo.value || promoVisualActiva.value
  if (!fuente) return false
  if (!cuponActivo.value && !esTemaPromoVigente(fuente.promo)) return false
  const conCupo = fuente.ilimitado || Number(fuente.restantes ?? 1) > 0
  if (!conCupo) return false
  const lista = obtenerPlanesElegiblesCupon(fuente)
  if (lista) return lista.includes(planId)
  return (cuponActivo.value?.descuento_pct ?? 0) > 0 || esDest
}

function resolverDescCuponParaPlan(cupon: CuponPromoInfo | null | undefined, planId: string): number {
  if (!cupon || !cuponAplicaAPlan(cupon, planId)) return 0
  const porPlan = cupon.promo?.descuentosPorPlan
  if (porPlan && typeof porPlan[planId] === 'number' && porPlan[planId] > 0) {
    return Math.min(80, Math.round(porPlan[planId]))
  }
  const estPct = cupon.promo?.descuentoEstudiantesPct
  if (planId.startsWith('est_') && typeof estPct === 'number' && estPct > 0) {
    return Math.min(80, Math.round(estPct))
  }
  return Math.min(80, Math.round(Number(cupon.descuento_pct || 0)))
}

function etiquetaDescCupon(cupon: CuponPromoInfo | null | undefined): string {
  if (!cupon) return ''
  const b = Math.round(Number(cupon.descuento_pct || 0))
  const est = cupon.promo?.descuentoEstudiantesPct
  if (typeof est === 'number' && est > 0 && est !== b) {
    return `-${b}% Abogados/Estudios · -${Math.round(est)}% Estudiantes`
  }
  return `-${b}% adicional`
}

function tieneMontoDinero(planId: string): boolean {
  const ca = cuponActivo.value
  if (!ca) return false
  const conCupo = ca.ilimitado || Number(ca.restantes ?? 1) > 0
  return conCupo && resolverDescCuponParaPlan(ca, planId) > 0
}

function resolverAdornosCard(idx: number, esDest: boolean, planId: string): AdornoPromoItem[] {
  const promo = promoVisualActiva.value?.promo
  if (!sonAdornosVigentes(promo)) return []
  const adornos = promo?.adornos ?? []
  const cardAd = adornos.filter((a) => a.ubicacion !== 'guirnalda' && a.url)
  const res: AdornoPromoItem[] = []
  for (const a of cardAd) {
    if (coincideAplicarCard(a.aplicarA, esDest, planId)) res.push(a)
  }
  const alts = cardAd.filter((a) => a.aplicarA === 'alternado')
  if (alts.length > 0) {
    const porSlot = new Map<string, AdornoPromoItem[]>()
    for (const a of alts) {
      const arr = porSlot.get(a.ubicacion) ?? []
      arr.push(a)
      porSlot.set(a.ubicacion, arr)
    }
    for (const [, lista] of porSlot.entries()) {
      const el = lista[idx % lista.length]
      if (el && !res.some((r) => r.ubicacion === el.ubicacion && r.aplicarA !== 'todas')) {
        res.push(el)
      }
    }
  }
  return res
}

const planesVisibles = computed(() => {
  const pref = tipoTarifa.value === 'estudiante' ? 'est_' : 'pro_'
  const orden = tipoTarifa.value === 'estudiante' ? ORDEN_EST : ORDEN_PRO
  return planes.value
    .filter((p) => p.activo && (tipoTarifa.value === 'estudiante' ? p.id.startsWith(pref) : p.id.startsWith(pref) || p.id === 'perpetua'))
    .sort((a, b) => orden.indexOf(a.id) - orden.indexOf(b.id))
})

const heroVideo = computed(
  () =>
    galeriaMedia.value.find((i) => i.slot === 'hero_video') ??
    galeriaMedia.value.find((i) => i.tipo === 'hero_video') ??
    null,
)

const portadaPc = computed(
  () =>
    galeriaMedia.value.find((i) => i.slot === 'hero_pc') ??
    galeriaMedia.value.find((i) => i.tipo === 'portada_pc') ??
    null,
)

const portadaMovil = computed(
  () =>
    galeriaMedia.value.find((i) => i.slot === 'hero_movil') ??
    galeriaMedia.value.find((i) => i.tipo === 'portada_movil') ??
    null,
)

function formatearEtiquetaModalidad(m: ModalidadCatalogo): string {
  if (m.max_equipos <= 1 || m.id === 'individual') {
    return 'Individual (1 puesto)'
  }
  if (m.id === 'estudio_3') {
    return `Estudio 2–3 puestos (-${m.descuento_pct || 10}%)`
  }
  if (m.id === 'estudio_5') {
    return `Estudio 4–6 puestos (-${m.descuento_pct || 20}%)`
  }
  if (m.id === 'estudio_10') {
    return `Bufete 7+ puestos (-${m.descuento_pct || 25}%)`
  }
  const limpia = m.nombre.replace(/\s*\([^)]*\)/g, '').trim()
  const yaDicePuestos = new RegExp(`\\b${m.max_equipos}\\s*puestos?`, 'i').test(limpia)
  const base = yaDicePuestos ? limpia : `${limpia} (${m.max_equipos} puestos)`
  return m.descuento_pct > 0 ? `${base} (-${m.descuento_pct}%)` : base
}

const capturasGaleria = computed(() => {
  const capturas = galeriaMedia.value.filter(
    (i) => i.tipo === 'captura_pc' || i.tipo === 'captura_movil',
  )
  return capturas.length > 0 ? capturas : galeriaMedia.value
})

const itemsGaleriaFiltrados = computed(() => {
  if (filtroGaleria.value === 'pc') {
    return capturasGaleria.value.filter(
      (i) => i.tipo === 'captura_pc' || i.tipo === 'portada_pc',
    )
  }
  if (filtroGaleria.value === 'movil') {
    return capturasGaleria.value.filter(
      (i) => i.tipo === 'captura_movil' || i.tipo === 'portada_movil',
    )
  }
  return capturasGaleria.value
})

function esTipoMovil(tipo: MediaGaleriaItem['tipo']): boolean {
  return tipo === 'portada_movil' || tipo === 'captura_movil'
}

function etiquetaTipoMedia(tipo: MediaGaleriaItem['tipo']): string {
  if (tipo === 'portada_pc') return 'Portada PC'
  if (tipo === 'portada_movil') return 'Portada Android'
  if (tipo === 'captura_movil') return 'Android Móvil'
  return 'Escritorio PC'
}

function fmtBs(n: number): string {
  const r = Math.round(n * 100) / 100
  return r % 1 === 0 ? String(r) : r.toFixed(2).replace(/\.00$/, '')
}

function precioPlan(p: PlanCatalogo) {
  const esEst = p.id.startsWith('est_')
  const esPerp = p.id === 'perpetua' || p.duracion_dias === null
  const m = modalidadActiva.value
  const eq = esEst ? 1 : (m?.max_equipos ?? 1)
  const descVol = esEst ? 0 : (m?.descuento_pct ?? 0)
  const descCupon =
    cuponActivo.value && (cuponActivo.value.ilimitado || Number(cuponActivo.value.restantes ?? 1) > 0)
      ? resolverDescCuponParaPlan(cuponActivo.value, p.id)
      : 0
  const bruto = p.precio_base_bs * eq
  const descFinal = Math.max(descVol, descCupon)
  const cuponGana = descCupon > descVol
  const total = Math.round(bruto * (1 - descFinal / 100) * 100) / 100
  const ahorro = Math.round((bruto - total) * 100) / 100
  const dias = p.duracion_dias ?? 30
  const meses = esPerp ? 36 : dias >= 360 ? 12 : Math.max(1, Math.round(dias / 30))
  const refSinDesc = bruto
  const equivRefSinNum = Math.round((refSinDesc / meses) * 10) / 10
  const equivNum = Math.round((total / meses) * 10) / 10
  const equivSin = esPerp ? fmtBs(refSinDesc) : equivRefSinNum % 1 === 0 ? String(equivRefSinNum) : equivRefSinNum.toFixed(1)
  const equiv = esPerp ? fmtBs(total) : equivNum % 1 === 0 ? String(equivNum) : equivNum.toFixed(1)
  const baseMensual =
    planes.value.find((x) => x.id === (esEst ? 'est_mensual' : 'pro_mensual'))?.precio_base_bs ??
    (esEst ? 41 : 59)
  const ahorroMensualPct =
    meses > 1 ? Math.round((1 - p.precio_base_bs / (baseMensual * meses)) * 100) : 0
  const ahorroVsMensualNum =
    !esPerp && meses > 1 ? Math.max(0, Math.round(baseMensual * eq * meses - total)) : 0
  return {
    esPerp,
    total: fmtBs(total),
    refSinDesc: fmtBs(refSinDesc),
    bruto: fmtBs(bruto),
    ahorro: fmtBs(ahorro),
    ahorroNum: ahorro,
    ahorroVsMensual: fmtBs(ahorroVsMensualNum),
    ahorroVsMensualNum,
    eq,
    desc: cuponGana ? 0 : descVol,
    descCupon: cuponGana ? descCupon : 0,
    equiv,
    equivSin,
    meses,
    ahorroMensualPct,
  }
}

function linkComprar(planId: string): string {
  const esEst = planId.startsWith('est_')
  const modEf = esEst ? 'individual' : modSelId.value
  const eqEf = esEst ? 1 : (modalidadActiva.value?.max_equipos ?? 1)
  const eqQ = !esEst && eqEf > 1 ? `&eq=${eqEf}` : ''
  const aplica = Boolean(cuponActivo.value?.codigo && cuponAplicaAPlan(cuponActivo.value, planId))
  const cuponQ = aplica && cuponActivo.value?.codigo
    ? `&cupon=${encodeURIComponent(cuponActivo.value.codigo)}`
    : ''
  return `${SITE.iuriscore.comprar}?plan=${encodeURIComponent(planId)}&mod=${encodeURIComponent(modEf)}${eqQ}${cuponQ}`
}

async function validarYAplicarCupon(codigoRaw: string) {
  const cod = codigoRaw.trim().toUpperCase()
  cuponInput.value = cod
  if (!cod) {
    cuponActivo.value = null
    cuponError.value = ''
    return
  }
  validandoCupon.value = true
  try {
    const res = await fetch(`${SITE.iuriscore.api}/api/cupones/validar?codigo=${encodeURIComponent(cod)}`)
    const d = (await res.json()) as {
      ok?: boolean
      valido?: boolean
      motivo?: string
      cupon?: CuponPromoInfo
    }
    if (d.ok && d.valido && d.cupon) {
      cuponActivo.value = d.cupon
      cuponError.value = ''
    } else {
      cuponActivo.value = null
      cuponError.value = d.motivo || 'Cupón no válido o agotado.'
    }
  } catch {
    cuponActivo.value = null
    cuponError.value = 'No se pudo validar el cupón en este momento.'
  } finally {
    validandoCupon.value = false
  }
}

function onCuponInput(val: string) {
  cuponInput.value = val.toUpperCase()
  if (cuponDebounce) clearTimeout(cuponDebounce)
  if (!cuponInput.value.trim()) {
    cuponActivo.value = null
    cuponError.value = ''
    return
  }
  cuponDebounce = setTimeout(() => {
    void validarYAplicarCupon(cuponInput.value)
  }, 380)
}

const whatsappPerpetua = computed(() => {
  const txt = encodeURIComponent(
    'Hola, quiero cotizar una Licencia Perpetua o paquete Estudio Jurídico (10+ puestos) de IurisCore.',
  )
  return `https://wa.me/${SITE.whatsappNumber}?text=${txt}`
})

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && lightboxItem.value) {
    lightboxItem.value = null
  }
}

const faqs = computed(() => [
  {
    q: '¿Puedo usar IurisCore en Mac, iPhone o iPad sin instalar programas?',
    a: 'Sí. Ingresa a nuestra App Web / PWA (legal-hub.1702.workers.dev) desde Safari, Chrome o Edge. Funciona con base de datos SQLite WASM y almacenamiento privado OPFS en tu navegador, sincroniza con Google Drive y puedes agregarla a tu pantalla de inicio.',
  },
  {
    q: '¿Mis expedientes y escritos se suben a servidores de terceros?',
    a: 'No. IurisCore utiliza arquitectura 100 % Local-First: tu base de datos SQLite y tus archivos viven en tu ordenador, teléfono o almacenamiento privado del navegador. Si activas la sincronización entre PC, Android y Web, todo se cifra localmente con ChaCha20-Poly1305 en la carpeta oculta (appDataFolder) de tu Google Drive.',
  },
  {
    q: '¿Cómo funciona la IA jurídica integrada y el Motor de Campos en el Redactor?',
    a: 'Directamente dentro de IurisCore Redactor 1:1 puedes trabajar con modelos parametrizados por partes, género y representación (o editar documentos Word directos sin campos) e integrar tu propia API key (Gemini, OpenRouter, Groq, OpenAI o NVIDIA NIM) con reglas anti-alucinación.',
  },
  {
    q: '¿Un puesto de licencia activa PC, Android y la App Web simultáneamente?',
    a: 'Sí. Cada puesto de licencia habilita Windows, su cupo móvil en Android y acceso desde la App Web (macOS, iOS o PC). Solo vincula tu misma cuenta Google para activar todos tus entornos y mantener tus casos sincronizados.',
  },
  {
    q: '¿Funciona en computadoras antiguas con Windows 7 o sin internet?',
    a: 'Sí. Además de la edición moderna para Windows 10/11 (32 y 64 bits) y la App Web PWA, ofrecemos una edición Legacy Offline para Windows 7 SP1 (32 y 64 bits) que no requiere WebView2 ni conexión permanente.',
  },
  {
    q: '¿Qué ocurre al vencer la prueba gratuita de 3 días o al renovar mi plan?',
    a: `Tus expedientes y documentos siempre se conservan intactos en tu dispositivo. Al finalizar los 3 días de prueba, el sistema te solicita activar un plan (Mensual, Trimestral, Semestral, Anual, Permanente o Tarifa Estudiante -${descuentoEstudiantePct.value} %). Si renuevas antes de vencer conservas un 15 % de descuento preferencial.`,
  },
])

function bulletsDePlan(p: PlanCatalogo): string[] {
  const esPerp = p.id === 'perpetua' || p.duracion_dias === null
  const mapa: Record<string, string[]> = {
    pro_mensual: [
      'Ideal para probar en casos reales sin compromiso largo',
      'Trabajo offline continuo (verificación silenciosa mensual)',
      'Renovación anticipada con -15 %',
    ],
    pro_trimestral: [
      'Pensado para cubrir un ciclo procesal completo',
      'Trabajo offline continuo (verificación silenciosa periódica)',
      'Renovación anticipada con -15 %',
    ],
    pro_semestral: [
      'Equilibrio ideal para ejercicio independiente continuo',
      'Trabajo offline continuo (verificación silenciosa periódica)',
      'Renovación anticipada con -15 %',
    ],
    pro_anual: [
      'Menor costo mensual del catálogo profesional',
      'Trabajo offline continuo (verificación silenciosa periódica)',
      'Congela tarifa con -15 % al renovar antes de vencer',
    ],
    perpetua: [
      'Uso indefinido de toda la serie v2.x sin cuotas',
      'Trabajo offline prolongado sin suscripciones ni cuotas',
      'Descuento Estudio (-10 % a -25 %, no acumulable con cupones)',
    ],
    est_mensual: [
      `Tarifa universitaria (-${descuentoEstudiantePct.value} %) · PC + Android + Web`,
      'Trabajo offline continuo (verificación silenciosa mensual)',
      'Validación instantánea con C.I. y matrícula QR',
    ],
    est_semestral: [
      'Cubre un semestre académico completo con ahorro extra',
      'Trabajo offline continuo (verificación silenciosa periódica)',
      'Renovación anticipada con -15 %',
    ],
    est_anual: [
      'Año académico completo al menor costo universitario',
      'Trabajo offline continuo (verificación silenciosa periódica)',
      'Renovación anticipada con -15 %',
    ],
  }
  return (
    mapa[p.id] || [
      esPerp ? 'Uso indefinido de toda la serie v2.x sin cuotas' : `Vigencia de ${p.duracion_dias ?? 30} días`,
      esPerp ? 'Trabajo offline prolongado sin suscripciones' : 'Trabajo offline continuo (verificación silenciosa)',
      esPerp ? 'Descuento Estudio hasta -25 %' : 'Renovación anticipada con -15 %',
    ]
  )
}

function textoTamanoMb(mb: number | null | undefined): string {
  return mb ? `${Number(mb).toFixed(1)} MB` : 'Directo'
}

onMounted(async () => {
  requestAnimationFrame(() => reveal.observe())
  window.addEventListener('keydown', onKeyDown)
  try {
    const [rCat, rVer, rMed] = await Promise.all([
      fetch(`${SITE.iuriscore.api}/api/catalogo`),
      fetch(`${SITE.iuriscore.api}/api/actualizaciones/info`),
      fetch(`${SITE.iuriscore.api}/api/media/galeria`),
    ])
    const resCat = rCat.ok ? ((await rCat.json()) as RespuestaCatalogoApi) : null
    const resVer = rVer.ok ? ((await rVer.json()) as InfoActualizacion) : null
    const resMed = rMed.ok ? ((await rMed.json()) as RespuestaMediaApi) : null
    if (resCat?.ok && Array.isArray(resCat.planes) && resCat.planes.length > 0) {
      planes.value = resCat.planes
    }
    if (resCat?.ok && Array.isArray(resCat.modalidades) && resCat.modalidades.length > 0) {
      modalidades.value = resCat.modalidades
    }
    if (resCat?.ok && Array.isArray(resCat.cuponesDestacados)) {
      cuponesDestacados.value = resCat.cuponesDestacados
      if (cuponesDestacados.value.length > 1) {
        promoRotateTimer = setInterval(() => {
          if (!cuponActivo.value) avanzarPromoBanner(1, false)
        }, 6500)
      }
    }
    if (resVer?.ok) {
      infoVer.value = resVer
    }
    if (resMed?.ok && Array.isArray(resMed.items)) {
      galeriaMedia.value = resMed.items
    }
  } catch {
    /* usa catálogo de respaldo si está offline */
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown)
  if (promoRotateTimer) {
    clearInterval(promoRotateTimer)
    promoRotateTimer = null
  }
  reveal.disconnect()
})
</script>

<template>
  <section class="ic-hero">
    <div class="c">
      <div
        v-if="bannerPromoVisible && promoVisualActiva"
        class="ic-promo-banner"
        :data-tema="promoVisualActiva.promo?.tema || 'oro'"
      >
        <div class="ic-promo-banner-info">
          <div class="ic-promo-banner-top">
            <span class="ic-promo-banner-tag">{{ etiquetaTemaBanner(promoVisualActiva.promo?.tema) }}</span>
            <strong>
              {{ promoVisualActiva.promo?.titulo || `Beneficio vigente: -${promoVisualActiva.descuento_pct}% adicional` }}
            </strong>
          </div>
          <span class="ic-promo-banner-msg">
            {{
              promoVisualActiva.promo?.mensaje ||
                `Usa el cupón ${promoVisualActiva.codigo} para obtener -${promoVisualActiva.descuento_pct}% adicional al adquirir con QR.`
            }}
          </span>
        </div>
        <div class="ic-promo-banner-act">
          <div
            v-if="cuponesDestacados.length > 1"
            class="ic-promo-pager"
            aria-label="Cambiar promoción"
          >
            <button
              type="button"
              class="ic-promo-pager-btn"
              aria-label="Promoción anterior"
              @click="avanzarPromoBanner(-1, true)"
            >
              ‹
            </button>
            <span class="ic-promo-pager-lbl">{{ (promoBannerIdx % cuponesDestacados.length) + 1 }}/{{ cuponesDestacados.length }}</span>
            <button
              type="button"
              class="ic-promo-pager-btn"
              aria-label="Siguiente promoción"
              @click="avanzarPromoBanner(1, true)"
            >
              ›
            </button>
          </div>
          <span class="ic-cupon-pill-code">{{ promoVisualActiva.codigo }}</span>
          <a
            href="#planes"
            class="btn btn-gold ic-promo-cta"
            @click="validarYAplicarCupon(promoVisualActiva.codigo)"
          >
            {{ cuponActivo?.codigo === promoVisualActiva.codigo ? 'Aplicado ✓' : `Aplicar ${promoVisualActiva.codigo} →` }}
          </a>
        </div>
      </div>

      <div class="ic-hero-grid">
        <div>
          <div class="ic-hero-brand">
            <IurisCoreLogo
              class="ic-hero-logo"
              label="IurisCore Legal Hub"
            />
            <span class="ic-pill-ver">
              <i
                aria-hidden="true"
                class="fa-solid fa-sparkles"
              />
              {{
                infoVer?.version
                  ? `v${infoVer.version} · PC, Android y App Web (Mac / iOS)`
                  : 'Windows 10/11 · Win7 Offline · Android · App Web'
              }}
            </span>
          </div>

          <h1 class="ic-hero-title">
            Todo el contexto de tu estudio jurídico, en PC, móvil y navegador.
          </h1>
          <p class="ic-hero-sub">
            <strong>IurisCore · Legal Hub</strong> reúne expedientes en 5 etapas,
            <strong>Redactor Forense 1:1 con Motor de Campos e IA</strong>,
            <strong>calculadoras de plazos y asistencia familiar</strong>, códigos en
            <strong>organigramas</strong>, flujogramas y jurisprudencia (<strong>TSJ &amp; TCP</strong>),
            sincronizados <strong>PC ↔ Móvil ↔ App Web</strong> en tu propio Google Drive.
          </p>

          <div class="ic-cta-row">
            <a
              class="btn btn-gold"
              :href="SITE.iuriscore.webApp"
              target="_blank"
              rel="noopener"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-globe"
              />
              Abrir App Web gratis ↗
            </a>
            <a
              class="btn btn-teal"
              href="#descargas"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-download"
              />
              Descargar PC / Android
            </a>
            <a
              class="btn btn-ghost"
              :href="SITE.iuriscore.home"
              target="_blank"
              rel="noopener"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-up-right-from-square"
              />
              Portal oficial
            </a>
          </div>

          <div class="ic-hero-garantias">
            <span>
              <i
                aria-hidden="true"
                class="fa-solid fa-circle-check"
              /> Sin instalar en Mac, iPhone e iPad
            </span>
            <span>
              <i
                aria-hidden="true"
                class="fa-solid fa-circle-check"
              /> Respaldo privado en tu Google Drive
            </span>
            <span>
              <i
                aria-hidden="true"
                class="fa-solid fa-circle-check"
              /> Pago local por QR Simple en Bs
            </span>
          </div>
        </div>

        <div
          v-if="heroVideo || portadaPc || portadaMovil"
          class="ic-showcase-stage"
        >
          <span class="ic-device-web-tag">
            <i
              aria-hidden="true"
              class="fa-solid fa-globe"
            />
            App Web · Mac / iPhone / PC
          </span>
          <div
            v-if="heroVideo"
            class="ic-device-pc"
          >
            <div class="ic-device-pc-bar">
              <span class="ic-dot" /><span class="ic-dot" /><span class="ic-dot" />
              <span class="ic-device-title">IurisCore · Demostración en vivo</span>
            </div>
            <video
              class="ic-device-pc-img"
              autoplay
              muted
              loop
              playsinline
              preload="metadata"
              :poster="portadaPc?.url || ''"
              :src="heroVideo.url"
            />
          </div>

          <button
            v-else-if="portadaPc"
            type="button"
            class="ic-device-pc"
            :aria-label="`Ampliar ${portadaPc.titulo}`"
            @click="lightboxItem = portadaPc"
          >
            <div class="ic-device-pc-bar">
              <span class="ic-dot" /><span class="ic-dot" /><span class="ic-dot" />
              <span class="ic-device-title">IurisCore · Windows, Web y Mac</span>
            </div>
            <img
              :src="portadaPc.url"
              :alt="portadaPc.titulo"
              class="ic-device-pc-img"
            >
          </button>

          <div
            v-else
            class="ic-eco-card ic-device-pc-fallback"
          >
            <div class="ic-eco-head">
              <strong>Ecosistema Jurídico Integrado</strong>
              <span class="ic-eco-estado">PC · Móvil · Web Sync v2</span>
            </div>
            <div class="ic-eco-nodos">
              <div class="ic-eco-item">
                <i
                  aria-hidden="true"
                  class="fa-solid fa-globe"
                />
                <div>
                  <strong>App Web / PWA Local-First</strong>
                  <span>Mac, iPhone, iPad y PC sin instalar programas.</span>
                </div>
              </div>
              <div class="ic-eco-item">
                <i
                  aria-hidden="true"
                  class="fa-solid fa-file-contract"
                />
                <div>
                  <strong>Redactor 1:1 + Motor de Campos</strong>
                  <span>Memoriales y minutas en Carta, Oficio o A4.</span>
                </div>
              </div>
            </div>
          </div>

          <button
            v-if="portadaMovil"
            type="button"
            class="ic-device-phone"
            :aria-label="`Ampliar ${portadaMovil.titulo}`"
            @click="lightboxItem = portadaMovil"
          >
            <div class="ic-device-phone-notch" />
            <img
              :src="portadaMovil.url"
              :alt="portadaMovil.titulo"
              class="ic-device-phone-img"
            >
            <span class="ic-device-phone-tag">
              <i
                aria-hidden="true"
                class="fa-brands fa-android"
              /> Android
            </span>
          </button>
        </div>

        <div
          v-else
          class="ic-eco-card"
        >
          <div class="ic-eco-head">
            <strong>Ecosistema Jurídico Multiplataforma</strong>
            <span class="ic-eco-estado">PC · Móvil · Web Sync v2</span>
          </div>
          <div class="ic-eco-nodos">
            <div class="ic-eco-item">
              <i
                aria-hidden="true"
                class="fa-solid fa-globe"
              />
              <div>
                <strong>Nueva App Web / PWA (PC, Mac, iPhone e iPad)</strong>
                <span>
                  Corre directo en Safari, Chrome o Edge con SQLite WASM + OPFS privado en tu
                  equipo y sincronización automática con Google Drive.
                </span>
              </div>
            </div>
            <div class="ic-eco-item">
              <i
                aria-hidden="true"
                class="fa-solid fa-wand-magic-sparkles"
              />
              <div>
                <strong>Redactor Forense 1:1 + Motor de Campos + IA</strong>
                <span>
                  Memoriales en Carta, Oficio o A4 con variables tipadas por género, modelos
                  <code>.lhmodel</code> o Word directo e IA multiproveedor integrada.
                </span>
              </div>
            </div>
            <div class="ic-eco-item">
              <i
                aria-hidden="true"
                class="fa-solid fa-calculator"
              />
              <div>
                <strong>Herramientas Legales y Jurisprudencia TSJ/TCP</strong>
                <span>
                  Calendario Legal, Calculadora de Plazos Procesales y de Asistencia Familiar,
                  organigramas, flujogramas y búsqueda FTS5 offline.
                </span>
              </div>
            </div>
            <div class="ic-eco-item">
              <i
                aria-hidden="true"
                class="fa-solid fa-shield-halved"
              />
              <div>
                <strong>Tu Propia Nube Cifrada en Google Drive</strong>
                <span>
                  Sincronización incremental delta v2 cifrada con ChaCha20-Poly1305 en tu carpeta
                  privada <code>drive.appdata</code>, sin servidores terceros.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="ic-trust-strip">
    <div class="c">
      <div class="ic-trust-grid">
        <div class="ic-trust-item">
          <i
            aria-hidden="true"
            class="fa-solid fa-shield-halved"
          />
          <div>
            <strong>Tu Propia Nube Cifrada</strong>
            <span>Sincroniza deltas en Google Drive (drive.appdata) con ChaCha20-Poly1305.</span>
          </div>
        </div>
        <div class="ic-trust-item">
          <i
            aria-hidden="true"
            class="fa-solid fa-wand-magic-sparkles"
          />
          <div>
            <strong>IA Jurídica en el Redactor</strong>
            <span>Conecta tu propia API key (incluso gratuita) sin salir del documento.</span>
          </div>
        </div>
        <div class="ic-trust-item">
          <i
            aria-hidden="true"
            class="fa-solid fa-laptop-code"
          />
          <div>
            <strong>Windows, Android y App Web</strong>
            <span>Nativo para PC/Android y PWA para macOS, iPhone, iPad y navegadores.</span>
          </div>
        </div>
        <div class="ic-trust-item">
          <i
            aria-hidden="true"
            class="fa-solid fa-qrcode"
          />
          <div>
            <strong>Activación Online, Google y IC3</strong>
            <span>Activa en todos tus entornos con tu cuenta Google o clave offline IC3.</span>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="sec">
    <div class="c">
      <div class="sh center">
        <span class="sl">CAPACIDADES PRINCIPALES</span>
        <h2 class="st">
          Diseñado para el trabajo forense real en Bolivia
        </h2>
        <p class="sd">
          Todo lo que un abogado o estudio jurídico necesita para redactar con campos o Word directo,
          controlar plazos y litigar sin entregar sus expedientes a terceros.
        </p>
      </div>

      <div class="g g-3">
        <article class="card reveal">
          <div class="card-i">
            <i
              aria-hidden="true"
              class="fa-solid fa-wand-magic-sparkles"
            />
          </div>
          <h3>Redactor 1:1 + Motor de Campos + IA</h3>
          <p>
            Impresión exacta Carta, Oficio y A4. Parametriza partes, género y representación o
            edita <code>.docx</code> directos con asistencia de IA jurídica anti-alucinación integrada.
          </p>
        </article>
        <article class="card reveal">
          <div class="card-i">
            <i
              aria-hidden="true"
              class="fa-solid fa-calendar-check"
            />
          </div>
          <h3>4 Calculadoras, Aranceles y Agenda</h3>
          <p>
            Asistencia Familiar (Ley 603), Plazos Hábiles (D.S. 2750), Liquidación Laboral y
            Días-Multa con <code>decimal.js</code>, aranceles y Google Calendar / Contactos.
          </p>
        </article>
        <article class="card reveal">
          <div class="card-i">
            <i
              aria-hidden="true"
              class="fa-solid fa-briefcase"
            />
          </div>
          <h3>Expedientes en 5 Etapas (.lhcaso)</h3>
          <p>
            Flujo ordenado (<code>1·Partes</code>, <code>2·Modelo</code>, <code>3·Datos</code>,
            <code>4·Documentos</code>, <code>5·Jurisprudencia</code>) y paquetes colaborativos
            <code>.lhcaso</code> / <code>.lhbib</code>.
          </p>
        </article>
        <article class="card reveal">
          <div class="card-i">
            <i
              aria-hidden="true"
              class="fa-solid fa-file-pdf"
            />
          </div>
          <h3>PDF Studio 100 % Local y OCR Offline</h3>
          <p>
            Compresor inteligente desde 25 KB (-80 % en imágenes), PDF digital → Word conservando
            imágenes, OCR por zonas offline y limpieza/división ZIP de expedientes.
          </p>
        </article>
        <article class="card reveal">
          <div class="card-i">
            <i
              aria-hidden="true"
              class="fa-solid fa-gavel"
            />
          </div>
          <h3>Jurisprudencia TSJ/TCP y FTS5</h3>
          <p>
            Consulta resoluciones desde escritorio, móvil o App Web, archívalas offline y busca al
            instante por página en tus diccionarios jurídicos FTS5.
          </p>
        </article>
        <article class="card reveal">
          <div class="card-i">
            <i
              aria-hidden="true"
              class="fa-solid fa-shield-halved"
            />
          </div>
          <h3>Nube Propia Google Drive (ChaCha20)</h3>
          <p>
            Sincronización incremental delta v2 cifrada entre Windows, Android y Navegador Web en
            tu carpeta oculta <code>drive.appdata</code>, sin servidores ajenos.
          </p>
        </article>
      </div>
    </div>
  </section>

  <section
    v-if="capturasGaleria.length > 0"
    class="sec ic-galeria-sec"
  >
    <div class="c">
      <div class="sh center">
        <span class="sl">VISTAS REALES DEL SISTEMA</span>
        <h2 class="st">
          Galería de Interfaces (PC, Android y Web)
        </h2>
        <p class="sd">
          Explora las pantallas del entorno de escritorio, la App Web y la experiencia táctil en
          dispositivos móviles.
        </p>
      </div>

      <div
        class="ic-galeria-filtros"
        role="group"
        aria-label="Filtrar capturas por plataforma"
      >
        <button
          type="button"
          :class="['ic-mod-btn', { activo: filtroGaleria === 'todas' }]"
          @click="filtroGaleria = 'todas'"
        >
          Todas ({{ capturasGaleria.length }})
        </button>
        <button
          type="button"
          :class="['ic-mod-btn', { activo: filtroGaleria === 'pc' }]"
          @click="filtroGaleria = 'pc'"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-desktop"
          /> Escritorio PC
        </button>
        <button
          type="button"
          :class="['ic-mod-btn', { activo: filtroGaleria === 'movil' }]"
          @click="filtroGaleria = 'movil'"
        >
          <i
            aria-hidden="true"
            class="fa-brands fa-android"
          /> Móvil Android
        </button>
      </div>

      <div class="ic-galeria-grid">
        <article
          v-for="item in itemsGaleriaFiltrados"
          :key="item.id || item.key"
          class="ic-galeria-card"
        >
          <button
            type="button"
            :class="['ic-galeria-media-btn', { movil: esTipoMovil(item.tipo) }]"
            :aria-label="`Ampliar ${item.titulo}`"
            @click="lightboxItem = item"
          >
            <img
              :src="item.url"
              :alt="item.titulo"
              loading="lazy"
            >
            <span class="ic-galeria-zoom">
              <i
                aria-hidden="true"
                class="fa-solid fa-magnifying-glass-plus"
              /> Ampliar
            </span>
          </button>
          <div class="ic-galeria-body">
            <span class="ic-badge-producto">{{ etiquetaTipoMedia(item.tipo) }}</span>
            <h3>{{ item.titulo }}</h3>
            <p v-if="item.descripcion">
              {{ item.descripcion }}
            </p>
          </div>
        </article>
      </div>
    </div>
  </section>

  <section
    id="descargas"
    class="sec-stripe"
  >
    <div class="c">
      <div class="sh center">
        <span class="sl">MULTIPLATAFORMA REAL</span>
        <h2 class="st">
          Usa la App Web o descarga la edición para tu equipo
        </h2>
        <p class="sd">
          Accede directo desde navegador en Mac, iPhone, iPad o PC, o instala la app nativa en Windows y Android.
        </p>
      </div>

      <div class="ic-plat-grid">
        <article class="ic-plat-card destacado">
          <div class="ic-plat-ico">
            <i
              aria-hidden="true"
              class="fa-solid fa-globe"
            />
          </div>
          <h3>App Web / PWA (Mac, iOS y PC)</h3>
          <p>
            Corre en Safari, Chrome o Edge sin instalar ejecutables, con SQLite WASM + OPFS privado
            en tu navegador.
          </p>
          <ul class="ic-plat-specs">
            <li>
              <i
                aria-hidden="true"
                class="fa-solid fa-check"
              /> Safari iPhone/Mac: Compartir → Agregar a inicio
            </li>
            <li>
              <i
                aria-hidden="true"
                class="fa-solid fa-check"
              /> Sync cifrada ChaCha20 con tu Google Drive
            </li>
          </ul>
          <div class="ic-plat-actions">
            <a
              class="btn btn-gold ic-dl-btn"
              :href="SITE.iuriscore.webApp"
              target="_blank"
              rel="noopener"
            >
              <span>Abrir App Web ahora ↗</span>
              <span class="ic-dl-meta">PWA</span>
            </a>
          </div>
        </article>

        <article class="ic-plat-card">
          <div class="ic-plat-ico">
            <i
              aria-hidden="true"
              class="fa-brands fa-windows"
            />
          </div>
          <h3>Windows 10 / 11</h3>
          <p>
            Edición nativa de alto rendimiento con motor Tauri v2, Auto-Updater y accesos directos
            propios para IurisCore e IurisCore Redactor.
          </p>
          <ul class="ic-plat-specs">
            <li>
              <i
                aria-hidden="true"
                class="fa-solid fa-check"
              /> Impresión física 1:1 en Carta, Oficio y A4
            </li>
            <li>
              <i
                aria-hidden="true"
                class="fa-solid fa-check"
              /> Actualizaciones firmadas con 1 clic
            </li>
          </ul>
          <div class="ic-plat-actions">
            <a
              class="btn btn-gold ic-dl-btn"
              :href="infoVer?.descargas?.win10_64?.url || infoVer?.url_descarga || SITE.iuriscore.descargar"
              target="_blank"
              rel="noopener"
            >
              <span>Windows 64-bit (.exe)</span>
              <span class="ic-dl-meta">{{ textoTamanoMb(infoVer?.descargas?.win10_64?.tamanoMb ?? infoVer?.tamano_mb) }}</span>
            </a>
            <a
              v-if="infoVer?.descargas?.win10_32?.url"
              class="btn btn-ghost ic-dl-btn"
              :href="infoVer.descargas.win10_32.url"
              target="_blank"
              rel="noopener"
            >
              <span>Windows 32-bit (.exe)</span>
              <span class="ic-dl-meta">{{ textoTamanoMb(infoVer.descargas.win10_32.tamanoMb) }}</span>
            </a>
          </div>
        </article>

        <article class="ic-plat-card">
          <div class="ic-plat-ico">
            <i
              aria-hidden="true"
              class="fa-solid fa-desktop"
            />
          </div>
          <h3>Windows 7 Offline</h3>
          <p>
            Edición especial para equipos con Windows 7 SP1 (32 y 64 bits) sin necesidad de WebView2
            ni conexión a internet.
          </p>
          <ul class="ic-plat-specs">
            <li>
              <i
                aria-hidden="true"
                class="fa-solid fa-check"
              /> Incluye IurisCore Redactor y Sync Drive
            </li>
            <li>
              <i
                aria-hidden="true"
                class="fa-solid fa-check"
              /> Comparte la misma base de datos SQLite
            </li>
          </ul>
          <div class="ic-plat-actions">
            <a
              v-if="infoVer?.descargas?.win7_64?.url"
              class="btn btn-teal ic-dl-btn"
              :href="infoVer.descargas.win7_64.url"
              target="_blank"
              rel="noopener"
            >
              <span>Win 7 64-bit (.exe)</span>
              <span class="ic-dl-meta">{{ textoTamanoMb(infoVer.descargas.win7_64.tamanoMb) }}</span>
            </a>
            <a
              v-if="infoVer?.descargas?.win7_32?.url"
              class="btn btn-ghost ic-dl-btn"
              :href="infoVer.descargas.win7_32.url"
              target="_blank"
              rel="noopener"
            >
              <span>Win 7 32-bit (.exe)</span>
              <span class="ic-dl-meta">{{ textoTamanoMb(infoVer.descargas.win7_32.tamanoMb) }}</span>
            </a>
            <a
              v-if="!infoVer?.descargas?.win7_64?.url && !infoVer?.descargas?.win7_32?.url"
              class="btn btn-ghost ic-dl-btn"
              :href="SITE.iuriscore.descargar"
              target="_blank"
              rel="noopener"
            >
              <span>Ver en Centro de Descargas</span>
              <span class="ic-dl-meta">Portal ↗</span>
            </a>
          </div>
        </article>

        <article class="ic-plat-card">
          <div class="ic-plat-ico">
            <i
              aria-hidden="true"
              class="fa-brands fa-android"
            />
          </div>
          <h3>Android (Móvil / Tablet)</h3>
          <p>
            Lleva tus expedientes, códigos, organigramas, flujogramas y jurisprudencia a audiencias y
            juzgados con visor integrado y pantalla completa.
          </p>
          <ul class="ic-plat-specs">
            <li>
              <i
                aria-hidden="true"
                class="fa-solid fa-check"
              /> Gestos táctiles y visor PDF / DOCX integrado
            </li>
            <li>
              <i
                aria-hidden="true"
                class="fa-solid fa-check"
              /> Sync incremental rápida con tu Google Drive
            </li>
          </ul>
          <div class="ic-plat-actions">
            <a
              class="btn btn-teal ic-dl-btn"
              :href="infoVer?.descargas?.android_apk?.url || SITE.iuriscore.descargar"
              target="_blank"
              rel="noopener"
            >
              <span>{{ infoVer?.descargas?.android_apk?.url ? 'Descargar Android (.apk)' : 'Centro de Descargas Android' }}</span>
              <span class="ic-dl-meta">{{ infoVer?.descargas?.android_apk?.url ? textoTamanoMb(infoVer.descargas.android_apk.tamanoMb) : 'Portal ↗' }}</span>
            </a>
          </div>
        </article>
      </div>
    </div>
  </section>

  <section
    id="planes"
    class="sec"
  >
    <div class="c">
      <div class="sh center">
        <span class="sl">PLANES Y LICENCIAS · BOLIVIA</span>
        <h2 class="st">
          Invierte menos que un memorial al mes
        </h2>
        <p class="sd">
          Todos los planes incluyen soporte en Bolivia, pago por QR Simple o transferencia BCP, derecho a renovación
          preferencial (-15 %) y uso simultáneo PC + Android + App Web.
        </p>
      </div>

      <div
        v-if="bannerPromoVisible && promoVisualActiva"
        class="ic-promo-banner"
        :data-tema="promoVisualActiva.promo?.tema || 'oro'"
      >
        <div class="ic-promo-banner-info">
          <div class="ic-promo-banner-top">
            <span class="ic-promo-banner-tag">{{ etiquetaTemaBanner(promoVisualActiva.promo?.tema) }}</span>
            <strong>
              {{ promoVisualActiva.promo?.titulo || `Beneficio vigente: -${promoVisualActiva.descuento_pct}% adicional` }}
            </strong>
          </div>
          <span class="ic-promo-banner-msg">
            {{
              promoVisualActiva.promo?.mensaje ||
                `Usa el cupón ${promoVisualActiva.codigo} para obtener -${promoVisualActiva.descuento_pct}% adicional al adquirir con QR.`
            }}
          </span>
        </div>
        <div class="ic-promo-banner-act">
          <div
            v-if="cuponesDestacados.length > 1"
            class="ic-promo-pager"
            aria-label="Cambiar promoción"
          >
            <button
              type="button"
              class="ic-promo-pager-btn"
              aria-label="Promoción anterior"
              @click="avanzarPromoBanner(-1, true)"
            >
              ‹
            </button>
            <span class="ic-promo-pager-lbl">{{ (promoBannerIdx % cuponesDestacados.length) + 1 }}/{{ cuponesDestacados.length }}</span>
            <button
              type="button"
              class="ic-promo-pager-btn"
              aria-label="Siguiente promoción"
              @click="avanzarPromoBanner(1, true)"
            >
              ›
            </button>
          </div>
          <span class="ic-cupon-pill-code">{{ promoVisualActiva.codigo }}</span>
          <button
            type="button"
            class="btn btn-gold ic-promo-cta"
            @click="validarYAplicarCupon(promoVisualActiva.codigo)"
          >
            {{ cuponActivo?.codigo === promoVisualActiva.codigo ? 'Aplicado ✓' : `Aplicar ${promoVisualActiva.codigo} →` }}
          </button>
        </div>
      </div>

      <div
        class="ic-included-strip"
        aria-label="Incluido en todos los planes"
      >
        <div class="ic-included-item">
          <i
            aria-hidden="true"
            class="fa-solid fa-circle-check"
          />
          <span>Redactor 1:1 + Motor de Campos e IA</span>
        </div>
        <div class="ic-included-item">
          <i
            aria-hidden="true"
            class="fa-solid fa-circle-check"
          />
          <span>Nube propia Google Drive (ChaCha20)</span>
        </div>
        <div class="ic-included-item">
          <i
            aria-hidden="true"
            class="fa-solid fa-circle-check"
          />
          <span>PDF Studio 100 % local, OCR offline, TSJ/TCP y FTS5</span>
        </div>
        <div class="ic-included-item">
          <i
            aria-hidden="true"
            class="fa-solid fa-circle-check"
          />
          <span>Windows 7–11, Android y App Web (Mac/iOS)</span>
        </div>
      </div>

      <div :class="['ic-cupon-bar', { aplicado: Boolean(cuponActivo) }]">
        <div class="ic-cupon-bar-izq">
          <strong>
            <i
              aria-hidden="true"
              class="fa-solid fa-ticket"
            />
            ¿Tienes un cupón de descuento?
          </strong>
          <small>
            Escribe tu código para recalcular todos los planes al instante y llevarlo aplicado al adquirir.
          </small>
          <div
            v-if="cuponesDestacados.length"
            class="ic-cupon-chips"
          >
            <button
              v-for="cd in cuponesDestacados"
              :key="cd.codigo"
              type="button"
              class="ic-cupon-chip"
              @click="validarYAplicarCupon(cd.codigo)"
            >
              {{ cd.codigo }} · {{ etiquetaDescCupon(cd) }}
            </button>
          </div>
        </div>
        <div class="ic-cupon-bar-form">
          <input
            :value="cuponInput"
            type="text"
            placeholder="Ej. NAVIDAD / BLACKFRIDAY"
            @input="onCuponInput(($event.target as HTMLInputElement).value)"
            @keydown.enter.prevent="validarYAplicarCupon(cuponInput)"
          >
          <button
            type="button"
            class="btn btn-teal"
            :disabled="validandoCupon"
            @click="validarYAplicarCupon(cuponInput)"
          >
            {{ validandoCupon ? 'Validando…' : 'Aplicar' }}
          </button>
          <button
            v-if="cuponActivo || cuponInput"
            type="button"
            class="btn btn-ghost"
            @click="validarYAplicarCupon('')"
          >
            Quitar
          </button>
        </div>
        <div
          v-if="cuponActivo || cuponError"
          class="ic-cupon-estado"
        >
          <template v-if="cuponActivo">
            <span class="ic-cupon-ok">
              ✓ Cupón <code>{{ cuponActivo.codigo }}</code> aplicado: {{ etiquetaDescCupon(cuponActivo) }}
            </span>
            <span class="ic-plan-ahorro">
              {{
                cuponActivo.ilimitado
                  ? 'Cupón activo'
                  : (cuponActivo.restantes !== null && cuponActivo.usos_maximos && cuponActivo.restantes < cuponActivo.usos_maximos && cuponActivo.restantes <= 10
                    ? `Últimos ${cuponActivo.restantes} cupos`
                    : 'Cupón aplicado')
              }}
            </span>
          </template>
          <span
            v-else
            class="ic-cupon-err"
          >✕ {{ cuponError }}</span>
        </div>
      </div>

      <div
        class="ic-tipo-switch"
        role="group"
        aria-label="Seleccionar categoría de tarifa"
      >
        <button
          type="button"
          :class="['ic-tipo-btn', { activo: tipoTarifa === 'profesional' }]"
          @click="tipoTarifa = 'profesional'"
        >
          Abogados y Estudios
        </button>
        <button
          type="button"
          :class="['ic-tipo-btn', { activo: tipoTarifa === 'estudiante' }]"
          @click="tipoTarifa = 'estudiante'"
        >
          Estudiantes de Derecho (-{{ descuentoEstudiantePct }} %)
        </button>
      </div>

      <div
        v-if="tipoTarifa === 'profesional'"
        class="ic-mod-selector"
        role="group"
        aria-label="Seleccionar modalidad de equipos"
      >
        <button
          v-for="m in modalidadesVisibles"
          :key="m.id"
          type="button"
          :class="['ic-mod-btn', { activo: modSelId === m.id }]"
          @click="modSelId = m.id"
        >
          {{ formatearEtiquetaModalidad(m) }}
        </button>
      </div>
      <div
        v-else
        class="ic-est-banner"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-graduation-cap"
        />
        <span>
          <strong>Tarifa Universitaria (-{{ descuentoEstudiantePct }} %):</strong> 1 PC Windows + Android + App Web con acceso íntegro.
          Verificación automática al instante con <strong>C.I. + Matrícula con QR + Selfie</strong> (las fotos se borran al instante tras verificar).
        </span>
      </div>

      <div
        v-if="guirnaldasActivas.length"
        class="ic-guirnalda-wrap"
        aria-hidden="true"
      >
        <img
          v-for="g in guirnaldasActivas"
          :key="g.id"
          :src="g.url"
          alt=""
        >
      </div>

      <div :class="['ic-pricing-grid', { estudiante: tipoTarifa === 'estudiante', 'cols-5': tipoTarifa !== 'estudiante' && planesVisibles.length >= 5 }]">
        <article
          v-for="(p, idx) in planesVisibles"
          :key="p.id"
          :class="[
            'ic-plan-card',
            {
              destacado: p.id === 'pro_anual' || p.id === 'est_semestral',
              'oferta-sel': esCardOfertaSeleccionada(p.id, p.id === 'pro_anual' || p.id === 'est_semestral'),
            },
          ]"
        >
          <div
            v-if="resolverAdornosCard(idx, p.id === 'pro_anual' || p.id === 'est_semestral', p.id).length"
            class="ic-orn-layer"
            aria-hidden="true"
          >
            <span
              v-for="orn in resolverAdornosCard(idx, p.id === 'pro_anual' || p.id === 'est_semestral', p.id)"
              :key="orn.id"
              :class="['ic-orn', `ic-orn-${orn.ubicacion}`]"
              :style="orn.escala && orn.escala !== 1 ? { '--ic-orn-scale': String(orn.escala) } : undefined"
            >
              <img
                :src="orn.url"
                alt=""
              >
            </span>
          </div>
          <span
            v-if="p.id === 'pro_anual'"
            class="ic-plan-badge"
          >Más popular{{ precioPlan(p).ahorroMensualPct > 0 ? ` · -${precioPlan(p).ahorroMensualPct} %` : '' }}</span>
          <span
            v-else-if="p.id === 'est_semestral'"
            class="ic-plan-badge"
          >Recomendado{{ precioPlan(p).ahorroMensualPct > 0 ? ` · -${precioPlan(p).ahorroMensualPct} %` : '' }}</span>
          <span
            v-else-if="precioPlan(p).esPerp"
            class="ic-plan-badge oro"
          >Pago único · -{{ ahorroPerpetuaVs3AniosPct }} % vs 3 años</span>
          <span
            v-else-if="precioPlan(p).ahorroMensualPct > 0"
            class="ic-plan-badge ahorro"
          >Ahorra {{ precioPlan(p).ahorroMensualPct }} % vs mensual</span>
          <span
            v-else
            class="ic-plan-badge base"
          >Mensual flexible</span>

          <h3 class="ic-plan-nombre">
            {{ p.id === 'perpetua' ? 'Licencia Permanente v2.x' : p.nombre }}
          </h3>
          <div class="ic-plan-pricebox">
            <span class="ic-plan-pricecap">{{ precioPlan(p).esPerp ? 'Inversión única v2.x' : 'Equivalente mensual' }}</span>
            <div :class="['ic-plan-precio', { dinero: tieneMontoDinero(p.id) }]">
              <span
                v-if="precioPlan(p).descCupon > 0 || precioPlan(p).desc > 0"
                class="ic-precio-tachado"
              >Bs {{ precioPlan(p).equivSin }}</span>
              <strong>Bs {{ precioPlan(p).equiv }}</strong>
              <span>{{ precioPlan(p).esPerp ? 'pago único' : '/ mes' }}</span>
            </div>
            <p :class="['ic-plan-facturado', { dinero: tieneMontoDinero(p.id) }]">
              <template v-if="precioPlan(p).esPerp">
                Total hoy: <strong>Bs {{ precioPlan(p).total }}</strong> · Vitalicia ({{ precioPlan(p).eq }}
                {{ precioPlan(p).eq === 1 ? 'puesto' : 'puestos' }})
              </template>
              <template v-else>
                Total hoy:
                <span
                  v-if="precioPlan(p).descCupon > 0 || precioPlan(p).desc > 0"
                  class="ic-precio-tachado"
                >Bs {{ precioPlan(p).refSinDesc }}</span>
                <strong>Bs {{ precioPlan(p).total }}</strong> · {{ p.duracion_dias ?? 30 }} días ·
                {{ precioPlan(p).eq }}
                {{ precioPlan(p).eq === 1 ? 'puesto' : 'puestos' }}
              </template>
            </p>
            <span
              v-if="precioPlan(p).ahorroNum > 0"
              class="ic-plan-ahorro"
            >
              Ahorras Bs {{ precioPlan(p).ahorro }}
              <template v-if="precioPlan(p).desc > 0 || precioPlan(p).descCupon > 0">
                ({{ [precioPlan(p).desc > 0 ? `Volumen -${precioPlan(p).desc}%` : '', precioPlan(p).descCupon > 0 ? `Cupón -${precioPlan(p).descCupon}%` : ''].filter(Boolean).join(' + ') }})
              </template>
            </span>
            <span
              v-else-if="precioPlan(p).ahorroVsMensualNum > 0"
              class="ic-plan-ahorro"
            >
              Ahorras Bs {{ precioPlan(p).ahorroVsMensual }} vs mensual (-{{ precioPlan(p).ahorroMensualPct }}%)
            </span>
          </div>
          <ul class="ic-plan-lista">
            <li
              v-for="bullet in bulletsDePlan(p)"
              :key="bullet"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-circle-check"
              />
              <span>{{ bullet }}</span>
            </li>
          </ul>
          <a
            :class="[
              'btn',
              p.id === 'pro_anual' || p.id === 'est_semestral' ? 'btn-gold' : 'btn-teal',
            ]"
            :href="linkComprar(p.id)"
            target="_blank"
            rel="noopener"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-qrcode"
            />
            Adquirir con QR
          </a>
        </article>
      </div>

      <div class="ic-ent-band">
        <div class="ic-ent-card">
          <div>
            <span class="ic-badge-producto">Licencia Perpetua &amp; Bufetes (10+ PCs)</span>
            <h3>Cotización Corporativa a Consulta</h3>
            <p>
              Pago único de por vida de la versión adquirida con 12 meses de actualizaciones mayores,
              soporte prioritario e inducción personalizada.
            </p>
          </div>
          <a
            class="btn btn-ghost"
            :href="whatsappPerpetua"
            target="_blank"
            rel="noopener"
          >
            <i
              aria-hidden="true"
              class="fa-brands fa-whatsapp"
            />
            Consultar Perpetua o Bufete
          </a>
        </div>
        <div class="ic-ent-card">
          <div>
            <span class="ic-badge-producto">Derecho a Renovación</span>
            <h3>Congela tu tarifa + 15 % de descuento</h3>
            <p>
              Al renovar tu plan antes del vencimiento mantienes tu tarifa inicial y recibes un 15 %
              de descuento de fidelidad sin interrumpir tus expedientes.
            </p>
          </div>
          <a
            class="btn btn-gold"
            :href="linkComprar('pro_anual')"
            target="_blank"
            rel="noopener"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-shield-halved"
            />
            Asegurar Pro Anual
          </a>
        </div>
      </div>
    </div>
  </section>

  <section class="sec-stripe">
    <div class="c">
      <div class="sh center">
        <span class="sl">PREGUNTAS FRECUENTES</span>
        <h2 class="st">
          Dudas comunes antes de empezar
        </h2>
      </div>

      <div class="ic-faq-lista">
        <div
          v-for="(item, idx) in faqs"
          :key="item.q"
          class="ic-faq-item"
        >
          <button
            type="button"
            :aria-expanded="faqAbierta === idx"
            @click="faqAbierta = faqAbierta === idx ? null : idx"
          >
            <span>{{ item.q }}</span>
            <i
              aria-hidden="true"
              :class="faqAbierta === idx ? 'fa-solid fa-chevron-up' : 'fa-solid fa-chevron-down'"
            />
          </button>
          <p v-if="faqAbierta === idx">
            {{ item.a }}
          </p>
        </div>
      </div>

      <div
        class="ic-cta-legal"
        style="text-align: center; margin-top: 28px"
      >
        <a
          :href="SITE.iuriscore.webApp"
          target="_blank"
          rel="noopener"
        >Abrir App Web IurisCore ↗</a>
        ·
        <a
          :href="SITE.iuriscore.home"
          target="_blank"
          rel="noopener"
        >Portal oficial IurisCore</a>
        ·
        <a
          :href="SITE.iuriscore.guias"
          target="_blank"
          rel="noopener"
        >Guías IA y Tutoriales</a>
        ·
        <a
          :href="SITE.iuriscore.privacidad"
          target="_blank"
          rel="noopener"
        >Política de Privacidad</a>
        ·
        <a
          :href="SITE.iuriscore.terminos"
          target="_blank"
          rel="noopener"
        >Términos del Servicio</a>
      </div>
    </div>
  </section>

  <div
    v-if="lightboxItem"
    class="ic-lightbox"
    role="dialog"
    aria-modal="true"
    :aria-label="lightboxItem.titulo"
    @click.self="lightboxItem = null"
  >
    <div class="ic-lightbox-panel">
      <div class="ic-lightbox-head">
        <div>
          <span class="ic-badge-producto">{{ etiquetaTipoMedia(lightboxItem.tipo) }}</span>
          <strong>{{ lightboxItem.titulo }}</strong>
        </div>
        <button
          type="button"
          class="ic-lightbox-close"
          aria-label="Cerrar vista previa"
          @click="lightboxItem = null"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-xmark"
          />
        </button>
      </div>
      <img
        :src="lightboxItem.url"
        :alt="lightboxItem.titulo"
        class="ic-lightbox-img"
      >
      <p
        v-if="lightboxItem.descripcion"
        class="ic-lightbox-desc"
      >
        {{ lightboxItem.descripcion }}
      </p>
    </div>
  </div>
</template>
