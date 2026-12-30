<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useReveal } from '../shared/composables/useReveal'
import { useCmsStore } from '../stores/cms'
import PageHeroCanvas from '../shared/components/PageHeroCanvas.vue'

const cms = useCmsStore()
const reveal = useReveal()
const submitting = ref(false)
const submitOk = ref(false)
const submitError = ref('')

async function onSubmit(e: Event) {
  const form = e.target as HTMLFormElement
  if (!form || submitting.value) return
  const honeypot = (form.elements.namedItem('_gotcha') as HTMLInputElement | null)?.value
  if (honeypot) {
    submitOk.value = true
    form.reset()
    return
  }

  submitting.value = true
  submitError.value = ''
  submitOk.value = false
  try {
    const res = await fetch(form.action, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new FormData(form),
    })
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null
      throw new Error(data?.error || 'No se pudo enviar el mensaje. Intenta nuevamente.')
    }
    submitOk.value = true
    form.reset()
  } catch (err) {
    submitError.value =
      err instanceof Error ? err.message : 'Ocurrió un error al enviar tu mensaje.'
  } finally {
    submitting.value = false
  }
}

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
  <section class="page-hero">
    <PageHeroCanvas theme="contacto" />
    <div class="c">
      <div class="page-hero-icon">
        <i
          aria-hidden="true"
          class="fa-solid fa-envelope"
        />
      </div>
      <span class="sl">Contacto</span>
      <h1 class="st">
        Escríbenos
      </h1>
      <p class="sd">
        Consultas profesionales, colaboraciones o asesoramiento en derecho, catastro y geomática.
      </p>
    </div>
  </section>
  <section
    class="sec page-content"
    style="padding-top: 0"
  >
    <div class="c">
      <div class="contact-wrap">
        <div class="contact-info">
          <h3>Información de contacto</h3>
          <p>
            Disponible para consultas en derecho, catastro, GIS y servicios relacionados con la
            gestión territorial en Bolivia.
          </p>
          <div class="contact-item">
            <div class="contact-icon">
              <i
                aria-hidden="true"
                class="fa-solid fa-location-dot"
              />
            </div>
            <div class="contact-text">
              <h4>Ubicación</h4>
              <p>{{ cms.config.location }}</p>
            </div>
          </div>
          <div class="contact-item">
            <div class="contact-icon">
              <i
                aria-hidden="true"
                class="fa-solid fa-envelope"
              />
            </div>
            <div class="contact-text">
              <h4>Correo</h4>
              <p>{{ cms.config.email }}</p>
            </div>
          </div>
          <div class="contact-item">
            <div class="contact-icon">
              <i
                aria-hidden="true"
                class="fa-solid fa-clock"
              />
            </div>
            <div class="contact-text">
              <h4>Atención y Cobertura</h4>
              <p>Presencial en La Paz · Consultoría remota en toda Bolivia (&lt; 24h hábiles)</p>
            </div>
          </div>
          <a
            class="btn btn-whatsapp"
            :href="cms.config.social.whatsapp"
            target="_blank"
            rel="noopener"
            style="display: inline-flex; width: 100%; justify-content: center; margin-top: 16px"
          ><i
            aria-hidden="true"
            class="fa-brands fa-whatsapp"
          /> WhatsApp</a>
        </div>
        <form
          class="cf-form"
          action="https://formspree.io/f/xovqgdgn"
          method="POST"
          @submit.prevent="onSubmit"
        >
          <input
            type="text"
            name="_gotcha"
            style="display: none"
            tabindex="-1"
            autocomplete="off"
          >
          <div class="form-group">
            <label for="nombre">Nombre completo</label><input
              id="nombre"
              type="text"
              name="nombre"
              required
              placeholder="Tu nombre"
            >
          </div>
          <div class="form-group">
            <label for="email">Correo electrónico</label><input
              id="email"
              type="email"
              name="email"
              required
              placeholder="tu@email.com"
            >
          </div>
          <div class="form-group">
            <label for="asunto">Asunto</label>
            <select
              id="asunto"
              name="asunto"
              required
            >
              <option value="">
                Selecciona un tema
              </option>
              <option>Asesoría Legal</option>
              <option>Gestión Catastral</option>
              <option>Consultoría SIG</option>
              <option>Desarrollo SIG</option>
              <option>Otro</option>
            </select>
          </div>
          <div class="form-group">
            <label for="mensaje">Mensaje</label><textarea
              id="mensaje"
              name="mensaje"
              required
              placeholder="Describe tu consulta..."
            />
          </div>
          <div
            v-if="submitOk"
            role="status"
            style="
              padding: 12px 14px;
              margin-bottom: 14px;
              border-radius: 8px;
              border: 1px solid var(--ok-borde);
              background: var(--ok-bg);
              color: var(--ok);
              font-size: 0.88rem;
              font-weight: 600;
            "
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-circle-check"
              style="margin-right: 6px"
            />
            ¡Mensaje enviado! Te responderemos en menos de 24 horas hábiles.
          </div>
          <div
            v-if="submitError"
            role="alert"
            style="
              padding: 12px 14px;
              margin-bottom: 14px;
              border-radius: 8px;
              border: 1px solid var(--err-borde);
              background: var(--err-bg);
              color: var(--err);
              font-size: 0.88rem;
            "
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-triangle-exclamation"
              style="margin-right: 6px"
            />
            {{ submitError }}
          </div>
          <button
            type="submit"
            class="btn-submit"
            :disabled="submitting"
          >
            <i
              aria-hidden="true"
              :class="submitting ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-paper-plane'"
            />
            {{ submitting ? 'Enviando...' : 'Enviar mensaje' }}
          </button>
          <p style="font-size: 0.78rem; color: var(--text3); margin-top: 12px; text-align: center">
            También puedes escribir directamente a {{ cms.config.email }}
          </p>
        </form>
      </div>
    </div>
  </section>
</template>
