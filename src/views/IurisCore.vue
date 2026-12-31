<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { SITE } from '../config/site'
import { useReveal } from '../shared/composables/useReveal'
import IurisCoreLogo from '../shared/components/IurisCoreLogo.vue'
import PageHeroCanvas from '../shared/components/PageHeroCanvas.vue'
import { useIurisCoreCatalog } from '../features/iuriscore/useIurisCoreCatalog'
import IurisCoreGallery from '../features/iuriscore/IurisCoreGallery.vue'
import IurisCorePricing from '../features/iuriscore/IurisCorePricing.vue'
import IurisCoreFaq from '../features/iuriscore/IurisCoreFaq.vue'
import '../assets/scss/modules/iuriscore.scss'
import '../assets/scss/modules/cards-subpages.scss'

const catalog = useIurisCoreCatalog()
const {
  infoVer,
  heroVideo,
  portadaPc,
  portadaMovil,
  lightboxItem,
  cuponesDestacados,
  promoBannerIdx,
  cuponActivo,
  promoVisualActiva,
  bannerPromoVisible,
  avanzarPromoBanner,
  etiquetaTemaBanner,
  validarYAplicarCupon,
  textoTamanoMb,
} = catalog

const reveal = useReveal()

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && lightboxItem.value) {
    lightboxItem.value = null
  }
}

onMounted(async () => {
  requestAnimationFrame(() => reveal.observe())
  window.addEventListener('keydown', onKeyDown)
  await catalog.loadAll()
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown)
  catalog.dispose()
  reveal.disconnect()
})
</script>

<template>
  <section class="ic-hero">
    <PageHeroCanvas theme="iuriscore" />
    <div
      class="c"
      style="position: relative; z-index: 1"
    >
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
              width="960"
              height="600"
              decoding="async"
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
              width="360"
              height="740"
              loading="lazy"
              decoding="async"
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

  <IurisCoreGallery :catalog="catalog" />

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

  <IurisCorePricing :catalog="catalog" />

  <IurisCoreFaq :catalog="catalog" />
</template>
