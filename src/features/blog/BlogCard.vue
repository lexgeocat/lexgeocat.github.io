<script setup lang="ts">
import type { BlogEntry } from './useBloggerFeed'
import { getCategoryGrad, getCategoryIcon } from '../../shared/utils/categories'

defineProps<{ entry: BlogEntry }>()
</script>

<template>
  <a
    class="blog-card"
    :href="entry.url"
  >
    <div class="blog-card-thumb">
      <img
        v-if="entry.thumb"
        :src="entry.thumb"
        :alt="entry.title"
        loading="lazy"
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
      <h3 class="blog-card-title">{{ entry.title }}</h3>
      <p
        v-if="entry.excerpt"
        class="blog-card-excerpt"
      >
        {{ entry.excerpt }}<template v-if="entry.truncated">…</template>
      </p>
      <div class="blog-card-meta">
        <span class="blog-card-date">
          <i
            aria-hidden="true"
            class="fa-regular fa-calendar"
          /> {{ entry.date }}
        </span>
        <span class="blog-card-cta">→ Leer en Blog</span>
      </div>
    </div>
  </a>
</template>
