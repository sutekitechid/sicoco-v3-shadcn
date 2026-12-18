import { Extension, Node, mergeAttributes, type Editor } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import Link from '@tiptap/extension-link'
import Underline from '@tiptap/extension-underline'
import { TextStyle } from '@tiptap/extension-text-style'
import Color from '@tiptap/extension-color'
import TextAlign from '@tiptap/extension-text-align'
import Subscript from '@tiptap/extension-subscript'
import Superscript from '@tiptap/extension-superscript'
import Placeholder from '@tiptap/extension-placeholder'
import CharacterCount from '@tiptap/extension-character-count'
import { TableKit } from '@tiptap/extension-table'
import Image from '@tiptap/extension-image'
import FileHandler from '@tiptap/extension-file-handler'

export type RichEditorUploadKind = 'image' | 'video' | 'attachment'

export interface RichEditorExtensionOptions {
	placeholder: string
	maxlength?: number
	onFiles: (editor: Editor, files: File[], position?: number) => void
}

const Video = Node.create({
	name: 'video',
	group: 'block',
	atom: true,
	draggable: true,

	addAttributes() {
		return {
			src: { default: null },
			controls: { default: true },
			preload: { default: 'metadata' },
		}
	},

	parseHTML() {
		return [{ tag: 'video[src]' }]
	},

	renderHTML({ HTMLAttributes }) {
		return ['video', mergeAttributes(HTMLAttributes)]
	},
})

const Attachment = Node.create({
	name: 'attachment',
	group: 'inline',
	inline: true,
	atom: true,

	addAttributes() {
		return {
			href: { default: null },
			name: { default: 'Attachment' },
		}
	},

	parseHTML() {
		return [{ tag: 'a[data-attachment]' }]
	},

	renderHTML({ HTMLAttributes }) {
		return [
			'a',
			mergeAttributes(HTMLAttributes, {
				'data-attachment': '',
				target: '_blank',
				rel: 'noopener noreferrer',
			}),
			HTMLAttributes.name,
		]
	},
})

const LegacyQuillFormatting = Extension.create({
	name: 'legacyQuillFormatting',

	addGlobalAttributes() {
		return [
			{
				types: ['paragraph', 'heading'],
				attributes: {
					textAlign: {
						default: null,
						parseHTML: element => {
							const legacyAlignment = element.className.match(/(?:^|\s)ql-align-(center|right|justify)(?:\s|$)/)?.[1]
							return element.style.textAlign || legacyAlignment || null
						},
						renderHTML: attributes => attributes.textAlign
							? { style: `text-align: ${attributes.textAlign}` }
							: {},
					},
					indent: {
						default: null,
						parseHTML: element => {
							const match = element.className.match(/(?:^|\s)ql-indent-([1-8])(?:\s|$)/)
							return match ? Number(match[1]) : null
						},
						renderHTML: attributes => {
							if (!attributes.indent) return {}
							return { style: `padding-left: ${attributes.indent * 3}em` }
						},
					},
					direction: {
						default: null,
						parseHTML: element => element.classList.contains('ql-direction-rtl') ? 'rtl' : null,
						renderHTML: attributes => attributes.direction ? { dir: attributes.direction } : {},
					},
				},
			},
		]
	},
})

const KeyboardShortcuts = Extension.create({
	name: 'richEditorKeyboardShortcuts',

	addKeyboardShortcuts() {
		return {
			'Alt-Shift-5': () => this.editor.commands.toggleStrike(),
			'Mod-,': () => this.editor.commands.toggleSubscript(),
			'Mod-.': () => this.editor.commands.toggleSuperscript(),
			'Mod-\\': () => this.editor.chain().focus().unsetAllMarks().clearNodes().run(),
			'Mod-Shift-l': () => this.editor.commands.setTextAlign('left'),
			'Mod-Shift-e': () => this.editor.commands.setTextAlign('center'),
			'Mod-Shift-r': () => this.editor.commands.setTextAlign('right'),
			'Mod-Shift-j': () => this.editor.commands.setTextAlign('justify'),
			'Mod-Shift-7': () => this.editor.commands.toggleOrderedList(),
			'Mod-Shift-8': () => this.editor.commands.toggleBulletList(),
		}
	},
})

export function createRichEditorExtensions(options: RichEditorExtensionOptions) {
	return [
		StarterKit.configure({ link: false, underline: false }),
		Link.configure({
			autolink: true,
			openOnClick: false,
			HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer' },
		}),
		Underline,
		TextStyle,
		Color,
		TextAlign.configure({
			types: ['heading', 'paragraph'],
			alignments: ['left', 'center', 'right', 'justify'],
		}),
		Subscript,
		Superscript,
		Placeholder.configure({ placeholder: options.placeholder }),
		CharacterCount.configure({ limit: options.maxlength }),
		TableKit.configure({ table: { resizable: false } }),
		Image.configure({ allowBase64: true }),
		Video,
		Attachment,
		LegacyQuillFormatting,
		KeyboardShortcuts,
		FileHandler.configure({
			allowedMimeTypes: [
				'image/png',
				'image/jpeg',
				'image/gif',
				'image/bmp',
				'image/webp',
				'video/mp4',
				'video/webm',
				'video/ogg',
			],
			consumePasteEvent: true,
			onPaste: (editor, files) => options.onFiles(editor, files),
			onDrop: (editor, files, position) => options.onFiles(editor, files, position),
		}),
	]
}

export function insertUploadedFile(
	editor: Editor,
	kind: RichEditorUploadKind,
	url: string,
	file: File,
	position?: number,
) {
	const content = kind === 'image'
		? { type: 'image', attrs: { src: url, alt: file.name } }
		: kind === 'video'
			? { type: 'video', attrs: { src: url } }
			: { type: 'attachment', attrs: { href: url, name: file.name } }

	if (position === undefined) {
		editor.chain().focus().insertContent(content).run()
		return
	}

	editor.chain().focus().insertContentAt(position, content).run()
}
