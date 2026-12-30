<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useReveal } from '../shared/composables/useReveal'
import { useCmsStore } from '../stores/cms'
import { FOUNDER_PROFILE } from '../content/team'
import logoSib from '../assets/img/logo-sib.jpg'
import logoRpa from '../assets/img/logo-rpa.jpg'
import PageHeroCanvas from '../shared/components/PageHeroCanvas.vue'
import type { Profesional } from '../types/supabase'

const cms = useCmsStore()
const reveal = useReveal()
const selectedSpecialty = ref<string>('all')

const founder = computed(() => {
  const f = cms.fundador
  if (f) {
    return {
      name: f.nombre,
      role: f.cargo,
      photo: f.foto_url || FOUNDER_PROFILE.photo,
      degrees: f.titulos?.length ? f.titulos : FOUNDER_PROFILE.degrees,
      bio: f.bio || '',
    }
  }
  return {
    name: cms.config.founder || FOUNDER_PROFILE.name,
    role: FOUNDER_PROFILE.role,
    photo: FOUNDER_PROFILE.photo,
    degrees: FOUNDER_PROFILE.degrees,
    bio: '',
  }
})

const especialidadesList = computed(() =>
  cms.especialidades.filter((e) => e.slug !== 'recursos' && e.activo),
)

const activeProfessionals = computed<Profesional[]>(() =>
  cms.profesionales.filter((p) => p.activo),
)

const availableSpecialties = computed(() => {
  const slugsWithProfs = new Set(activeProfessionals.value.map((p) => p.especialidad_slug))
  return especialidadesList.value.filter((e) => slugsWithProfs.has(e.slug))
})

const filteredProfessionals = computed(() =>
  selectedSpecialty.value === 'all'
    ? activeProfessionals.value
    : activeProfessionals.value.filter((p) => p.especialidad_slug === selectedSpecialty.value),
)

function getEspecialidadInfo(slug: string) {
  return (
    cms.getEspecialidad(slug) ?? {
      titulo: slug,
      icon: 'fa-briefcase',
      route_path: '/pages/servicios.html',
    }
  )
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || '')
    .join('')
}

function cleanWa(num: string | null | undefined) {
  return (num || '').replace(/\D+/g, '')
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
  <section
    class="sec-dark"
    style="position: relative; overflow: hidden; padding-top: calc(var(--h) + 48px + 48px)"
  >
    <PageHeroCanvas theme="equipo" />
    <div
      class="c"
      style="position: relative; z-index: 1"
    >
      <div class="about-wrap">
        <div class="about-img-wrap">
          <div
            v-if="founder.photo"
            class="about-img about-img--studio"
          >
            <span
              class="about-img__halo"
              aria-hidden="true"
            />
            <img
              :src="founder.photo"
              :alt="`${founder.name} — ${founder.role}`"
            >
          </div>
          <div
            v-else
            class="about-img-ph"
          >
            <div>
              <i
                aria-hidden="true"
                class="fa-solid fa-user-tie about-img-ph-icon"
              />
              <div class="about-img-ph-name">
                {{ founder.name }}
              </div>
              <div class="about-img-ph-loc">
                {{ cms.config.location }}
              </div>
            </div>
          </div>
          <div class="about-badge-wrap">
            <div class="about-badge-n">
              {{ especialidadesList.length || 7 }}
            </div>
            <div class="about-badge-l">
              Áreas Técnicas
            </div>
          </div>
        </div>

        <div class="about-content">
          <span class="sl">Sobre Nosotros</span>
          <h1
            class="st"
            style="color: var(--text)"
          >
            {{ founder.name }}
          </h1>
          <p class="about-subtitle">
            {{ founder.role }} · {{ cms.config.name }}
          </p>
          <p>
            <strong>{{ cms.config.name }}</strong> es una firma y plataforma interdisciplinaria con sede
            en <strong>{{ cms.config.location }}</strong>, dedicada a integrar el derecho territorial con
            el catastro, el ordenamiento territorial, la topografía, la geomática y el desarrollo de
            software geoespacial para el contexto boliviano.
          </p>
          <p v-if="founder.bio">
            {{ founder.bio }}
          </p>
          <p v-else>
            Bajo la conducción de <strong>{{ founder.name }}</strong>
            ({{ founder.degrees.join('; ') }}), articulamos una red abierta de especialistas
            y profesionales colaboradores que se integran progresivamente por disciplina para
            atender proyectos de alta complejidad en todo el país.
          </p>

          <h3 class="about-h3">
            Registros de dirección técnico-jurídica
          </h3>
          <div class="creds-grid">
            <a
              class="cred-card"
              href="https://www.sib.org.bo/guia.html"
              target="_blank"
              rel="noopener"
            >
              <div class="cred-logo">
                <img
                  alt="Sociedad de Ingenieros de Bolivia"
                  :src="logoSib"
                  loading="lazy"
                >
              </div>
              <div class="cred-info">
                <div class="cred-rol">Técnico Catastral</div>
                <div class="cred-org">Sociedad de Ingenieros de Bolivia</div>
                <div class="cred-num">R.N.T. Nº {{ cms.config.rnt }}</div>
                <div class="cred-cta">
                  Ver registro
                  <i
                    aria-hidden="true"
                    class="fa-solid fa-arrow-up-right-from-square"
                  />
                </div>
              </div>
            </a>
            <a
              class="cred-card"
              href="https://rpa2.justicia.gob.bo/#/busqueda"
              target="_blank"
              rel="noopener"
            >
              <div class="cred-logo">
                <img
                  alt="Registro Público de la Abogacía"
                  :src="logoRpa"
                  loading="lazy"
                >
              </div>
              <div class="cred-info">
                <div class="cred-rol">Abogado</div>
                <div class="cred-org">Registro Público de la Abogacía · TSJ</div>
                <div class="cred-num">R.P.A. Nº {{ cms.config.rpa }}</div>
                <div class="cred-cta">
                  Ver registro
                  <i
                    aria-hidden="true"
                    class="fa-solid fa-arrow-up-right-from-square"
                  />
                </div>
              </div>
            </a>
          </div>

          <div class="about-actions">
            <router-link
              class="btn btn-gold"
              to="/pages/contacto.html"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-envelope"
              /> Solicitar consultoría o alianza
            </router-link>
            <router-link
              class="btn btn-ghost"
              to="/blog"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-newspaper"
              /> Visitar el blog
            </router-link>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section
    id="equipo-especialidades"
    class="sec"
  >
    <div class="c">
      <div class="sh center">
        <span class="sl">Equipo y Red Profesional</span>
        <h2 class="st">
          Profesionales por Especialidad
        </h2>
        <p class="sd">
          Conoce a los especialistas y profesionales colaboradores que integran
          {{ cms.config.name }} en nuestras áreas técnicas y jurídicas.
        </p>
      </div>

      <template v-if="activeProfessionals.length">
        <div
          v-if="availableSpecialties.length > 1"
          class="team-filters"
          role="tablist"
          aria-label="Filtrar profesionales por especialidad"
        >
          <button
            type="button"
            role="tab"
            :aria-selected="selectedSpecialty === 'all'"
            class="team-filter-btn"
            :class="{ 'is-active': selectedSpecialty === 'all' }"
            @click="selectedSpecialty = 'all'"
          >
            Todas ({{ activeProfessionals.length }})
          </button>
          <button
            v-for="esp in availableSpecialties"
            :key="esp.slug"
            type="button"
            role="tab"
            :aria-selected="selectedSpecialty === esp.slug"
            class="team-filter-btn"
            :class="{ 'is-active': selectedSpecialty === esp.slug }"
            @click="selectedSpecialty = esp.slug"
          >
            <i
              aria-hidden="true"
              class="fa-solid"
              :class="esp.icon"
            />
            {{ esp.titulo }}
          </button>
        </div>

        <div class="prof-directory-grid">
          <article
            v-for="prof in filteredProfessionals"
            :key="prof.id"
            class="prof-dir-card"
          >
            <div class="prof-dir-card__top">
              <div class="prof-dir-card__avatar">
                <img
                  v-if="prof.foto_url"
                  :src="prof.foto_url"
                  :alt="prof.nombre"
                  loading="lazy"
                >
                <span v-else>{{ getInitials(prof.nombre) }}</span>
              </div>
              <div class="prof-dir-card__head">
                <router-link
                  :to="getEspecialidadInfo(prof.especialidad_slug).route_path"
                  class="prof-dir-card__spec"
                >
                  <i
                    aria-hidden="true"
                    :class="`fa-solid ${getEspecialidadInfo(prof.especialidad_slug).icon}`"
                  />
                  {{ getEspecialidadInfo(prof.especialidad_slug).titulo }}
                </router-link>
                <h3 class="prof-dir-card__name">
                  {{ prof.nombre }}
                </h3>
                <p class="prof-dir-card__role">
                  {{ prof.cargo }}
                </p>
              </div>
            </div>

            <p
              v-if="prof.bio"
              class="prof-dir-card__bio"
            >
              {{ prof.bio }}
            </p>

            <div
              v-if="prof.titulos?.length"
              class="prof-dir-card__tags"
            >
              <span
                v-for="t in prof.titulos"
                :key="t"
                class="prof-dir-card__tag"
              >{{ t }}</span>
            </div>

            <div
              v-if="prof.registros?.length"
              class="prof-dir-card__regs"
            >
              <span
                v-for="r in prof.registros"
                :key="r"
              >
                <i
                  aria-hidden="true"
                  class="fa-solid fa-id-card"
                /> {{ r }}
              </span>
            </div>

            <div
              v-if="prof.whatsapp || prof.email || prof.redes?.linkedin || prof.redes?.facebook || prof.redes?.web"
              class="prof-dir-card__actions"
            >
              <a
                v-if="cleanWa(prof.whatsapp)"
                :href="`https://wa.me/${cleanWa(prof.whatsapp)}`"
                target="_blank"
                rel="noopener"
                class="prof-dir-card__btn is-wa"
                aria-label="WhatsApp"
              >
                <i
                  aria-hidden="true"
                  class="fa-brands fa-whatsapp"
                /> WhatsApp
              </a>
              <a
                v-if="prof.email"
                :href="`mailto:${prof.email}`"
                class="prof-dir-card__btn"
                aria-label="Correo"
              >
                <i
                  aria-hidden="true"
                  class="fa-solid fa-envelope"
                /> Correo
              </a>
              <a
                v-if="prof.redes?.linkedin"
                :href="prof.redes.linkedin"
                target="_blank"
                rel="noopener"
                class="prof-dir-card__btn"
                aria-label="LinkedIn"
              >
                <i
                  aria-hidden="true"
                  class="fa-brands fa-linkedin-in"
                />
              </a>
              <a
                v-if="prof.redes?.web"
                :href="prof.redes.web"
                target="_blank"
                rel="noopener"
                class="prof-dir-card__btn"
                aria-label="Sitio web"
              >
                <i
                  aria-hidden="true"
                  class="fa-solid fa-globe"
                />
              </a>
            </div>
          </article>
        </div>

        <div
          v-if="activeProfessionals.length <= 1"
          class="mv-card"
          style="max-width: 720px; margin: 28px auto 0; text-align: center"
        >
          <h3>¿Deseas sumarte a nuestra Red de Especialistas?</h3>
          <p style="margin-bottom: 16px">
            Trabajamos de manera articulada con abogados, topógrafos, geomáticos, planificadores e
            ingenieros de software en todo Bolivia.
          </p>
          <router-link
            to="/pages/contacto.html"
            class="btn btn-gold"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-handshake"
            /> Postular o colaborar
          </router-link>
        </div>
      </template>
    </div>
  </section>

  <section class="sec-stripe">
    <div class="c">
      <div class="sh center">
        <span class="sl">Identidad Institucional</span>
        <h2 class="st">
          Misión y Visión de {{ cms.config.name }}
        </h2>
        <p class="sd">
          Principios que orientan nuestro trabajo técnico-jurídico y nuestra colaboración con
          clientes, instituciones y profesionales del país.
        </p>
      </div>
      <div class="mv-grid">
        <article class="mv-card reveal">
          <div class="mv-icon">
            <i
              aria-hidden="true"
              class="fa-solid fa-bullseye"
            />
          </div>
          <h3>Misión</h3>
          <p>
            Brindar asesoramiento técnico-jurídico y soluciones geoespaciales de alta precisión en
            derecho territorial, catastro, ordenamiento territorial, geodesia y software,
            articulando la normativa boliviana con ingeniería moderna para otorgar seguridad
            jurídica y solvencia técnica a ciudadanos, empresas, colegas e instituciones públicas.
          </p>
        </article>
        <article class="mv-card reveal">
          <div class="mv-icon">
            <i
              aria-hidden="true"
              class="fa-solid fa-eye"
            />
          </div>
          <h3>Visión</h3>
          <p>
            Consolidarnos como la firma y red interdisciplinaria referente en Bolivia en la
            convergencia entre Derecho e Ingeniería Territorial, impulsando estándares modernos de
            catastro multifinalitario, plataformas Web GIS y alianzas profesionales que eleven la
            calidad de la gestión territorial nacional.
          </p>
        </article>
      </div>
    </div>
  </section>

  <section class="sec">
    <div class="c">
      <div class="at-body">
        <h2>Metodología de intervención y competencias</h2>
        <p>
          Cada proyecto combina la revisión documental del derecho propietario y el marco normativo
          vigente con la verificación geométrica, catastral y cartográfica del territorio,
          evitando observaciones registrales y discrepancias técnicas ante Derechos Reales,
          gobiernos municipales e instituciones agrarias.
        </p>
        <div class="about-tags">
          <span class="about-tag"><i
            aria-hidden="true"
            class="fa-solid fa-tractor"
          /> Derecho Agrario y Registral</span>
          <span class="about-tag"><i
            aria-hidden="true"
            class="fa-solid fa-building-columns"
          /> Derecho Administrativo y Ambiental</span>
          <span class="about-tag"><i
            aria-hidden="true"
            class="fa-solid fa-map"
          /> Catastro Multifinalitario</span>
          <span class="about-tag"><i
            aria-hidden="true"
            class="fa-solid fa-compass-drafting"
          /> Ordenamiento Territorial</span>
          <span class="about-tag"><i
            aria-hidden="true"
            class="fa-solid fa-mountain"
          /> Topografía y Geodesia GNSS</span>
          <span class="about-tag"><i
            aria-hidden="true"
            class="fa-solid fa-layer-group"
          /> QGIS / ArcGIS / PostGIS</span>
          <span class="about-tag"><i
            aria-hidden="true"
            class="fa-solid fa-server"
          /> GeoServer y Web GIS</span>
          <span class="about-tag"><i
            aria-hidden="true"
            class="fa-solid fa-code"
          /> Desarrollo de Software Territorial</span>
        </div>
        <div class="legal-note">
          <i
            aria-hidden="true"
            class="fa-solid fa-location-dot"
          />
          <p>
            Sede en {{ cms.config.location }}, con atención presencial en el departamento de La Paz y
            consultoría colaborativa remota en los nueve departamentos de Bolivia.
          </p>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.about-img--studio {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: radial-gradient(
    ellipse 80% 70% at 50% 42%,
    var(--color-glow-copper) 0%,
    var(--color-glow-sapphire) 50%,
    var(--bg2) 100%
  );
  overflow: hidden;
  padding-top: 16px;
}

.about-img__halo {
  position: absolute;
  inset: 14% 12% 8%;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--copper) 32%, transparent) 0%,
    color-mix(in srgb, var(--sapphire) 18%, transparent) 55%,
    transparent 76%
  );
  filter: blur(28px);
  pointer-events: none;
}

.about-img--studio img {
  position: relative;
  z-index: 2;
  width: 100%;
  height: auto;
  max-height: 440px;
  object-fit: contain;
  object-position: bottom center;
  filter: contrast(1.03) drop-shadow(0 10px 26px rgba(0, 0, 0, 0.25));
  mask-image: linear-gradient(to bottom, #000 84%, transparent 100%);
}

.prof-directory-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 20px;
}

.prof-dir-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px;
  border-radius: 16px;
  border: 1px solid var(--border);
  background: var(--bg2);
  transition: transform 0.2s, border-color 0.2s;
}

.prof-dir-card:hover {
  transform: translateY(-2px);
  border-color: var(--copper-border);
}

.prof-dir-card__top {
  display: flex;
  align-items: center;
  gap: 14px;
}

.prof-dir-card__avatar {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  overflow: hidden;
  flex-shrink: 0;
  border: 2px solid var(--copper-border);
  background: var(--copper-dim);
  color: var(--copper);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 1.15rem;
}

.prof-dir-card__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.prof-dir-card__head {
  min-width: 0;
}

.prof-dir-card__spec {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--teal-dim);
  color: var(--teal);
  font-size: 0.72rem;
  font-weight: 700;
  text-decoration: none;
  margin-bottom: 5px;
}

.prof-dir-card__name {
  margin: 0;
  font-size: 1.02rem;
  color: var(--text);
  line-height: 1.25;
}

.prof-dir-card__role {
  margin: 2px 0 0;
  font-size: 0.82rem;
  color: var(--text3);
}

.prof-dir-card__bio {
  margin: 0;
  font-size: 0.86rem;
  color: var(--text2);
  line-height: 1.55;
}

.prof-dir-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.prof-dir-card__tag {
  padding: 3px 9px;
  border-radius: 6px;
  background: var(--bg3);
  border: 1px solid var(--border);
  font-size: 0.74rem;
  color: var(--text2);
}

.prof-dir-card__regs {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 0.76rem;
  color: var(--copper);
  font-weight: 600;
}

.prof-dir-card__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: auto;
  padding-top: 8px;
  border-top: 1px solid var(--border);
}

.prof-dir-card__btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 11px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--bg);
  color: var(--text2);
  font-size: 0.78rem;
  font-weight: 600;
  text-decoration: none;
  transition: border-color 0.2s, color 0.2s;
}

.prof-dir-card__btn:hover {
  border-color: var(--copper-border);
  color: var(--copper);
}

.prof-dir-card__btn.is-wa {
  background: rgba(37, 211, 102, 0.12);
  border-color: rgba(37, 211, 102, 0.35);
  color: #16a34a;
}
</style>
