import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import RichTextEditor from '../lib/components/rich-editor/RichTextEditor.vue'

describe('RichTextEditor.vue - toolbarItems prop', () => {
	it('renders all toolbar items when toolbarItems is not provided', () => {
		const wrapper = mount(RichTextEditor)

		expect(wrapper.find('[data-toolbar-item="bold"]').exists()).toBe(true)
		expect(wrapper.find('[data-toolbar-item="italic"]').exists()).toBe(true)
		expect(wrapper.find('[data-toolbar-item="underline"]').exists()).toBe(true)
		expect(wrapper.find('[data-toolbar-item="strike"]').exists()).toBe(true)
		expect(wrapper.find('[data-toolbar-item="link"]').exists()).toBe(true)
		expect(wrapper.find('[data-toolbar-item="clean"]').exists()).toBe(true)
		expect(wrapper.find('[data-toolbar-item="blockquote"]').exists()).toBe(true)
		expect(wrapper.find('[data-toolbar-item="code-block"]').exists()).toBe(true)
		expect(wrapper.find('.rich-editor-undo').exists()).toBe(true)
		expect(wrapper.find('.rich-editor-redo').exists()).toBe(true)
	})

	it('renders all toolbar items when toolbarItems is an empty array', () => {
		const wrapper = mount(RichTextEditor, {
			props: { toolbarItems: [] },
		})

		expect(wrapper.find('[data-toolbar-item="bold"]').exists()).toBe(true)
		expect(wrapper.find('[data-toolbar-item="italic"]').exists()).toBe(true)
		expect(wrapper.find('[data-toolbar-item="underline"]').exists()).toBe(true)
		expect(wrapper.find('[data-toolbar-item="strike"]').exists()).toBe(true)
		expect(wrapper.find('[data-toolbar-item="link"]').exists()).toBe(true)
		expect(wrapper.find('[data-toolbar-item="clean"]').exists()).toBe(true)
		expect(wrapper.find('[data-toolbar-item="blockquote"]').exists()).toBe(true)
		expect(wrapper.find('[data-toolbar-item="code-block"]').exists()).toBe(true)
	})

	it('hides items not in the toolbarItems whitelist', () => {
		const wrapper = mount(RichTextEditor, {
			props: { toolbarItems: ['undo', 'redo', 'bold'] },
		})

		expect(wrapper.find('[data-toolbar-item="bold"]').exists()).toBe(true)
		expect(wrapper.find('.rich-editor-undo').exists()).toBe(true)
		expect(wrapper.find('.rich-editor-redo').exists()).toBe(true)

		expect(wrapper.find('[data-toolbar-item="italic"]').exists()).toBe(false)
		expect(wrapper.find('[data-toolbar-item="underline"]').exists()).toBe(false)
		expect(wrapper.find('[data-toolbar-item="strike"]').exists()).toBe(false)
		expect(wrapper.find('[data-toolbar-item="link"]').exists()).toBe(false)
		expect(wrapper.find('[data-toolbar-item="clean"]').exists()).toBe(false)
		expect(wrapper.find('[data-toolbar-item="blockquote"]').exists()).toBe(false)
		expect(wrapper.find('[data-toolbar-item="code-block"]').exists()).toBe(false)
	})

	it('handles a single item whitelist', () => {
		const wrapper = mount(RichTextEditor, {
			props: { toolbarItems: ['bold'] },
		})

		expect(wrapper.find('[data-toolbar-item="bold"]').exists()).toBe(true)
		expect(wrapper.find('[data-toolbar-item="italic"]').exists()).toBe(false)
		expect(wrapper.find('.rich-editor-undo').exists()).toBe(false)
	})

	it('toggles subscript and superscript independently', () => {
		const wrapperSub = mount(RichTextEditor, {
			props: { toolbarItems: ['subscript'] },
		})
		expect(wrapperSub.find('[data-toolbar-item="subscript"]').exists()).toBe(true)
		expect(wrapperSub.find('[data-toolbar-item="superscript"]').exists()).toBe(false)

		const wrapperSuper = mount(RichTextEditor, {
			props: { toolbarItems: ['superscript'] },
		})
		expect(wrapperSuper.find('[data-toolbar-item="subscript"]').exists()).toBe(false)
		expect(wrapperSuper.find('[data-toolbar-item="superscript"]').exists()).toBe(true)
	})

	it('toggles ordered and bullet list independently', () => {
		const wrapper = mount(RichTextEditor, {
			props: { toolbarItems: ['list-ordered'] },
		})

		expect(wrapper.find('[data-toolbar-item="list-ordered"]').exists()).toBe(true)
		expect(wrapper.find('[data-toolbar-item="list-bullet"]').exists()).toBe(false)
	})

	it('controls attachment items individually even when attachmentsToolbar is false', () => {
		const wrapper = mount(RichTextEditor, {
			props: {
				toolbarItems: ['image'],
			},
		})

		expect(wrapper.find('[data-toolbar-item="image"]').exists()).toBe(true)
		expect(wrapper.find('[data-toolbar-item="video"]').exists()).toBe(false)
		expect(wrapper.find('[data-toolbar-item="attachment"]').exists()).toBe(false)
	})

	it('uses an available icon font glyph for video', () => {
		const wrapper = mount(RichTextEditor, {
			props: { toolbarItems: ['video'] },
		})

		expect(wrapper.get('[data-toolbar-item="video"]').classes()).toContain('si-video')
	})

	it('reactive: updates visibility when toolbarItems prop changes', async () => {
		const wrapper = mount(RichTextEditor, {
			props: { toolbarItems: ['bold'] },
		})

		expect(wrapper.find('[data-toolbar-item="bold"]').exists()).toBe(true)
		expect(wrapper.find('[data-toolbar-item="italic"]').exists()).toBe(false)

		await wrapper.setProps({ toolbarItems: ['italic'] })

		expect(wrapper.find('[data-toolbar-item="bold"]').exists()).toBe(false)
		expect(wrapper.find('[data-toolbar-item="italic"]').exists()).toBe(true)
	})
})
