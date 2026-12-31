<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import { useReveal } from '../composables/useReveal'
import { useBlogFeed } from '../../features/blog/useBlogFeed'
import BlogCard from '../../features/blog/BlogCard.vue'
import type { TopicConfig } from '../../content/topics'
import { useCmsStore } from '../../stores/cms'
import { sanitizeHtml } from '../utils/sanitizeHtml'
import PageHeroCanvas from './PageHeroCanvas.vue'
import '../../assets/scss/modules/article.scss'
import '../../assets/scss/modules/cards-subpages.scss'

const props = defineProps<{ topic: TopicConfig }>()
const cms = useCmsStore()
const reveal = useReveal()

const cmsEsp = computed(() => cms.getEspecialidad(props.topic.slug))
const resolvedTitle = computed(() => cmsEsp.value?.titulo || props.topic.title)
const resolvedLabel = computed(() => cmsEsp.value?.label || props.topic.label)
const resolvedDesc = computed(() => cmsEsp.value?.descripcion || props.topic.description)
const resolvedIcon = computed(() => cmsEsp.value?.icon || props.topic.icon)
const resolvedFeatures = computed(() =>
  cmsEsp.value?.features?.length ? cmsEsp.value.features : props.topic.features,
)
const resolvedIntroHtml = computed(() => sanitizeHtml(cmsEsp.value?.intro_html))
const resolvedBlogCategory = computed(() => cmsEsp.value?.blog_category || props.topic.blogLabel)
const resolvedBlogCta = computed(() => cmsEsp.value?.blog_cta || props.topic.blogCta)

const profesionalesEsp = computed(() => cms.getProfesionalesByEspecialidad(props.topic.slug))

const { entries, loading, error, load } = useBlogFeed({
  categoria: resolvedBlogCategory.value,
  limit: props.topic.blogLimit ?? 3,
  categoryCls: props.topic.blogBadgeCls,
  categoryLabel: props.topic.blogBadgeLabel,
})

function initials(name: string): string {
  const p = name.trim().split(/\s+/).filter(Boolean)
  return ((p[0]?.[0] || '') + (p.length > 1 ? p[p.length - 1]![0] : '')).toUpperCase() || 'LG'
}

onMounted(() => {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      reveal.observe()
    })
  })
  load()
})
onUnmounted(() => {
  reveal.disconnect()
})
</script>

<template>
  <section class="page-hero">
    <PageHeroCanvas :theme="topic.slug" />
    <div class="c">
      <div class="page-hero-icon">
        <i
          aria-hidden="true"
          :class="'fa-solid ' + resolvedIcon"
        />
      </div>
      <span class="sl">{{ resolvedLabel }}</span>
      <h1 class="st">
        {{ resolvedTitle }}
      </h1>
      <p class="sd">
        {{ resolvedDesc }}
      </p>
    </div>
  </section>

  <section class="page-content">
    <div class="c">
      <slot name="before-features" />

      <div
        v-if="resolvedFeatures.length || resolvedIntroHtml"
        class="at-body"
      >
        <!-- eslint-disable vue/no-v-html -->
        <div
          v-if="resolvedIntroHtml"
          v-html="resolvedIntroHtml"
        />
        <!-- eslint-enable vue/no-v-html -->
        <slot
          v-else
          name="intro"
        />
        <slot
          v-if="resolvedFeatures.length"
          name="features-heading"
        >
          <h2>Servicios</h2>
        </slot>
        <div
          v-if="resolvedFeatures.length"
          class="feature-grid"
        >
          <div
            v-for="f in resolvedFeatures"
            :key="f.title"
            class="feature-item reveal"
          >
            <i
              aria-hidden="true"
              :class="'fa-solid ' + f.icon"
            />
            <h3>{{ f.title }}</h3>
            <p>{{ f.desc }}</p>
          </div>
        </div>
        <slot name="after-features" />
      </div>

      <slot />

      <!-- Profesionales de esta especialidad -->
      <div
        v-if="profesionalesEsp.length"
        style="margin-top: 56px"
      >
        <div class="sh center">
          <span class="sl">Equipo Especializado</span>
          <h2 class="st">
            Profesionales en {{ resolvedTitle }}
          </h2>
        </div>
        <div class="esp-profs-grid">
          <article
            v-for="prof in profesionalesEsp"
            :key="prof.id"
            class="esp-prof-card"
          >
            <div class="esp-prof-head">
              <img
                v-if="prof.foto_url"
                :src="prof.foto_url"
                :alt="prof.nombre"
                class="esp-prof-ava"
                loading="lazy"
              >
              <div
                v-else
                class="esp-prof-ava esp-prof-ava--txt"
              >
                {{ initials(prof.nombre) }}
              </div>
              <div>
                <h3>{{ prof.nombre }}</h3>
                <span class="esp-prof-role">{{ prof.cargo }}</span>
              </div>
            </div>
            <p
              v-if="prof.bio"
              class="esp-prof-bio"
            >
              {{ prof.bio }}
            </p>
            <div
              v-if="prof.registros?.length"
              class="esp-prof-tags"
            >
              <span
                v-for="r in prof.registros"
                :key="r"
                class="esp-prof-tag"
              >{{ r }}</span>
            </div>
            <div class="esp-prof-links">
              <a
                v-if="prof.whatsapp"
                :href="`https://wa.me/${prof.whatsapp.replace(/[^0-9]/g, '')}`"
                target="_blank"
                rel="noopener"
                class="btn btn-whatsapp"
                style="padding: 6px 12px; font-size: 0.76rem"
              >
                <i
                  aria-hidden="true"
                  class="fa-brands fa-whatsapp"
                /> Contactar
              </a>
              <router-link
                to="/pages/acerca-de.html"
                class="btn btn-ghost"
                style="padding: 6px 12px; font-size: 0.76rem"
              >
                Ver perfil
              </router-link>
            </div>
          </article>
        </div>
      </div>

      <div
        class="sh center"
        style="margin-top: 56px"
      >
        <span class="sl">Blog</span>
        <h2 class="st">
          Artículos recientes
        </h2>
      </div>

      <div
        v-if="loading"
        class="norm-empty"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-spinner fa-spin"
        />
      </div>
      <div
        v-else-if="error"
        class="norm-empty"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-triangle-exclamation"
        /> {{ error }}
      </div>
      <div
        v-else-if="!entries.length"
        class="norm-empty"
      >
        Próximamente nuevos artículos técnicos sobre {{ resolvedTitle }}.
      </div>
      <div
        v-else
        class="blog-grid"
      >
        <BlogCard
          v-for="e in entries"
          :key="e.id"
          :entry="e"
        />
      </div>

      <div class="blog-cta">
        <h3>{{ resolvedBlogCta }}</h3>
        <router-link
          class="btn btn-gold"
          :to="{ path: '/blog', query: { cat: resolvedBlogCategory } }"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-newspaper"
          /> Ver más en el Blog
        </router-link>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.esp-profs-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
  gap: 18px;
}

.esp-prof-card {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: var(--r);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-shadow: var(--sh);
}

.esp-prof-head {
  display: flex;
  align-items: center;
  gap: 12px;

  h3 { font-size: 1rem; margin-bottom: 2px; }
}

.esp-prof-ava {
  width: 54px;
  height: 54px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid var(--copper-bd);
  flex-shrink: 0;

  &--txt {
    display: grid;
    place-items: center;
    background: var(--copper-lt);
    color: var(--copper);
    font-family: var(--font-heading);
    font-weight: 800;
  }
}

.esp-prof-role {
  font-size: 0.78rem;
  color: var(--copper);
  font-weight: 600;
}

.esp-prof-bio {
  font-size: 0.85rem;
  color: var(--text2);
  line-height: 1.5;
}

.esp-prof-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.esp-prof-tag {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  padding: 2px 8px;
  border-radius: 6px;
  background: var(--bg2);
  border: 1px solid var(--border);
  color: var(--text2);
}

.esp-prof-links {
  display: flex;
  gap: 8px;
  margin-top: auto;
}
</style>
