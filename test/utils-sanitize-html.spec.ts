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
	expect(result).toContain('list-decimal')
})

test('useSanitizeHtml applies tailwind class to ul tags', () => {
	const result = useSanitizeHtml('<ul><li>Item</li></ul>')
	expect(result).toContain('list-disc')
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
