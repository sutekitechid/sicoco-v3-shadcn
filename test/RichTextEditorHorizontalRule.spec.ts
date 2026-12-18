import { Editor } from '@tiptap/core'
import { afterEach, describe, expect, it } from 'vitest'
import { createRichEditorExtensions } from '../lib/components/rich-editor/extensions/rich-editor-extensions'
import { RICH_EDITOR_TOOLBAR_ITEMS } from '../lib/components/rich-editor'

let editor: Editor | undefined

afterEach(() => editor?.destroy())

describe('RichTextEditor horizontal rule', () => {
	it('inserts and reloads semantic horizontal rules', () => {
		editor = new Editor({
			content: '<p>Before</p>',
			extensions: createRichEditorExtensions({ placeholder: '', onFiles: () => undefined }),
		})

		editor.commands.setHorizontalRule()
		const html = editor.getHTML()
		expect(html).toContain('<hr>')

		editor.commands.setContent(html)
		expect(editor.getHTML()).toContain('<hr>')
	})

	it('keeps horizontal-rule in the public toolbar contract', () => {
		expect(RICH_EDITOR_TOOLBAR_ITEMS).toContain('horizontal-rule')
	})
})
