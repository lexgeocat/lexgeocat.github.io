<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import { useReveal } from '../shared/composables/useReveal'
import { useCmsStore } from '../stores/cms'
import { sanitizeHtml } from '../shared/utils/sanitizeHtml'
import '../assets/scss/modules/article.scss'

const cms = useCmsStore()
const reveal = useReveal()
const customHtml = computed(() => sanitizeHtml(cms.config.legal_privacidad_html))

onMounted(() => {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      reveal.observe()
    })
  })
})
onUnmounted(() => {
  reveal.disconnect()
})
</script>

<template>
  <section
    class="page-wrap"
    style="padding-top: calc(var(--h) + 48px + 48px)"
  >
    <div class="c">
      <article class="at-body">
        <span class="sl">Legal</span>
        <h1 class="at-t">
          Política de Privacidad
        </h1>
        <!-- eslint-disable vue/no-v-html -->
        <div
          v-if="customHtml"
          v-html="customHtml"
        />
        <!-- eslint-enable vue/no-v-html -->
        <template v-else>
          <p><em>Última actualización: diciembre 2026</em></p>
          <h2>1. Responsable</h2>
          <p>
            {{ cms.config.name }}, firma técnico-jurídica dirigida por {{ cms.config.founder }}, con
            sede en {{ cms.config.location }}. Contacto: {{ cms.config.email }}.
          </p>
          <h2>2. Datos que recopilamos</h2>
          <p>
            Este sitio utiliza almacenamiento local del navegador para guardar tu preferencia de
            tema visual. Cuando envías una consulta, cotización o comentario en el blog, almacenamos
            únicamente los datos que proporcionas voluntariamente.
          </p>
          <h2>3. Analítica y privacidad</h2>
          <p>
            Medimos visitas de forma agregada y respetuosa con la privacidad, sin cookies de
            seguimiento invasivas ni venta de información a terceros.
          </p>
          <h2>4. Finalidad</h2>
          <p>
            Usamos tus datos únicamente para responder consultas profesionales, moderar comentarios
            y mejorar los contenidos de la plataforma.
          </p>
          <h2>5. Tus derechos</h2>
          <p>
            Puedes solicitar acceso, rectificación o eliminación de tus datos escribiendo a
            {{ cms.config.email }}.
          </p>
        </template>
      </article>
    </div>
  </section>
</template>
