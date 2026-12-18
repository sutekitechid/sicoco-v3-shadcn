import { test, expect } from 'vitest'
import { useSanitizeHtml } from '../lib/utils/sanitize-html'

test('useSanitizeHtml removes script tags', () => {
	const result = useSanitizeHtml('<script>alert("xss")</script>')
	expect(result).not.toContain('<script>')
})

test('useSanitizeHtml removes event handler attributes', () => {
	const result = useSanitizeHtml('<div onclick="alert(1)">click me</div>')
	expect(result).not.toContain('onclick')
})

test('useSanitizeHtml preserves allowed tags', () => {
	const result = useSanitizeHtml('<p>Hello world</p>')
	expect(result).toContain('<p')
	expect(result).toContain('Hello world')
})

test('useSanitizeHtml preserves h1 through h6 tags', () => {
	const result = useSanitizeHtml('<h1>Title</h1><h2>Sub</h2>')
	expect(result).toContain('<h1')
	expect(result).toContain('<h2')
	expect(result).toContain('!text-heading-xl')
	expect(result).toContain('!text-heading-lg')
})

test('useSanitizeHtml preserves ul and li tags', () => {
	const result = useSanitizeHtml('<ul><li>Item</li></ul>')
	expect(result).toContain('<ul')
	expect(result).toContain('<li')
})

test('useSanitizeHtml preserves ol and li tags', () => {
	const result = useSanitizeHtml('<ol><li>One</li></ol>')
	expect(result).toContain('<ol')
})

test('useSanitizeHtml applies tailwind class to ol tags', () => {
	const result = useSanitizeHtml('<ol><li>Item</li></ol>')
	expect(result).toContain('sicoco-rich-list')
})

test('useSanitizeHtml applies tailwind class to ul tags', () => {
	const result = useSanitizeHtml('<ul><li>Item</li></ul>')
	expect(result).toContain('sicoco-rich-list')
})

test('useSanitizeHtml preserves Quill paragraph indentation and alignment', () => {
	const result = useSanitizeHtml('<p class="ql-indent-1">Halo</p><p class="ql-align-right ql-indent-2">Hola</p>')
	expect(result).toContain('padding-left:3em')
	expect(result).toContain('padding-left:6em')
	expect(result).toContain('text-right')
})

test('useSanitizeHtml preserves Tiptap alignment and attachment metadata', () => {
	const html = '<p style="text-align: center">Centered</p><p><a data-attachment href="https://example.com/file.pdf">file.pdf</a></p>'
	const result = useSanitizeHtml(html)

	expect(result).toContain('style="text-align:center"')
	expect(result).toContain('data-attachment')
	expect(result).toContain('href="https://example.com/file.pdf"')
})

test('useSanitizeHtml filters paragraph classes and keeps RTL indentation', () => {
	const result = useSanitizeHtml('<p class="other ql-direction-rtl ql-indent-2 ql-align-right">Text</p>')
	expect(result).not.toContain('other')
	expect(result).toContain('text-right')
	expect(result).toContain('padding-right:6em')
})

test('useSanitizeHtml preserves literal tabs in paragraphs', () => {
	const result = useSanitizeHtml('<p>Halo\tHola</p>')
	expect(result).toContain('sicoco-rich-whitespace')
	expect(result).toContain('Halo\tHola')
})

test('useSanitizeHtml preserves heading alignment and indentation', () => {
	const result = useSanitizeHtml('<h3 class="ql-align-right ql-indent-1">Heading</h3>')
	expect(result).toContain('text-right')
	expect(result).toContain('padding-left:3em')
})

test('useSanitizeHtml applies alignment to paragraphs and headings', () => {
	for (const alignment of ['center', 'right', 'justify']) {
		const result = useSanitizeHtml(`<p class="ql-align-${alignment}">Text</p><h2 class="ql-align-${alignment}">Heading</h2>`)
		expect(result.match(new RegExp(`text-${alignment}`, 'g'))).toHaveLength(2)
	}
})

test('useSanitizeHtml preserves figures and list item attributes', () => {
	const result = useSanitizeHtml('<figure class="image"><figcaption>Caption</figcaption></figure><ul><li class="item">Item</li></ul>')
	expect(result).toContain('<figure class="image">')
	expect(result).toContain('<li class="item">Item</li>')
})

test('useSanitizeHtml preserves link destination and target', () => {
	const result = useSanitizeHtml('<a href="https://example.com">Link</a>')
	expect(result).toContain('href="https://example.com"')
	expect(result).toContain('target="_blank"')
})

test('useSanitizeHtml preserves semantic nested lists', () => {
	const result = useSanitizeHtml('<ol><li>One<ol><li>Two<ol><li>Three</li></ol></li></ol></li></ol>')
	expect(result.match(/class="sicoco-rich-list"/g)).toHaveLength(3)
	expect(result).toContain('Three')
})

test('useSanitizeHtml marks structural parent list items without adding lines', () => {
	const result = useSanitizeHtml('<ol><li><ol><li>hello<ol><li>third</li></ol></li></ol></li></ol>')
	expect(result).toContain('<li data-sicoco-list-placeholder><ol')
	expect(result).toContain('hello<ol')
	expect(result).not.toContain('<br')
})

test('useSanitizeHtml preserves attributes on structural parent list items', () => {
	const result = useSanitizeHtml('<ol><li class="existing"><ul><li>Item</li></ul></li></ol>')
	expect(result).toContain('<li data-sicoco-list-placeholder class="existing"><ul')
})

test('useSanitizeHtml accepts custom options to override defaults', () => {
	const result = useSanitizeHtml('<p>Hello</p><b>World</b>', {
		allowedTags: ['b'],
	})
	expect(result).not.toContain('<p>')
	expect(result).toContain('<b>')
})

test('useSanitizeHtml strips unknown tags', () => {
	const result = useSanitizeHtml('<mycustomtag>content</mycustomtag>')
	expect(result).not.toContain('<mycustomtag>')
	expect(result).toContain('content')
})

test('useSanitizeHtml preserves blockquote tag with class', () => {
	const result = useSanitizeHtml('<blockquote>Quote</blockquote>')
	expect(result).toContain('<blockquote')
	expect(result).toContain('Quote')
})

test('useSanitizeHtml handles empty string input', () => {
	expect(useSanitizeHtml('')).toBe('')
})

test('useSanitizeHtml removes position and z-index styles from every tag', () => {
	const result = useSanitizeHtml(
		'<img src="https://imgshare.cc/i/ie7s4ncs.webp" alt="HIHU" style="position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:9999;object-fit:cover"><p style="position:absolute;color:red">Description</p>',
	)

	expect(result).not.toContain('position:')
	expect(result).not.toContain('z-index:')
	expect(result).toContain('style="top:0;left:0;width:100vw;height:100vh;object-fit:cover"')
	expect(result).toContain('style="color:red"')
})

test('useSanitizeHtml removes unsafe style properties case-insensitively', () => {
	const result = useSanitizeHtml(
		'<span style="POSITION:fixed;Z-INDEX:9999;Color:blue">Description</span>',
	)

	expect(result).not.toMatch(/position\s*:/i)
	expect(result).not.toMatch(/z-index\s*:/i)
	expect(result).toContain('Color:blue')
})

test('useSanitizeHtml removes an empty style attribute after filtering', () => {
	const result = useSanitizeHtml(
		'<div style="Position:fixed;Z-INDEX:9999">Description</div>',
	)

	expect(result).not.toContain('style=')
})

test('useSanitizeHtml filters unsafe styles with custom options', () => {
	const result = useSanitizeHtml(
		'<span style="position:fixed;width:100px;z-index:1">Description</span>',
		{
			allowedAttributes: {
				span: ['style'],
			},
			allowedTags: ['span'],
		},
	)

	expect(result).toBe('<span style="width:100px">Description</span>')
})

test('useSanitizeHtml preserves default Sicoco tags and attributes', () => {
	const result = useSanitizeHtml(
		'<a href="https://example.com" style="width:100px;height:50px">Link</a><iframe src="https://www.youtube.com/embed/video" width="640" height="360"></iframe>',
	)

	expect(result).toContain('<a href="https://example.com"')
	expect(result).toContain('style="width:100px;height:50px"')
	expect(result).toContain('<iframe src="https://www.youtube.com/embed/video"')
	expect(result).toContain('width="640"')
	expect(result).toContain('height="360"')
})
