import { mount } from '@vue/test-utils'
import { expect, test } from 'vitest'
import { PaginationList } from 'reka-ui'
import Pagination from '../lib/components/pagination/Pagination.vue'
import ItemsPerPage from '../lib/components/pagination/ItemsPerPage.vue'

test('uses stacked mobile and tablet pagination layouts with 12px gaps', () => {
    const wrapper = mount(Pagination, {
        props: {
            total: 20000,
            perPage: 100,
            visibleItems: [],
        },
    })

    expect(wrapper.classes()).toContain('gap-3')
    expect(wrapper.classes()).toContain('desktop:flex-row')
    expect(wrapper.findComponent(ItemsPerPage).classes()).toContain('tablet:flex-row')
    expect(wrapper.findComponent(ItemsPerPage).classes()).toContain('gap-3')
    expect(wrapper.findComponent(PaginationList).classes()).toContain('tablet:flex-row')
    expect(wrapper.findComponent(PaginationList).classes()).toContain('gap-3')
    expect(wrapper.find('.pagination-prev').classes()).toContain('flex')
    expect(wrapper.find('.pagination-prev').classes()).not.toContain('hidden')
    expect(wrapper.find('.pagination-next').classes()).toContain('flex')
    expect(wrapper.find('.pagination-next').classes()).not.toContain('hidden')
})

/* TEST CASE: check if the Pagination component renders the correct number of pages */
test('renders correct number of pages', async () => {
    const wrapper = mount(Pagination, {
        props: {
            total: 10,
            perPage: 5,
            visibleItems: []
        }
    })

    // check if the Pagination component renders the correct number of pages
    expect(wrapper.findAll('[data-type="page"]')).toHaveLength(2)
})

/* TEST CASE: check if the Pagination component renders the correct active page */
test('renders correct active page', async () => {
    const wrapper = mount(Pagination, {
        props: {
            total: 50,
            perPage: 15,
            page: 2,
            visibleItems: []
        }
    })

    // check if the Pagination component renders the correct active page
    expect(wrapper.find('[data-selected="true"][data-type="page"]').text()).toBe('2')
})

test('clamps the current page when the page count shrinks', async () => {
	const wrapper = mount(Pagination, {
		props: {
			total: 100,
			perPage: 10,
			page: 10,
			visibleItems: [],
		},
	})

	await wrapper.setProps({ total: 50 })

	expect(wrapper.emitted('update:page')).toContainEqual([5])
})

/* TEST CASE: check if page input is hidden if the total data fits on one page
 */
test('page input is hidden if total data is less than or equal to items per page', async () => {
    const wrapper = mount(Pagination, {
        props: {
            total: 15,
            perPage: 15,
            visibleItems: []
        }
    })

    // The page jump form is only shown when there are multiple pages.
    expect(wrapper.find('input').exists()).toBe(false)
})

/* TEST CASE: check if next page button is disabled if the current page is the last page */
test('next page button is disabled if current page is the last page', async () => {
    const wrapper = mount(Pagination, {
        props: {
            total: 50,
            perPage: 15,
            page: 4,
            visibleItems: []
        }
    })

    // check if the next page button is disabled
    expect(wrapper.find('.pagination-next').attributes('disabled')).toBe('true')
})

/* TEST CASE: check if previous page button is disabled if the current page is the first page */
test('previous page button is disabled if current page is the first page', async () => {
    const wrapper = mount(Pagination, {
        props: {
            total: 50,
            perPage: 15,
            page: 1,
            visibleItems: []
        }
    })

    // check if the previous page button is disabled
	expect(wrapper.find('.pagination-prev').attributes('disabled')).toBe('true')
})

test('first-page double chevron is disabled on the first page', () => {
	const wrapper = mount(Pagination, {
		props: {
			total: 60,
			perPage: 10,
			page: '1',
			visibleItems: [],
		},
	})

	const button = wrapper.find('[data-cy="pagination-first-page"]')
	expect(button.attributes('disabled')).toBe('true')
	expect(button.classes()).toContain('text-disabled')
	expect(button.classes()).toContain('cursor-not-allowed')
})

test('last-page double chevron is disabled on the last page', () => {
	const wrapper = mount(Pagination, {
		props: {
			total: 60,
			perPage: 10,
			page: '6',
			visibleItems: [],
		},
	})

	const button = wrapper.find('[data-cy="pagination-last-page"]')
	expect(button.attributes('disabled')).toBe('true')
	expect(button.classes()).toContain('text-disabled')
	expect(button.classes()).toContain('cursor-not-allowed')
})

/* TEST CASE: check if the Pagination component emits the correct event 
 * when next page button is clicked 
 */
test('emits "update:page" event when next page button is clicked', async () => {
    const wrapper = mount(Pagination, {
        props: {
            total: 50,
            perPage: 15,
            visibleItems: []
        }
    })

    // click the next page button
    await wrapper.find('.pagination-next').trigger('click')

    // check if the next page button emits the correct event when clicked
    expect(wrapper.emitted('update:page')).toBeTruthy()
    expect(wrapper.emitted('update:page')[0]).toEqual([2])
})

/* TEST CASE: check if the Pagination component emits the correct event 
 * when prev page button is clicked 
 */
test('emits "update:page" event when previous page button is clicked', async () => {
    const wrapper = mount(Pagination, {
        props: {
            total: 50,
            perPage: 15,
            page: 2,
            visibleItems: []
        }
    })

    // click the previous page button
    await wrapper.find('.pagination-prev').trigger('click')

    // check if the previous page button emits the correct event when clicked
    expect(wrapper.emitted('update:page')).toBeTruthy()
    expect(wrapper.emitted('update:page')[0]).toEqual([1])
})

test('does not emit a page below one when previous page is clicked on the first page', async () => {
	const wrapper = mount(Pagination, {
		props: {
			total: 50,
			perPage: 15,
			page: 1,
			visibleItems: [],
		},
	})

	await wrapper.find('.pagination-prev').trigger('click')

	expect(wrapper.emitted('update:page')).toBeUndefined()
})

test('does not emit a page beyond the last page when next page is clicked', async () => {
	const wrapper = mount(Pagination, {
		props: {
			total: 50,
			perPage: 15,
			page: 4,
			visibleItems: [],
		},
	})

	await wrapper.find('.pagination-next').trigger('click')

	expect(wrapper.emitted('update:page')).toBeUndefined()
})

test('does not emit a page below one when a negative page is submitted', async () => {
	const wrapper = mount(Pagination, {
		props: {
			total: 100,
			perPage: 10,
			visibleItems: [],
		},
	})

	await wrapper.find('input').setValue('-1')
	await wrapper.find('form').trigger('submit')

	expect(wrapper.emitted('update:page')).toBeUndefined()
})

/* TEST CASE: check if the Pagination component emits the correct event 
 * when a page is clicked 
 */
