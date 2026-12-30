<script setup lang="ts">
import { SITE } from '../../config/site'
import type { IurisCoreCatalog } from './useIurisCoreCatalog'

const props = defineProps<{ catalog: IurisCoreCatalog }>()
const { faqs, faqAbierta } = props.catalog
</script>

<template>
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
</template>
