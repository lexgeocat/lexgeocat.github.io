<script setup lang="ts">
import type { IurisCoreCatalog } from './useIurisCoreCatalog'

const props = defineProps<{ catalog: IurisCoreCatalog }>()
const {
  tipoTarifa,
  modSelId,
  modalidadesVisibles,
  promoVisualActiva,
  bannerPromoVisible,
  guirnaldasActivas,
  descuentoEstudiantePct,
  ahorroPerpetuaVs3AniosPct,
  planesVisibles,
  cuponesDestacados,
  promoBannerIdx,
  cuponInput,
  cuponActivo,
  cuponError,
  validandoCupon,
  whatsappPerpetua,
  avanzarPromoBanner,
  etiquetaTemaBanner,
  esCardOfertaSeleccionada,
  etiquetaDescCupon,
  tieneMontoDinero,
  resolverAdornosCard,
  formatearEtiquetaModalidad,
  precioPlan,
  linkComprar,
  validarYAplicarCupon,
  onCuponInput,
  bulletsDePlan,
} = props.catalog
</script>

<template>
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
</template>
