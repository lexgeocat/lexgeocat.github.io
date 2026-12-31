<script setup lang="ts">
import type { BlogEntry } from './useBlogFeed'
import { getCategoryGrad, getCategoryIcon } from '../../shared/utils/categories'

defineProps<{ entry: BlogEntry }>()
</script>

<template>
  <router-link
    class="blog-card"
    :to="entry.to"
  >
    <div class="blog-card-thumb">
      <img
        v-if="entry.thumb"
        :src="entry.thumb"
        :alt="entry.title"
        width="480"
        height="300"
        loading="lazy"
        decoding="async"
      >
      <div
        v-else
        class="blog-card-thumb-plh"
        :style="{ background: getCategoryGrad(entry.categoryLabel) }"
      >
        <i
          aria-hidden="true"
          :class="'fa-solid ' + getCategoryIcon(entry.categoryLabel)"
        />
      </div>
      <span :class="'blog-card-badge ' + entry.categoryCls">{{ entry.categoryLabel }}</span>
    </div>
    <div class="blog-card-body">
      <h3 class="blog-card-title">
        {{ entry.title }}
      </h3>
      <p
        v-if="entry.excerpt"
        class="blog-card-excerpt"
      >
        {{ entry.excerpt }}
      </p>
      <div class="blog-card-meta">
        <span class="blog-card-date">
          <i
            aria-hidden="true"
            class="fa-regular fa-calendar"
          /> {{ entry.date }}
          <template v-if="entry.readTime"> · {{ entry.readTime }} min</template>
        </span>
        <span class="blog-card-cta">Leer artículo →</span>
      </div>
    </div>
  </router-link>
</template>
