import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import RichTextEditor from '../lib/components/rich-editor/RichTextEditor.vue'
import { RICH_EDITOR_KEYBOARD_BINDINGS } from '../lib/components/rich-editor/keyboard-bindings'

const globalStubs = {
	Tooltip: {
		template: '<div><slot name="trigger" /><slot /></div>',
	},
	TooltipContent: {
		template: '<div><slot /></div>',
	},
}

describe('RichTextEditor.vue - keyboard shortcut tooltips', () => {
	it('shows Alt+Shift+5 hint for strikethrough', () => {
		const wrapper = mount(RichTextEditor, { global: { stubs: globalStubs } })
		expect(wrapper.text()).toContain('Strikethrough (Alt+Shift+5)')
	})

	it('shows Ctrl+, hint for subscript', () => {
		const wrapper = mount(RichTextEditor, { global: { stubs: globalStubs } })
		expect(wrapper.text()).toContain('Subscript (Ctrl+,)')
	})

	it('shows Ctrl+. hint for superscript', () => {
		const wrapper = mount(RichTextEditor, { global: { stubs: globalStubs } })
		expect(wrapper.text()).toContain('Superscript (Ctrl+.)')
	})

	it('shows Ctrl+\\ hint for clear formatting', () => {
		const wrapper = mount(RichTextEditor, { global: { stubs: globalStubs } })
		expect(wrapper.text()).toContain('Clear Formatting (Ctrl+\\)')
	})

	it('keeps ordered list tooltip at Ctrl+Shift+7', () => {
		const wrapper = mount(RichTextEditor, { global: { stubs: globalStubs } })
		expect(wrapper.text()).toContain('Ordered List (Ctrl+Shift+7)')
	})

	it('keeps bullet list tooltip at Ctrl+Shift+8', () => {
		const wrapper = mount(RichTextEditor, { global: { stubs: globalStubs } })
		expect(wrapper.text()).toContain('Bullet List (Ctrl+Shift+8)')
	})

	it('does not show the old strike shortcut hint', () => {
		const wrapper = mount(RichTextEditor, { global: { stubs: globalStubs } })
		expect(wrapper.text()).not.toContain('Strikethrough (Ctrl+Shift+X)')
	})

	it('does not show the old subscript shortcut hint', () => {
		const wrapper = mount(RichTextEditor, { global: { stubs: globalStubs } })
		expect(wrapper.text()).not.toContain('Subscript (Ctrl+Shift+<)')
	})

	it('does not show the old superscript shortcut hint', () => {
		const wrapper = mount(RichTextEditor, { global: { stubs: globalStubs } })
		expect(wrapper.text()).not.toContain('Superscript (Ctrl+Shift+>)')
	})

	it('does not show the old clear formatting shortcut hint', () => {
		const wrapper = mount(RichTextEditor, { global: { stubs: globalStubs } })
		expect(wrapper.text()).not.toContain(
			'Clear Formatting (Ctrl+Shift+Space)',
		)
	})
})

describe('Tiptap keyboard shortcut contract', () => {
	it('keeps the deprecated formatting binding shape for deep imports', () => {
		expect(RICH_EDITOR_KEYBOARD_BINDINGS.strike.key).toBe(53)
		expect(RICH_EDITOR_KEYBOARD_BINDINGS.strike.altKey).toBe(true)
		expect(RICH_EDITOR_KEYBOARD_BINDINGS.subscript.key).toBe(',')
		expect(RICH_EDITOR_KEYBOARD_BINDINGS.superscript.key).toBe('.')
		expect(RICH_EDITOR_KEYBOARD_BINDINGS.clean.key).toBe('\\')
	})

	it('keeps the deprecated alignment and list binding shape', () => {
		expect(RICH_EDITOR_KEYBOARD_BINDINGS['align-left'].key).toBe('L')
		expect(RICH_EDITOR_KEYBOARD_BINDINGS['align-center'].key).toBe('E')
		expect(RICH_EDITOR_KEYBOARD_BINDINGS['align-right'].key).toBe('R')
		expect(RICH_EDITOR_KEYBOARD_BINDINGS['align-justify'].key).toBe('J')
		expect(RICH_EDITOR_KEYBOARD_BINDINGS['list-ordered'].key).toBe(55)
		expect(RICH_EDITOR_KEYBOARD_BINDINGS['list-bullet'].key).toBe(56)
	})
})
