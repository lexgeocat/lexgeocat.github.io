<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import { useReveal } from '../shared/composables/useReveal'
import { useCmsStore } from '../stores/cms'
import { sanitizeHtml } from '../shared/utils/sanitizeHtml'
import '../assets/scss/modules/article.scss'

const cms = useCmsStore()
const reveal = useReveal()
const customHtml = computed(() => sanitizeHtml(cms.config.legal_terminos_html))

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
          Términos de Uso
        </h1>
        <!-- eslint-disable vue/no-v-html -->
        <div
          v-if="customHtml"
          v-html="customHtml"
        />
        <!-- eslint-enable vue/no-v-html -->
        <template v-else>
          <p><em>Última actualización: diciembre 2026</em></p>
          <h2>1. Aceptación</h2>
          <p>
            Al acceder a {{ cms.config.name }} aceptas estos términos. Si no estás de acuerdo,
            abstente de usar el sitio.
          </p>
          <h2>2. Naturaleza del contenido</h2>
          <p>
            Los artículos del blog, guías, biblioteca normativa y recursos tienen fines informativos
            y educativos. No constituyen asesoría legal individualizada salvo contratación expresa
            de servicios profesionales.
          </p>
          <h2>3. Propiedad intelectual</h2>
          <p>
            Los contenidos originales de {{ cms.config.name }} están protegidos por derechos de
            autor. Puedes citarlos con atribución. La redistribución comercial requiere autorización
            previa.
          </p>
          <h2>4. Enlaces externos</h2>
          <p>
            El sitio puede enlazar a recursos institucionales o plataformas de terceros.
            {{ cms.config.name }} no se responsabiliza por el contenido de sitios externos.
          </p>
          <h2>5. Limitación de responsabilidad</h2>
          <p>
            {{ cms.config.name }} no garantiza que la información esté libre de errores o
            actualizada en todo momento. El usuario asume la responsabilidad del uso que haga de los
            materiales publicados.
          </p>
          <h2>6. Contacto</h2>
          <p>Consultas sobre estos términos: {{ cms.config.email }}</p>
        </template>
      </article>
    </div>
  </section>
</template>
