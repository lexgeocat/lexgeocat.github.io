import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useCmsStore } from '../../stores/cms'
import {
  FONDOS_CANVAS_VALIDOS,
  normalizarConfigFondosCanvas,
  resolverFondoParaRuta,
  type ConfigFondosCanvas,
  type TipoFondoCanvas,
} from '../backgrounds/catalog'

export type VisitorBgChoice = 'site-default' | TipoFondoCanvas

const STORAGE_KEY = 'lexgeocat_canvas_bg_v1'

function loadVisitorChoice(): VisitorBgChoice {
  if (typeof window === 'undefined') return 'site-default'
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw || raw === 'site-default') return 'site-default'
    if ((FONDOS_CANVAS_VALIDOS as ReadonlyArray<string>).includes(raw)) {
      return raw as TipoFondoCanvas
    }
  } catch {
    // localStorage no disponible
  }
  return 'site-default'
}

const visitorChoice = ref<VisitorBgChoice>(loadVisitorChoice())

export function setVisitorCanvasBackground(choice: VisitorBgChoice): void {
  visitorChoice.value = choice
  if (typeof window !== 'undefined') {
    try {
      if (choice === 'site-default') {
        window.localStorage.removeItem(STORAGE_KEY)
      } else {
        window.localStorage.setItem(STORAGE_KEY, choice)
      }
    } catch {
      // ignorar error de almacenamiento
    }
  }
}

export function useCanvasBackground() {
  const route = useRoute()
  const cms = useCmsStore()

  const siteCanvasConfig = computed<ConfigFondosCanvas>(() =>
    normalizarConfigFondosCanvas(cms.homeSections.canvas_bg),
  )

  const siteDefaultForRoute = computed<TipoFondoCanvas>(() =>
    resolverFondoParaRuta(siteCanvasConfig.value, route.path),
  )

  const effectiveBg = computed<TipoFondoCanvas>(() => {
    if (visitorChoice.value !== 'site-default') {
      return visitorChoice.value
    }
    return siteDefaultForRoute.value
  })

  function setChoice(choice: VisitorBgChoice): void {
    setVisitorCanvasBackground(choice)
  }

  function resetToSiteDefault(): void {
    setVisitorCanvasBackground('site-default')
  }

  return {
    visitorChoice,
    siteCanvasConfig,
    siteDefaultForRoute,
    effectiveBg,
    setChoice,
    resetToSiteDefault,
  }
}
