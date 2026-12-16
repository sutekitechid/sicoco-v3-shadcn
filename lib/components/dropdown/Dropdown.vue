<script setup lang="ts">
import {
	ref,
	computed,
	onMounted,
	onBeforeUnmount,
	watch,
	h,
	useSlots,
	type HTMLAttributes,
	provide,
	nextTick,
	Comment,
	Fragment,
	Text,
	type VNode,
} from 'vue'
import { PopoverRoot, PopoverPortal, useForwardPropsEmits } from 'reka-ui'
import { useEventListener } from '@vueuse/core'
import { requiredIf } from '@vuelidate/validators'

import {
	DropdownTrigger,
	DropdownContent,
	DropdownErrorMessage,
	DropdownSelectedItem,
	dropdownTriggerVariants,
} from './index'
import { Input } from '../input/index'
import { Checkbox } from '../checkbox/index'
import { Button, type ButtonVariants } from '../button/index'
import BaseInput from '../base-input/index'

import uniqueId from 'lodash/uniqueId'
import isEmpty from 'lodash/isEmpty'

import {
	type Option,
	getDropdownOptionKey,
	selectSingleOption,
	selectMultipleOptions,
	getDropdownContentContainerWidth,
} from '.'

import { cn } from '../../utils/tw-merge'

import Spinner from './DropdownSpinner.vue'

import DropdownChevron from './DropdownChevron.vue'

import { sanitizeHtml } from '../../utils/sanitize-html'
import { useLibraryI18n } from '../../i18n'
import { EMPTY_DATA_MESSAGE_TEXT } from '../empty-data-message'
import isEqual from 'lodash/isEqual'

/**
 * Props for the Dropdown component.
 *
 * @property {string} [class] - Additional CSS classes for the component.
 * @property {Option} modelValue - The current selected value of the dropdown. It can be a single value or an array of values for multiple selection.
 * @property {string} [placeholder] - The placeholder text displayed when no option is selected.
 * @property {boolean} [disabled] - Whether the dropdown is disabled.
 * @property {boolean} [required] - Whether the dropdown selection is required.
 * @property {boolean} [searchable] - Whether the dropdown supports search functionality.
 * @property {boolean} [loading] - Indicates if options are loading.
 * @property {boolean} [multiple] - Whether multiple selections are allowed.
 * @property {Record<string, any>} [customValidators] - Custom validation rules for the model value.
 * @property {boolean} [ignoreActiveItemValue] - Ignore active UI dropdown item
 * @property {'top' | 'right' | 'bottom' | 'left'} [side] - The preferred side where the dropdown should open.
 * @property {'start' | 'center' | 'end'} [align] - Alignment of the dropdown relative to the trigger element.
 * @property {boolean} [pending] - Indicates if there is a pending operation (e.g., API call) related to the dropdown.
 * @property {boolean} [scrollable] - Enables scrollable behavior if there are many options.
 * @property {'sm' | 'md' | 'lg'} [size='md'] - The size of the dropdown trigger.
 * @property {(value: Option) => string} [valueFormatter] - Formats the selected value in single-select mode.
 *
 */
export interface Props {
	class?: HTMLAttributes['class']
	modelValue?: Option
	placeholder?: string
	disabled?: boolean
	required?: boolean
	searchable?: boolean
	searchPlaceholder?: string
	loading?: boolean
	multiple?: boolean
	customValidators?: Record<string, unknown>
	ignoreActiveItemValue?: boolean
	side?: 'top' | 'right' | 'bottom' | 'left'
	align?: 'start' | 'center' | 'end'
	pending?: boolean
	scrollable?: boolean
	dataCySearchInput?: string
	dataTestidSearchInput?: string
	appendToBody?: boolean
	fitContent?: boolean
	dataCy?: string
	dataTestid?: string
	inline?: boolean
	selectedLabel?: string
	keyLabel?: string
	size?: ButtonVariants['size']
	maxSelectedLabels?: number
	keepParentUnchecked?: boolean
	valueFormatter?: (value: Option) => string
}

const props = withDefaults(defineProps<Props>(), {
	scrollable: true,
	appendToBody: false,
	fitContent: false,
	inline: false,
	align: 'start',
	searchPlaceholder: undefined,
	selectedLabel: undefined,
	keyLabel: 'label',
	size: 'md',
	maxSelectedLabels: 2,
})

/**
 * Emits events from the Dropdown component.
 * - `update:modelValue`: Emits the updated model value.
 * - `typing`: Emits the value typed into the search input.
 * - `select`: Emits the selected option.
 */
const emit = defineEmits([
	'update:modelValue',
	'update:open',
	'typing',
	'select',
	'focus',
	'outside-close',
])

/**
 * Forwarded props and emits from the parent component.
 */
const forwarded = useForwardPropsEmits(props, emit)

/**
 * Vue slots.
 */
const slots = useSlots()

/**
 * Reactive state for search input value.
 */
const search = ref('')
const { t } = useLibraryI18n()
const resolvedSearchPlaceholder = computed(
	() => props.searchPlaceholder ?? t('dropdown.searchPlaceholder'),
)
const resolvedSelectedLabel = computed(
	() => props.selectedLabel ?? t('dropdown.itemsSelected'),
)
const resolvedAllSelectedLabel = computed(() => t('dropdown.allSelected'))
const selectAllLabel = computed(() => t('dropdown.selectAll'))

/**
 * Reactive state for dropdown open/close status.
 */
const open = ref(false)

/**
 * Reference to the dropdown trigger button.
 */
const triggerButtonDropdown = ref<HTMLElement | null>(null)

/**
 * Reactive state for the size of the dropdown trigger button.
 */
const dropdownContentContainerSize = ref('')

/**
 * Reactive state for the currently selected element in the dropdown.
 */
const selectedElement = ref<string | null>(null)

/**
 * Unique ID for the dropdown component.
 */
const uniqueIdDropdown = ref(`dropdown__${uniqueId()}`)

/**
 * Reactive state for the dropdown options.
 */
const options = ref<Option[]>([])
const nestedTopLevelOptions = ref<Option[]>([])
const labelOptions = ref<Option[]>([])
const optionLabels = ref<Record<string, string>>({})
interface RegisteredOption {
	id: symbol
	option: Option
	label?: string
	isNestedTopLevel: boolean
	isSingleSelectableParent: boolean
	disabled: boolean
}
const registeredOptions = ref<RegisteredOption[]>([])
let syncRegisteredOptionsPending = false

/**
 * References to the content of the dropdown for layout management.
 */
const contentRef = [
	ref<HTMLElement | null>(null),
	ref<HTMLElement | null>(null),
]

/**
 * Reference to the dropdown list items container.
 */
const listItemDropdownRef = ref<HTMLElement | null>(null)

/**
 * Handles the selection of an option.
 * If the dropdown does not allow multiple selections, it closes the dropdown.
 *
 * @param {Option} option - The option to be selected.
 */
async function onSelectOption(option: Option) {
	let value
	if (!isMultipleSelect.value) {
		closeDropdown()
		value = selectSingleOption(option)
	} else {
		value = selectMultipleOptions(props.modelValue, option)
	}
	emit('update:modelValue', value)
	emit('select', value)
	await nextTick()
	validate()
}

function onSelectOptions(selectedOptions: Option[]) {
	if (!isMultipleSelect.value || selectedOptions.length === 0) return
	const currentValue = Array.isArray(props.modelValue) ? props.modelValue : []
	const areAllSelected = selectedOptions.every(option =>
		currentValue.some(item => isEqualModelValue(option, item)),
	)
	const value = areAllSelected
		? currentValue.filter(
				item =>
					!selectedOptions.some(option => isEqualModelValue(option, item)),
			)
		: [
				...currentValue,
				...selectedOptions.filter(
					option => !currentValue.some(item => isEqualModelValue(option, item)),
				),
			]
	emit('update:modelValue', value)
	emit('select', value)
	validate()
}

function onSelectNestedParent(parentOption: Option, descendantOptions: Option[]) {
	if (!isMultipleSelect.value) return
	const currentValue = Array.isArray(props.modelValue) ? props.modelValue : []
	const isParentSelected = currentValue.some(option =>
		isEqualModelValue(option, parentOption),
	)
	const value = isParentSelected
		? currentValue.filter(option => !isEqualModelValue(option, parentOption))
		: [
				...currentValue.filter(
					option =>
						!isEqualModelValue(option, parentOption) &&
						!descendantOptions.some(descendant =>
							isEqualModelValue(option, descendant),
						),
				),
				parentOption,
			]

	emit('update:modelValue', value)
	emit('select', value)
	validate()
}

/**
 * Updates the size of the dropdown trigger button based on its current width.
 */
function updateDropdownContentContainerWidth() {
	if (triggerButtonDropdown.value) {
		dropdownContentContainerSize.value = getDropdownContentContainerWidth(
			triggerButtonDropdown.value.getBoundingClientRect().width,
		)
	}
}

/**
 * Checks if a given option is selected.
 *
 * @param {Option} option - The option to check.
 * @returns {boolean} - Returns `true` if the option is selected, otherwise `false`.
 */
function isOptionSelected(option: Option) {
	if (props.ignoreActiveItemValue) {
		return null
	}
	if (props.multiple && Array.isArray(props.modelValue)) {
		return (props.modelValue as Option[]).some(item =>
			isEqualModelValue(option, item),
		)
	}
	return isEqualModelValue(props.modelValue, option)
}

const hasOptions = computed(() => {
	return options.value && options.value.length > 0
})

const hasModelValue = computed(() => {
	if (Array.isArray(props.modelValue)) return props.modelValue.length > 0
	return (
		props.modelValue !== undefined &&
		props.modelValue !== null &&
		props.modelValue !== ''
	)
})

/**
 * Checks if the current modelValue matches any of the options.
 * @returns {boolean}
 */
const isSelected = computed(() => {
	if (!hasOptions.value) {
		return false
	}
	const isEqual = options.value.some(option =>
		isEqualModelValue(props.modelValue, option),
	)
	return isEqual
})

/**
 * Disabling teleporting of the dropdown portal if `appendToBody` is false or if `inline` is true.
 */
const isPopoverPortalDisabled = computed(() => {
	return !props.appendToBody || props.inline
})

/**
 *
 * @param modelValue
 * @param option
 *
 */

function isEqualModelValue(modelValue: unknown, option: unknown): boolean {
	return isEqual(modelValue, option)
}

/**
 * Toggles the dropdown open/close state based on the provided payload.
 * Does nothing if the dropdown is disabled.
 *
 * @param {boolean} payload - The desired state of the dropdown.
 */

function onClickDropdown(payload: boolean) {
	const input = getCustomTriggerInput()
	if (input) {
		// If the input is focused and the dropdown is closed, open it.
		if (document.activeElement === input && !open.value) {
			open.value = true
		}
	}
	if (!props.disabled) open.value = payload
	if (open.value) {
		focusIntoSelectedElement()
	}
}

async function focusIntoSelectedElement() {
	const input = getCustomTriggerInput()
	if (input) {
		return
	}
	if (!props.modelValue) {
		return
	}

	if (!props.scrollable) {
		return
	}

	await nextTick()
	const element = findElementByValue()
	if (element) {
		element.focus()
	}
}

watch(open, () => {
	emit('update:open', open.value)
	const input = getCustomTriggerInput()
	if (input) {
		nextTick(() => {
			if (!open.value) return
			// Always refocus input when dropdown is opened
			input.focus()
		})
	}
})

/**
 * Opens the dropdown.
 */
function openDropdown() {
	onClickDropdown(true)
}

/**
 * Closes the dropdown.
 */
function closeDropdown() {
	onClickDropdown(false)
}

/**
 * Sets the currently selected element based on its inner HTML.
 * If the element is a dropdown item, it sets a flag to indicate that the element was selected by clicking an item.
 *
 * @param {object} payload - Object containing the `innerHTML` of the element.
 */
function setSelectedElement(payload: Pick<HTMLElement, 'innerHTML'> | null) {
	selectedElement.value = payload
		? (h('div', payload.innerHTML).children as string | null)
		: null
}

/**
 * Finds and sets the currently selected element based on the model value.
 * If the element was not set by clicking an item, it finds the element based on the model value.
 */
async function findAndSetSelectedElement() {
	if (!hasModelValue.value) {
		setSelectedElement({ innerHTML: props.placeholder ?? '' })
		return
	}
	if (!isMultipleSelect.value && props.valueFormatter) {
		selectedElement.value = props.valueFormatter(props.modelValue)
		return
	}
	await nextTick()
	const selectedParent = registeredOptions.value.find(
		option =>
			option.isSingleSelectableParent &&
			isEqualModelValue(props.modelValue, option.option),
	)
	if (selectedParent) {
		selectedElement.value = selectedParent.label ?? String(selectedParent.option)
		return
	}
	const element = findElementByValue()
	if (element) {
		setSelectedElement({ innerHTML: element.innerHTML })
		return
	}
	if (!isMultipleSelect.value) {
		selectedElement.value = getFallbackValueLabel(props.modelValue)
	}
}

/**
 * Finds the element in the dropdown list that matches the current model value.
 * It uses a JSON stringified selector to find the element based on its data attribute.
 *
 * @returns {HTMLElement[]} - An array of elements matching the model value.
 */
function findElementByValue(): HTMLElement | null {
	const value = getDropdownOptionKey(props.modelValue)
		.replace(/\\/g, '\\\\')
		.replace(/"/g, '\\"')
	const dropdownItems = listItemDropdownRef.value
	const nodeList = document.querySelectorAll(
		`#${dropdownItems?.id} [data-dropdown-item="${value}"]` as string,
	)

	return nodeList.length > 0 ? (nodeList[0] as HTMLElement) : null
}

/**
 * Computed property to determine the currently selected option(s).
 * Returns a string representing the number of selected items or the placeholder text if no items are selected.
 */
const selectedOption = computed(() => {
	if (
		isMultipleSelect.value &&
		Array.isArray(props.modelValue) &&
		props.modelValue.length > 0
	) {
		return getSelectedMultipleLabel()
	}
	if (!hasModelValue.value) {
		return props.placeholder || 'Select options..'
	}
	if (!isMultipleSelect.value && props.valueFormatter) {
		return props.valueFormatter(props.modelValue)
	}
	if (!isSelected.value) return getFallbackValueLabel(props.modelValue)
	return props.modelValue
})

/**
 * Computed property indicating if the dropdown supports multiple selections.
 * Returns a boolean indicating the value of `props.multiple`.
 */
const isMultipleSelect = computed(() => {
	return props.multiple
})

/**
 * Computed property defining the validation rules for the model value.
 * Combines the `required` rule based on `props.required` and any custom validators provided in `props.customValidators`.
 */
const rules = computed(() => {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const rules: Record<string, any> = {
		modelValue: {
			required: requiredIf(() => props.required),
			...props.customValidators,
		},
	}
	return rules
})

/**
 * Computed property to determine if validation should be applied.
 * Returns `false` if the dropdown is disabled, otherwise returns whether the dropdown is required or has custom validators.
 */
const useValidation = computed(() => {
	if (props.disabled) {
		return false
	}
	return props.required || !isEmpty(props.customValidators)
})

/**
 * Computed property to determine if the "indeterminate" state should be applied to the "select all" checkbox.
 * Returns `true` if some but not all options are selected; otherwise, returns `false`.
 */
const isIndeterminate = computed(() => {
	return (
		visibleSelectedOptions.value.length > 0 &&
		visibleSelectedOptions.value.length < options.value.length
	)
})

/**
 * Toggles the "select all" checkbox state and updates the model value accordingly.
 *
 * @param {boolean} payload - The desired state of the "select all" checkbox.
 */
function onCheckedAll() {
	if (!isMultipleSelect.value || options.value.length === 0) return
	const currentValue = Array.isArray(props.modelValue) ? props.modelValue : []
	const value = allVisibleSelected.value
		? currentValue.filter(
				selected =>
					!options.value.some(option => isEqualModelValue(selected, option)),
			)
		: [
				...currentValue,
				...options.value.filter(
					option =>
						!currentValue.some(selected => isEqualModelValue(selected, option)),
				),
			]

	emit('update:modelValue', value)
	emit('select', value)
	validate()
}

/**
 * Computed property to determine if the dropdown is searchable.
 * Returns a boolean indicating the value of `props.searchable`.
 */
const isSearchable = computed(() => {
	return props.searchable
})

const hasSelectedMultipleValues = computed(() => {
	return (
		isMultipleSelect.value &&
		Array.isArray(props.modelValue) &&
		props.modelValue.length > 0
	)
})
const selectedItemCount = computed(() => {
	if (!Array.isArray(props.modelValue)) return 0
	return props.modelValue.length
})
const optionCount = computed(() => options.value.length)
function hasSlotContent(nodes: VNode[]): boolean {
	return nodes.some(node => {
		if (node.type === Comment) return false
		if (node.type === Text) return Boolean(String(node.children ?? '').trim())
		if (node.type === Fragment) {
			return Array.isArray(node.children) && hasSlotContent(node.children as VNode[])
		}
		return true
	})
}

function hasDefaultSlotContent(): boolean {
	return hasSlotContent(slots.default?.() ?? [])
}

const showEmptySearch = computed(() => {
	return (
		isSearchable.value &&
		Boolean(search.value?.trim()) &&
		optionCount.value === 0
	)
})
const showEmpty = computed(() => optionCount.value === 0 && !showEmptySearch.value)
const visibleSelectedOptions = computed(() => {
	const modelValue = props.modelValue
	if (!isMultipleSelect.value || !Array.isArray(modelValue)) return []
	return options.value.filter(option =>
		modelValue.some(selected => isEqualModelValue(selected, option)),
	)
})
const allVisibleSelected = computed(() => {
	if (!isMultipleSelect.value || optionCount.value === 0) return false
	return visibleSelectedOptions.value.length === optionCount.value
})
const allOptionsSelected = computed(() => {
	const modelValue = props.modelValue
	if (!isMultipleSelect.value || !Array.isArray(modelValue)) return false
	if (labelOptions.value.length === 0) return false
	return labelOptions.value.every(option =>
		modelValue.some(selected => isEqualModelValue(selected, option)),
	)
})
const allNestedTopLevelOptionsSelected = computed(() => {
	const modelValue = props.modelValue
	if (!props.keepParentUnchecked || !Array.isArray(modelValue)) return false
	if (nestedTopLevelOptions.value.length === 0) return false
	return nestedTopLevelOptions.value.every(option =>
		modelValue.some(selected => isEqualModelValue(selected, option)),
	)
})
const isAllSelected = computed(() => {
	if (props.keepParentUnchecked) return allNestedTopLevelOptionsSelected.value
	return allOptionsSelected.value
})
const selectedMultipleOptions = computed<Option[]>(() => {
	if (!Array.isArray(props.modelValue)) return []
	return props.modelValue as Option[]
})
const selectedMultipleLabels = computed(() => {
	return selectedMultipleOptions.value.map(option => getOptionLabel(option))
})

function isSelectedItemDisabled(option: Option): boolean {
	return registeredOptions.value.some(
		registeredOption =>
			registeredOption.disabled &&
			isEqualModelValue(registeredOption.option, option),
	)
}

const renderDummyOptions = computed(() => {
	return !open.value && props.modelValue !== undefined
})

/**
 * Adds an option to the dropdown item after the dropdown item is added.
 * @param option
 * @returns
 */
function addOption(
	id: symbol,
	option: Option,
	label?: string,
	isNestedTopLevel = false,
	isSingleSelectableParent = false,
	disabled = false,
) {
	const registeredOption = {
		id,
		option,
		label,
		isNestedTopLevel,
		isSingleSelectableParent,
		disabled,
	}
	const existingOptionIndex = registeredOptions.value.findIndex(
		registeredOption => registeredOption.id === id,
	)
	if (existingOptionIndex === -1) {
		registeredOptions.value.push(registeredOption)
	} else {
		registeredOptions.value.splice(existingOptionIndex, 1, registeredOption)
	}
	scheduleRegisteredOptionsSync()
}

/**
 * Removes an option from the dropdown item after dropdown item is removed.
 * @param option
 */
function removeOption(id: symbol) {
	const index = registeredOptions.value.findIndex(item => item.id === id)
	if (index === -1) return
	registeredOptions.value.splice(index, 1)
	scheduleRegisteredOptionsSync()
}

function scheduleRegisteredOptionsSync() {
	if (syncRegisteredOptionsPending) return
	syncRegisteredOptionsPending = true
	queueMicrotask(() => {
		syncRegisteredOptionsPending = false
		syncRegisteredOptions()
	})
}

function syncRegisteredOptions() {
	const nextOptions: Option[] = []
	const nextNestedTopLevelOptions: Option[] = []
	const nextOptionLabels: Record<string, string> = {}

	registeredOptions.value.forEach(registration => {
		if (!nextOptions.some(option => isEqualModelValue(option, registration.option))) {
			nextOptions.push(registration.option)
		}
		if (
			registration.isNestedTopLevel &&
			!nextNestedTopLevelOptions.some(option =>
				isEqualModelValue(option, registration.option),
			)
		) {
			nextNestedTopLevelOptions.push(registration.option)
		}
		if (registration.label) {
			nextOptionLabels[getOptionKey(registration.option)] = registration.label
		}
	})

	options.value = nextOptions
	nestedTopLevelOptions.value = nextNestedTopLevelOptions
	optionLabels.value = nextOptionLabels
}

/**
 * Removes a selected item from the model value in multiple mode.
 * @param option - The option to remove.
 */
function onRemoveSelectedItem(option: Option) {
	if (!isMultipleSelect.value || !Array.isArray(props.modelValue)) return
	const newValue = (props.modelValue as Option[]).filter(
		(item: Option) => !isEqual(item, option),
	)
	emit('update:modelValue', newValue)
}

function getItemLabel(item: Option): string {
	if (typeof item === 'string' || typeof item === 'number') {
		return String(item)
	}
	return (
		((item as Record<string, unknown>)?.[props.keyLabel] as string) ??
		String(item)
	)
}

function getFallbackValueLabel(value: Option): string {
	if (value && !Array.isArray(value) && typeof value === 'object') {
		const label = value[props.keyLabel]
		if (
			typeof label === 'string' ||
			typeof label === 'number' ||
			typeof label === 'boolean'
		) {
			return String(label)
		}
	}
	if (
		typeof value === 'string' ||
		typeof value === 'number' ||
		typeof value === 'boolean'
	) {
		return String(value)
	}
	try {
		return JSON.stringify(value) ?? String(value)
	} catch {
		return String(value)
	}
}

function getOptionKey(option: Option): string {
	return getDropdownOptionKey(option)
}

function getOptionLabel(option: Option): string {
	return optionLabels.value[getOptionKey(option)] ?? getItemLabel(option)
}

function getSelectedMultipleLabel(): string {
	if (isAllSelected.value) return resolvedAllSelectedLabel.value
	if (selectedMultipleLabels.value.length <= props.maxSelectedLabels) {
		return selectedMultipleLabels.value.join(', ')
	}
	return resolvedSelectedLabel.value
}

// React on mount to set up a resize observer and adjust the button size accordingly
onMounted(() => {
	if (!props.fitContent) {
		const resizeObserver = new ResizeObserver(
			updateDropdownContentContainerWidth,
		)
		if (triggerButtonDropdown.value) {
			resizeObserver.observe(triggerButtonDropdown.value)
		}
		onBeforeUnmount(() => resizeObserver.disconnect())
		updateDropdownContentContainerWidth()
	}
})

/**
 * Handle clicks outside the dropdown to close it during the capture phase.
 * It checks if the click occurred outside any dropdown content elements and closes the dropdown if it did.
 * This still works when an ancestor stops click propagation.
 */
useEventListener(
	'click',
	event => {
		const input = getCustomTriggerInput()
		if (input) {
			if (document.activeElement === input) {
				// if input is focused, do not close the dropdown
				return
			}
		}
		// Check if click is within any nested dropdown content
		const isInNestedDropdown = (event.target as HTMLElement).closest(
			'.dropdown__content',
		)
		if (isInNestedDropdown) {
			return
		}
		const preventsOutsideClose = (event.target as HTMLElement).closest(
			'[data-dropdown-keep-open]',
		)
		if (preventsOutsideClose) {
			return
		}

		const eventTarget = event.target instanceof Node ? event.target : null
		const clickedOutside = contentRef.every(target => {
			if (!target.value) return true
			return !target.value.contains(eventTarget)
		})
		if (clickedOutside) {
			emit('outside-close', event)
			closeDropdown()
		}
	},
	{ capture: true },
)

function getCustomTriggerInput(): HTMLInputElement | null {
	return triggerButtonDropdown.value?.querySelector('input') ?? null
}

/**
 * Watcher to emit a 'typing' event when the search term changes.
 */
watch(search, val => {
	emit('typing', val ?? '')
})

// Preserve the unfiltered option set so search results do not change the trigger label.
watch(
	[options, search],
	() => {
		if (search.value?.trim()) return
		labelOptions.value = [...options.value]
	},
	{ immediate: true, deep: true, flush: 'post' },
)

/**
 * Watcher for changes in `listItemDropdownRef` and options.
 * The options is updated when the dropdown group items are updated.
 * Updates the dropdown options and manages the select all state based on the provided dropdown group items.
 */
watch(
	[options, listItemDropdownRef, () => props.valueFormatter, () => props.keyLabel],
	() => {
		findAndSetSelectedElement()
	},
	{ immediate: true, deep: true },
)

/**
 * Watcher for changes in `props.modelValue`.
 * Updates the selected element based on the model value.
 */
const searchField = ref()
watch(
	() => props.modelValue,
	() => {
		findAndSetSelectedElement()
		if (props.multiple) {
			searchField.value?.focus()
		}
	},
	{ immediate: true, deep: true },
)

const baseInputRef = ref<InstanceType<typeof BaseInput> | null>(null)

function validate() {
	if (useValidation.value) {
		return baseInputRef.value?.validate()
	}
}

function resetValidation() {
	if (useValidation.value) {
		baseInputRef.value?.reset()
	}
}

function focusAndShake() {
	if (useValidation.value) {
		baseInputRef.value?.focusAndShake()
	}
}

/**
 * This function is used to focus the input.
 */
function focus() {
	const trigger = triggerButtonDropdown.value
	if (!trigger) return

	const focusTarget = trigger.matches('button, [tabindex]:not([tabindex="-1"])')
		? trigger
		: trigger.querySelector<HTMLElement>(
				'button, [tabindex]:not([tabindex="-1"])',
			)
	focusTarget?.focus()
	emit('focus')
}

provide('selectedOption', selectedOption)
provide('addOption', addOption)
provide('removeOption', removeOption)
provide('onSelectOption', onSelectOption)
	provide('onSelectOptions', onSelectOptions)
	provide('onSelectNestedParent', onSelectNestedParent)
provide('isOptionSelected', isOptionSelected)
provide('setSelectedElement', setSelectedElement)
	provide('isMultipleSelect', isMultipleSelect)
	provide('keepParentUnchecked', computed(() => props.keepParentUnchecked))
provide('uniqueIdDropdown', uniqueIdDropdown)
provide('onRemoveSelectedItem', onRemoveSelectedItem)
provide('isSelectedItemDisabled', isSelectedItemDisabled)
provide('dropdownSearch', search)

defineExpose({
	openDropdown,
	closeDropdown,
	validate,
	resetValidation,
	focusAndShake,
	focus,
})
</script>

<template>
	<BaseInput
		ref="baseInputRef"
		class="min-w-0 max-w-full"
		:model-value="modelValue ?? undefined"
		:validation-rules="rules"
		:use-validation="useValidation"
		:focus-function="focus"
	>
		<template #default>
			<div :class="[{ inline: props.inline }, 'text-main']">
				<PopoverRoot v-bind="forwarded" :open="true">
					<DropdownTrigger
						:class="props.class"
						:data-cy="slots.trigger ? dataCy : undefined"
						:data-testid="
							slots.trigger ? (props.dataTestid ?? dataCy) : undefined
						"
					>
						<div :ref="contentRef[0]">
							<div
								v-if="slots.trigger"
								ref="triggerButtonDropdown"
								tabindex="0"
								class="cursor-pointer"
								@click="onClickDropdown(!open)"
							>
								<slot
									name="trigger"
									:open="open"
									:label="selectedElement || selectedOption"
									:selected-count="selectedItemCount"
									:option-count="optionCount"
									:all-selected="allVisibleSelected"
									:all-options-selected="isAllSelected"
								/>
							</div>
							<div v-else>
								<div ref="triggerButtonDropdown">
									<Button
										:disabled="props.disabled"
										:size="props.size"
										:class="
											cn(
												'dropdown__dropdown-trigger group min-w-0 [&>div]:min-w-0',
												props.class,
												dropdownTriggerVariants({ disabled: props.disabled }),
											)
										"
										:data-cy="dataCy"
										:data-testid="props.dataTestid ?? dataCy"
										type="button"
										variant="neutral"
										@click="onClickDropdown(!open)"
									>
										<div
											class="flex w-full min-w-0 items-center justify-between gap-2"
										>
											<div class="flex flex-1 items-center gap-2 min-w-0">
												<div
													v-if="props.multiple"
													class="flex items-center gap-2 min-w-0 truncate"
												>
													<slot
														name="multiple-label"
														:labels="selectedMultipleLabels"
														:selected-count="selectedItemCount"
														:option-count="optionCount"
														:all-selected="allVisibleSelected"
											:all-options-selected="isAllSelected"
														:indeterminate="isIndeterminate"
														:placeholder="
															props.placeholder || 'Select options..'
														"
													>
														<span
															:class="[
																'truncate',
																!hasSelectedMultipleValues &&
																	'text-placeholder',
															]"
														>
															{{ selectedOption }}
														</span>
														<span
															v-if="
												selectedItemCount > 2 && !isAllSelected
															"
															class="inline-flex items-center justify-center w-5 h-5 shrink-0 rounded-full text-caption-md bg-primary-default text-neutral-50 font-semibold"
														>
															{{ selectedItemCount }}
														</span>
													</slot>
												</div>
												<!-- v-html-sanitized -->
												<div
													v-else-if="selectedElement"
													:class="[
														'min-w-0 truncate',
														!hasModelValue && 'text-placeholder',
													]"
													v-html="sanitizeHtml(selectedElement)"
												/>
												<p
													v-else
													:class="[
														'min-w-0 truncate',
														!hasModelValue && 'text-placeholder',
													]"
												>
													{{ selectedOption }}
												</p>
											</div>
											<DropdownChevron
												v-if="!props.pending"
												:open="open"
												:icon-class="
													cn(
														'text-title-sm text-placeholder',
														props.disabled && 'text-disabled',
													)
												"
											/>
											<div v-else>
												<Spinner class="w-3 h-3 -mt-2 mr-2" />
											</div>
										</div>
									</Button>
								</div>
							</div>
						</div>
					</DropdownTrigger>
					<PopoverPortal :disabled="isPopoverPortalDisabled">
						<div>
							<!-- Handle if value has been selected and dropdown is closed and there are one or more options selected -->
							<!-- DropdownContent component has a render performance issue if there are too many dropdowns rendered -->
							<div
								v-if="renderDummyOptions"
								:id="uniqueIdDropdown"
								ref="listItemDropdownRef"
								class="hidden"
							>
								<slot />
							</div>
							<DropdownContent
								v-else-if="open"
								:style="dropdownContentContainerSize"
								:side="props.side"
								:align="props.align"
								:inline="props.inline"
								:avoid-collisions="side ? false : true"
								:prioritize-position="side ? false : true"
								:data-cy="props.dataCy ? `${props.dataCy}_content` : undefined"
								:data-testid="
									(props.dataTestid ?? props.dataCy)
										? `${props.dataTestid ?? props.dataCy}_content`
										: undefined
								"
							>
								<div
									:ref="contentRef[1]"
									:style="dropdownContentContainerSize"
									class="min-w-50"
								>
									<div
										v-if="isSearchable || isMultipleSelect"
										class="flex flex-col gap-3 pt-3 pb-2"
									>
										<div
											v-if="isSearchable"
											class="flex items-center w-full text-main px-4"
										>
											<Input
												v-model="search"
												:placeholder="resolvedSearchPlaceholder"
												style="width: 100%"
												size="sm"
												:data-cy="props.dataCySearchInput"
												:data-testid="
													props.dataTestidSearchInput ?? props.dataCySearchInput
												"
											>
												<template #prefix>
													<i class="si-search text-main" />
												</template>
											</Input>
										</div>
										<div
										v-if="hasSelectedMultipleValues"
											class="flex max-w-full min-w-0 flex-wrap gap-1 px-4"
										>
											<DropdownSelectedItem
												v-for="(item, index) in selectedMultipleOptions"
												:key="index"
												:value="item"
												size="small"
											>
												{{ getOptionLabel(item) }}
											</DropdownSelectedItem>
										</div>
										<div
										v-if="isMultipleSelect && !search?.trim() && !props.pending"
											class="cursor-pointer px-4"
											data-dropdown-select-all
											@click.stop.prevent.capture="onCheckedAll"
										>
											<Checkbox
												:checked="allVisibleSelected"
												:indeterminate="isIndeterminate"
											>
												<p class="text-body-md">{{ selectAllLabel }}</p>
											</Checkbox>
										</div>
									</div>
									<div
										:id="uniqueIdDropdown"
										ref="listItemDropdownRef"
										class="overflow-y-auto"
										:class="props.scrollable && 'max-h-52'"
									>
										<slot />
										<slot
											v-if="showEmptySearch && !hasDefaultSlotContent()"
											name="empty-search"
											:query="search"
										>
											<p class="px-4 py-2 text-body-md text-placeholder">
												{{ EMPTY_DATA_MESSAGE_TEXT }}
											</p>
										</slot>
										<slot v-else-if="showEmpty && !hasDefaultSlotContent()" name="empty">
											<p class="px-4 py-2 text-body-md text-placeholder">
												{{ EMPTY_DATA_MESSAGE_TEXT }}
											</p>
										</slot>
									</div>
									<div
										v-if="isMultipleSelect && slots.footer"
										class="border border-t border-main"
										data-dropdown-keep-open
									>
										<slot
											slot
											name="footer"
											:selected-count="selectedItemCount"
											:option-count="optionCount"
											:all-selected="allVisibleSelected"
										/>
									</div>
								</div>
							</DropdownContent>
						</div>
					</PopoverPortal>
				</PopoverRoot>
			</div>
		</template>
		<template #errors="{ validation }">
			<DropdownErrorMessage :validation="validation">
				<template #required>
					<slot name="required" :validation="validation" />
				</template>
				<template #errors>
					<slot name="errors" :validation="validation" />
				</template>
			</DropdownErrorMessage>
		</template>
		<template v-if="slots.hint" #hint>
			<slot name="hint" />
		</template>
	</BaseInput>
</template>

<style scoped>
@reference "../../config/tailwind.css";

.dropdown__dropdown-trigger {
	@apply hover:border-main hover:bg-transparent;
}

.input__has-error .dropdown__dropdown-trigger {
	@apply border-danger-500 shadow-danger;
}
* {
	scrollbar-width: thin;
	scrollbar-color: #bbbdc5 white;
}
*::-webkit-scrollbar {
	width: 8px;
	height: 8px;
}
*::-webkit-scrollbar-track {
	background: white;
	border-radius: 8px;
}
*::-webkit-scrollbar-thumb {
	background-color: #bbbdc5;
	border-radius: 8px;
	border: 2px solid white;
}
*:hover::-webkit-scrollbar-thumb {
	background-color: #aaa;
}
.inline [data-reka-popper-content-wrapper] {
	position: relative !important;
	transform: none !important;
}
</style>
