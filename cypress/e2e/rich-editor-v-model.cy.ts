describe('RichTextEditor v-model', () => {
	it('renders the initial value and returns editor changes to the parent', () => {
		cy.visit('http://localhost:5173/#/rich-editor-e2e')
		cy.get('[data-cy="rich-editor-e2e"] [data-rich-editor-content]')
			.should('contain.html', '<strong>content</strong>')
		cy.get('[data-cy="rich-editor-e2e"] [data-rich-editor-content]')
			.click()
			.type('Hello')
			.should('contain.text', 'Hello')
		cy.get('[data-cy="rich-editor-e2e-value"]').should('contain.text', 'Hello')
	})

	it('shows ordered and bullet markers in the editor', () => {
		cy.visit('http://localhost:5173/#/rich-editor')
		cy.get('.sicoco-rich-editor-content ol')
			.first()
			.should('not.have.css', 'list-style-type', 'none')
		cy.get('.sicoco-rich-editor-content ul')
			.first()
			.should('have.css', 'list-style-type', 'disc')
	})

	it('keeps the legacy toolbar icon dimensions', () => {
		cy.viewport(1600, 900)
		cy.visit('http://localhost:5173/#/rich-editor')
		cy.get('.rich-editor-toolbar button')
			.first()
			.should('have.css', 'height', '28px')
			.and('have.css', 'width', '28px')
		cy.get('[data-toolbar-item="subscript"]')
			.should('have.css', 'font-size', '16px')
			.find('sub')
			.should('have.css', 'font-size', '10px')
		cy.get('.rich-editor-toolbar')
			.first()
			.find('[data-toolbar-item], .rich-editor-undo, .rich-editor-redo, .rich-editor-header, .rich-editor-alignment, .rich-editor-color, .rich-editor-table')
			.then(items => {
				const centerPositions = [...items].map(item => {
					const rect = item.getBoundingClientRect()
					return rect.top + rect.height / 2
				})
				const rows: number[][] = []
				for (const centerPosition of centerPositions) {
					const row = rows.find(currentRow => Math.abs(currentRow[0] - centerPosition) < 12)
					if (row) row.push(centerPosition)
					else rows.push([centerPosition])
				}
				for (const row of rows) {
					expect(Math.max(...row) - Math.min(...row)).to.be.lessThan(2)
				}
			})
	})
})
