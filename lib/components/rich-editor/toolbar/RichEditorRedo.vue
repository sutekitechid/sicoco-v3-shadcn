<script setup lang="ts">
import type { Editor } from '@tiptap/vue-3'
import Tooltip from '../../tooltip/Tooltip.vue'
import TooltipContent from '../../tooltip/TooltipContent.vue'

const props = defineProps<{
	editor?: Editor
	disabled?: boolean
}>()

function redo() {
	props.editor?.chain().focus().redo().run()
}
</script>

<template>
	<div class="rich-editor-toolbar-control">
		<Tooltip trigger="hover">
			<template #trigger>
				<button
					type="button"
					class="rich-editor-redo text-title-sm"
					:disabled="disabled || !editor?.can().redo()"
					@click="redo"
				>
					<i class="si-rt-redo" />
				</button>
			</template>
			<TooltipContent variant="black">Redo (Ctrl+Y)</TooltipContent>
		</Tooltip>
	</div>
</template>
