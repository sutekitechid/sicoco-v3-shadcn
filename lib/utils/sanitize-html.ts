import sanitizeHtml from 'sanitize-html'

type HtmlAttributes = Record<string, unknown>
type HtmlTransform = (
	tagName: string,
	attribs: HtmlAttributes,
) => {
	tagName: string
	attribs: HtmlAttributes
}
type SanitizeHtmlOptions = {
	transformTags?: Record<string, HtmlTransform | string>
	[key: string]: unknown
}

const BLOCKED_INLINE_STYLE_PROPERTIES = new Set([
	'position',
	'z-index',
])
const QUILL_ALIGNMENT_CLASS = /^ql-align-(center|right|justify)$/
const QUILL_INDENT_CLASS = /^ql-indent-[1-8]$/

function headingTransform(className: string): HtmlTransform {
	return (tagName, attribs) => ({
		tagName,
		attribs: {
			...attribs,
			class: [attribs.class, className].filter(Boolean).join(' '),
		},
	})
}

const overridenOptions = {
	allowedTags: sanitizeHtml.defaults.allowedTags.concat([
		'h1',
		'h2',
		'h3',
		'h4',
		'h5',
		'h6',
		'ol',
		'ul',
		'li',
		'img',
		'iframe',
		'figure',
		'figcaption',
		'oembed',
		'video',
		'audio',
		'blockquote',
		'a',
		'pre',
	]),
	transformTags: {
		ol: sanitizeHtml.simpleTransform('ol', {
			class: 'sicoco-rich-list',
		}),
		ul: sanitizeHtml.simpleTransform('ul', { class: 'sicoco-rich-list' }),
		oembed: (tagName: string, attribs: unknown) => {
			return {
				tagName: 'iframe',
				attribs: {
					// eslint-disable-next-line @typescript-eslint/no-explicit-any
					...(attribs as Record<string, any>),
					src: getEmbedUrl((attribs as Record<string, string>).url),
					class: 'w-full lg:w-[37.5rem] lg:h-[25rem]',
					frameborder: 0,
					allowfullscreen: true,
					allow:
						'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture',
				},
			}
		},
		table: sanitizeHtml.simpleTransform('table', {
			class: '!border-collapse border border-main',
		}),
		th: sanitizeHtml.simpleTransform('th', {
			class: 'border border-black font-semibold px-2 py-1',
		}),
		td: sanitizeHtml.simpleTransform('td', {
			class: 'border border-black px-2 py-1 break-all',
		}),
		blockquote: headingTransform('my-[5px] border-l-4 border-main pl-4'),
		h1: headingTransform('!text-heading-xl !font-bold'),
		h2: headingTransform('!text-heading-lg !font-bold'),
		h3: headingTransform('!text-heading-md !font-bold'),
		h4: headingTransform('!text-heading-sm !font-semibold'),
		h5: headingTransform('!text-title-lg !font-semibold'),
		h6: headingTransform('!text-title-md !font-semibold'),
		a: sanitizeHtml.simpleTransform('a', {
			class: 'text-primary-500 hover:text-primary-600 underline',
			target: '_blank',
			rel: 'noopener noreferrer',
		}),
		pre: sanitizeHtml.simpleTransform('pre', {
			class:
				'my-[5px] overflow-x-auto rounded-sm bg-neutral-950 px-[10px] py-[5px] font-mono text-white whitespace-pre-wrap',
		}),
		'*': (tagName: string, attribs: HtmlAttributes) => {
			let classes = typeof attribs.class === 'string' ? attribs.class.split(/\s+/) : []
			if (tagName === 'p') {
				classes = classes.filter(cls =>
					QUILL_ALIGNMENT_CLASS.test(cls)
					|| QUILL_INDENT_CLASS.test(cls)
					|| cls === 'ql-direction-rtl'
				)
			}
			if (classes.includes('ql-align-center')) classes.push('text-center')
			if (classes.includes('ql-align-right')) classes.push('text-right')
			if (classes.includes('ql-align-justify')) classes.push('text-justify')
			if (tagName === 'p') {
				classes = classes.filter(cls => !QUILL_ALIGNMENT_CLASS.test(cls))
			}
			if (['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote'].includes(tagName)) {
				classes.push('sicoco-rich-whitespace')
				attribs = { ...attribs, class: classes.filter(Boolean).join(' ') }
			}
			const indent = classes.find(cls => QUILL_INDENT_CLASS.test(cls))
			if (!indent) return { tagName, attribs }

			const level = Number(indent.slice(-1))
			const side = classes.includes('ql-direction-rtl') ? 'right' : 'left'
			const style = typeof attribs.style === 'string' ? `${attribs.style};` : ''
			return { tagName, attribs: { ...attribs, style: `${style}padding-${side}:${level * 3}em` } }
		},
	},
	allowedAttributes: {
		...sanitizeHtml.defaults.allowedAttributes,
		'*': ['class', 'style', 'dir'],
		a: [
			...(sanitizeHtml.defaults.allowedAttributes.a ?? []),
			'data-attachment',
		],
		iframe: [
			'src',
			'width',
			'height',
			'frameborder',
			'allow',
			'allowfullscreen',
			'class',
			'style',
		],
		video: ['src', 'controls', 'preload'],
		audio: ['src', 'controls', 'preload'],
	},
	allowedSchemes: sanitizeHtml.defaults.allowedSchemes.concat(['data']),
	allowedIframeHostnames: ['www.youtube.com', 'drive.google.com'],
}

export function useSanitizeHtml(html: string, options?: unknown) {
	const sanitizeOptions = options as SanitizeHtmlOptions | undefined
	const result = sanitizeHtml(
		html,
		withUnsafeStyleFiltering(sanitizeOptions ?? overridenOptions),
	)
	if (sanitizeOptions) return result
	const emptyParentListItem = /<li(?=(?:\s[^>]*)?>\s*<(?:ol|ul)(?:\s|>))/g
	return result.replace(emptyParentListItem, '<li data-sicoco-list-placeholder')
}

function withUnsafeStyleFiltering(options: SanitizeHtmlOptions) {
	const transformTags = options.transformTags ?? {}
	const transformAllTags = transformTags['*']

	return {
		...options,
		transformTags: {
			...transformTags,
			'*': (tagName: string, attribs: HtmlAttributes) => {
				const transformedTag = applyTagTransform(
					transformAllTags,
					tagName,
					attribs,
				)

				return {
					...transformedTag,
					attribs: filterUnsafeStyleProperties(transformedTag.attribs),
				}
			},
		},
	}
}

function applyTagTransform(
	transform: HtmlTransform | string | undefined,
	tagName: string,
	attribs: HtmlAttributes,
) {
	if (typeof transform === 'function') return transform(tagName, attribs)
	if (typeof transform === 'string') return { tagName: transform, attribs }
	return { tagName, attribs }
}

function filterUnsafeStyleProperties(attribs: HtmlAttributes): HtmlAttributes {
	const style = attribs.style
	if (typeof style !== 'string') return attribs

	const filteredStyle = splitCssDeclarations(style)
		.filter(declaration => !isUnsafeStyleDeclaration(declaration))
		.join(';')
		.trim()

	if (filteredStyle) return { ...attribs, style: filteredStyle }

	return Object.fromEntries(
		Object.entries(attribs).filter(([attribute]) => attribute !== 'style'),
	)
}

function splitCssDeclarations(style: string): string[] {
	const declarations: string[] = []
	let declarationStart = 0
	let quote = ''
	let parenthesesDepth = 0

	for (let index = 0; index < style.length; index++) {
		const character = style[index]

		if (quote) {
			if (character === quote && style[index - 1] !== '\\') quote = ''
			continue
		}

		if (character === '"' || character === "'") {
			quote = character
			continue
		}

		if (character === '(') {
			parenthesesDepth++
			continue
		}

		if (character === ')') {
			parenthesesDepth = Math.max(0, parenthesesDepth - 1)
			continue
		}

		if (character !== ';' || parenthesesDepth) continue

		declarations.push(style.slice(declarationStart, index))
		declarationStart = index + 1
	}

	declarations.push(style.slice(declarationStart))
	return declarations
}

function isUnsafeStyleDeclaration(declaration: string): boolean {
	const property = declaration.split(':', 1)[0]?.trim().toLowerCase()
	return BLOCKED_INLINE_STYLE_PROPERTIES.has(property ?? '')
}

function getEmbedUrl(url: string) {
	const videoId = getVideoIdFromUrl(url)
	return videoId ? `https://www.youtube.com/embed/${videoId}` : null
}

function getVideoIdFromUrl(url: string) {
	const regex =
		/(?:https?:\/\/)?(?:www\.)?(?:youtube\.com|youtu\.be)\/(?:watch\?v=)?(.+)/g
	const match = regex.exec(url)
	return match ? match[1] : null
}

export { sanitizeHtml }
