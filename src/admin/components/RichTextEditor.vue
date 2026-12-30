<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import TextAlign from '@tiptap/extension-text-align'
import { TableKit } from '@tiptap/extension-table'
import Placeholder from '@tiptap/extension-placeholder'
import { uploadSiteMedia, type MediaFolder } from '../../shared/utils/webpUpload'
import { sanitizeHtml } from '../../shared/utils/sanitizeHtml'

const props = withDefaults(
  defineProps<{
    modelValue: string
    placeholder?: string
    folder?: MediaFolder
    minHeight?: string
  }>(),
  {
    placeholder: 'Escribe el contenido aquí…',
    folder: 'blog',
    minHeight: '300px',
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const mode = ref<'visual' | 'html' | 'preview'>('visual')
const uploadingImg = ref(false)
const uploadErr = ref('')
const imgInput = ref<HTMLInputElement | null>(null)
const linkDialog = ref(false)
const linkUrl = ref('')

const editor = useEditor({
  content: props.modelValue || '',
  extensions: [
    StarterKit.configure({
      heading: { levels: [2, 3, 4] },
      link: {
        openOnClick: false,
        HTMLAttributes: {
          rel: 'noopener noreferrer',
          target: '_blank',
        },
      },
      underline: {},
    }),
    Image.configure({
      allowBase64: false,
      HTMLAttributes: {
        loading: 'lazy',
      },
    }),
    TextAlign.configure({
      types: ['heading', 'paragraph'],
    }),
    TableKit.configure({
      table: { resizable: false },
    }),
    Placeholder.configure({
      placeholder: props.placeholder,
    }),
  ],
  onUpdate: ({ editor: ed }) => {
    const html = ed.getHTML()
    if (html !== props.modelValue) {
      emit('update:modelValue', html)
    }
  },
})

watch(
  () => props.modelValue,
  (val) => {
    const ed = editor.value
    if (!ed) return
    if (ed.getHTML() !== val) {
      ed.commands.setContent(val || '', { emitUpdate: false })
    }
  },
)

const safePreview = computed(() => sanitizeHtml(props.modelValue || ''))

function onRawHtmlInput(e: Event) {
  const val = (e.target as HTMLTextAreaElement).value
  emit('update:modelValue', val)
  if (editor.value && editor.value.getHTML() !== val) {
    editor.value.commands.setContent(val, { emitUpdate: false })
  }
}

function openLinkPrompt() {
  const ed = editor.value
  if (!ed) return
  const current = ed.getAttributes('link').href as string | undefined
  linkUrl.value = current || 'https://'
  linkDialog.value = true
}

function applyLink() {
  const ed = editor.value
  if (!ed) return
  const url = linkUrl.value.trim()
  if (!url) {
    ed.chain().focus().extendMarkRange('link').unsetLink().run()
  } else {
    ed.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
  }
  linkDialog.value = false
}

function removeLink() {
  editor.value?.chain().focus().extendMarkRange('link').unsetLink().run()
  linkDialog.value = false
}

async function onPickImage(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || !editor.value) return

  uploadingImg.value = true
  uploadErr.value = ''
  try {
    const uploaded = await uploadSiteMedia(file, props.folder, 1600)
    editor.value
      .chain()
      .focus()
      .setImage({ src: uploaded.url, alt: file.name.replace(/\.[^.]+$/, '') })
      .run()
  } catch (err) {
    uploadErr.value = err instanceof Error ? err.message : 'Error al subir la imagen.'
  } finally {
    uploadingImg.value = false
  }
}

onBeforeUnmount(() => {
  editor.value?.destroy()
})
</script>

<template>
  <div class="rte">
    <div class="rte__topbar">
      <div
        class="rte__tabs"
        role="tablist"
      >
        <button
          type="button"
          role="tab"
          :aria-selected="mode === 'visual'"
          :class="['rte__tab', { 'is-active': mode === 'visual' }]"
          @click="mode = 'visual'"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-pen-nib"
          /> Visual
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="mode === 'html'"
          :class="['rte__tab', { 'is-active': mode === 'html' }]"
          @click="mode = 'html'"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-code"
          /> HTML
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="mode === 'preview'"
          :class="['rte__tab', { 'is-active': mode === 'preview' }]"
          @click="mode = 'preview'"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-eye"
          /> Vista previa
        </button>
      </div>
    </div>

    <div
      v-if="mode === 'visual' && editor"
      class="rte__toolbar"
      role="toolbar"
      aria-label="Formato de contenido"
    >
      <div class="rte__group">
        <button
          type="button"
          title="Título H2"
          :class="['rte__btn', { 'is-on': editor.isActive('heading', { level: 2 }) }]"
          @click="editor.chain().focus().toggleHeading({ level: 2 }).run()"
        >
          H2
        </button>
        <button
          type="button"
          title="Subtítulo H3"
          :class="['rte__btn', { 'is-on': editor.isActive('heading', { level: 3 }) }]"
          @click="editor.chain().focus().toggleHeading({ level: 3 }).run()"
        >
          H3
        </button>
        <button
          type="button"
          title="Párrafo normal"
          :class="['rte__btn', { 'is-on': editor.isActive('paragraph') }]"
          @click="editor.chain().focus().setParagraph().run()"
        >
          P
        </button>
      </div>

      <div class="rte__group">
        <button
          type="button"
          title="Negrita"
          :class="['rte__btn', { 'is-on': editor.isActive('bold') }]"
          @click="editor.chain().focus().toggleBold().run()"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-bold"
          />
        </button>
        <button
          type="button"
          title="Cursiva"
          :class="['rte__btn', { 'is-on': editor.isActive('italic') }]"
          @click="editor.chain().focus().toggleItalic().run()"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-italic"
          />
        </button>
        <button
          type="button"
          title="Subrayado"
          :class="['rte__btn', { 'is-on': editor.isActive('underline') }]"
          @click="editor.chain().focus().toggleUnderline().run()"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-underline"
          />
        </button>
        <button
          type="button"
          title="Tachado"
          :class="['rte__btn', { 'is-on': editor.isActive('strike') }]"
          @click="editor.chain().focus().toggleStrike().run()"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-strikethrough"
          />
        </button>
      </div>

      <div class="rte__group">
        <button
          type="button"
          title="Lista con viñetas"
          :class="['rte__btn', { 'is-on': editor.isActive('bulletList') }]"
          @click="editor.chain().focus().toggleBulletList().run()"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-list-ul"
          />
        </button>
        <button
          type="button"
          title="Lista numerada"
          :class="['rte__btn', { 'is-on': editor.isActive('orderedList') }]"
          @click="editor.chain().focus().toggleOrderedList().run()"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-list-ol"
          />
        </button>
        <button
          type="button"
          title="Cita"
          :class="['rte__btn', { 'is-on': editor.isActive('blockquote') }]"
          @click="editor.chain().focus().toggleBlockquote().run()"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-quote-left"
          />
        </button>
        <button
          type="button"
          title="Bloque de código"
          :class="['rte__btn', { 'is-on': editor.isActive('codeBlock') }]"
          @click="editor.chain().focus().toggleCodeBlock().run()"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-code"
          />
        </button>
      </div>

      <div class="rte__group">
        <button
          type="button"
          title="Alinear izquierda"
          :class="['rte__btn', { 'is-on': editor.isActive({ textAlign: 'left' }) }]"
          @click="editor.chain().focus().setTextAlign('left').run()"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-align-left"
          />
        </button>
        <button
          type="button"
          title="Centrar"
          :class="['rte__btn', { 'is-on': editor.isActive({ textAlign: 'center' }) }]"
          @click="editor.chain().focus().setTextAlign('center').run()"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-align-center"
          />
        </button>
        <button
          type="button"
          title="Alinear derecha"
          :class="['rte__btn', { 'is-on': editor.isActive({ textAlign: 'right' }) }]"
          @click="editor.chain().focus().setTextAlign('right').run()"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-align-right"
          />
        </button>
      </div>

      <div class="rte__group">
        <button
          type="button"
          title="Enlace"
          :class="['rte__btn', { 'is-on': editor.isActive('link') }]"
          @click="openLinkPrompt"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-link"
          />
        </button>
        <button
          type="button"
          title="Subir imagen WebP"
          class="rte__btn"
          :disabled="uploadingImg"
          @click="imgInput?.click()"
        >
          <i
            aria-hidden="true"
            :class="uploadingImg ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-image'"
          />
        </button>
        <button
          type="button"
          title="Insertar tabla 3x3"
          class="rte__btn"
          @click="editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-table"
          />
        </button>
        <template v-if="editor.isActive('table')">
          <button
            type="button"
            title="Añadir fila"
            class="rte__btn"
            @click="editor.chain().focus().addRowAfter().run()"
          >
            +F
          </button>
          <button
            type="button"
            title="Añadir columna"
            class="rte__btn"
            @click="editor.chain().focus().addColumnAfter().run()"
          >
            +C
          </button>
          <button
            type="button"
            title="Eliminar tabla"
            class="rte__btn rte__btn--danger"
            @click="editor.chain().focus().deleteTable().run()"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-trash"
            />
          </button>
        </template>
        <button
          type="button"
          title="Separador horizontal"
          class="rte__btn"
          @click="editor.chain().focus().setHorizontalRule().run()"
        >
          —
        </button>
      </div>

      <div class="rte__group">
        <button
          type="button"
          title="Deshacer"
          class="rte__btn"
          :disabled="!editor.can().undo()"
          @click="editor.chain().focus().undo().run()"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-rotate-left"
          />
        </button>
        <button
          type="button"
          title="Rehacer"
          class="rte__btn"
          :disabled="!editor.can().redo()"
          @click="editor.chain().focus().redo().run()"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-rotate-right"
          />
        </button>
      </div>

      <input
        ref="imgInput"
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        class="sr-only"
        @change="onPickImage"
      >
    </div>

    <div
      v-if="linkDialog"
      class="rte__link-bar"
    >
      <input
        v-model="linkUrl"
        type="url"
        placeholder="https://..."
        @keydown.enter.prevent="applyLink"
      >
      <button
        type="button"
        class="admin-btn admin-btn--sm"
        @click="applyLink"
      >
        Aplicar
      </button>
      <button
        type="button"
        class="admin-btn admin-btn--outline admin-btn--sm"
        @click="removeLink"
      >
        Quitar
      </button>
      <button
        type="button"
        class="admin-btn admin-btn--ghost admin-btn--sm"
        @click="linkDialog = false"
      >
        Cancelar
      </button>
    </div>

    <p
      v-if="uploadErr"
      class="rte__err"
      role="alert"
    >
      {{ uploadErr }}
    </p>

    <div
      v-if="mode === 'visual'"
      class="rte__editor-wrap"
      :style="{ '--rte-min-h': minHeight }"
    >
      <EditorContent
        v-if="editor"
        :editor="editor"
        class="rte__content"
      />
    </div>

    <textarea
      v-else-if="mode === 'html'"
      class="rte__html"
      :style="{ minHeight }"
      :value="modelValue"
      spellcheck="false"
      @input="onRawHtmlInput"
    />

    <!-- eslint-disable vue/no-v-html -->
    <div
      v-else
      class="rte__preview"
      :style="{ minHeight }"
      v-html="safePreview || '<p style=&quot;opacity:.5&quot;>Sin contenido todavía.</p>'"
    />
    <!-- eslint-enable vue/no-v-html -->
  </div>
</template>

<style scoped>
.rte {
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--card);
  overflow: hidden;
}

.rte__topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  background: var(--bg2);
  border-bottom: 1px solid var(--border);
}

.rte__tabs {
  display: flex;
  gap: 6px;
}

.rte__tab {
  border: 1px solid transparent;
  background: transparent;
  color: var(--text2);
  padding: 5px 11px;
  border-radius: 7px;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.rte__tab.is-active {
  background: var(--card);
  color: var(--copper);
  border-color: var(--border);
}

.rte__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 8px 10px;
  background: var(--bg2);
  border-bottom: 1px solid var(--border);
}

.rte__group {
  display: inline-flex;
  gap: 3px;
  padding-right: 6px;
  border-right: 1px solid var(--border);
}

.rte__group:last-of-type {
  border-right: none;
}

.rte__btn {
  min-width: 30px;
  height: 30px;
  padding: 0 7px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--text2);
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.rte__btn:hover:not(:disabled) {
  background: var(--card);
  border-color: var(--border);
  color: var(--text);
}

.rte__btn.is-on {
  background: var(--copper-lt);
  border-color: var(--copper-border);
  color: var(--copper);
}

.rte__btn--danger {
  color: var(--err);
}

.rte__btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.rte__link-bar {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 8px 10px;
  background: var(--bg2);
  border-bottom: 1px solid var(--border);
}

.rte__link-bar input {
  flex: 1;
}

.rte__err {
  margin: 0;
  padding: 8px 12px;
  background: var(--err-bg);
  color: var(--err);
  font-size: 0.8rem;
}

.rte__editor-wrap {
  padding: 14px 16px;
  background: var(--card);
}

.rte__content :deep(.ProseMirror) {
  min-height: var(--rte-min-h, 300px);
  outline: none;
  color: var(--text);
  font-size: 0.94rem;
  line-height: 1.7;
}

.rte__content :deep(.ProseMirror p.is-editor-empty:first-child::before) {
  content: attr(data-placeholder);
  float: left;
  color: var(--text3);
  pointer-events: none;
  height: 0;
}

.rte__content :deep(h2),
.rte__preview :deep(h2) {
  font-size: 1.35rem;
  margin: 1.3em 0 0.5em;
  color: var(--text);
}

.rte__content :deep(h3),
.rte__preview :deep(h3) {
  font-size: 1.12rem;
  margin: 1.1em 0 0.45em;
  color: var(--text);
}

.rte__content :deep(ul),
.rte__content :deep(ol),
.rte__preview :deep(ul),
.rte__preview :deep(ol) {
  padding-left: 1.5rem;
  margin: 0.6em 0;
}

.rte__content :deep(blockquote),
.rte__preview :deep(blockquote) {
  border-left: 3px solid var(--copper);
  margin: 1em 0;
  padding: 6px 14px;
  background: var(--bg2);
  color: var(--text2);
}

.rte__content :deep(pre),
.rte__preview :deep(pre) {
  background: var(--bg2);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 12px;
  overflow-x: auto;
  font-family: var(--font-mono);
  font-size: 0.84rem;
}

.rte__content :deep(img),
.rte__preview :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 8px;
  margin: 12px 0;
}

.rte__content :deep(table),
.rte__preview :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 14px 0;
}

.rte__content :deep(th),
.rte__content :deep(td),
.rte__preview :deep(th),
.rte__preview :deep(td) {
  border: 1px solid var(--border);
  padding: 8px 10px;
  text-align: left;
}

.rte__content :deep(th),
.rte__preview :deep(th) {
  background: var(--bg2);
  font-weight: 700;
}

.rte__html {
  width: 100%;
  border: none;
  padding: 14px 16px;
  background: var(--bg2);
  color: var(--text);
  font-family: var(--font-mono);
  font-size: 0.84rem;
  line-height: 1.55;
  resize: vertical;
  outline: none;
}

.rte__preview {
  padding: 16px 18px;
  color: var(--text);
  font-size: 0.94rem;
  line-height: 1.7;
}
</style>
