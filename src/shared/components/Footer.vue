<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useCmsStore } from '../../stores/cms'
import isotipoSm from '@/assets/img/isotipo-sm.webp'

const cms = useCmsStore()
const showTop = ref(false)

function onScroll() {
  showTop.value = window.scrollY > 600
}

function scrollTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
})

onUnmounted(() => window.removeEventListener('scroll', onScroll))
</script>

<template>
  <footer
    id="ft"
    role="contentinfo"
  >
    <div class="ft-main">
      <div class="ft-grid">
        <div class="ft-brand">
          <div class="ft-brand-head">
            <img
              :src="isotipoSm"
              alt=""
              aria-hidden="true"
              class="ft-brand-logo"
              width="44"
              height="44"
              loading="lazy"
              decoding="async"
            >
            <div>
              <div class="ft-brand-title">
                Lex<span class="geo">Geo</span><span class="cat">Cat</span>
              </div>
              <div class="ft-tagline">
                {{ cms.config.tagline }}
              </div>
            </div>
          </div>
          <p>{{ cms.config.footer_desc }}</p>
          <div class="ft-contact-list">
            <div class="ft-contact-row">
              <i
                aria-hidden="true"
                class="fa-solid fa-envelope"
              /> {{ cms.config.email }}
            </div>
            <div class="ft-contact-row">
              <i
                aria-hidden="true"
                class="fa-brands fa-whatsapp"
              /> {{ cms.config.whatsapp }}
            </div>
            <div class="ft-contact-row">
              <i
                aria-hidden="true"
                class="fa-solid fa-location-dot"
              /> {{ cms.config.location }}
            </div>
          </div>
          <div class="ft-social">
            <a
              v-if="cms.config.social.facebook"
              aria-label="Facebook"
              :href="cms.config.social.facebook"
              rel="noopener"
              target="_blank"
            ><i
              aria-hidden="true"
              class="fab fa-facebook-f"
            /></a>
            <a
              v-if="cms.config.social.linkedin"
              aria-label="LinkedIn"
              :href="cms.config.social.linkedin"
              rel="noopener"
              target="_blank"
            ><i
              aria-hidden="true"
              class="fab fa-linkedin-in"
            /></a>
            <a
              v-if="cms.config.social.youtube"
              aria-label="YouTube"
              :href="cms.config.social.youtube"
              rel="noopener"
              target="_blank"
            ><i
              aria-hidden="true"
              class="fab fa-youtube"
            /></a>
            <a
              v-if="cms.config.social.whatsapp"
              aria-label="WhatsApp"
              :href="cms.config.social.whatsapp"
              rel="noopener"
              target="_blank"
            ><i
              aria-hidden="true"
              class="fab fa-whatsapp"
            /></a>
          </div>
        </div>
        <div class="ft-col">
          <p class="ft-col-title">
            Especialidades
          </p>
          <ul>
            <li
              v-for="esp in cms.especialidades.filter((e) => e.slug !== 'recursos' && e.activo)"
              :key="esp.slug"
            >
              <router-link :to="esp.route_path">
                <i
                  aria-hidden="true"
                  class="fa-solid fa-chevron-right"
                />{{ esp.titulo }}
              </router-link>
            </li>
            <li>
              <router-link to="/blog">
                <i
                  aria-hidden="true"
                  class="fa-solid fa-chevron-right"
                />Blog
              </router-link>
            </li>
          </ul>
        </div>
        <div class="ft-col">
          <p class="ft-col-title">
            Plataforma
          </p>
          <ul>
            <li>
              <a
                :href="cms.config.iuriscore.home"
                target="_blank"
                rel="noopener"
              ><i
                aria-hidden="true"
                class="fa-solid fa-chevron-right"
              />Sitio oficial IurisCore</a>
            </li>
            <li>
              <router-link to="/pages/iuriscore.html">
                <i
                  aria-hidden="true"
                  class="fa-solid fa-chevron-right"
                />Ficha IurisCore
              </router-link>
            </li>
            <li>
              <router-link to="/pages/acerca-de.html">
                <i
                  aria-hidden="true"
                  class="fa-solid fa-chevron-right"
                />Sobre Nosotros
              </router-link>
            </li>
            <li>
              <router-link to="/pages/contacto.html">
                <i
                  aria-hidden="true"
                  class="fa-solid fa-chevron-right"
                />Contacto
              </router-link>
            </li>
            <li
              v-for="pg in cms.pages.filter((p) => p.activo)"
              :key="pg.id"
            >
              <router-link :to="`/p/${pg.slug}`">
                <i
                  aria-hidden="true"
                  class="fa-solid fa-chevron-right"
                />{{ pg.titulo }}
              </router-link>
            </li>
            <li>
              <router-link to="/pages/privacidad.html">
                <i
                  aria-hidden="true"
                  class="fa-solid fa-chevron-right"
                />Privacidad
              </router-link>
            </li>
          </ul>
        </div>
      </div>
    </div>
    <div class="ft-sep">
      <hr>
    </div>
    <div class="ft-btm">
      <span class="ft-btm-left">{{ cms.config.footer_copyright }}</span>
      <div class="ft-btm-right">
        <router-link to="/pages/privacidad.html">
          Privacidad
        </router-link>
        <router-link to="/pages/terminos.html">
          Términos
        </router-link>
        <router-link to="/pages/contacto.html">
          Contacto
        </router-link>
      </div>
    </div>
    <button
      id="top"
      aria-label="Volver arriba"
      :class="{ show: showTop }"
      type="button"
      @click="scrollTop"
    >
      <i
        aria-hidden="true"
        class="fa-solid fa-arrow-up"
      />
    </button>
  </footer>
</template>
