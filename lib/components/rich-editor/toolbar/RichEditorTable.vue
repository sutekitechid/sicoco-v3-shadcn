<script setup lang="ts">
import type { Editor } from '@tiptap/vue-3'
import Tooltip from '../../tooltip/Tooltip.vue'
import TooltipContent from '../../tooltip/TooltipContent.vue'

const props = defineProps<{
	editor?: Editor
	disabled?: boolean
}>()

function insertTable() {
	props.editor?.chain().focus().insertTable({ rows: 1, cols: 3, withHeaderRow: false }).run()
}
</script>

<template>
	<div class="rich-editor-toolbar-control">
		<Tooltip trigger="hover">
			<template #trigger>
				<button type="button" class="rich-editor-table text-label-lg" :disabled="disabled" @click="insertTable">
					<i class="si-table" />
				</button>
			</template>
			<TooltipContent variant="black">Insert Table</TooltipContent>
		</Tooltip>
	</div>
</template>
