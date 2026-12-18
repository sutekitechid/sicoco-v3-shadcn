interface LegacyKeyboardEditor {
	getSelection: () => { index: number; length: number } | null
	getFormat: (range: { index: number; length: number }) => Record<string, unknown>
	format: (name: string, value: unknown, source: string) => void
	removeFormat: (index: number, length: number, source: string) => void
}

type LegacyKeyboardContext = { quill: LegacyKeyboardEditor }

/** @deprecated Keyboard shortcuts are configured internally by RichTextEditor. */
export const RICH_EDITOR_KEYBOARD_BINDINGS = {
	strike: {
		key: 53,
		altKey: true,
		shiftKey: true,
		handler: function (this: LegacyKeyboardContext) {
			const range = this.quill.getSelection()
			if (!range) return true
			const format = this.quill.getFormat(range)
			this.quill.format('strike', !format.strike, 'user')
			return false
		},
	},
	subscript: {
		key: ',',
		shortKey: true,
		handler: function (this: LegacyKeyboardContext) {
			this.quill.format('script', 'sub', 'user')
			return false
		},
	},
	superscript: {
		key: '.',
		shortKey: true,
		handler: function (this: LegacyKeyboardContext) {
			this.quill.format('script', 'super', 'user')
			return false
		},
	},
	clean: {
		key: '\\',
		shortKey: true,
		handler: function (this: LegacyKeyboardContext) {
			const range = this.quill.getSelection()
			if (!range || range.length === 0) return true
			this.quill.removeFormat(range.index, range.length, 'user')
			return false
		},
	},
	'align-left': legacyFormatBinding('L', 'align', false),
	'align-center': legacyFormatBinding('E', 'align', 'center'),
	'align-right': legacyFormatBinding('R', 'align', 'right'),
	'align-justify': legacyFormatBinding('J', 'align', 'justify'),
	'list-ordered': legacyFormatBinding(55, 'list', 'ordered'),
	'list-bullet': legacyFormatBinding(56, 'list', 'bullet'),
} as const

function legacyFormatBinding(key: string | number, name: string, value: unknown) {
	return {
		key,
		shortKey: true,
		shiftKey: true,
		handler: function (this: LegacyKeyboardContext) {
			this.quill.format(name, value, 'user')
			return false
		},
	}
}
