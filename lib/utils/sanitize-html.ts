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
			class: 'list-decimal list-inside',
		}),
		ul: sanitizeHtml.simpleTransform('ul', { class: 'list-disc list-inside' }),
		li: sanitizeHtml.simpleTransform('li', {
			class: 'my-0.5',
		}),
		figure: sanitizeHtml.simpleTransform('figure'),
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
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		p: (tagName: string, attribs: any) => {
			const alignmentClasses = [
				'ql-align-center',
				'ql-align-right',
				'ql-align-justify',
			]
			const classList = attribs.class?.split(' ') || []
			const filteredClasses = classList.filter((cls: string) =>
				alignmentClasses.includes(cls)
			)
			const tailwindClasses = filteredClasses.map((cls: string) => {
				switch (cls) {
					case 'ql-align-center':
						return 'text-center'
					case 'ql-align-right':
						return 'text-right'
					case 'ql-align-justify':
						return 'text-justify'
					default:
						return ''
				}
			})
			const defaultClasses = ['text-sm', 'my-2']
			const mergedClasses = [...defaultClasses, ...tailwindClasses]
			return {
				tagName: 'p',
				attribs: {
					...attribs,
					class: mergedClasses.join(' '),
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
		blockquote: sanitizeHtml.simpleTransform('blockquote', {
			class: 'italic border-l-4 border-main pl-4 text-neutral-900',
		}),
		h1: sanitizeHtml.simpleTransform('h1', {
			class: '!text-heading-xl !font-bold',
		}),
		h2: sanitizeHtml.simpleTransform('h2', {
			class: '!text-heading-lg !font-bold',
		}),
		h3: sanitizeHtml.simpleTransform('h3', {
			class: '!text-heading-md !font-bold',
		}),
		h4: sanitizeHtml.simpleTransform('h4', {
			class: '!text-heading-sm !font-semibold',
		}),
		h5: sanitizeHtml.simpleTransform('h5', {
			class: '!text-title-lg !font-semibold',
		}),
		h6: sanitizeHtml.simpleTransform('h6', {
			class: '!text-title-md !font-semibold',
		}),
		a: sanitizeHtml.simpleTransform('a', {
			class: 'text-primary-200 hover:text-primary-300 underline',
			target: '_blank',
			rel: 'noopener noreferrer',
		}),
		pre: sanitizeHtml.simpleTransform('pre', {
			class:
				'overflow-x-auto bg-neutral-950 py-[0.1rem] my-2 px-2 rounded-sm text-white dark:text-neutral-500',
		}),
	},
	allowedAttributes: {
		...sanitizeHtml.defaults.allowedAttributes,
		'*': ['class', 'style'],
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
	return sanitizeHtml(
		html,
		withUnsafeStyleFiltering(sanitizeOptions ?? overridenOptions),
	)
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
