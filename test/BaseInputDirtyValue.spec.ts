import { defineComponent, h, nextTick, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { expect, test } from 'vitest'
import BaseInput from '../lib/components/base-input/BaseInput.vue'
import FormInput from '../lib/components/form-input/FormInput.vue'

test('uses dirtyValue for form dirty tracking while modelValue remains independent', async () => {
	const dirtyValue = ref('<p>Initial content</p>')
	const formDirty = ref(false)
	const Harness = defineComponent({
		render() {
			return h('div', [
				h(FormInput, { 'onUpdate:dirty': (value: boolean) => { formDirty.value = value } }, {
					default: () => h(BaseInput, {
						modelValue: 'Initial content',
						dirtyValue: dirtyValue.value,
						validationRules: { modelValue: {} },
					}),
				}),
				h('span', { 'data-form-dirty': formDirty.value }),
			])
		},
	})
	const wrapper = mount(Harness)
	await nextTick()

	expect(wrapper.find('[data-form-dirty="false"]').exists()).toBe(true)

	dirtyValue.value = '<p>Edited content</p>'
	await nextTick()
	await nextTick()

	expect(wrapper.find('[data-form-dirty="true"]').exists()).toBe(true)
	wrapper.unmount()
})
