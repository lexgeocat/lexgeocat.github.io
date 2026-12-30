<script setup lang="ts">
import { useRoute } from 'vue-router'

const route = useRoute()

interface BottomTab {
  id: string
  label: string
  icon: string
  to: string
  match: (path: string) => boolean
}

const TABS: BottomTab[] = [
  {
    id: 'home',
    label: 'Inicio',
    icon: 'fa-house',
    to: '/',
    match: (p) => p === '/' || p === '/index.html',
  },
  {
    id: 'servicios',
    label: 'Servicios',
    icon: 'fa-briefcase',
    to: '/pages/servicios.html',
    match: (p) => p.includes('/servicios'),
  },
  {
    id: 'normativa',
    label: 'Normativa',
    icon: 'fa-gavel',
    to: '/pages/normativa.html',
    match: (p) => p.includes('/normativa'),
  },
  {
    id: 'blog',
    label: 'Blog',
    icon: 'fa-newspaper',
    to: '/blog',
    match: (p) => p.startsWith('/blog'),
  },
  {
    id: 'contacto',
    label: 'Contacto',
    icon: 'fa-envelope',
    to: '/pages/contacto.html',
    match: (p) => p.includes('/contacto'),
  },
]
</script>

<template>
  <nav
    class="mob-bottom-nav"
    aria-label="Navegación rápida móvil"
  >
    <router-link
      v-for="tab in TABS"
      :key="tab.id"
      :to="tab.to"
      class="mob-bottom-nav__item"
      :class="{ 'is-active': tab.match(route.path) }"
    >
      <span class="mob-bottom-nav__icon">
        <i
          aria-hidden="true"
          :class="`fa-solid ${tab.icon}`"
        />
      </span>
      <span class="mob-bottom-nav__lbl">{{ tab.label }}</span>
    </router-link>
  </nav>
</template>

<style scoped>
.mob-bottom-nav {
  display: none;
}

@media (max-width: 768px) {
  .mob-bottom-nav {
    position: fixed;
    left: 10px;
    right: 10px;
    bottom: max(10px, env(safe-area-inset-bottom, 0px));
    z-index: 980;
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    align-items: center;
    padding: 5px 6px;
    border-radius: 22px;
    background: color-mix(in srgb, var(--nav-bg-solido) 86%, transparent);
    backdrop-filter: blur(20px) saturate(145%);
    -webkit-backdrop-filter: blur(20px) saturate(145%);
    border: 1px solid var(--nav-borde);
    box-shadow:
      0 14px 36px rgb(0 0 0 / 34%),
      inset 0 1px 0 rgb(255 255 255 / 10%);
  }

  :global([data-nav-claro='true']) .mob-bottom-nav {
    background: color-mix(in srgb, var(--superficie) 90%, transparent);
    border-color: var(--borde);
    box-shadow: 0 10px 30px rgb(15 23 42 / 14%);
  }

  .mob-bottom-nav__item {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    min-height: 46px;
    border-radius: 16px;
    color: var(--nav-texto-mutado);
    text-decoration: none;
    transition:
      background-color 0.18s var(--ease),
      color 0.18s var(--ease),
      transform 0.16s var(--ease);
  }

  .mob-bottom-nav__item:active {
    transform: scale(0.93);
  }

  .mob-bottom-nav__icon {
    font-size: 0.95rem;
    line-height: 1;
  }

  .mob-bottom-nav__lbl {
    font-family: var(--font-heading);
    font-size: 0.64rem;
    font-weight: 600;
    letter-spacing: 0.01em;
    line-height: 1;
  }

  .mob-bottom-nav__item.is-active {
    background: var(--nav-hover);
    color: var(--nav-hover-texto);
  }

  .mob-bottom-nav__item.is-active .mob-bottom-nav__icon {
    color: var(--nav-accent, var(--copper));
  }
}
</style>
