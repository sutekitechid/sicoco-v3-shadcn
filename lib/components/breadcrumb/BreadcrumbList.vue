<script lang="ts" setup>
/**
 * BreadcrumbList component is a wrapper for BreadcrumbEllipsis and BreadcrumbSeparator components.
 * On tablet and desktop, when there are more than five items, an ellipsis is shown in place
 * of the collapsed middle items. Clicking the ellipsis expands all items inline with a fade
 * transition.
 * @slot default - BreadcrumbItem components
 *
 * @props class - Additional classes
 *
 * @example
 * <BreadcrumbList>
 * 	<BreadcrumbItem href="/home">Home</BreadcrumbItem>
 * 	<BreadcrumbItem href="/about">About</BreadcrumbItem>
 * 	<BreadcrumbItem href="/contact">Contact</BreadcrumbItem>
 * 	<BreadcrumbItem href="/services">Services</BreadcrumbItem>
 * </BreadcrumbList>
 */
import { HTMLAttributes, h, computed, ref, type VNode } from 'vue'
import { useWindowSize } from '@vueuse/core'
import { cn } from '../../utils/tw-merge'
import { BreadcrumbSeparator, BreadcrumbEllipsis } from '.'
import { isFragment } from '../../utils/vnode'
import { Breakpoint } from '../../utils/viewport'

const props = defineProps<{
	class?: HTMLAttributes['class']
}>()

const slots = defineSlots()

const computedDefaultSlot = computed(() => slots.default?.() ?? [])

const isExpanded = ref(false)
const { width } = useWindowSize()

type Item = {
	vnode: ReturnType<typeof h>
	key: string | number
}

const ELLIPSIS_KEY = 'ellipsis'
const SEPARATOR_KEY = 'separator'

/**
 * Build the rendered list of breadcrumb items. When `isExpanded` is false and the
 * item count exceeds the viewport threshold, the middle items are replaced by an
 * interactive ellipsis button. Each item carries a stable key so Vue's
 * <TransitionGroup> can animate enter/leave correctly.
 */
const breadcrumbItems = computed<Item[]>(() => {
	const slotChildren = computedDefaultSlot.value[0]?.children
	const children = generateChildren(Array.isArray(slotChildren) ? slotChildren : [])
	const exceedsThreshold = width.value >= Breakpoint.MD && children.length > 5

	if (!exceedsThreshold || isExpanded.value) {
		return children.map((c, i) => ({ vnode: c, key: i }))
	}

	return [
		{ vnode: children[0], key: 0 },
		{ vnode: children[1], key: 1 },
		{
			vnode: h(BreadcrumbEllipsis, {
				interactive: true,
				onClick: () => {
					isExpanded.value = true
				},
			}),
			key: ELLIPSIS_KEY,
		},
		{ vnode: h(BreadcrumbSeparator), key: SEPARATOR_KEY },
		{ vnode: children[children.length - 2], key: children.length - 2 },
		{ vnode: children[children.length - 1], key: children.length - 1 },
	]
})

// merge all children into one array
function generateChildren(children: VNode[]): VNode[] {
	const result: VNode[] = []

	for (const child of children) {
		if (isFragment(child)) {
			const fragmentChildren = Array.isArray(child.children)
				? child.children as VNode[]
				: []
			result.push(...generateChildren(fragmentChildren))
		} else {
			result.push(child)
		}
	}

	return result
}
</script>

<template>
	<TransitionGroup
		tag="ol"
		name="breadcrumb"
		:class="
			cn(
				'relative flex min-w-0 items-center gap-1.5 overflow-x-auto whitespace-nowrap sm:gap-2.5 min-h-7',
				props.class
			)
		"
	>
		<div v-if="false">
			<slot />
		</div>
		<component
			:is="item.vnode"
			v-for="item in breadcrumbItems"
			:key="item.key"
		/>
	</TransitionGroup>
</template>
