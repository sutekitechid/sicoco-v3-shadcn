<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import { Dropdown } from '../../dropdown'
import Tooltip from '../../tooltip/Tooltip.vue'
import TooltipContent from '../../tooltip/TooltipContent.vue'

const props = defineProps<{
	editor?: Editor
	disabled?: boolean
}>()

type Alignment = 'left' | 'center' | 'right' | 'justify'

const dropdownRef = ref<InstanceType<typeof Dropdown> | null>(null)
const iconMap: Record<Alignment, string> = {
	left: 'si-rt-text-align-left',
	center: 'si-rt-text-align-center',
	right: 'si-rt-text-align-right',
	justify: 'si-rt-text-align-justify',
}
const options: { value: Alignment; label: string; shortcut: string }[] = [
	{ value: 'left', label: 'Align Left', shortcut: 'Ctrl+Shift+L' },
	{ value: 'center', label: 'Align Center', shortcut: 'Ctrl+Shift+E' },
	{ value: 'right', label: 'Align Right', shortcut: 'Ctrl+Shift+R' },
	{ value: 'justify', label: 'Justify', shortcut: 'Ctrl+Shift+J' },
]
const currentAlignment = computed<Alignment>(() => {
	if (props.editor?.isActive({ textAlign: 'center' })) return 'center'
	if (props.editor?.isActive({ textAlign: 'right' })) return 'right'
	if (props.editor?.isActive({ textAlign: 'justify' })) return 'justify'
	return 'left'
})

function handleSelect(value: Alignment) {
	props.editor?.chain().focus().setTextAlign(value).run()
	dropdownRef.value?.closeDropdown?.()
}
</script>

<template>
	<div class="rich-editor-toolbar-control">
		<Dropdown ref="dropdownRef" :model-value="currentAlignment" :disabled="disabled">
		<template #trigger>
			<Tooltip trigger="hover">
				<template #trigger>
					<div class="rich-editor-alignment flex items-center">
						<i :class="iconMap[currentAlignment]" />
						<i class="si-heroicon-outline-chevron-down text-label-sm"></i>
					</div>
				</template>
				<TooltipContent variant="black">Text Alignment</TooltipContent>
			</Tooltip>
		</template>
		<div class="flex gap-1 p-1">
			<Tooltip v-for="option in options" :key="option.value" trigger="hover">
				<template #trigger>
					<button
						type="button"
						class="p-1.5 rounded-sm hover:bg-neutral-100"
						:class="{ 'bg-neutral-200': currentAlignment === option.value }"
						@click="handleSelect(option.value)"
					>
						<i :class="iconMap[option.value]" />
					</button>
				</template>
				<TooltipContent variant="black">{{ option.label }} ({{ option.shortcut }})</TooltipContent>
			</Tooltip>
		</div>
		</Dropdown>
	</div>
</template>
