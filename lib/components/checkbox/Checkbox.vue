<script setup lang="ts">
/**
 * Checkbox component is a component that allows users to select one or more options from a set of options.
 *
 * @example
 * <Checkbox v-model="checked" value="1">Option 1</Checkbox>
 *
 * @props {string} class - Additional custom CSS classes.
 * @props {string} variant - Defines the style variant of the checkbox.
 * @props {string} id - The unique identifier for the checkbox.
 * @props {boolean} disabled - Whether the checkbox is disabled.
 * @props {boolean|string|number|object|Array<any>|null} modelValue - The value of the checkbox.
 * @props {boolean|string|number|object|Array<any>|null} value - The value of the checkbox.
 * @props {boolean} indeterminate - Whether the checkbox is in an indeterminate state.
 * @props {boolean} required - Whether the checkbox is required.
 *
 * @emits {boolean} update:checked - Emitted when the checkbox is checked.
 * @emits {Event} blur - Emitted when the checkbox loses focus.
 *
 */

import uniqueId from 'lodash/uniqueId'
import { computed, ref, useSlots, type HTMLAttributes } from 'vue'
import { cn } from '../../utils/tw-merge'
import {
	checkboxVariant,
	CheckboxVariant,
	CheckboxLabel,
	isChecked,
	determineModelValue,
} from '.'

import {
	CheckboxRoot,
	type AcceptableValue,
	useForwardPropsEmits,
} from 'reka-ui'

/**
 * Define props for the Checkbox component with default values.
 */
const props = withDefaults(
	defineProps<{
		class?: HTMLAttributes['class']
		variant?: CheckboxVariant['variant']
		size?: CheckboxVariant['size']
		rounded?: boolean
		checkedIcon?: string
		id?: string
		disabled?: boolean
		modelValue?: boolean | string | number | object | Array<unknown> | null
		value?: boolean | string | number | object | Array<unknown> | null
		indeterminate?: boolean
		alwaysShowIndicator?: boolean
		dataCy?: string
		dataTestid?: string
		checked?: boolean | null
	}>(),
	{
		checkedIcon: 'si-check',
		checked: null,
	}
)

const emits = defineEmits(['update:checked', 'update:modelValue', 'blur'])

/**
 * Extract delegated props from the props object.
 */
const delegatedProps = computed(() => {
	const { ...delegated } = props

	return delegated
})

/**
 * Forward props and emits to the Checkbox component.
 */
const forwarded = useForwardPropsEmits(delegatedProps)

/**
 * Generate a unique identifier for the checkbox if not provided.
 */
const computedId = computed(() => props.id || uniqueId('checkbox-'))

/**
 * Update the checked state of the checkbox.
 */

/**
 * Determine if the checkbox is checked.
 */
const checked = computed(() => {
	if (props.checked !== null) {
		return props.checked
	}
	return isChecked(props.value, props.modelValue)
})

const rekaValue = computed<AcceptableValue | undefined>(() => {
	if (typeof props.value === 'boolean' || Array.isArray(props.value)) {
		return String(props.value)
	}

	return props.value as AcceptableValue | undefined
})

const checkboxInput = ref<{ $el: HTMLElement } | null>(null)

function click() {
	checkboxInput.value?.$el?.click()
}

function onUpdateChecked(value: boolean | 'indeterminate') {
	const checked = value === true
	const computedModelValue = determineModelValue(
		checked,
		props.value,
		props.modelValue
	) as string | number | boolean | object | unknown[] | null

	emits('update:modelValue', computedModelValue)
}

const slots = useSlots()

defineExpose({
	click,
})
</script>

<template>
	<div :class="cn('flex items-center space-x-2')">
		<!-- CheckboxRoot is a component that wraps the checkbox input and label. -->
		<CheckboxRoot
			v-bind="forwarded"
			:id="computedId"
			ref="checkboxInput"
			:data-cy="dataCy"
			:data-testid="props.dataTestid ?? dataCy"
			:class="
				cn(
					'checkbox',
					checkboxVariant({
						variant,
						disabled,
						size,
						rounded,
						alwaysShowIndicator,
					}),
					props.class
				)
			"
			:model-value="indeterminate ? 'indeterminate' : checked"
			:value="rekaValue"
			@update:model-value="onUpdateChecked"
		>
			<slot name="trigger" />
			<!-- checkbox indicator is a component that displays the checkbox icon. -->
			<div
			v-if="checked || indeterminate || alwaysShowIndicator"
				:class="
					cn(
						'flex h-full w-full items-center justify-center text-xs text-stroke-1'
					)
				"
			>
				<slot name="indicator">
					<i
						:class="
							cn(indeterminate ? 'si-minus' : checkedIcon, 'animate-reveal')
						"
					/>
				</slot>
			</div>
		</CheckboxRoot>
		<!-- CheckboxLabel is a component that displays the checkbox label. -->
		<CheckboxLabel v-if="slots.default" :for="computedId">
			<slot />
		</CheckboxLabel>
	</div>
</template>

<style scoped>
.animate-reveal {
	clip-path: inset(0 100% 0 0);
	animation: reveal 500ms cubic-bezier(0.4, 0, 0.23, 1) forwards;
}

@keyframes reveal {
	to {
		clip-path: inset(0 0 0 0);
	}
}
</style>
