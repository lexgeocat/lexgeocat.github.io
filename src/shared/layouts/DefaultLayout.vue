<script setup lang="ts">
import GlobalBgCanvas from '../components/GlobalBgCanvas.vue'
import Header from '../components/Header.vue'
import Footer from '../components/Footer.vue'
import MobileBottomNav from '../components/MobileBottomNav.vue'
import PwaPrompt from '../components/PwaPrompt.vue'
</script>

<template>
  <GlobalBgCanvas />
  <a
    href="#main-content"
    class="skip-link"
  >Saltar al contenido principal</a>
  <Header />
  <main id="main-content">
    <router-view />
  </main>
  <Footer />
  <MobileBottomNav />
  <PwaPrompt />
</template>
