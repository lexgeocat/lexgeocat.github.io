<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  uploadAdminImage,
  type ImageDestino,
} from '../shared/imageUpload'
import { toDirectImageUrl } from '../../shared/utils/image'

const props = defineProps<{
  modelValue: string | null
  destino: ImageDestino
  label?: string
  resolveLocal: (raw: string | null | undefined) => string | null
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string | null]
  uploaded: [filename: string]
}>()

const fileInputRef = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const error = ref('')
const justUploaded = ref(false)
const localPreviewUrl = ref<string | null>(null)
const imgBroken = ref(false)

watch(
  () => props.modelValue,
  () => {
    imgBroken.value = false
    if (!props.modelValue) justUploaded.value = false
  },
)

const resolvedUrl = computed(() => {
  if (localPreviewUrl.value) return localPreviewUrl.value
  const raw = props.modelValue
  if (!raw) return null
  const local = props.resolveLocal(raw)
  if (local) return local
  if (/^https?:\/\//i.test(raw) || raw.startsWith('/')) {
    return toDirectImageUrl(raw) || raw
  }
  return null
})

const isPendingDeploy = computed(
  () => Boolean(props.modelValue) && !resolvedUrl.value && !localPreviewUrl.value,
)

function revokePreview() {
  if (localPreviewUrl.value) {
    URL.revokeObjectURL(localPreviewUrl.value)
    localPreviewUrl.value = null
  }
}

async function onFileSelected(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  input.value = ''
  error.value = ''
  justUploaded.value = false

  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    error.value = 'Formato inválido. Usa PNG, JPEG o WebP.'
    return
  }
  if (file.size > MAX_IMAGE_BYTES) {
    error.value = `El archivo supera 8 MB (${(file.size / 1024 / 1024).toFixed(1)} MB).`
    return
  }

  revokePreview()
  localPreviewUrl.value = URL.createObjectURL(file)
  uploading.value = true
  try {
    const res = await uploadAdminImage(file, props.destino)
    emit('update:modelValue', res.filename)
    emit('uploaded', res.filename)
    justUploaded.value = true
  } catch (err) {
    revokePreview()
    error.value = err instanceof Error ? err.message : 'Error al subir la imagen.'
  } finally {
    uploading.value = false
  }
}

function clearImage() {
  revokePreview()
  error.value = ''
  justUploaded.value = false
  imgBroken.value = false
  emit('update:modelValue', null)
}

onUnmounted(revokePreview)
</script>

<template>
  <div class="admin-img-uploader">
    <div :class="['admin-img-row', { 'admin-img-row--error': !!error }]">
      <img
        v-if="resolvedUrl && !imgBroken"
        :src="resolvedUrl"
        alt="Vista previa"
        class="admin-img-preview"
        @error="imgBroken = true"
      >
      <div
        v-else
        class="admin-img-preview--placeholder"
      >
        <i
          aria-hidden="true"
          :class="uploading ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-image'"
        />
      </div>

      <div class="admin-img-info">
        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap">
          <button
            type="button"
            class="admin-btn admin-btn--outline admin-btn--sm"
            :disabled="uploading"
            @click="fileInputRef?.click()"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-cloud-arrow-up"
            />
            {{ modelValue ? 'Reemplazar imagen' : 'Subir imagen' }}
          </button>
          <button
            v-if="modelValue"
            type="button"
            class="admin-btn admin-btn--ghost admin-btn--sm"
            :disabled="uploading"
            @click="clearImage"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-trash"
            />
            Quitar
          </button>
          <input
            ref="fileInputRef"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            style="display: none"
            @change="onFileSelected"
          >
        </div>

        <div
          v-if="uploading"
          class="admin-progress-bar"
        >
          <div class="admin-progress-bar__fill" />
        </div>

        <span
          v-if="error"
          style="font-size: 0.76rem; color: #c0392b"
        >
          {{ error }}
        </span>
        <span
          v-else-if="justUploaded"
          class="admin-hint"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-circle-check"
          />
          Subida como <code>{{ modelValue }}</code>. Se optimizará a WebP tras el próximo deploy (2–5 min).
        </span>
        <span
          v-else-if="isPendingDeploy"
          class="admin-hint"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-clock"
          />
          <code>{{ modelValue }}</code> — esperando optimización del próximo deploy.
        </span>
        <span
          v-else-if="modelValue"
          class="admin-hint"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-check"
          />
          <code>{{ modelValue }}</code>
        </span>
        <span
          v-else
          class="admin-hint"
        >
          {{ label || 'PNG, JPEG o WebP · Máx. 8 MB.' }}
        </span>
      </div>
    </div>
  </div>
</template>
