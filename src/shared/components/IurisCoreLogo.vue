<script setup lang="ts">
import { useId } from 'vue'

withDefaults(
  defineProps<{
    decorative?: boolean
    label?: string
  }>(),
  {
    decorative: false,
    label: 'IurisCore · Legal Hub',
  },
)

const maskId = `ic-logo-cut-${useId()}`
</script>

<template>
  <svg
    class="ic-isotipo-svg"
    viewBox="0 0 128 128"
    fill="none"
    :role="decorative ? undefined : 'img'"
    :aria-label="decorative ? undefined : label"
    :aria-hidden="decorative ? 'true' : undefined"
  >
    <defs>
      <mask :id="maskId">
        <rect
          width="128"
          height="128"
          fill="#FFFFFF"
        />
        <path
          d="M 14 84 C 24 95 54 91 81 78 C 102 68 117 55 114 44"
          stroke="#000000"
          stroke-width="14"
          stroke-linecap="round"
        />
        <circle
          cx="64"
          cy="65"
          r="12.5"
          fill="#000000"
        />
      </mask>
    </defs>
    <path
      class="ic-iso-orb"
      d="M 114 44 C 108 32 77 35 47 50 C 26 60 11 73 14 84"
      stroke-width="6.5"
      stroke-linecap="round"
      opacity="0.88"
    />
    <g
      class="ic-iso-est"
      :mask="`url(#${maskId})`"
    >
      <rect
        x="28"
        y="10"
        width="72"
        height="10"
        rx="5"
      />
      <rect
        x="14"
        y="25"
        width="100"
        height="10.5"
        rx="5.25"
      />
      <rect
        x="25"
        y="41"
        width="22"
        height="7.5"
        rx="3.75"
      />
      <rect
        x="81"
        y="41"
        width="22"
        height="7.5"
        rx="3.75"
      />
      <rect
        x="30"
        y="43"
        width="12.5"
        height="46"
        rx="4.5"
      />
      <rect
        x="57.75"
        y="41"
        width="12.5"
        height="48"
        rx="5"
      />
      <rect
        x="85.5"
        y="43"
        width="12.5"
        height="46"
        rx="4.5"
      />
      <rect
        x="25"
        y="82.5"
        width="22"
        height="7"
        rx="3.5"
      />
      <rect
        x="81"
        y="82.5"
        width="22"
        height="7"
        rx="3.5"
      />
      <rect
        x="22"
        y="94"
        width="84"
        height="9.5"
        rx="4.75"
      />
      <rect
        x="14"
        y="108"
        width="100"
        height="10"
        rx="5"
      />
    </g>
    <path
      class="ic-iso-orb"
      d="M 14 84 C 24 95 54 91 81 78 C 102 68 117 55 114 44"
      stroke-width="8"
      stroke-linecap="round"
    />
    <circle
      class="ic-iso-node"
      cx="15"
      cy="83.5"
      r="5.5"
    />
    <circle
      class="ic-iso-node"
      cx="113"
      cy="44.5"
      r="5.2"
    />
    <circle
      class="ic-iso-node"
      cx="64"
      cy="65"
      r="8.6"
    />
    <circle
      class="ic-iso-spec"
      cx="64"
      cy="65"
      r="3.8"
    />
  </svg>
</template>

<style>
.ic-isotipo-svg {
  display: block;
  flex: none;
  background: transparent;
}

.ic-iso-est {
  fill: #0d1b2d;
}

.ic-iso-orb {
  stroke: #0284c7;
}

.ic-iso-node {
  fill: #0284c7;
}

.ic-iso-spec {
  fill: #e0f2fe;
}

[data-color-scheme='dark'] .ic-iso-est {
  fill: #eaf1fa;
}

[data-color-scheme='dark'] .ic-iso-orb {
  stroke: #38bdf8;
}

[data-color-scheme='dark'] .ic-iso-node {
  fill: #38bdf8;
}

[data-color-scheme='dark'] .ic-iso-spec {
  fill: #0d1b2d;
}
</style>
