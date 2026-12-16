<template>
	<div
		ref="baseInputRef"
		:data-validation-id="uid"
		:class="baseInputClass"
		v-bind="
			isInvalidAndDirty && errorHeight > 0
				? { style: { marginBottom: `${errorHeight}px` } }
				: {}
		"
	>
		<slot :invalid="invalid" :dirty="dirty" :validate="validateInput" />
		<div
			v-show="isInvalidAndDirty"
			ref="errorRef"
			class="input__help-message text-danger-default text-left absolute w-full text-caption-md"
		>
			<div class="flex gap-1 items-start mt-1">
				<i
					class="si-heroicon-solid-exclamation-circle before:text-label-lg"
				></i>
				<span class="my-auto">
					<slot name="errors" :validation="v$.modelValue" />
				</span>
			</div>
		</div>
		<div
			v-if="isInvalidAndDirty || slots.hint || slots.counter"
			:class="['absolute w-full flex text-caption-md text-neutral-700 gap-2']"
		>
			<div
				v-show="!isInvalidAndDirty && slots.hint"
				ref="hintRef"
				class="flex gap-1 items-start"
			>
				<i class="si-heroicon-solid-information-circle text-label-lg"></i>
				<span class="my-auto">
					<slot name="hint" />
				</span>
			</div>
			<div v-if="slots.counter" class="ml-auto">
				<slot name="counter" />
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import {
	ref,
	computed,
	onMounted,
	onUnmounted,
	watch,
	nextTick,
	inject,
	useSlots,
} from 'vue'
import useVuelidate from '@vuelidate/core'
import uniqueId from 'lodash/uniqueId'
import isEqual from 'lodash/isEqual'
import cloneDeep from 'lodash/cloneDeep'
import { useDebounceFn, useResizeObserver } from '@vueuse/core'
import { validate, reset } from './validation'
import { baseInputCva } from './index'
import type { DirtyChecker, ValidateFunctionObject } from '../form-input'

const props = defineProps({
	modelValue: {
		type: [String, Number, Boolean, Object, Array, File],
		default: undefined,
	},
	dirtyValue: {
		type: [String, Number, Boolean, Object, Array, File],
		default: undefined,
	},
	validationRules: {
		type: Object,
		default: () => ({}),
	},
	useValidation: Boolean,
	focusFunction: {
		type: Function,
		default: undefined,
	},
})

const slots = useSlots()

const modelValue = computed(() => props.modelValue)
const dirtyValue = computed(() => props.dirtyValue ?? modelValue.value)
const validationRules = computed(() => props.validationRules)

// Initialize vuelidate instance once
let v$ = useVuelidate(validationRules, { modelValue })

// Create reactive computed properties for validation states
const dirty = computed(() => {
	return v$.value.modelValue.$dirty
})

const invalid = computed(() => {
	return v$.value.modelValue.$invalid
})

const isInvalidAndDirty = computed(() => invalid.value && dirty.value)

// register validate func to custom form
const uid = `input__${uniqueId()}`

const validateInput = () => {
	return validate(v$)
}

const resetInput = () => {
	reset(v$)
}

/**
 * Focus the input and shake it to indicate an error.
 * This function is called when the input is invalid and needs attention.
 * It will add a 'shake' class to the input element to trigger a CSS animation.
 */
function focusAndShake() {
	if (baseInputRef.value) {
		props.focusFunction?.()
	}

	nextTick(() => {
		baseInputRef.value?.classList.add('shake')
	})

	setTimeout(() => {
		baseInputRef.value?.classList.remove('shake')
	}, 500)
}

defineExpose({
	validate: validateInput,
	reset: resetInput,
	focusAndShake,
})

const registerValidateFunc = inject<((func: ValidateFunctionObject) => void) | undefined>(
	'registerValidateFunc',
	undefined,
)
const removeValidateFunc = inject<((id: string) => void) | undefined>('removeValidateFunc', undefined)
const registerDirtyChecker = inject<((checker: DirtyChecker) => void) | undefined>(
	'registerDirtyChecker',
	undefined,
)
const removeDirtyChecker = inject<((id: string) => void) | undefined>('removeDirtyChecker', undefined)
const notifyDirtyChange = inject<(() => void) | undefined>('notifyDirtyChange', undefined)
const baseInputRef = ref<HTMLElement | null>(null)

// Dirty state tracking
const initialValue = ref<
	| string
	| number
	| boolean
	| Record<string, unknown>
	| unknown[]
	| File
	| undefined
>(undefined)

function isDirty(): boolean {
	return !isEqual(dirtyValue.value, initialValue.value)
}

function captureInitialValue() {
	initialValue.value = cloneDeep(dirtyValue.value)
}

function registerInputDirtyChecker() {
	if (!registerDirtyChecker) {
		return
	}
	captureInitialValue()
	registerDirtyChecker({
		id: existingValidationId.value,
		isDirty,
		captureInitialValue,
	})
}

function removeInputDirtyChecker() {
	if (!removeDirtyChecker) {
		return
	}
	removeDirtyChecker(existingValidationId.value)
}

const existingValidationId = computed(() => {
	// find existing data-validation-id in the this component only
	// we should not use the uuid again, because it maybe rendered in ssr already
	const dataValidationId =
		baseInputRef.value?.getAttribute('data-validation-id') || uid
	return `[data-validation-id="${dataValidationId}"]`
})

const registerInputValidateFunction = () => {
	if (!props.useValidation) {
		return
	}
	if (!registerValidateFunc) {
		return
	}

	registerValidateFunc({
		validate: validateInput,
		reset: resetInput,
		validationId: existingValidationId.value,
		focusFunction: focusAndShake,
	})
}

onMounted(() => {
	nextTick(() => {
		registerInputValidateFunction()
		registerInputDirtyChecker()

		// Initial calculation
		debouncedUpdateErrorHeight()
	})
})

onUnmounted(() => {
	removeInputDirtyChecker()
	if (!removeValidateFunc) {
		return
	}
	removeValidateFunc(existingValidationId.value)
})

// watch useValidation
watch(
	() => props.useValidation,
	() => {
		registerInputValidateFunction()
	},
)

// watch validationRules
watch(
	() => props.validationRules,
	() => {
		registerInputValidateFunction()
	},
	{ deep: true },
)

// Watch modelValue changes to notify dirty state
watch(
	dirtyValue,
	() => {
		notifyDirtyChange?.()
	},
	{ deep: true },
)

const errorRef = ref<HTMLElement | null>(null)
const oneErrorLineHeight = 30

// Make errorHeight reactive using ref instead of computed
const errorHeight = ref(0)

// Debounced update function to prevent excessive calculations
const debouncedUpdateErrorHeight = useDebounceFn(() => {
	if (!isInvalidAndDirty.value) {
		errorHeight.value = 0
		return
	}

	if (!errorRef.value) {
		errorHeight.value = 0
		return
	}

	nextTick(() => {
		if (errorRef.value) {
			const offsetHeight = errorRef.value.offsetHeight
			errorHeight.value =
				offsetHeight <= oneErrorLineHeight ? 0 : offsetHeight || 0
		}
	})
}, 50) // 50ms debounce

// Watch for all validation-related changes
watch(
	[isInvalidAndDirty, () => props.validationRules],
	() => {
		debouncedUpdateErrorHeight()
	},
	{ deep: true, flush: 'post' },
)

// Setup ResizeObserver for error element to detect content changes
useResizeObserver(errorRef, () => {
	debouncedUpdateErrorHeight()
})

const hintRef = ref(null)

// Setup ResizeObserver for hint element
const hintHeight = ref(0)
useResizeObserver(hintRef, entries => {
	const entry = entries[0]
	if (entry) {
		hintHeight.value = entry.contentRect.height
	}
})

const baseInputClass = computed(() => {
	const result = baseInputCva({ invalid: isInvalidAndDirty.value })
	return result
})
</script>

<style scoped>
.input__has-error.shake {
	animation: shake 0.5s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
}
@keyframes shake {
	10%,
	90% {
		transform: translateX(-2px);
	}
	20%,
	80% {
		transform: translateX(4px);
	}
	30%,
	50%,
	70% {
		transform: translateX(-8px);
	}
	40%,
	60% {
		transform: translateX(8px);
	}
}
</style>
