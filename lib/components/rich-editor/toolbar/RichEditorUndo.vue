<script setup lang="ts">
import type { Editor } from '@tiptap/vue-3'
import Tooltip from '../../tooltip/Tooltip.vue'
import TooltipContent from '../../tooltip/TooltipContent.vue'

const props = defineProps<{
	editor?: Editor
	disabled?: boolean
}>()

function undo() {
	props.editor?.chain().focus().undo().run()
}
</script>

<template>
	<div class="rich-editor-toolbar-control">
		<Tooltip trigger="hover">
			<template #trigger>
				<button
					type="button"
					class="rich-editor-undo text-title-sm"
					:disabled="disabled || !editor?.can().undo()"
					@click="undo"
				>
					<i class="si-rt-undo" />
				</button>
			</template>
			<TooltipContent variant="black">Undo (Ctrl+Z)</TooltipContent>
		</Tooltip>
	</div>
</template>
