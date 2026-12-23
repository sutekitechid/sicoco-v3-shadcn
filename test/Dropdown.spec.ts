import { flushPromises, mount } from '@vue/test-utils'
import { computed, defineComponent, Fragment, h, ref } from 'vue'
import { test, expect, it, vi } from 'vitest'
import Dropdown from '../lib/components/dropdown/Dropdown.vue'
import DropdownItem from '../lib/components/dropdown/DropdownItem.vue'
import DropdownSelectedItem from '../lib/components/dropdown/DropdownSelectedItem.vue'
import DropdownChevron from '../lib/components/dropdown/DropdownChevron.vue'
import Checkbox from '../lib/components/checkbox/Checkbox.vue'
import Input from '../lib/components/input/Input.vue'
import Button from '../lib/components/button/Button.vue'
import {
	selectMultipleOptions,
	selectSingleOption,
	getDropdownContentContainerWidth,
} from '../lib/components/dropdown/index.ts'
import DropdownContent from '../lib/components/dropdown/DropdownContent.vue'
import { EMPTY_DATA_MESSAGE_TEXT } from '../lib/components/empty-data-message'

test('shows the empty message only when the default slot has no content', async () => {
	const visible = ref(true)
	const wrapper = mount(Dropdown, {
		slots: {
			default: () => visible.value ? h('div', 'Custom content') : null,
		},
	})

	await wrapper.find('button').trigger('click')
	await flushPromises()
	expect(wrapper.text()).toContain('Custom content')
	expect(wrapper.text()).not.toContain(EMPTY_DATA_MESSAGE_TEXT)

	visible.value = false
	await flushPromises()
	expect(wrapper.text()).toContain(EMPTY_DATA_MESSAGE_TEXT)

	visible.value = true
	await flushPromises()
	expect(wrapper.text()).not.toContain(EMPTY_DATA_MESSAGE_TEXT)
	wrapper.unmount()
})

test('shows the empty message for an empty fragment', async () => {
	const wrapper = mount(Dropdown, {
		slots: { default: () => h(Fragment, []) },
	})

	await wrapper.find('button').trigger('click')
	await flushPromises()
	expect(wrapper.text()).toContain(EMPTY_DATA_MESSAGE_TEXT)
	wrapper.unmount()
})

test('should render class', () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: 'option1',
			class: 'test-class',
		},
	})

	expect(wrapper.exists()).toBe(true)

	const trigger = wrapper.find('button')
	expect(trigger.exists()).toBe(true)
	expect(trigger.classes()).toContain('test-class')
})

test('does not override the Button trigger styles', () => {
	const wrapper = mount(Dropdown, {
		props: { modelValue: 'option1' },
	})

	const trigger = wrapper.find('.dropdown__dropdown-trigger')
	const classes = trigger.classes()

	expect(classes).toContain('bg-white')
	expect(classes).not.toContain('focus:bg-primary-default')
})

test('focuses the default trigger button', () => {
	const wrapper = mount(Dropdown, {
		attachTo: document.body,
	})

	;(wrapper.vm as unknown as { focus: () => void }).focus()

	expect(document.activeElement).toBe(wrapper.find('button').element)
	wrapper.unmount()
})

test.each([
	['sm', 'h-9'],
	['md', 'h-12'],
	['lg', 'h-14'],
] as const)('renders the %s trigger size', (size, expectedClass) => {
	const wrapper = mount(Dropdown, {
		props: { size },
	})

	expect(wrapper.find('button').classes()).toContain(expectedClass)
})

it('should render placeholder correctly on trigger button', () => {
	const placeholderText = 'Select an option'
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: undefined,
			placeholder: placeholderText,
		},
	})

	expect(wrapper.html()).toContain(placeholderText)
})

test('renders the placeholder for an empty string value', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: '',
			placeholder: 'Select an option',
		},
	})

	await flushPromises()

	expect(wrapper.find('.dropdown__dropdown-trigger').text()).toContain(
		'Select an option',
	)
})

test('renders the placeholder for an empty multiple value', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: [],
			multiple: true,
			placeholder: 'Select options',
		},
	})

	await flushPromises()

	const trigger = wrapper.find('.dropdown__dropdown-trigger')
	expect(trigger.text()).toContain('Select options')
	expect(trigger.text()).not.toContain('[]')
})

test.each([
	{ modelValue: 'off-page-id', expected: 'off-page-id' },
	{ modelValue: 0, expected: '0' },
	{ modelValue: false, expected: 'false' },
])(
	'renders an off-page single value without an available option: $modelValue',
	async ({ modelValue, expected }) => {
		const wrapper = mount(Dropdown, {
			props: { modelValue, placeholder: 'Select an option' },
		})

		await flushPromises()

		expect(wrapper.find('.dropdown__dropdown-trigger').text()).toContain(expected)
		expect(wrapper.find('.dropdown__dropdown-trigger').text()).not.toContain(
			'Select an option',
		)
	},
)

test('uses keyLabel for an off-page object value', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: { id: 42, name: 'Off-page user' },
			keyLabel: 'name',
		},
	})

	await flushPromises()

	expect(wrapper.find('.dropdown__dropdown-trigger').text()).toContain(
		'Off-page user',
	)
})

test('stringifies an off-page object when keyLabel is unavailable', async () => {
	const wrapper = mount(Dropdown, {
		props: { modelValue: { id: 42, title: 'Off-page user' } },
	})

	await flushPromises()

	expect(wrapper.find('.dropdown__dropdown-trigger').text()).toContain(
		'{"id":42,"title":"Off-page user"}',
	)
})

test('uses valueFormatter before the rendered option label', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: 42,
			valueFormatter: value => `User ${value}`,
		},
		slots: {
			default: '<DropdownItem :value="42">Rendered option label</DropdownItem>',
		},
		global: { components: { DropdownItem } },
	})

	await flushPromises()

	const trigger = wrapper.find('.dropdown__dropdown-trigger')
	expect(trigger.text()).toContain('User 42')
	expect(trigger.text()).not.toContain('Rendered option label')
})

test('should render slot', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: 'option1',
		},
		slots: {
			default: `
        <DropdownItem value="option1">Option 1</DropdownItem>
        <DropdownItem value="option2">Option 2</DropdownItem>
      `,
		},
		global: {
			components: {
				DropdownItem,
			},
		},
	})

	await flushPromises()

	expect(wrapper.text()).toContain('Option 1')
	expect(wrapper.text()).toContain('Option 2')
})

test('should open and close dropdown when click', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: 'option1',
		},
		slots: {
			default: `
        <DropdownItem value="option1">Option 1</DropdownItem>
        <DropdownItem value="option2">Option 2</DropdownItem>
      `,
		},
		global: {
			components: {
				DropdownItem,
				DropdownContent,
			},
		},
	})

	await flushPromises()

	// Initially dropdown should be closed - DropdownContent should not exist
	let dropdownContent = wrapper.findComponent(DropdownContent)
	expect(dropdownContent.exists()).toBe(false)

	// Hidden div should exist for closed state
	const hiddenDiv = wrapper.find('.hidden')
	expect(hiddenDiv.exists()).toBe(true)

	const triggerButton = wrapper.find('.dropdown__dropdown-trigger')
	await triggerButton.trigger('click')
	await flushPromises()
})

test('should close another dropdown inside a parent that stops click propagation', async () => {
	const wrapper = mount(
		defineComponent({
			components: { Dropdown, DropdownItem },
			setup() {
				const firstValue = ref('')
				const secondValue = ref('')
				return { firstValue, secondValue }
			},
			template: `
				<div @click.stop>
					<Dropdown v-model="firstValue" placeholder="First">
						<DropdownItem value="first">First option</DropdownItem>
					</Dropdown>
					<Dropdown v-model="secondValue" placeholder="Second">
						<DropdownItem value="second">Second option</DropdownItem>
					</Dropdown>
				</div>
			`,
		}),
		{ attachTo: document.body },
	)

	const triggers = wrapper.findAll('.dropdown__dropdown-trigger')
	await triggers[0].trigger('click')
	await flushPromises()
	await triggers[1].trigger('click')
	await flushPromises()

	expect(wrapper.findAll('.dropdown__content')).toHaveLength(1)
	expect(wrapper.text()).toContain('Second option')

	wrapper.unmount()
})

test('should align content to start and adapt placement to viewport collisions by default', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: 'option1',
		},
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()

	const dropdownContent = wrapper.findComponent(DropdownContent)
	expect(dropdownContent.props('align')).toBe('start')
	expect(dropdownContent.props('avoidCollisions')).toBe(true)
	expect(dropdownContent.props('prioritizePosition')).toBe(true)
})

test('should emit select event when item is clicked', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: 'option1',
		},
		slots: {
			default: `
				<DropdownItem value="option2">Option 2</DropdownItem>
				<DropdownItem value="option1">Option 1</DropdownItem>`,
		},
		global: {
			components: {
				DropdownItem: DropdownItem,
			},
		},
	})

	const triggerButton = wrapper.find('.dropdown__dropdown-trigger')
	await triggerButton.trigger('click')
	await flushPromises()

	const item = wrapper.findComponent(DropdownItem)
	await item.trigger('click')

	expect(wrapper.emitted()).toHaveProperty('select')
	expect(wrapper.emitted('select')).toBeDefined()
	expect(wrapper.emitted('select')![0]).toEqual(['option2'])
})

test('should not open dropdown when disabled', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: 'option1',
			disabled: true,
		},
		global: {
			components: {
				DropdownContent,
			},
		},
	})

	const triggerButton = wrapper.find('.dropdown__dropdown-trigger')
	expect(triggerButton.attributes('disabled')).toBeDefined()
	expect(triggerButton.classes()).not.toContain('bg-disabled')
	expect(triggerButton.find('i').classes()).toContain('text-disabled')
	await triggerButton.trigger('click')

	// DropdownContent should not exist when disabled and not opened
	const dropdownContent = wrapper.findComponent(DropdownContent)
	expect(dropdownContent.exists()).toBe(false)

	// Hidden div should exist for closed state
	const hiddenDiv = wrapper.find('.hidden')
	expect(hiddenDiv.exists()).toBe(true)

	const chevron = wrapper.find('[data-cy="dropdown-chevron-closed"] i')
	expect(chevron.classes()).not.toContain('group-hover:text-neutral-50')
	expect(chevron.classes()).not.toContain('group-focus:text-neutral-50')
})

test('DropdownContent should not be available when dropdown is closed', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: 'option1',
		},
		slots: {
			default: `
				<DropdownItem value="option1">Option 1</DropdownItem>
				<DropdownItem value="option2">Option 2</DropdownItem>
			`,
		},
		global: {
			components: {
				DropdownItem,
				DropdownContent,
			},
		},
	})

	await flushPromises()

	// Initially, DropdownContent should not exist in DOM (closed state)
	let dropdownContent = wrapper.findComponent(DropdownContent)
	expect(dropdownContent.exists()).toBe(false)

	// But hidden div with slot content should exist
	const hiddenDiv = wrapper.find('.hidden')
	expect(hiddenDiv.exists()).toBe(true)
	expect(hiddenDiv.text()).toContain('Option 1')
	expect(hiddenDiv.text()).toContain('Option 2')

	// Open dropdown
	const triggerButton = wrapper.find('.dropdown__dropdown-trigger')
	await triggerButton.trigger('click')

	// Now DropdownContent should exist
	dropdownContent = wrapper.findComponent(DropdownContent)
	expect(dropdownContent.exists()).toBe(true)

	// And hidden div should no longer exist (v-if/v-else logic)
	const hiddenDivAfterOpen = wrapper.find('.hidden')
	expect(hiddenDivAfterOpen.exists()).toBe(false)
})

test('dropdown should be required', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: undefined,
			required: true,
		},
		slots: {
			required:
				'<template #required="{ validation }"><p v-if="validation.required.$invalid">harus di isi</p> </template>',
		},
	})
	const triggerButton = wrapper.find('.dropdown__dropdown-trigger')
	await triggerButton.trigger('click')
	await flushPromises()
	expect(wrapper.html()).toContain('harus di isi')
})

test('dropdown have custom validators', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: 'option1',
			customValidators: { checkValue: value => value === 'option2' },
		},
		slots: {
			errors:
				'<template #errors="{ validation }"><p v-if="validation.checkValue.$invalid">Value bukan option2</p></template>',
		},
	})
	const triggerButton = wrapper.find('.dropdown__dropdown-trigger')
	await triggerButton.trigger('click')
	await flushPromises()
	expect(wrapper.html()).toContain('Value bukan option2')
})

test('should display search input when searchable true', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: [],
			searchable: true,
		},
		global: {
			stubs: {
				Input,
			},
		},
	})

	const triggerButton = wrapper.find('.dropdown__dropdown-trigger')
	await triggerButton.trigger('click')
	await flushPromises()

	const searchInput = wrapper.findComponent(Input)
	expect(searchInput.exists()).toBe(true)
})

test('should display checkbox when multiple are true', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: [],
			multiple: true,
		},
		global: {
			stubs: {
				Checkbox,
			},
		},
	})

	const triggerButton = wrapper.find('.dropdown__dropdown-trigger')
	await triggerButton.trigger('click')
	await flushPromises()

	const checkbox = wrapper.findComponent(Checkbox)
	expect(checkbox.exists()).toBe(true)
})

test('should emit search event with correct value', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: '',
			searchable: true,
		},
		global: {
			stubs: {
				Input,
			},
		},
	})

	const triggerButton = wrapper.find('.dropdown__dropdown-trigger')
	await triggerButton.trigger('click')
	await flushPromises()

	const searchInput = wrapper.findComponent(Input)
	const searchValue = 'testing'
	await searchInput.setValue(searchValue)

	expect(wrapper.emitted('typing')).toBeTruthy()
	expect(wrapper.emitted('typing')?.[0]).toEqual([searchValue])
})

test('should emit an empty search value when the search input is cleared', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: '',
			searchable: true,
		},
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()

	const searchInput = wrapper.findComponent(Input)
	await searchInput.setValue('testing')
	await searchInput.find('[aria-label="Clear input"]').trigger('click')

	expect(wrapper.emitted('typing')?.at(-1)).toEqual([''])
})

test('renders an empty-search slot with the typed query when no options remain', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: '',
			searchable: true,
		},
		slots: {
			'empty-search': `
				<template #empty-search="{ query }">
					<p class="empty-search">No results for {{ query }}</p>
				</template>
			`,
		},
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()

	expect(wrapper.find('.empty-search').exists()).toBe(false)

	await wrapper.findComponent(Input).setValue('espresso')
	await flushPromises()

	expect(wrapper.find('.empty-search').text()).toBe('No results for espresso')
})

test('renders a default empty-search message when no slot is provided', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: '',
			searchable: true,
		},
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()
	await wrapper.findComponent(Input).setValue('espresso')
	await flushPromises()

	expect(wrapper.text()).toContain('Tidak ada data')
})

test('renders the empty slot when no options are available', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: '',
		},
		slots: {
			empty: '<p class="empty-state">No options available</p>',
		},
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()

	expect(wrapper.find('.empty-state').text()).toBe('No options available')
})

test('hides the empty-search slot while rendered options remain', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: '',
			searchable: true,
		},
		slots: {
			'empty-search': '<p class="empty-search">No results</p>',
			default: '<DropdownItem value="espresso">Espresso</DropdownItem>',
		},
		global: { components: { DropdownItem } },
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()
	await wrapper.findComponent(Input).setValue('espresso')

	expect(wrapper.find('.empty-search').exists()).toBe(false)
})

test('selectOption: returns current value if multiple selection is not enabled', () => {
	const selectedValue = 'newOption'
	const result = selectSingleOption(selectedValue)
	expect(result).toBe(selectedValue)
})

test('selectOption: adds option if multiple selection is enabled', () => {
	const currentValue = ['value1', 'value2']
	const selectedValue = 'newOption'
	const result = selectMultipleOptions(currentValue, selectedValue)
	expect(result).toEqual(['value1', 'value2', 'newOption'])
})

test('selectOption: removes option if it already exists in multiple selection mode', () => {
	const currentValue = ['value1', 'newOption']
	const selectedValue = 'newOption'
	const result = selectMultipleOptions(currentValue, selectedValue)
	expect(result).toEqual(['value1'])
})

test('selectOption: handles empty current value in multiple selection mode', () => {
	const currentValue: string[] = []
	const selectedValue = 'newOption'
	const result = selectMultipleOptions(currentValue, selectedValue)
	expect(result).toEqual(['newOption'])
})

test('selectOption: handles invalid option types gracefully', () => {
	const selectedValue = null
	const result = selectSingleOption(selectedValue)
	expect(result).toBe(selectedValue)
})

test('getDropdownContentContainerWidth: uses the content minimum width for narrow triggers', () => {
	const width = 150
	const result = getDropdownContentContainerWidth(width)
	expect(result).toBe('')
})

test('getDropdownContentContainerWidth: uses the content minimum width for a zero-width trigger', () => {
	const width = 0
	const result = getDropdownContentContainerWidth(width)
	expect(result).toBe('')
})

test('getDropdownContentContainerWidth: uses the content minimum width for an invalid trigger width', () => {
	const width = -50
	const result = getDropdownContentContainerWidth(width)
	expect(result).toBe('')
})

test('getDropdownContentContainerWidth: constrains content width to a large trigger', () => {
	const width = 1000
	const result = getDropdownContentContainerWidth(width)
	expect(result).toBe('width: 1000px; max-width: 1000px')
})

test('uses the unscaled trigger width for dropdown content inside a transformed container', async () => {
	const width = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(752)
	const wrapper = mount(Dropdown, {
		attrs: { style: 'transform: scale(0.95)' },
		slots: { default: '<div>Option</div>' },
	})

	try {
		await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
		await flushPromises()

		expect(wrapper.find('.dropdown__content').attributes('style')).toContain('width: 752px')
	} finally {
		wrapper.unmount()
		width.mockRestore()
	}
})

test('shows aggregate label and count for three multiple selections', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: ['option1', 'option2', 'option3'],
			multiple: true,
		},
		slots: {
			default: `
				<DropdownItem value="option1">Option 1</DropdownItem>
				<DropdownItem value="option2">Option 2</DropdownItem>
				<DropdownItem value="option3">Option 3</DropdownItem>
				<DropdownItem value="option4">Option 4</DropdownItem>
			`,
		},
		global: {
			components: { DropdownItem },
		},
	})

	await flushPromises()

	const trigger = wrapper.find('.dropdown__dropdown-trigger')
	expect(trigger.text()).toContain('items selected')
	expect(trigger.find('.rounded-full').text()).toBe('3')
})

test('shows selected option labels for one or two multiple selections', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: ['option1'],
			multiple: true,
		},
		slots: {
			default: `
				<DropdownItem value="option1">First option</DropdownItem>
				<DropdownItem value="option2">Second option</DropdownItem>
				<DropdownItem value="option3">Third option</DropdownItem>
				<DropdownItem value="option4">Fourth option</DropdownItem>
			`,
		},
		global: { components: { DropdownItem } },
	})

	await flushPromises()
	const trigger = wrapper.find('.dropdown__dropdown-trigger')
	expect(trigger.text()).toContain('First option')
	expect(trigger.find('.rounded-full').exists()).toBe(false)

	await wrapper.setProps({ modelValue: ['option1', 'option2'] })
	await flushPromises()
	expect(trigger.text()).toContain('First option, Second option')
	expect(trigger.find('.rounded-full').exists()).toBe(false)
})

test.each([
	{ modelValue: [], checked: false, indeterminate: false },
	{ modelValue: ['suteki'], checked: false, indeterminate: true },
	{ modelValue: ['suteki', 'test'], checked: true, indeterminate: false },
])(
	'calculates select-all from the visible options for $modelValue',
	async ({ modelValue, checked, indeterminate }) => {
		const wrapper = mount(Dropdown, {
			props: { modelValue, multiple: true },
			slots: {
				default: `
					<DropdownItem value="suteki">Suteki</DropdownItem>
					<DropdownItem value="test">Test</DropdownItem>
				`,
			},
			global: { components: { DropdownItem } },
		})

		await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
		await flushPromises()

		const selectAll = wrapper.find('[data-dropdown-select-all] [role="checkbox"]')
		expect(selectAll.attributes('data-state')).toBe(
			indeterminate ? 'indeterminate' : checked ? 'checked' : 'unchecked',
		)
	},
)

test.each([
	{ modelValue: ['suteki'], checked: false, indeterminate: false },
	{ modelValue: ['suteki', 'superadmin1'], checked: false, indeterminate: true },
	{
		modelValue: ['suteki', 'superadmin1', 'superadmin2'],
		checked: true,
		indeterminate: false,
	},
])(
	'ignores off-screen selections for select-all state: $modelValue',
	async ({ modelValue, checked, indeterminate }) => {
		const wrapper = mount(Dropdown, {
			props: { modelValue, multiple: true },
			slots: {
				default: `
					<DropdownItem value="superadmin1">Superadmin 1</DropdownItem>
					<DropdownItem value="superadmin2">Superadmin 2</DropdownItem>
				`,
			},
			global: { components: { DropdownItem } },
		})

		await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
		await flushPromises()

		const selectAll = wrapper.find('[data-dropdown-select-all] [role="checkbox"]')
		expect(selectAll.attributes('data-state')).toBe(
			indeterminate ? 'indeterminate' : checked ? 'checked' : 'unchecked',
		)
	},
)

test('select-all only adds or removes the visible options', async () => {
	const wrapper = mount(Dropdown, {
		props: { modelValue: ['suteki'], multiple: true },
		slots: {
			default: `
				<DropdownItem value="superadmin1">Superadmin 1</DropdownItem>
				<DropdownItem value="superadmin2">Superadmin 2</DropdownItem>
			`,
		},
		global: { components: { DropdownItem } },
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()
	await wrapper.find('[data-dropdown-select-all] [role="checkbox"]').trigger('click')

	expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([
		['suteki', 'superadmin1', 'superadmin2'],
	])
	expect(wrapper.emitted('select')?.at(-1)).toEqual([
		['suteki', 'superadmin1', 'superadmin2'],
	])

	await wrapper.setProps({
		modelValue: ['suteki', 'superadmin1', 'superadmin2'],
	})
	await wrapper.find('[data-dropdown-select-all] [role="checkbox"]').trigger('click')

	expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['suteki']])
})

test('hides select-all while searching or pending', async () => {
	const searchWrapper = mount(Dropdown, {
		props: { modelValue: [], multiple: true, searchable: true },
		slots: {
			default: '<DropdownItem value="suteki">Suteki</DropdownItem>',
		},
		global: { components: { DropdownItem } },
	})

	await searchWrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()
	expect(searchWrapper.find('[data-dropdown-select-all]').exists()).toBe(true)

	searchWrapper
		.findComponent(Input)
		.vm.$emit('update:modelValue', 'superadmin')
	await flushPromises()
	expect(searchWrapper.find('[data-dropdown-select-all]').exists()).toBe(false)

	const pendingWrapper = mount(Dropdown, {
		props: { modelValue: [], multiple: true, pending: true },
		slots: {
			default: '<DropdownItem value="suteki">Suteki</DropdownItem>',
		},
		global: { components: { DropdownItem } },
	})

	await pendingWrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()
	expect(pendingWrapper.find('[data-dropdown-select-all]').exists()).toBe(false)
})

test('provides visible selection state to the multiple-label slot', async () => {
	const wrapper = mount(Dropdown, {
		props: { modelValue: ['suteki', 'superadmin1'], multiple: true },
		slots: {
			'multiple-label': `
				<template #multiple-label="{ selectedCount, allSelected, indeterminate }">
					<span class="multiple-state">{{ selectedCount }}|{{ allSelected }}|{{ indeterminate }}</span>
				</template>
			`,
			default: `
				<DropdownItem value="superadmin1">Superadmin 1</DropdownItem>
				<DropdownItem value="superadmin2">Superadmin 2</DropdownItem>
			`,
		},
		global: { components: { DropdownItem } },
	})

	await flushPromises()
	expect(wrapper.find('.multiple-state').text()).toBe('2|false|true')
})

test('uses aggregate and all-selected labels for larger multiple selections', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: ['option1', 'option2', 'option3'],
			multiple: true,
		},
		slots: {
			default: `
				<DropdownItem value="option1">First option</DropdownItem>
				<DropdownItem value="option2">Second option</DropdownItem>
				<DropdownItem value="option3">Third option</DropdownItem>
				<DropdownItem value="option4">Fourth option</DropdownItem>
			`,
		},
		global: { components: { DropdownItem } },
	})

	await flushPromises()
	const trigger = wrapper.find('.dropdown__dropdown-trigger')
	expect(trigger.text()).toContain('items selected')
	expect(trigger.find('.rounded-full').text()).toBe('3')

	await wrapper.setProps({
		modelValue: ['option1', 'option2', 'option3', 'option4'],
	})
	await flushPromises()
	expect(trigger.text()).toContain('All selected')
	expect(trigger.find('.rounded-full').exists()).toBe(false)
})

test.each([
	[['option1']],
	[['option1', 'option2']],
])('does not show a count for %o selected options', async modelValue => {
	const wrapper = mount(Dropdown, {
		props: { modelValue, multiple: true },
		slots: {
			default: `
				<DropdownItem value="option1">First option</DropdownItem>
				<DropdownItem value="option2">Second option</DropdownItem>
				<DropdownItem value="option3">Third option</DropdownItem>
			`,
		},
		global: { components: { DropdownItem } },
	})

	await flushPromises()
	expect(wrapper.find('.dropdown__dropdown-trigger .rounded-full').exists()).toBe(
		false,
	)
})

test('keeps the all-selected trigger label while backend search filters options', async () => {
	const Parent = defineComponent({
		components: { Dropdown, DropdownItem },
		setup() {
			const query = ref('')
			const options = ['option1', 'option2', 'option3']
			const filteredOptions = computed(() =>
				options.filter(option => option.includes(query.value)),
			)

			return {
				query,
				filteredOptions,
				selected: ref([...options]),
			}
		},
		template: `
			<Dropdown v-model="selected" multiple searchable @typing="query = $event">
				<DropdownItem v-for="option in filteredOptions" :key="option" :value="option">
					{{ option }}
				</DropdownItem>
			</Dropdown>
		`,
	})

	const wrapper = mount(Parent)
	await flushPromises()

	const trigger = wrapper.find('.dropdown__dropdown-trigger')
	expect(trigger.text()).toContain('All selected')

	await trigger.trigger('click')
	await wrapper.findComponent(Input).setValue('option1')
	await flushPromises()

	expect(trigger.text()).toContain('All selected')
})

test('provides multiple-selection state to the default trigger label slot', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: [],
			multiple: true,
			placeholder: 'Select items',
		},
		slots: {
			'multiple-label': `
				<template #multiple-label="{ labels, selectedCount, allSelected, placeholder }">
					{{ selectedCount === 0 ? placeholder : allSelected ? 'Everything' : labels.join(', ') + ' (' + selectedCount + ')' }}
				</template>
			`,
			default: `
				<DropdownItem value="option1">First option</DropdownItem>
				<DropdownItem value="option2">Second option</DropdownItem>
			`,
		},
		global: { components: { DropdownItem } },
	})

	await flushPromises()
	const trigger = wrapper.find('.dropdown__dropdown-trigger')
	expect(trigger.text()).toContain('Select items')

	await wrapper.setProps({ modelValue: ['option1'] })
	await flushPromises()
	expect(trigger.text()).toContain('First option (1)')

	await wrapper.setProps({ modelValue: ['option1', 'option2'] })
	await flushPromises()
	expect(trigger.text()).toContain('Everything')
})

test('renders a custom footer slot for multiple selection', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: ['option1'],
			multiple: true,
		},
		slots: {
			footer: `
				<template #footer="{ selectedCount, optionCount, allSelected }">
					<div class="custom-footer">
						{{ allSelected ? 'All selected' : selectedCount + ' of ' + optionCount + ' selected' }}
					</div>
				</template>
			`,
			default: `
				<DropdownItem value="option1">Option 1</DropdownItem>
				<DropdownItem value="option2">Option 2</DropdownItem>
			`,
		},
		global: { components: { DropdownItem } },
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()

	expect(wrapper.find('.custom-footer').text()).toBe('1 of 2 selected')

	await wrapper.setProps({ modelValue: ['option1', 'option2'] })
	await flushPromises()
	expect(wrapper.find('.custom-footer').text()).toBe('All selected')
})

test('provides selection counts and all-selected state to a custom trigger', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: ['option1'],
			multiple: true,
		},
		slots: {
			trigger: `
				<template #trigger="{ selectedCount, optionCount, allSelected }">
					{{ allSelected ? 'All selected' : selectedCount + ' of ' + optionCount + ' selected' }}
				</template>
			`,
			default: `
				<DropdownItem value="option1">Option 1</DropdownItem>
				<DropdownItem value="option2">Option 2</DropdownItem>
			`,
		},
		global: { components: { DropdownItem } },
	})

	await flushPromises()
	expect(wrapper.text()).toContain('1 of 2 selected')

	await wrapper.setProps({ modelValue: ['option1', 'option2'] })
	await flushPromises()
	expect(wrapper.text()).toContain('All selected')
})

test('supports a button-based custom trigger with a selected-count badge', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: ['option1'],
			multiple: true,
		},
		slots: {
			trigger: `
				<template #trigger="{ open, selectedCount }">
					<Button class="custom-trigger" variant="neutral">
						<div class="flex w-full items-center justify-between">
							<span>Items selected</span>
							<span v-if="selectedCount" class="selected-count">{{ selectedCount }}</span>
							<DropdownChevron :open="open" />
						</div>
					</Button>
				</template>
			`,
			default: '<DropdownItem value="option1">Option 1</DropdownItem>',
		},
		global: { components: { Button, DropdownChevron, DropdownItem } },
	})

	await flushPromises()
	expect(wrapper.findComponent(Button).props('variant')).toBe('neutral')
	expect(wrapper.find('.custom-trigger .justify-between').exists()).toBe(true)
	expect(wrapper.find('.selected-count').text()).toBe('1')
	expect(wrapper.findComponent(DropdownChevron).exists()).toBe(true)
})

test('should not show selected count when no items are selected', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: [],
			multiple: true,
		},
		slots: {
			default: '<DropdownItem value="option1">Option 1</DropdownItem>',
		},
		global: {
			components: { DropdownItem },
		},
	})

	await flushPromises()

	const trigger = wrapper.find('.dropdown__dropdown-trigger')
	expect(trigger.find('.rounded-full').exists()).toBe(false)
})

test('should render badges in dropdown content when multiple items selected', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: ['option1', 'option2'],
			multiple: true,
		},
		slots: {
			default: `
				<DropdownItem value="option1">Option 1</DropdownItem>
				<DropdownItem value="option2">Option 2</DropdownItem>
				<DropdownItem value="option3">Option 3</DropdownItem>
			`,
		},
		global: {
			components: { DropdownItem, DropdownSelectedItem },
		},
	})

	await flushPromises()

	const triggerButton = wrapper.find('.dropdown__dropdown-trigger')
	await triggerButton.trigger('click')
	await flushPromises()

	const badges = wrapper.findAllComponents(DropdownSelectedItem)
	expect(badges.length).toBe(2)
})

test('renders removable badges for nested multiple selections', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: ['Cappuccino', 'Americano'],
			multiple: true,
		},
		slots: {
			default: `
				<DropdownItem label="Milk based">
					<DropdownItem value="Cappuccino">Cappuccino</DropdownItem>
					<DropdownItem value="Americano">Americano</DropdownItem>
				</DropdownItem>
			`,
		},
		global: {
			components: { DropdownItem, DropdownSelectedItem },
		},
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()

	const badges = wrapper.findAllComponents(DropdownSelectedItem)
	expect(badges).toHaveLength(2)
	expect(badges.map(badge => badge.text())).toEqual(['Cappuccino', 'Americano'])

	await badges[0].find('i').trigger('click')
	expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['Americano']])
})

test('should constrain a long selected item to the dropdown width', async () => {
	const value =
		'A very long option label that should truncate inside its selected badge'
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: [value],
			multiple: true,
		},
		slots: {
			default: `<DropdownItem value="${value}">${value}</DropdownItem>`,
		},
		global: {
			components: { DropdownItem, DropdownSelectedItem },
		},
	})

	await flushPromises()
	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()

	const badge = wrapper.findComponent(DropdownSelectedItem)
	expect(badge.find('div').classes()).toContain('max-w-full')
	expect(badge.find('div').classes()).toContain('min-w-0')
	expect(badge.find('.truncate').classes()).toContain('flex-1')
})

test('should not render badges when no items selected in multiple mode', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: [],
			multiple: true,
		},
		slots: {
			default: `
				<DropdownItem value="option1">Option 1</DropdownItem>
			`,
		},
		global: {
			components: { DropdownItem, DropdownSelectedItem },
		},
	})

	await flushPromises()

	const triggerButton = wrapper.find('.dropdown__dropdown-trigger')
	await triggerButton.trigger('click')
	await flushPromises()

	const badges = wrapper.findAllComponents(DropdownSelectedItem)
	expect(badges.length).toBe(0)
})

test('should emit update:modelValue when badge is closed', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: ['option1', 'option2'],
			multiple: true,
		},
		slots: {
			default: `
				<DropdownItem value="option1">Option 1</DropdownItem>
				<DropdownItem value="option2">Option 2</DropdownItem>
			`,
		},
		global: {
			components: { DropdownItem, DropdownSelectedItem },
		},
	})

	await flushPromises()

	const triggerButton = wrapper.find('.dropdown__dropdown-trigger')
	await triggerButton.trigger('click')
	await flushPromises()

	const badge = wrapper.findComponent(DropdownSelectedItem)
	await badge.find('.si-heroicon-solid-x-mark').trigger('click')
	await flushPromises()

	expect(wrapper.emitted('update:modelValue')).toBeTruthy()
	expect(wrapper.emitted('update:modelValue')![0]).toEqual([['option2']])
})

test('should expand a nested parent without selecting it in single-select mode', async () => {
	const wrapper = mount(Dropdown, {
		props: { modelValue: undefined },
		slots: {
			default: `
				<DropdownItem label="Group">
					<DropdownItem value="child-1">Child 1</DropdownItem>
					<DropdownItem value="child-2">Child 2</DropdownItem>
				</DropdownItem>
				<DropdownItem value="standalone">Standalone</DropdownItem>
			`,
		},
		global: { components: { DropdownItem } },
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()

	const items = wrapper.findAllComponents(DropdownItem)
	const parent = items[0]
	await parent.find('.si-heroicon-solid-chevron-right').trigger('click')
	await flushPromises()

	expect(wrapper.emitted('update:modelValue')).toBeFalsy()
	expect(parent.find('.pl-4').exists()).toBe(false)
	expect(parent.find('.flex.items-center.gap-2').classes()).toContain('gap-2')
	expect(parent.classes()).not.toContain('hover:bg-primary-subtle')
	expect(parent.find('.flex.items-center.gap-2').classes()).toContain(
		'hover:bg-primary-subtle',
	)
	expect(
		items[1].find('.flex.items-center.gap-2').attributes('style'),
	).toContain('padding-left: 48px')

	await parent.trigger('click')
	expect(wrapper.emitted('update:modelValue')).toBeFalsy()

	await items[1].trigger('click')
	expect(wrapper.emitted('update:modelValue')![0]).toEqual(['child-1'])
})

test('should expand a nested parent when a descendant is selected', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: ['child-1'],
			multiple: true,
			keepParentUnchecked: true,
		},
		slots: {
			default: `
				<DropdownItem value="parent" label="Parent">
					<DropdownItem value="child-1">Child 1</DropdownItem>
					<DropdownItem value="child-2">Child 2</DropdownItem>
				</DropdownItem>
			`,
		},
		global: { components: { DropdownItem } },
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()

	const parent = wrapper.findAllComponents(DropdownItem)[0]
	expect(parent.find(':scope > div:last-child').isVisible()).toBe(true)
})

test('should expand nested items when a searchable dropdown has a query', async () => {
	const wrapper = mount(Dropdown, {
		props: { modelValue: [], multiple: true, searchable: true },
		slots: {
			default: `
				<DropdownItem label="Group">
					<DropdownItem label="Subgroup">
						<DropdownItem value="child-1">Child 1</DropdownItem>
					</DropdownItem>
				</DropdownItem>
			`,
		},
		global: { components: { DropdownItem } },
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await wrapper.find('input').setValue('child')
	await flushPromises()

	const items = wrapper.findAllComponents(DropdownItem)
	expect(items[0].find(':scope > div:last-child').isVisible()).toBe(true)
	expect(items[1].find(':scope > div:last-child').isVisible()).toBe(true)
})

test('should highlight a single-select parent when a child is selected', async () => {
	const wrapper = mount(Dropdown, {
		props: { modelValue: 'child-1' },
		slots: {
			default: `
				<DropdownItem label="Group">
					<DropdownItem value="child-1">Child 1</DropdownItem>
					<DropdownItem value="child-2">Child 2</DropdownItem>
				</DropdownItem>
			`,
		},
		global: { components: { DropdownItem } },
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()

	const items = wrapper.findAllComponents(DropdownItem)
	expect(items[0].find('.flex.items-center.gap-2').classes()).toContain(
		'bg-primary-subtle',
	)
	expect(items[1].find('.flex.items-center.gap-2').classes()).toContain(
		'bg-primary-subtle',
	)
})

test('should align three single-select levels to their parent labels', async () => {
	const wrapper = mount(Dropdown, {
		props: { modelValue: undefined },
		slots: {
			default: `
				<DropdownItem label="Group">
					<DropdownItem label="Subgroup">
						<DropdownItem value="child-1">Child 1</DropdownItem>
					</DropdownItem>
				</DropdownItem>
			`,
		},
		global: { components: { DropdownItem } },
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()

	const items = wrapper.findAllComponents(DropdownItem)
	expect(
		items[1].find('.flex.items-center.gap-2').attributes('style'),
	).toContain('padding-left: 48px')
	expect(
		items[2].find('.flex.items-center.gap-2').attributes('style'),
	).toContain('padding-left: 80px')
})

test('should select all nested leaf values and set the parent indeterminate', async () => {
	const wrapper = mount(Dropdown, {
		props: { modelValue: ['child-1'], multiple: true },
		slots: {
			default: `
				<DropdownItem label="Group">
					<DropdownItem value="child-1">Child 1</DropdownItem>
					<DropdownItem value="child-2">Child 2</DropdownItem>
				</DropdownItem>
				<DropdownItem value="standalone">Standalone</DropdownItem>
			`,
		},
		global: { components: { DropdownItem, Checkbox, DropdownSelectedItem } },
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()

	const items = wrapper.findAllComponents(DropdownItem)
	const parent = items[0]
	const parentCheckbox = parent.findComponent(Checkbox)
	expect(parentCheckbox.props('indeterminate')).toBe(true)
	expect(wrapper.findAllComponents(DropdownSelectedItem)).toHaveLength(1)
	expect(wrapper.text()).toContain('Select all')

	await parent.find('.si-heroicon-solid-chevron-right').trigger('click')
	expect(wrapper.emitted('update:modelValue')).toBeFalsy()

	await parent.trigger('click')
	expect(wrapper.emitted('update:modelValue')![0]).toEqual([
		['child-1', 'child-2'],
	])
})

test('should hide the checkbox and prevent selection for a non-selectable nested parent', async () => {
	const wrapper = mount(Dropdown, {
		props: { modelValue: [], multiple: true },
		slots: {
			default: `
				<DropdownItem label="Group" :selectable="false">
					<DropdownItem value="child-1">Child 1</DropdownItem>
				</DropdownItem>
				<DropdownItem value="standalone" :selectable="false">Standalone</DropdownItem>
			`,
		},
		global: { components: { DropdownItem, Checkbox } },
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()

	const items = wrapper.findAllComponents(DropdownItem)
	const parent = items[0]
	expect(parent.find(':scope > .flex').findComponent(Checkbox).exists()).toBe(
		false,
	)
	expect(
		items[1].find(':scope > .flex').findComponent(Checkbox).exists(),
	).toBe(true)
	expect(
		items[2].find(':scope > .flex').findComponent(Checkbox).exists(),
	).toBe(true)

	await parent.trigger('click')
	expect(wrapper.emitted('update:modelValue')).toBeFalsy()

	await parent.find('.si-heroicon-solid-chevron-right').trigger('click')
	await flushPromises()
	expect(parent.find(':scope > div:last-child').isVisible()).toBe(true)

	await items[1].trigger('click')
	expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['child-1']])

	await items[2].trigger('click')
	expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([
		['child-1', 'standalone'],
	])
})

test('should allow deselecting the only child of a non-selectable parent', async () => {
	const wrapper = mount(Dropdown, {
		props: { modelValue: [], multiple: true, keepParentUnchecked: true },
		slots: {
			default: `
				<DropdownItem label="Group" :selectable="false">
					<DropdownItem value="child">Child</DropdownItem>
				</DropdownItem>
			`,
		},
		global: { components: { DropdownItem, Checkbox } },
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()
	const [parent, child] = wrapper.findAllComponents(DropdownItem)
	expect(parent.find(':scope > .flex').findComponent(Checkbox).exists()).toBe(false)
	await parent.trigger('click')
	expect(wrapper.emitted('update:modelValue')).toBeFalsy()
	await child.trigger('click')
	expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['child']])
	expect(child.findComponent(Checkbox).props('disabled')).toBe(false)
	await child.trigger('click')
	expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([[]])
})

test('should allow deselecting one child when all children of a non-selectable parent are selected', async () => {
	const wrapper = mount(Dropdown, {
		props: { modelValue: [], multiple: true, keepParentUnchecked: true },
		slots: {
			default: `
				<DropdownItem label="Group" :selectable="false">
					<DropdownItem value="child-1">Child 1</DropdownItem>
					<DropdownItem value="child-2">Child 2</DropdownItem>
				</DropdownItem>
			`,
		},
		global: { components: { DropdownItem, Checkbox } },
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()
	const [, first, second] = wrapper.findAllComponents(DropdownItem)
	await first.trigger('click')
	await second.trigger('click')
	expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['child-1', 'child-2']])
	expect(first.findComponent(Checkbox).props('disabled')).toBe(false)
	await first.trigger('click')
	expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['child-2']])
})

test('should keep children locked when a selectable parent is selected', async () => {
	const wrapper = mount(Dropdown, {
		props: { modelValue: [], multiple: true, keepParentUnchecked: true },
		slots: {
			default: `
				<DropdownItem value="parent" label="Parent">
					<DropdownItem value="child">Child</DropdownItem>
				</DropdownItem>
			`,
		},
		global: { components: { DropdownItem, Checkbox } },
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()
	const [parent, child] = wrapper.findAllComponents(DropdownItem)
	await parent.trigger('click')
	expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['parent']])
	await wrapper.setProps({ modelValue: ['parent'] })
	await flushPromises()
	expect(child.findComponent(Checkbox).props('disabled')).toBe(true)
	await child.trigger('click')
	expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
})

test('should keep an explicitly disabled child unselectable under a non-selectable parent', async () => {
	const wrapper = mount(Dropdown, {
		props: { modelValue: [], multiple: true, keepParentUnchecked: true },
		slots: {
			default: `
				<DropdownItem label="Group" :selectable="false">
					<DropdownItem value="child" disabled>Child</DropdownItem>
				</DropdownItem>
			`,
		},
		global: { components: { DropdownItem, Checkbox } },
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()
	const child = wrapper.findAllComponents(DropdownItem)[1]
	expect(child.findComponent(Checkbox).props('disabled')).toBe(true)
	await child.trigger('click')
	expect(wrapper.emitted('update:modelValue')).toBeFalsy()
})

test('should pass ancestor locks through non-selectable parents without deriving locks from their children', async () => {
	const wrapper = mount(Dropdown, {
		props: { modelValue: [], multiple: true, keepParentUnchecked: true },
		slots: {
			default: `
				<DropdownItem value="root" label="Root">
					<DropdownItem label="Group" :selectable="false">
						<DropdownItem label="Subgroup" :selectable="false">
							<DropdownItem value="child">Child</DropdownItem>
						</DropdownItem>
					</DropdownItem>
				</DropdownItem>
			`,
		},
		global: { components: { DropdownItem, Checkbox } },
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()
	const [root, , , child] = wrapper.findAllComponents(DropdownItem)
	await child.trigger('click')
	expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['child']])
	expect(child.findComponent(Checkbox).props('disabled')).toBe(false)
	await child.trigger('click')
	expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([[]])
	await root.trigger('click')
	expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['root']])
	await wrapper.setProps({ modelValue: ['root'] })
	await flushPromises()
	expect(child.findComponent(Checkbox).props('disabled')).toBe(true)
	await child.trigger('click')
	expect(wrapper.emitted('update:modelValue')).toHaveLength(3)
})

test('should keep a nested parent unchecked when selecting a child in parent selection mode', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: ['child-1'],
			multiple: true,
			keepParentUnchecked: true,
		},
		slots: {
			default: `
				<DropdownItem value="group" label="Group">
					<DropdownItem value="child-1">Child 1</DropdownItem>
					<DropdownItem value="child-2">Child 2</DropdownItem>
				</DropdownItem>
			`,
		},
		global: { components: { DropdownItem, Checkbox } },
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()

	const items = wrapper.findAllComponents(DropdownItem)
	expect(items[0].findComponent(Checkbox).props('checked')).toBe(false)
	expect(items[1].findComponent(Checkbox).props('checked')).toBe(true)
})

test('should emit only the parent and disable descendants in parent selection mode', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: ['child-1', 'standalone'],
			multiple: true,
			keepParentUnchecked: true,
		},
		slots: {
			default: `
				<DropdownItem value="group" label="Group">
					<DropdownItem value="child-1">Child 1</DropdownItem>
					<DropdownItem value="child-2">Child 2</DropdownItem>
				</DropdownItem>
				<DropdownItem value="standalone">Standalone</DropdownItem>
			`,
		},
		global: { components: { DropdownItem, Checkbox } },
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()

	const items = wrapper.findAllComponents(DropdownItem)
	await items[0].trigger('click')
	expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([
		['standalone', 'group'],
	])

	await wrapper.setProps({ modelValue: ['standalone', 'group'] })
	await flushPromises()

	expect(wrapper.findAllComponents(DropdownSelectedItem).map(badge => badge.text())).toEqual([
		'Standalone',
		'Group',
	])
	expect(items[0].findComponent(Checkbox).props('checked')).toBe(true)
	expect(items[1].findComponent(Checkbox).props('checked')).toBe(true)
	expect(items[1].findComponent(Checkbox).props('disabled')).toBe(true)

	await items[1].trigger('click')
	expect(wrapper.emitted('update:modelValue')).toHaveLength(1)

	await items[0].trigger('click')
	expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['standalone']])
})

test('should show all selected when every nested parent and standalone option is selected', async () => {
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: ['standalone-1', 'standalone-2'],
			multiple: true,
			keepParentUnchecked: true,
		},
		slots: {
			default: `
				<DropdownItem value="group-1" label="Group 1">
					<DropdownItem value="child-1">Child 1</DropdownItem>
				</DropdownItem>
				<DropdownItem value="group-2" label="Group 2">
					<DropdownItem value="child-2">Child 2</DropdownItem>
				</DropdownItem>
				<DropdownItem value="standalone-1">Standalone 1</DropdownItem>
				<DropdownItem value="standalone-2">Standalone 2</DropdownItem>
			`,
		},
		global: { components: { DropdownItem } },
	})

	await flushPromises()
	expect(wrapper.find('.dropdown__dropdown-trigger').text()).not.toContain(
		'All selected',
	)

	await wrapper.setProps({
		modelValue: ['group-1', 'group-2', 'standalone-1', 'standalone-2'],
	})
	await flushPromises()
	expect(wrapper.find('.dropdown__dropdown-trigger').text()).toContain('All selected')
	expect(wrapper.find('.rounded-full').exists()).toBe(false)
})

test('should only show all selected when every top-level object option is selected', async () => {
	const childA = {
		id: 'child-a',
		name: 'Program A',
		items: [],
		parent_id: 'faculty-a',
		level: 2,
		kind: 'program',
	}
	const childB = {
		id: 'child-b',
		name: 'Program B',
		items: [],
		parent_id: 'faculty-b',
		level: 2,
		kind: 'program',
	}
	const facultyA = {
		id: 'faculty-a',
		name: 'Fakultas A',
		items: [childA],
		parent_id: null,
		level: 1,
		kind: 'faculty',
	}
	const facultyB = {
		id: 'faculty-b',
		name: 'Fakultas B',
		items: [childB],
		parent_id: null,
		level: 1,
		kind: 'faculty',
	}
	const facultyC = {
		id: 'faculty-c',
		name: 'Fakultas C',
		items: [],
		parent_id: null,
		level: 1,
		kind: 'faculty',
	}
	const facultyD = {
		id: 'faculty-d',
		name: 'Fakultas D',
		items: [],
		parent_id: null,
		level: 1,
		kind: 'faculty',
	}
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: [facultyC, facultyD],
			multiple: true,
			keepParentUnchecked: true,
			keyLabel: 'name',
		},
		slots: {
			default: () => [
				h(DropdownItem, { value: facultyA, label: facultyA.name }, () => [
					h(DropdownItem, { value: childA }, () => childA.name),
				]),
				h(DropdownItem, { value: facultyB, label: facultyB.name }, () => [
					h(DropdownItem, { value: childB }, () => childB.name),
				]),
				h(DropdownItem, { value: facultyC }, () => facultyC.name),
				h(DropdownItem, { value: facultyD }, () => facultyD.name),
			],
		},
	})

	await flushPromises()
	const trigger = wrapper.find('.dropdown__dropdown-trigger')
	expect(trigger.text()).toContain('Fakultas C')
	expect(trigger.text()).toContain('Fakultas D')
	expect(trigger.text()).not.toContain('All selected')

	await trigger.trigger('click')
	await flushPromises()
	const items = wrapper.findAllComponents(DropdownItem)
	await items[0].trigger('click')
	expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([
		[facultyC, facultyD, facultyA],
	])

	await wrapper.setProps({ modelValue: [facultyC, facultyD, facultyA] })
	await flushPromises()
	expect(items[1].findComponent(Checkbox).props('checked')).toBe(true)
	expect(items[1].findComponent(Checkbox).props('disabled')).toBe(true)

	await wrapper.setProps({
		modelValue: [facultyA, facultyB, facultyC, facultyD],
	})
	await flushPromises()
	expect(trigger.text()).toContain('All selected')
})

test('should support nested parent selection through a recursive wrapper', async () => {
	interface Unit {
		id: string
		name: string
		parent_id: string
		level: number
		items: Unit[]
	}

	const units: Unit[] = [
		{
			id: 'faculty-a',
			name: 'Fakultas A',
			parent_id: '',
			level: 1,
			items: [
				{
					id: 'faculty-a-program-1',
					name: 'Program Studi A1',
					parent_id: 'faculty-a',
					level: 2,
					items: [],
				},
			],
		},
		{
			id: 'faculty-b',
			name: 'Fakultas B',
			parent_id: '',
			level: 1,
			items: [
				{
					id: 'faculty-b-program-1',
					name: 'Program Studi B1',
					parent_id: 'faculty-b',
					level: 2,
					items: [],
				},
			],
		},
		{
			id: 'faculty-c',
			name: 'Fakultas C',
			parent_id: '',
			level: 1,
			items: [],
		},
		{
			id: 'faculty-d',
			name: 'Fakultas D',
			parent_id: '',
			level: 1,
			items: [],
		},
	]
	const RecursiveUnitDropdownItem = defineComponent({
		name: 'RecursiveUnitDropdownItem',
		props: {
			unit: { type: Object as () => Unit, required: true },
		},
		setup(props) {
			return () => {
				if (props.unit.items.length) {
					return h(
						DropdownItem,
						{ value: props.unit, label: props.unit.name },
						{
							default: () =>
								props.unit.items.map(unit =>
									h(RecursiveUnitDropdownItem, { unit }),
								),
						},
					)
				}
				return h(DropdownItem, { value: props.unit }, () => props.unit.name)
			}
		},
	})
	const wrapper = mount(Dropdown, {
		props: {
			modelValue: [units[2], units[3]],
			multiple: true,
			searchable: true,
			keepParentUnchecked: true,
			keyLabel: 'name',
			placeholder: 'Pilih unit',
		},
		slots: {
			default: () =>
				units.map(unit => h(RecursiveUnitDropdownItem, { unit })),
		},
	})

	await flushPromises()
	const trigger = wrapper.find('.dropdown__dropdown-trigger')
	expect(trigger.text()).toContain('Fakultas C')
	expect(trigger.text()).toContain('Fakultas D')
	expect(trigger.text()).not.toContain('All selected')

	await trigger.trigger('click')
	await flushPromises()
	const items = wrapper.findAllComponents(DropdownItem)
	await items[0].trigger('click')
	expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([
		[units[2], units[3], units[0]],
	])

	await wrapper.setProps({ modelValue: [units[2], units[3], units[0]] })
	await flushPromises()
	expect(items[1].findComponent(Checkbox).props('checked')).toBe(true)
	expect(items[1].findComponent(Checkbox).props('disabled')).toBe(true)

	await wrapper.setProps({
		modelValue: [units[0], units[1], units[2], units[3]],
	})
	await flushPromises()
	expect(trigger.text()).toContain('All selected')
})

test('should align three multiple-select levels to their parent labels', async () => {
	const wrapper = mount(Dropdown, {
		props: { modelValue: [], multiple: true },
		slots: {
			default: `
				<DropdownItem label="Group">
					<DropdownItem label="Subgroup">
						<DropdownItem value="child-1">Child 1</DropdownItem>
					</DropdownItem>
				</DropdownItem>
			`,
		},
		global: { components: { DropdownItem } },
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()

	const items = wrapper.findAllComponents(DropdownItem)
	expect(
		items[1].find('.flex.items-center.gap-2').attributes('style'),
	).toContain('padding-left: 44px')
	expect(
		items[2].find('.flex.items-center.gap-2').attributes('style'),
	).toContain('padding-left: 104px')
	expect(items[2].find(':scope > .flex > .w-6').exists()).toBe(false)
})

test('should not reserve a chevron column for unnested multiple-select options', async () => {
	const wrapper = mount(Dropdown, {
		props: { modelValue: [], multiple: true },
		slots: {
			default: `
				<DropdownItem value="option-1">Option 1</DropdownItem>
				<DropdownItem value="option-2">Option 2</DropdownItem>
			`,
		},
		global: { components: { DropdownItem } },
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()

	const items = wrapper.findAllComponents(DropdownItem)
	expect(items[0].find(':scope > .flex > .w-6').exists()).toBe(false)
	expect(items[1].find(':scope > .flex > .w-6').exists()).toBe(false)
})

test('should not reserve a chevron column for unnested single-select options', async () => {
	const wrapper = mount(Dropdown, {
		props: { modelValue: undefined },
		slots: {
			default: `
				<DropdownItem value="option-1">Option 1</DropdownItem>
				<DropdownItem value="option-2">Option 2</DropdownItem>
			`,
		},
		global: { components: { DropdownItem } },
	})

	await wrapper.find('.dropdown__dropdown-trigger').trigger('click')
	await flushPromises()

	const items = wrapper.findAllComponents(DropdownItem)
	expect(items[0].find(':scope > .flex > .w-6').exists()).toBe(false)
	expect(items[1].find(':scope > .flex > .w-6').exists()).toBe(false)
})
