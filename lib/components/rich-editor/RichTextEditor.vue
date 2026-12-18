<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef, useId, useSlots, watch } from 'vue'
import { Editor, EditorContent } from '@tiptap/vue-3'
import type { Editor as CoreEditor } from '@tiptap/core'
import { maxLength, requiredIf } from '@vuelidate/validators'
import isEmpty from 'lodash/isEmpty'
import BaseInput from '../base-input'
import Tooltip from '../tooltip/Tooltip.vue'
import TooltipContent from '../tooltip/TooltipContent.vue'
import RichEditorErrorMessage from './RichEditorErrorMessage.vue'
import RichEditorUndo from './toolbar/RichEditorUndo.vue'
import RichEditorRedo from './toolbar/RichEditorRedo.vue'
import RichEditorAlignment from './toolbar/RichEditorAlignment.vue'
import RichEditorColor from './toolbar/RichEditorColor.vue'
import RichEditorTable from './toolbar/RichEditorTable.vue'
import RichEditorHeader from './toolbar/RichEditorHeader.vue'
import {
	createRichEditorExtensions,
	insertUploadedFile,
	type RichEditorUploadKind,
} from './extensions/rich-editor-extensions'
import {
	richEditorContainerVariants,
	richEditorToolbarVariants,
	richEditorVariants,
	DEFAULT_RICH_EDITOR_TOOLBAR_ITEMS,
	RICH_EDITOR_TOOLBAR_ITEMS,
	type EditorState,
	type RichEditorToolbarItem,
} from './index'
import { cn } from '../../utils/tw-merge'

interface Props {
	id?: string
	modelValue?: string
	readonly?: boolean
	disabled?: boolean
	placeholder?: string
	/** @deprecated Quill options were never applied. */
	options?: object
	customValidators?: Record<string, unknown>
	maxlength?: number
	required?: boolean
	attachmentsToolbar?: boolean
	toolbarItems?: RichEditorToolbarItem[]
	dataCy?: string
	dataTestid?: string
	imageUploadHandler?: (file: File) => string | Promise<string>
	videoUploadHandler?: (file: File) => string | Promise<string>
	attachmentUploadHandler?: (file: File) => string | Promise<string>
}

const props = withDefaults(defineProps<Props>(), {
	modelValue: '',
	readonly: false,
	disabled: false,
	placeholder: '',
	required: false,
	attachmentsToolbar: false,
})
const emit = defineEmits<{
	'update:modelValue': [payload: string]
	upload: [file: File]
	focus: []
	blur: []
}>()

const generatedId = useId()
const editorId = props.id || `editor-${generatedId.replace(/[^a-zA-Z0-9_-]/g, '')}`
const editor = shallowRef<Editor>()
const contentLength = ref(0)
const contentText = ref('')
const imageInput = ref<HTMLInputElement>()
const videoInput = ref<HTMLInputElement>()
const attachmentInput = ref<HTMLInputElement>()
const slots = useSlots()
let isUnmounted = false

const rules = computed(() => {
	const validationRules: Record<string, unknown> = {
		required: requiredIf(() => props.required),
		...props.customValidators,
	}
	if (props.maxlength) validationRules.maxlength = maxLength(props.maxlength)
	return { modelValue: validationRules }
})
const useValidation = computed(() => !isEmpty(rules.value.modelValue))
const editorState = computed<EditorState>(() => {
	if (props.disabled) return 'disabled'
	if (props.readonly) return 'readonly'
	return 'default'
})
const controlsDisabled = computed(() => props.disabled || props.readonly || !editor.value)
const visibilityMap = computed<Record<RichEditorToolbarItem, boolean>>(() => {
	let items: RichEditorToolbarItem[]
	if (props.toolbarItems?.length) items = props.toolbarItems
	else if (props.toolbarItems) items = RICH_EDITOR_TOOLBAR_ITEMS
	else if (props.attachmentsToolbar) items = RICH_EDITOR_TOOLBAR_ITEMS
	else items = DEFAULT_RICH_EDITOR_TOOLBAR_ITEMS

	const whitelist = new Set(items)
	return Object.fromEntries(
		RICH_EDITOR_TOOLBAR_ITEMS.map(item => [item, whitelist.has(item)]),
	) as Record<RichEditorToolbarItem, boolean>
})

onMounted(() => {
	editor.value = new Editor({
		content: props.modelValue,
		editable: !props.disabled && !props.readonly,
		extensions: createRichEditorExtensions({
			placeholder: props.placeholder,
			maxlength: props.maxlength,
			onFiles: handleFiles,
		}),
		editorProps: {
			attributes: {
				id: editorId,
				'data-rich-editor-content': '',
				class: 'sicoco-rich-editor-content',
			},
		},
		onCreate: ({ editor: currentEditor }) => updateContentMetrics(currentEditor),
		onUpdate: ({ editor: currentEditor }) => {
			updateContentMetrics(currentEditor)
			emit('update:modelValue', getEditorHtml(currentEditor))
		},
		onFocus: () => emit('focus'),
		onBlur: () => emit('blur'),
	})
})

onUnmounted(() => {
	isUnmounted = true
	editor.value?.destroy()
	editor.value = undefined
})

watch(
	() => props.modelValue,
	value => {
		const currentEditor = editor.value
		if (!currentEditor) return
		const normalizedValue = value || ''
		if (getEditorHtml(currentEditor) === normalizedValue) return
		currentEditor.commands.setContent(normalizedValue, { emitUpdate: false })
		updateContentMetrics(currentEditor)
	},
)

watch(
	() => [props.disabled, props.readonly] as const,
	([disabled, readonly]) => editor.value?.setEditable(!disabled && !readonly),
)

function updateContentMetrics(currentEditor: CoreEditor) {
	contentText.value = currentEditor.getText()
	contentLength.value = currentEditor.storage.characterCount.characters()
}

function getEditorHtml(currentEditor: CoreEditor): string {
	if (currentEditor.isEmpty) return ''
	return currentEditor.getHTML().replace(/&nbsp;/g, ' ')
}

function runCommand(command: RichEditorToolbarItem) {
	const currentEditor = editor.value
	if (!currentEditor || controlsDisabled.value) return
	const chain = currentEditor.chain().focus()

	if (command === 'bold') chain.toggleBold().run()
	else if (command === 'italic') chain.toggleItalic().run()
	else if (command === 'underline') chain.toggleUnderline().run()
	else if (command === 'strike') chain.toggleStrike().run()
	else if (command === 'subscript') chain.toggleSubscript().run()
	else if (command === 'superscript') chain.toggleSuperscript().run()
	else if (command === 'clean') chain.unsetAllMarks().clearNodes().run()
	else if (command === 'list-bullet') chain.toggleBulletList().run()
	else if (command === 'list-ordered') chain.toggleOrderedList().run()
	else if (command === 'blockquote') chain.toggleBlockquote().run()
	else if (command === 'code-block') chain.toggleCodeBlock().run()
	else if (command === 'horizontal-rule') chain.setHorizontalRule().run()
}

function isActive(name: string, attributes?: Record<string, unknown>): boolean {
	return editor.value?.isActive(name, attributes) ?? false
}

function editLink() {
	const currentEditor = editor.value
	if (!currentEditor || controlsDisabled.value || typeof window === 'undefined') return
	const currentHref = currentEditor.getAttributes('link').href as string | undefined
	const href = window.prompt('Enter link URL', currentHref ?? 'https://')
	if (href === null) return
	if (!href) {
		currentEditor.chain().focus().extendMarkRange('link').unsetLink().run()
		return
	}
	currentEditor.chain().focus().extendMarkRange('link').setLink({ href }).run()
}

function openFilePicker(kind: RichEditorUploadKind) {
	if (controlsDisabled.value) return
	if (kind === 'image') imageInput.value?.click()
	else if (kind === 'video') videoInput.value?.click()
	else attachmentInput.value?.click()
}

function handleFileSelection(event: Event, kind: RichEditorUploadKind) {
	const input = event.target as HTMLInputElement
	if (!editor.value || !input.files?.length) return
	void handleFiles(editor.value, Array.from(input.files), undefined, kind)
	input.value = ''
}

async function handleFiles(
	currentEditor: CoreEditor,
	files: File[],
	position?: number,
	forcedKind?: RichEditorUploadKind,
) {
	if (controlsDisabled.value) return
	let insertionPosition = position
	for (const file of files) {
		const kind = forcedKind ?? getUploadKind(file)
		const handler = getUploadHandler(kind)
		if (!handler) continue
		emit('upload', file)
		try {
			const url = await handler(file)
			if (isUnmounted || !url) continue
			insertUploadedFile(currentEditor, kind, url, file, insertionPosition)
			if (insertionPosition !== undefined) insertionPosition++
		} catch (error) {
			console.error(`Failed to upload ${kind}`, error)
		}
	}
}

function getUploadKind(file: File): RichEditorUploadKind {
	if (file.type.startsWith('image/')) return 'image'
	if (file.type.startsWith('video/')) return 'video'
	return 'attachment'
}

function getUploadHandler(kind: RichEditorUploadKind) {
	if (kind === 'image') return props.imageUploadHandler
	if (kind === 'video') return props.videoUploadHandler
	return props.attachmentUploadHandler
}
</script>

<template>
	<BaseInput
		:model-value="contentText"
		:dirty-value="props.modelValue"
		:validation-rules="rules"
		:use-validation="useValidation"
		:focus-function="() => editor?.commands.focus()"
		class="rich-text-editor"
	>
		<template #default="{ validate }">
			<div :class="cn('sicoco-rich-editor mb-1 rounded-sm', richEditorContainerVariants({ state: editorState }))">
				<div
					class="rich-editor-toolbar rounded-t flex flex-wrap items-center gap-1"
					:class="richEditorToolbarVariants({ state: editorState })"
					:data-state="editorState"
				>
					<RichEditorUndo v-if="visibilityMap.undo" :editor="editor" :disabled="controlsDisabled" />
					<RichEditorRedo v-if="visibilityMap.redo" :editor="editor" :disabled="controlsDisabled" class="mr-3" />
					<RichEditorHeader v-if="visibilityMap.header" :editor="editor" :disabled="controlsDisabled" class="mr-3" />
					<RichEditorAlignment v-if="visibilityMap.alignment" :editor="editor" :disabled="controlsDisabled" />
					<RichEditorColor v-if="visibilityMap.color" :editor="editor" :disabled="controlsDisabled" />

					<Tooltip v-if="visibilityMap.bold" trigger="hover">
						<template #trigger><button type="button" data-toolbar-item="bold" class="si-rt-text-bold text-title-sm" :class="{ 'is-active': isActive('bold') }" :disabled="controlsDisabled" @click="runCommand('bold')"></button></template>
						<TooltipContent variant="black">Bold (Ctrl+B)</TooltipContent>
					</Tooltip>
					<Tooltip v-if="visibilityMap.italic" trigger="hover">
						<template #trigger><button type="button" data-toolbar-item="italic" class="si-rt-text-italic text-title-sm" :class="{ 'is-active': isActive('italic') }" :disabled="controlsDisabled" @click="runCommand('italic')"></button></template>
						<TooltipContent variant="black">Italic (Ctrl+I)</TooltipContent>
					</Tooltip>
					<Tooltip v-if="visibilityMap.underline" trigger="hover">
						<template #trigger><button type="button" data-toolbar-item="underline" class="si-rt-text-underline text-title-sm" :class="{ 'is-active': isActive('underline') }" :disabled="controlsDisabled" @click="runCommand('underline')"></button></template>
						<TooltipContent variant="black">Underline (Ctrl+U)</TooltipContent>
					</Tooltip>
					<Tooltip v-if="visibilityMap.strike" trigger="hover">
						<template #trigger><button type="button" data-toolbar-item="strike" class="si-rt-text-strikethrough text-title-sm" :class="{ 'is-active': isActive('strike') }" :disabled="controlsDisabled" @click="runCommand('strike')"></button></template>
						<TooltipContent variant="black">Strikethrough (Alt+Shift+5)</TooltipContent>
					</Tooltip>
					<Tooltip v-if="visibilityMap.subscript" trigger="hover">
						<template #trigger><button type="button" data-toolbar-item="subscript" class="rich-editor-script" :class="{ 'is-active': isActive('subscript') }" :disabled="controlsDisabled" @click="runCommand('subscript')">x<sub>2</sub></button></template>
						<TooltipContent variant="black">Subscript (Ctrl+,)</TooltipContent>
					</Tooltip>
					<Tooltip v-if="visibilityMap.superscript" trigger="hover">
						<template #trigger><button type="button" data-toolbar-item="superscript" class="rich-editor-script" :class="{ 'is-active': isActive('superscript') }" :disabled="controlsDisabled" @click="runCommand('superscript')">x<sup>2</sup></button></template>
						<TooltipContent variant="black">Superscript (Ctrl+.)</TooltipContent>
					</Tooltip>
					<Tooltip v-if="visibilityMap.clean" trigger="hover">
						<template #trigger><button type="button" data-toolbar-item="clean" class="si-rt-text-clear-format text-title-sm mr-3" :disabled="controlsDisabled" @click="runCommand('clean')"></button></template>
						<TooltipContent variant="black">Clear Formatting (Ctrl+\)</TooltipContent>
					</Tooltip>
					<Tooltip v-if="visibilityMap['list-bullet']" trigger="hover">
						<template #trigger><button type="button" data-toolbar-item="list-bullet" class="si-rt-list-bullet text-title-sm" :class="{ 'is-active': isActive('bulletList') }" :disabled="controlsDisabled" @click="runCommand('list-bullet')"></button></template>
						<TooltipContent variant="black">Bullet List (Ctrl+Shift+8)</TooltipContent>
					</Tooltip>
					<Tooltip v-if="visibilityMap['list-ordered']" trigger="hover">
						<template #trigger><button type="button" data-toolbar-item="list-ordered" class="si-rt-list-numbered text-title-sm mr-3" :class="{ 'is-active': isActive('orderedList') }" :disabled="controlsDisabled" @click="runCommand('list-ordered')"></button></template>
						<TooltipContent variant="black">Ordered List (Ctrl+Shift+7)</TooltipContent>
					</Tooltip>
					<Tooltip v-if="visibilityMap.link" trigger="hover">
						<template #trigger><button type="button" data-toolbar-item="link" class="si-rt-link text-title-sm" :class="{ 'is-active': isActive('link') }" :disabled="controlsDisabled" @click="editLink"></button></template>
						<TooltipContent variant="black">Enter Link (Ctrl+K)</TooltipContent>
					</Tooltip>
					<Tooltip v-if="visibilityMap.image" trigger="hover">
						<template #trigger><button type="button" data-toolbar-item="image" class="si-rt-image text-title-sm" :disabled="controlsDisabled" @click="openFilePicker('image')"></button></template>
						<TooltipContent variant="black">Insert Image</TooltipContent>
					</Tooltip>
					<Tooltip v-if="visibilityMap.video" trigger="hover">
						<template #trigger><button type="button" data-toolbar-item="video" class="si-video text-title-sm" :disabled="controlsDisabled" @click="openFilePicker('video')"></button></template>
						<TooltipContent variant="black">Insert Video</TooltipContent>
					</Tooltip>
					<Tooltip v-if="visibilityMap.attachment" trigger="hover">
						<template #trigger><button type="button" data-toolbar-item="attachment" class="text-label-lg" :disabled="controlsDisabled" @click="openFilePicker('attachment')"><i class="si-attachment" /></button></template>
						<TooltipContent variant="black">Insert Attachment</TooltipContent>
					</Tooltip>
					<RichEditorTable v-if="visibilityMap.table" :editor="editor" :disabled="controlsDisabled" class="mr-3" />
					<Tooltip v-if="visibilityMap.blockquote" trigger="hover">
						<template #trigger><button type="button" data-toolbar-item="blockquote" class="si-rt-quotes text-title-sm" :class="{ 'is-active': isActive('blockquote') }" :disabled="controlsDisabled" @click="runCommand('blockquote')"></button></template>
						<TooltipContent variant="black">Blockquote</TooltipContent>
					</Tooltip>
					<Tooltip v-if="visibilityMap['code-block']" trigger="hover">
						<template #trigger><button type="button" data-toolbar-item="code-block" class="si-rt-code text-title-sm" :class="{ 'is-active': isActive('codeBlock') }" :disabled="controlsDisabled" @click="runCommand('code-block')"></button></template>
						<TooltipContent variant="black">Code Block</TooltipContent>
					</Tooltip>
					<Tooltip v-if="visibilityMap['horizontal-rule']" trigger="hover">
						<template #trigger><button type="button" data-toolbar-item="horizontal-rule" class="si-rt-horizontal-rule text-title-sm" :disabled="controlsDisabled" @click="runCommand('horizontal-rule')"></button></template>
						<TooltipContent variant="black">Horizontal Line</TooltipContent>
					</Tooltip>
				</div>

				<EditorContent
					:editor="editor"
					:data-cy="dataCy"
					:data-testid="props.dataTestid ?? dataCy"
					class="rounded-b"
					:class="richEditorVariants({ state: editorState })"
					@input="validate"
				/>
				<input ref="imageInput" class="sr-only" type="file" accept="image/png,image/jpeg,image/gif,image/bmp,image/webp" multiple @change="handleFileSelection($event, 'image')" />
				<input ref="videoInput" class="sr-only" type="file" accept="video/mp4,video/webm,video/ogg" multiple @change="handleFileSelection($event, 'video')" />
				<input ref="attachmentInput" class="sr-only" type="file" multiple @change="handleFileSelection($event, 'attachment')" />
			</div>
		</template>
		<template #errors="{ validation }">
			<RichEditorErrorMessage :validation="validation">
				<template #required><slot name="required" /></template>
				<template #maxlength><slot name="maxlength" /></template>
			</RichEditorErrorMessage>
		</template>
		<template v-if="slots.hint" #hint><slot name="hint" /></template>
		<template #counter>
			<span v-if="props.maxlength && !props.readonly && !props.disabled" class="text-caption-md text-neutral-700">
				{{ contentLength }}/{{ props.maxlength }}
			</span>
		</template>
	</BaseInput>
</template>

<style>
@reference "../../config/tailwind.css";

.sicoco-rich-editor {
	@apply border border-neutral-400 text-neutral-950 dark:text-neutral-500;
}

.rich-text-editor.input__has-error .sicoco-rich-editor {
	@apply shadow-danger border-danger-500!;
}

.rich-editor-toolbar {
	@apply border-b border-neutral-400 p-2;
}

.rich-editor-toolbar button {
	@apply rounded-xs h-7 w-7 min-w-7 p-1 flex items-center justify-center leading-none;
}

.rich-editor-toolbar [role="combobox"] {
	@apply rounded-xs h-7 min-w-7 p-1 flex items-center justify-center leading-none;
}

.rich-editor-toolbar .tooltip-trigger-wrapper,
.rich-editor-toolbar .tooltip-trigger,
.rich-editor-toolbar .rich-editor-toolbar-control {
	display: flex;
	height: 28px;
	align-items: center;
	justify-content: center;
	line-height: 0;
}

.rich-editor-toolbar button::before,
.rich-editor-toolbar button > i::before {
	display: block;
	line-height: 1;
}

.rich-editor-toolbar .rich-editor-script {
	font-size: 16px;
}

.rich-editor-toolbar .rich-editor-script sub,
.rich-editor-toolbar .rich-editor-script sup {
	font-size: 10px;
	line-height: 0;
	position: relative;
	vertical-align: baseline;
}

.rich-editor-toolbar .rich-editor-script sub {
	bottom: -0.25em;
}

.rich-editor-toolbar .rich-editor-script sup {
	top: -0.45em;
}

.rich-editor-toolbar[data-state="default"] button:not(:disabled):hover {
	@apply bg-primary-50 text-neutral-950;
}

.rich-editor-toolbar[data-state="default"] button.is-active {
	@apply bg-primary-500 text-neutral-50;
}

.rich-editor-toolbar button:disabled {
	@apply cursor-not-allowed opacity-50;
}

.rich-editor-toolbar:not([data-state="default"]),
.rich-editor-toolbar:not([data-state="default"]) * {
	cursor: not-allowed;
}

.sicoco-rich-editor-content {
	@apply min-h-28 h-75 overflow-y-auto p-3 text-body-md outline-none;
}

.sicoco-rich-editor-content.ProseMirror p.is-editor-empty:first-child::before {
	@apply text-neutral-600 dark:text-neutral-500;
	content: attr(data-placeholder);
	float: left;
	height: 0;
	pointer-events: none;
}

.sicoco-rich-editor-content a {
	@apply text-primary-500 underline;
}

.sicoco-rich-editor-content hr {
	@apply border-0 border-t border-neutral-950 my-4;
}

.sicoco-rich-editor-content blockquote {
	@apply my-1.25 border-l-4 border-main pl-4;
}

.sicoco-rich-editor-content pre {
	@apply my-1.25 overflow-x-auto rounded-sm bg-neutral-950 px-2.5 py-1.25 font-mono text-white whitespace-pre-wrap;
}

.sicoco-rich-editor-content table {
	@apply border-collapse border border-main;
}

.sicoco-rich-editor-content ol,
.sicoco-rich-editor-content ul {
	--list-current: var(--list-next, decimal);
	--list-second: var(--list-next-second, lower-alpha);
	--list-third: var(--list-next-third, lower-roman);
	list-style-position: outside;
	padding-inline-start: 3em;
}

.sicoco-rich-editor-content ol > li,
.sicoco-rich-editor-content ul > li {
	--list-next: var(--list-second);
	--list-next-second: var(--list-third);
	--list-next-third: var(--list-current);
}

.sicoco-rich-editor-content ol {
	list-style-type: var(--list-current);
}

.sicoco-rich-editor-content ul {
	list-style-type: disc;
}

.sicoco-rich-editor-content th,
.sicoco-rich-editor-content td {
	@apply border border-main px-2 py-1;
}

.sicoco-rich-editor-content h1 { @apply text-heading-xl font-bold; }
.sicoco-rich-editor-content h2 { @apply text-heading-lg font-bold; }
.sicoco-rich-editor-content h3 { @apply text-heading-md font-bold; }
.sicoco-rich-editor-content h4 { @apply text-heading-sm font-semibold; }
.sicoco-rich-editor-content h5 { @apply text-title-lg font-semibold; }
.sicoco-rich-editor-content h6 { @apply text-title-md font-semibold; }
</style>
