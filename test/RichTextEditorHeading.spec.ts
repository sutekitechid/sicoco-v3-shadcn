import { Editor } from '@tiptap/core'
import { afterEach, describe, expect, it } from 'vitest'
import { createRichEditorExtensions } from '../lib/components/rich-editor/extensions/rich-editor-extensions'

let editor: Editor | undefined

afterEach(() => editor?.destroy())

describe('RichTextEditor headings', () => {
	it('supports all six heading levels and semantic HTML', () => {
		editor = createEditor('<p>Heading</p>')

		for (let level = 1; level <= 6; level++) {
			editor.commands.setParagraph()
			editor.commands.toggleHeading({ level: level as 1 | 2 | 3 | 4 | 5 | 6 })
			expect(editor.getHTML()).toContain(`<h${level}>Heading</h${level}>`)
		}
	})

	it('loads legacy Quill alignment and indentation', () => {
		editor = createEditor('<h2 class="ql-align-right">Title</h2><p class="ql-indent-2">Body</p>')

		expect(editor.getHTML()).toContain('<h2 style="text-align: right;">Title</h2>')
		expect(editor.getHTML()).toContain('<p style="padding-left: 6em;">Body</p>')
	})
})

function createEditor(content: string) {
	return new Editor({
		content,
		extensions: createRichEditorExtensions({
			placeholder: '',
			onFiles: () => undefined,
		}),
	})
}
