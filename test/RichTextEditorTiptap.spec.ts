import { flushPromises, mount } from '@vue/test-utils'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { describe, expect, it, vi } from 'vitest'
import RichTextEditor from '../lib/components/rich-editor/RichTextEditor.vue'

const editorSource = readFileSync(
	resolve(__dirname, '../lib/components/rich-editor/RichTextEditor.vue'),
	'utf-8',
)

describe('RichTextEditor Tiptap behavior', () => {
	it('renders initial content and follows external model updates', async () => {
		const wrapper = mount(RichTextEditor, {
			props: { modelValue: '<p>Initial</p>', toolbarItems: ['bold'] },
		})
		await flushPromises()

		expect(wrapper.find('[data-rich-editor-content]').html()).toContain('Initial')
		await wrapper.setProps({ modelValue: '<p>Updated</p>' })
		expect(wrapper.find('[data-rich-editor-content]').html()).toContain('Updated')
	})

	it('restores ordered and bullet list markers removed by Tailwind preflight', async () => {
		const wrapper = mount(RichTextEditor, {
			props: {
				modelValue: '<ol><li><p>First</p><ol><li><p>Nested</p></li></ol></li></ol><ul><li><p>Bullet</p></li></ul>',
				toolbarItems: ['list-ordered', 'list-bullet'],
			},
		})
		await flushPromises()

		expect(wrapper.find('[data-rich-editor-content] ol').exists()).toBe(true)
		expect(wrapper.find('[data-rich-editor-content] ul').exists()).toBe(true)
		expect(editorSource).toContain('list-style-type: var(--list-current)')
		expect(editorSource).toContain('list-style-type: disc')
		expect(editorSource).toContain('padding-inline-start: 3em')
	})

	it('emits focus and blur and prevents editing when readonly', async () => {
		const wrapper = mount(RichTextEditor, {
			props: { readonly: true, toolbarItems: ['bold'] },
		})
		await flushPromises()
		const content = wrapper.find('[data-rich-editor-content]')

		expect(content.attributes('contenteditable')).toBe('false')
		await content.trigger('focus')
		await content.trigger('blur')
		expect(wrapper.emitted('focus')).toHaveLength(1)
		expect(wrapper.emitted('blur')).toHaveLength(1)
		expect(wrapper.get('[data-toolbar-item="bold"]').attributes('disabled')).toBeDefined()
	})

	it('uploads an image and emits semantic HTML', async () => {
		const upload = vi.fn().mockResolvedValue('https://example.com/image.png')
		const wrapper = mount(RichTextEditor, {
			props: {
				modelValue: '',
				toolbarItems: ['image'],
				imageUploadHandler: upload,
			},
		})
		await flushPromises()
		const input = wrapper.get('input[accept^="image/png"]')
		const file = new File(['image'], 'photo.png', { type: 'image/png' })
		Object.defineProperty(input.element, 'files', { value: [file] })
		await input.trigger('change')
		await flushPromises()

		expect(upload).toHaveBeenCalledWith(file)
		expect(wrapper.emitted('upload')?.[0]).toEqual([file])
		const updates = wrapper.emitted('update:modelValue') ?? []
		expect(updates.some(([html]) => String(html).includes('<img src="https://example.com/image.png"'))).toBe(true)
	})

	it('uses the attachment handler even when the attachment is an image', async () => {
		const upload = vi.fn().mockResolvedValue('https://example.com/photo.png')
		const wrapper = mount(RichTextEditor, {
			props: {
				toolbarItems: ['attachment'],
				attachmentUploadHandler: upload,
			},
		})
		await flushPromises()
		const input = wrapper.get('input[type="file"]:not([accept])')
		const file = new File(['image'], 'photo.png', { type: 'image/png' })
		Object.defineProperty(input.element, 'files', { value: [file] })
		await input.trigger('change')
		await flushPromises()

		expect(upload).toHaveBeenCalledWith(file)
		const updates = wrapper.emitted('update:modelValue') ?? []
		expect(updates.some(([html]) => String(html).includes('data-attachment'))).toBe(true)
		expect(updates.some(([html]) => String(html).includes('photo.png'))).toBe(true)
	})
})
