<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import { Dropdown, DropdownItem } from '../../dropdown'
import type { Option } from '../../dropdown'
import Tooltip from '../../tooltip/Tooltip.vue'
import TooltipContent from '../../tooltip/TooltipContent.vue'

const props = defineProps<{
	editor?: Editor
	disabled?: boolean
}>()

type HeaderLevel = '' | '1' | '2' | '3' | '4' | '5' | '6'
const dropdownRef = ref<InstanceType<typeof Dropdown> | null>(null)
const options: { value: HeaderLevel; label: string; class: string }[] = [
	{ value: '1', label: 'Header 1', class: 'text-heading-xl' },
	{ value: '2', label: 'Header 2', class: 'text-heading-lg' },
	{ value: '3', label: 'Header 3', class: 'text-heading-md' },
	{ value: '4', label: 'Header 4', class: 'text-heading-sm' },
	{ value: '5', label: 'Header 5', class: 'text-title-lg' },
	{ value: '6', label: 'Header 6', class: 'text-title-md' },
	{ value: '', label: 'Normal', class: 'text-label-md' },
]
const currentHeader = computed<HeaderLevel>(() => {
	for (let level = 1; level <= 6; level++) {
		if (props.editor?.isActive('heading', { level })) return String(level) as HeaderLevel
	}
	return ''
})
const labelMap = Object.fromEntries(options.map(option => [option.value, option.label])) as Record<HeaderLevel, string>

function handleSelect(value: Option) {
	if (!isHeaderLevel(value)) return
	if (!value) props.editor?.chain().focus().setParagraph().run()
	else props.editor?.chain().focus().toggleHeading({ level: Number(value) as 1 | 2 | 3 | 4 | 5 | 6 }).run()
	dropdownRef.value?.closeDropdown?.()
}

function isHeaderLevel(value: Option): value is HeaderLevel {
	return options.some(option => option.value === value)
}
</script>

<template>
	<div class="rich-editor-toolbar-control">
		<Dropdown ref="dropdownRef" :disabled="disabled" :scrollable="false">
		<template #trigger>
			<Tooltip trigger="hover" class="rich-editor-header-tooltip">
				<template #trigger>
					<div class="rich-editor-header flex items-center gap-1">
						<span>{{ labelMap[currentHeader] }}</span>
						<i class="si-heroicon-outline-chevron-down text-label-sm"></i>
					</div>
				</template>
				<TooltipContent variant="black">Header Style</TooltipContent>
			</Tooltip>
		</template>
		<DropdownItem v-for="option in options" :key="option.value || 'normal'" :value="option.value" @select="handleSelect">
			<span :class="option.class">{{ option.label }}</span>
		</DropdownItem>
		</Dropdown>
	</div>
</template>
