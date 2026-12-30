<script setup lang="ts">
import { ref } from 'vue'
import {
  removeSiteMedia,
  uploadSiteMedia,
  type MediaFolder,
} from '../../shared/utils/webpUpload'

const props = withDefaults(
  defineProps<{
    modelValue: string | null
    storagePath?: string | null
    folder: MediaFolder
    maxWidth?: number
    label?: string
    hint?: string
    aspect?: 'wide' | 'square'
  }>(),
  {
    storagePath: null,
    maxWidth: 1600,
    label: 'Imagen (conversión automática a WebP)',
    hint: 'PNG, JPG o WebP hasta 10 MB. Se optimiza a WebP al subir.',
    aspect: 'wide',
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string | null]
  'update:storagePath': [value: string | null]
}>()

const fileInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const errMsg = ref('')
const urlInput = ref('')
const showUrlBox = ref(false)

async function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  uploading.value = true
  errMsg.value = ''
  try {
    const oldPath = props.storagePath
    const uploaded = await uploadSiteMedia(file, props.folder, props.maxWidth)
    emit('update:modelValue', uploaded.url)
    emit('update:storagePath', uploaded.path)
    if (oldPath && oldPath !== uploaded.path) {
      await removeSiteMedia(oldPath).catch(() => {})
    }
  } catch (err) {
    errMsg.value = err instanceof Error ? err.message : 'No se pudo subir la imagen.'
  } finally {
    uploading.value = false
  }
}

async function onClear() {
  const oldPath = props.storagePath
  emit('update:modelValue', null)
  emit('update:storagePath', null)
  if (oldPath) {
    await removeSiteMedia(oldPath).catch(() => {})
  }
}

function applyManualUrl() {
  const clean = urlInput.value.trim()
  if (!clean) return
  if (!/^https?:\/\//i.test(clean) && !clean.startsWith('/')) {
    errMsg.value = 'La URL debe empezar con https:// o /'
    return
  }
  errMsg.value = ''
  emit('update:modelValue', clean)
  emit('update:storagePath', null)
  urlInput.value = ''
  showUrlBox.value = false
}
</script>

<template>
  <div class="siu">
    <div class="siu__label">
      {{ label }}
    </div>

    <div
      class="siu__box"
      :class="{ 'siu__box--square': aspect === 'square' }"
    >
      <div
        v-if="modelValue"
        class="siu__preview"
      >
        <img
          :src="modelValue"
          alt="Vista previa"
        >
        <div class="siu__overlay">
          <button
            type="button"
            class="admin-btn admin-btn--sm"
            :disabled="uploading"
            @click="fileInput?.click()"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-arrows-rotate"
            /> Cambiar
          </button>
          <button
            type="button"
            class="admin-btn admin-btn--danger admin-btn--sm"
            :disabled="uploading"
            @click="onClear"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-trash"
            /> Quitar
          </button>
        </div>
      </div>

      <button
        v-else
        type="button"
        class="siu__drop"
        :disabled="uploading"
        @click="fileInput?.click()"
      >
        <i
          aria-hidden="true"
          :class="uploading ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-cloud-arrow-up'"
        />
        <span>{{ uploading ? 'Optimizando a WebP y subiendo…' : 'Haz clic para subir imagen' }}</span>
        <small>{{ hint }}</small>
      </button>

      <input
        ref="fileInput"
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        class="sr-only"
        @change="onFileChange"
      >
    </div>

    <div class="siu__footer">
      <button
        type="button"
        class="siu__url-toggle"
        @click="showUrlBox = !showUrlBox"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-link"
        />
        {{ showUrlBox ? 'Ocultar enlace externo' : 'O pegar URL externa' }}
      </button>
      <div
        v-if="showUrlBox"
        class="siu__url-row"
      >
        <input
          v-model="urlInput"
          type="url"
          placeholder="https://..."
          @keydown.enter.prevent="applyManualUrl"
        >
        <button
          type="button"
          class="admin-btn admin-btn--outline admin-btn--sm"
          @click="applyManualUrl"
        >
          Aplicar
        </button>
      </div>
      <p
        v-if="errMsg"
        class="siu__err"
        role="alert"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-circle-exclamation"
        /> {{ errMsg }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.siu {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.siu__label {
  font-family: var(--font-heading);
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text2);
}

.siu__box {
  border: 1.5px dashed var(--border3);
  border-radius: 10px;
  overflow: hidden;
  background: var(--bg2);
}

.siu__box--square {
  max-width: 240px;
}

.siu__drop {
  width: 100%;
  min-height: 132px;
  padding: 18px;
  border: none;
  background: transparent;
  color: var(--text2);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
  text-align: center;
  transition: background 0.16s, color 0.16s;
}

.siu__drop:hover {
  background: var(--copper-lt);
  color: var(--copper);
}

.siu__drop i {
  font-size: 1.5rem;
}

.siu__drop span {
  font-size: 0.85rem;
  font-weight: 600;
}

.siu__drop small {
  font-size: 0.74rem;
  color: var(--text3);
}

.siu__preview {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: var(--bg3);
}

.siu__box--square .siu__preview {
  aspect-ratio: 1 / 1;
}

.siu__preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.siu__overlay {
  position: absolute;
  inset: auto 10px 10px;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.siu__footer {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.siu__url-toggle {
  align-self: flex-start;
  background: none;
  border: none;
  color: var(--text3);
  font-size: 0.76rem;
  cursor: pointer;
  padding: 0;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.siu__url-toggle:hover {
  color: var(--copper);
}

.siu__url-row {
  display: flex;
  gap: 8px;
}

.siu__url-row input {
  flex: 1;
}

.siu__err {
  margin: 0;
  color: var(--err);
  font-size: 0.78rem;
}
</style>
