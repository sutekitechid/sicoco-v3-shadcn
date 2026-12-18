import { existsSync, readFileSync } from 'fs'
import { resolve } from 'path'
import { describe, expect, it } from 'vitest'

const editorPath = resolve(__dirname, '../lib/components/rich-editor/RichTextEditor.vue')
const oldComposablePath = resolve(
	__dirname,
	'../lib/components/rich-editor/composables/use-rich-editor-quill-tooltip.ts',
)

describe('RichTextEditor Tiptap migration', () => {
	it('uses the Tiptap Vue editor and stable content selector', () => {
		const source = readFileSync(editorPath, 'utf-8')
		expect(source).toContain("from '@tiptap/vue-3'")
		expect(source).toContain("'data-rich-editor-content': ''")
	})

	it('removes the Quill tooltip adapter', () => {
		expect(existsSync(oldComposablePath)).toBe(false)
	})
})
