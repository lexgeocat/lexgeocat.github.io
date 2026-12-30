import { computed, ref } from 'vue'
import { SITE } from '../../config/site'

export interface PlanCatalogo {
  id: string
  nombre: string
  duracion_dias: number | null
  gracia_offline_dias: number | null
  precio_base_bs: number
  activo: boolean
}

export interface ModalidadCatalogo {
  id: string
  nombre: string
  max_equipos: number
  descuento_pct: number
}

export interface AdornoPromoItem {
  id: string
  nombre: string
  ubicacion: 'esq_izq' | 'esq_der' | 'borde_sup' | 'guirnalda' | 'flotante'
  aplicarA: string
  url?: string
  escala?: number
}

export interface CuponPromoInfo {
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

export interface ArchivoDescargaInfo {
  nombreArchivo: string
  url: string
  tamanoMb: number | null
}

export interface InfoActualizacion {
  ok: boolean
  version: string | null
  url_descarga?: string
  tamano_mb?: number | null
  notas?: string
  descargas?: Partial<
    Record<'win10_64' | 'win10_32' | 'win7_64' | 'win7_32' | 'android_apk', ArchivoDescargaInfo>
  >
}

export interface MediaGaleriaItem {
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
  { id: 'pro_mensual', nombre: 'Pro Mensual', duracion_dias: 30, gracia_offline_dias: 15, precio_base_bs: 59, activo: true },
  { id: 'pro_trimestral', nombre: 'Pro Trimestral', duracion_dias: 90, gracia_offline_dias: 20, precio_base_bs: 149, activo: true },
  { id: 'pro_semestral', nombre: 'Pro Semestral', duracion_dias: 180, gracia_offline_dias: 30, precio_base_bs: 269, activo: true },
  { id: 'pro_anual', nombre: 'Pro Anual', duracion_dias: 365, gracia_offline_dias: 30, precio_base_bs: 449, activo: true },
  { id: 'perpetua', nombre: 'Licencia Permanente v2.x', duracion_dias: null, gracia_offline_dias: 365, precio_base_bs: 1590, activo: true },
  { id: 'est_mensual', nombre: 'Estudiante Mensual', duracion_dias: 30, gracia_offline_dias: 15, precio_base_bs: 41, activo: true },
  { id: 'est_semestral', nombre: 'Estudiante Semestral', duracion_dias: 180, gracia_offline_dias: 30, precio_base_bs: 188, activo: true },
  { id: 'est_anual', nombre: 'Estudiante Anual', duracion_dias: 365, gracia_offline_dias: 30, precio_base_bs: 314, activo: true },
]

const MODALIDADES_RESPALDO: ModalidadCatalogo[] = [
  { id: 'individual', nombre: 'Individual', max_equipos: 1, descuento_pct: 0 },
  { id: 'estudio_3', nombre: 'Estudio 2–3 puestos', max_equipos: 3, descuento_pct: 10 },
  { id: 'estudio_5', nombre: 'Estudio 4–6 puestos', max_equipos: 5, descuento_pct: 20 },
  { id: 'estudio_10', nombre: 'Bufete 7+ puestos', max_equipos: 7, descuento_pct: 25 },
]

const ORDEN_PRO = ['pro_mensual', 'pro_trimestral', 'pro_semestral', 'pro_anual', 'perpetua']
const ORDEN_EST = ['est_mensual', 'est_semestral', 'est_anual']

export function useIurisCoreCatalog() {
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

  const modalidadesVisibles = computed(() => modalidades.value)

  const modalidadActiva = computed(
    () => modalidadesVisibles.value.find((m) => m.id === modSelId.value) ?? modalidadesVisibles.value[0],
  )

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
      if (pro && est && pro > 0) pcts.push((1 - est / pro) * 100)
    }
    if (!pcts.length) return 30
    return Math.max(0, Math.round(pcts.reduce((acc, x) => acc + x, 0) / pcts.length))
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
      return aplicarA.slice(7).split(',').map((s) => s.trim()).filter(Boolean).includes(planId)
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
        ap.slice(7).split(',').map((x) => x.trim()).filter(Boolean).forEach((x) => set.add(x))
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
    if (m.max_equipos <= 1 || m.id === 'individual') return 'Individual (1 puesto)'
    if (m.id === 'estudio_3') return `Estudio 2–3 puestos (-${m.descuento_pct || 10}%)`
    if (m.id === 'estudio_5') return `Estudio 4–6 puestos (-${m.descuento_pct || 20}%)`
    if (m.id === 'estudio_10') return `Bufete 7+ puestos (-${m.descuento_pct || 25}%)`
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
      return capturasGaleria.value.filter((i) => i.tipo === 'captura_pc' || i.tipo === 'portada_pc')
    }
    if (filtroGaleria.value === 'movil') {
      return capturasGaleria.value.filter((i) => i.tipo === 'captura_movil' || i.tipo === 'portada_movil')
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

  async function loadAll() {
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
      if (resVer?.ok) infoVer.value = resVer
      if (resMed?.ok && Array.isArray(resMed.items)) galeriaMedia.value = resMed.items
    } catch {
      /* usa catálogo de respaldo si está offline */
    }
  }

  function dispose() {
    if (cuponDebounce) clearTimeout(cuponDebounce)
    if (promoRotateTimer) {
      clearInterval(promoRotateTimer)
      promoRotateTimer = null
    }
  }

  return {
    planes,
    modalidades,
    tipoTarifa,
    modSelId,
    infoVer,
    galeriaMedia,
    filtroGaleria,
    lightboxItem,
    faqAbierta,
    cuponesDestacados,
    promoBannerIdx,
    cuponInput,
    cuponActivo,
    cuponError,
    validandoCupon,
    modalidadesVisibles,
    modalidadActiva,
    promoVisualActiva,
    bannerPromoVisible,
    guirnaldasActivas,
    descuentoEstudiantePct,
    ahorroPerpetuaVs3AniosPct,
    planesVisibles,
    heroVideo,
    portadaPc,
    portadaMovil,
    capturasGaleria,
    itemsGaleriaFiltrados,
    whatsappPerpetua,
    faqs,
    avanzarPromoBanner,
    etiquetaTemaBanner,
    cuponAplicaAPlan,
    esCardOfertaSeleccionada,
    resolverDescCuponParaPlan,
    etiquetaDescCupon,
    tieneMontoDinero,
    resolverAdornosCard,
    formatearEtiquetaModalidad,
    esTipoMovil,
    etiquetaTipoMedia,
    precioPlan,
    linkComprar,
    validarYAplicarCupon,
    onCuponInput,
    bulletsDePlan,
    textoTamanoMb,
    loadAll,
    dispose,
  }
}

export type IurisCoreCatalog = ReturnType<typeof useIurisCoreCatalog>
