<template>
	<div class="mx-auto flex max-w-5xl flex-col gap-8 p-4 tablet:p-8">
		<header class="max-w-2xl">
			<h1 class="text-2xl font-semibold text-main">Dropdown</h1>
			<p class="mt-2 text-sm text-neutral-500">
				Contoh pemilihan nilai tunggal, beberapa nilai, pencarian, dan trigger
				kustom.
			</p>
		</header>

		<div class="grid gap-6 tablet:grid-cols-2">
			<section
				class="rounded-lg border border-main bg-white p-5 shadow-sm dark:bg-neutral-100"
			>
				<h2 class="text-base font-semibold text-main">Dropdown dalam modal</h2>
				<p class="mt-1 text-sm text-neutral-500">
					Buka modal untuk membandingkan lebar dropdown dengan trigger.
				</p>
				<Button class="mt-4" @click="isDropdownDialogOpen = true">
					Buka modal dropdown
				</Button>
				<Dialog v-model:open="isDropdownDialogOpen" size="lg">
					<DialogContent>
						<DialogHeader>
							<DialogTitle>Validasi Pengajuan Penggantian Dana &amp; Insentif</DialogTitle>
						</DialogHeader>
						<DialogDescription>
							<div class="space-y-6">
								<div>
									<label id="validation-dropdown-label" class="mb-2 block text-sm font-semibold text-main">
										Validasi Pengajuan Penggantian Dana &amp; Insentif
									</label>
									<Dropdown
										v-model="dialogValidationValue"
										aria-labelledby="validation-dropdown-label"
										placeholder="Pilih Validasi Pengajuan Penggantian Dana & Insentif"
									>
										<DropdownItem value="Disetujui">Disetujui</DropdownItem>
										<DropdownItem value="Perlu Revisi">Perlu Revisi</DropdownItem>
										<DropdownItem value="Tidak Disetujui">Tidak Disetujui</DropdownItem>
									</Dropdown>
								</div>
								<div>
									<label for="validation-notes" class="mb-2 block text-sm font-semibold text-main">
										Catatan
									</label>
									<Textarea id="validation-notes" v-model="dialogNotes" placeholder="Masukkan catatan" />
								</div>
							</div>
						</DialogDescription>
						<DialogFooter>
							<Button outlined @click="isDropdownDialogOpen = false">Tutup</Button>
						</DialogFooter>
					</DialogContent>
				</Dialog>
			</section>

			<section
				class="rounded-lg border border-main bg-white p-5 shadow-sm dark:bg-neutral-100"
			>
				<h2 class="text-base font-semibold text-main">Konten Kustom</h2>
				<p class="mt-1 text-sm text-neutral-500">
					Dropdown dengan konten div tanpa DropdownItem.
				</p>
				<Dropdown class="mt-4" placeholder="Lihat informasi kopi" append-to-body>
					<div class="p-4 text-sm text-main">
						<p class="font-semibold">Kopi pilihan hari ini</p>
						<p class="mt-1 text-neutral-500">
							Nikmati kopi yang baru diseduh setiap hari.
						</p>
					</div>
				</Dropdown>
			</section>

			<section
				class="rounded-lg border border-main bg-white p-5 shadow-sm dark:bg-neutral-100"
			>
				<h2 class="text-base font-semibold text-main">Locked Selected Item</h2>
				<p class="mt-1 text-sm text-neutral-500">
					Unit yang disabled tidak menampilkan ikon remove, sementara unit lain
					tetap dapat di-remove.
				</p>
				<Dropdown
					v-model="auditUnitValues"
					multiple
					searchable
					class="mt-4"
					placeholder="Pilih unit"
				>
					<DropdownItem
						v-for="unit in auditUnits"
						:key="unit"
						:value="unit"
						:disabled="isAuditUnitLocked(unit)"
					>
						{{ unit }}
					</DropdownItem>
				</Dropdown>
				<p class="mt-3 text-xs text-neutral-500">
					Terpilih:
					<span class="font-medium text-main">{{
						auditUnitValues.join(', ') || '-'
					}}</span>
				</p>
			</section>

			<section
				class="rounded-lg border border-main bg-white p-5 shadow-sm dark:bg-neutral-100"
			>
				<h2 class="text-base font-semibold text-main">Required</h2>
				<p class="mt-1 text-sm text-neutral-500">
					Kirim form tanpa memilih kopi untuk melihat pesan validasi.
				</p>
				<FormInput class="mt-4" @submit="onRequiredSubmit">
					<Dropdown
						v-model="requiredValue"
						required
						placeholder="Pilih kopi"
						data-cy="dropdown-required"
					>
						<DropdownItem
							v-for="coffee in coffees"
							:key="coffee.value"
							:value="coffee.value"
							:disabled="coffee.disabled"
						>
							{{ coffee.label }}
						</DropdownItem>
						<template #required>Silakan pilih jenis kopi.</template>
					</Dropdown>
					<Button type="submit" class="mt-3" data-cy="dropdown-required-submit">
						Submit
					</Button>
				</FormInput>
				<p v-if="requiredSubmitResult" class="mt-3 text-xs text-success-700">
					{{ requiredSubmitResult }}
				</p>
			</section>

			<section
				class="rounded-lg border border-main bg-white p-5 shadow-sm dark:bg-neutral-100"
			>
				<h2 class="text-base font-semibold text-main">
					Recursive Nested Parent Selection
				</h2>
				<p class="mt-1 text-sm text-neutral-500">
					Contoh unit rekursif seperti SPMI. Memilih fakultas menggantikan
					pilihan program studinya.
				</p>
				<Dropdown
					v-model="selectedUnits"
					multiple
					searchable
					keep-parent-unchecked
					key-label="name"
					class="mt-4"
					placeholder="Pilih unit"
				>
					<RecursiveUnitDropdownItem
						v-for="unit in units"
						:key="unit.id"
						:unit="unit"
					/>
				</Dropdown>
				<p class="mt-3 text-xs text-neutral-500">
					Terpilih:
					<span class="font-medium text-main">{{
						selectedUnits.map(unit => unit.name).join(', ') || '-'
					}}</span>
				</p>
			</section>

			<section
				class="rounded-lg border border-main bg-white p-5 shadow-sm dark:bg-neutral-100"
			>
				<h2 class="text-base font-semibold text-main">Nested Data Unit API</h2>
				<p class="mt-1 text-sm text-neutral-500">
					Pilih unit dari data fakultas, prodi, dan konsentrasi.
				</p>
				<Dropdown
					v-model="selectedApiUnits"
					multiple
					searchable
					keep-parent-unchecked
					key-label="name"
					class="mt-4"
					placeholder="Pilih unit"
				>
					<RecursiveUnitDropdownItem
						v-for="unit in dropdownUnitsResponse.data"
						:key="unit.id"
						:unit="unit"
					/>
				</Dropdown>
				<p class="mt-3 text-xs text-neutral-500">
					Terpilih:
					<span class="font-medium text-main">{{ selectedApiUnits.map(unit => unit.name).join(', ') || '-' }}</span>
				</p>
			</section>

			<section
				class="rounded-lg border border-main bg-white p-5 shadow-sm dark:bg-neutral-100"
			>
				<h2 class="text-base font-semibold text-main">Nested 50 Item</h2>
				<p class="mt-1 text-sm text-neutral-500">
					Lima kategori, masing-masing berisi dua subkategori dan 10 item.
				</p>
				<Dropdown
					v-model="largeNestedValues"
					multiple
					class="mt-4"
					placeholder="Pilih item"
				>
					<DropdownItem
						v-for="category in largeNestedCategories"
						:key="category.label"
						:label="category.label"
					>
						<DropdownItem
							v-for="subcategory in category.subcategories"
							:key="subcategory.label"
							:label="subcategory.label"
						>
							<DropdownItem v-for="item in subcategory.items" :key="item" :value="item">
								{{ item }}
							</DropdownItem>
						</DropdownItem>
					</DropdownItem>
				</Dropdown>
				<p class="mt-3 text-xs text-neutral-500">
					Terpilih: <span class="font-medium text-main">{{ largeNestedValues.join(', ') || '-' }}</span>
				</p>
			</section>

			<section
				class="rounded-lg border border-main bg-white p-5 shadow-sm dark:bg-neutral-100"
			>
				<h2 class="text-base font-semibold text-main">Nested Parent Selection</h2>
				<p class="mt-1 text-sm text-neutral-500">
					Pilih anak secara mandiri. Memilih kategori hanya mengirim nilai
					kategori dan menonaktifkan semua anaknya.
				</p>
				<Dropdown
					v-model="nestedParentValues"
					multiple
					keep-parent-unchecked
					class="mt-4"
					placeholder="Pilih kopi atau kategori"
				>
					<DropdownItem value="espresso-based" label="Espresso based">
						<DropdownItem value="Espresso">Espresso</DropdownItem>
						<DropdownItem value="Americano">Americano</DropdownItem>
					</DropdownItem>
					<DropdownItem value="milk-based" label="Milk based">
						<DropdownItem value="Latte">Latte</DropdownItem>
						<DropdownItem value="Cappuccino">Cappuccino</DropdownItem>
					</DropdownItem>
					<DropdownItem value="Mocha">Mocha</DropdownItem>
					<DropdownItem value="Matcha">Matcha</DropdownItem>
				</Dropdown>
				<p class="mt-3 text-xs text-neutral-500">
					Terpilih:
					<span class="font-medium text-main">{{
						nestedParentValues.join(', ') || '-'
					}}</span>
				</p>
			</section>

			<section
				class="rounded-lg border border-main bg-white p-5 shadow-sm dark:bg-neutral-100"
			>
				<h2 class="text-base font-semibold text-main">
					Hierarki Unit Non-selectable Parent
				</h2>
				<p class="mt-1 text-sm text-neutral-500">
					Buka kelompok untuk memilih unit. Memilih Jangan akan mengunci Dipakelah.
				</p>
				<Dropdown
					v-model="nonSelectableUnitValues"
					multiple
					keep-parent-unchecked
					class="mt-4"
					placeholder="Pilih unit"
				>
					<DropdownItem label="Astaga Jangan Dipake" :selectable="false">
						<DropdownItem label="Dipake" :selectable="false">
							<DropdownItem value="Janganlah">Janganlah</DropdownItem>
						</DropdownItem>
						<DropdownItem value="Jangan" label="Jangan">
							<DropdownItem value="Dipakelah">Dipakelah</DropdownItem>
						</DropdownItem>
					</DropdownItem>
				</Dropdown>
				<p class="mt-3 text-xs text-neutral-500">
					Terpilih:
					<span class="font-medium text-main">{{
						nonSelectableUnitValues.join(', ') || '-'
					}}</span>
				</p>
			</section>

			<section
				class="rounded-lg border border-main bg-white p-5 shadow-sm dark:bg-neutral-100"
			>
				<h2 class="text-base font-semibold text-main">
					Nested Multiple Non-selectable Parent
				</h2>
				<p class="mt-1 text-sm text-neutral-500">
					Kategori dapat dibuka tanpa checkbox, sementara kopi di dalamnya tetap
					dapat dipilih.
				</p>
				<Dropdown
					v-model="nonSelectableNestedValues"
					multiple
					class="mt-4"
					placeholder="Pilih kopi"
				>
					<DropdownItem label="Espresso based" :selectable="false">
						<DropdownItem value="Espresso">Espresso</DropdownItem>
						<DropdownItem value="Americano">Americano</DropdownItem>
					</DropdownItem>
					<DropdownItem label="Milk based" :selectable="false">
						<DropdownItem label="Dairy coffee" :selectable="false">
							<DropdownItem value="Latte">Latte</DropdownItem>
							<DropdownItem value="Cappuccino">Cappuccino</DropdownItem>
						</DropdownItem>
					</DropdownItem>
					<DropdownItem value="Mocha">Mocha</DropdownItem>
				</Dropdown>
				<p class="mt-3 text-xs text-neutral-500">
					Terpilih:
					<span class="font-medium text-main">{{
						nonSelectableNestedValues.join(', ') || '-'
					}}</span>
				</p>
			</section>

			<section
				class="rounded-lg border border-main bg-white p-5 shadow-sm dark:bg-neutral-100"
			>
				<h2 class="text-base font-semibold text-main">Default</h2>
				<p class="mt-1 text-sm text-neutral-500">
					Pilih satu jenis kopi dari daftar.
				</p>
				<Dropdown v-model="defaultValue" class="mt-4" placeholder="Pilih kopi">
					<DropdownItem
						v-for="coffee in coffees"
						:key="coffee.value"
						:value="coffee"
						:disabled="coffee.disabled"
					>
						{{ coffee.label }}
					</DropdownItem>
				</Dropdown>
				<p class="mt-3 text-xs text-neutral-500">
					Terpilih:
					<span class="font-medium text-main">{{ defaultValue || '-' }}</span>
				</p>
			</section>

			<section
				class="rounded-lg border border-main bg-white p-5 shadow-sm dark:bg-neutral-100"
			>
				<h2 class="text-base font-semibold text-main">Nested Single</h2>
				<p class="mt-1 text-sm text-neutral-500">
					Buka kategori melalui chevron, lalu pilih satu kopi di dalamnya.
				</p>
				<Dropdown
					v-model="nestedSingleValue"
					class="mt-4"
					placeholder="Pilih kopi"
				>
					<DropdownItem label="Espresso based">
						<DropdownItem label="Classic coffee">
							<DropdownItem value="Espresso">Espresso</DropdownItem>
							<DropdownItem value="Americano">Americano</DropdownItem>
						</DropdownItem>
					</DropdownItem>
					<DropdownItem label="Milk based">
						<DropdownItem value="Latte">Latte</DropdownItem>
						<DropdownItem value="Cappuccino">Cappuccino</DropdownItem>
					</DropdownItem>
					<DropdownItem value="Mocha">Mocha</DropdownItem>
				</Dropdown>
				<p class="mt-3 text-xs text-neutral-500">
					Terpilih:
					<span class="font-medium text-main">{{
						nestedSingleValue || '-'
					}}</span>
				</p>
			</section>

			<section
				class="rounded-lg border border-main bg-white p-5 shadow-sm dark:bg-neutral-100"
			>
				<h2 class="text-base font-semibold text-main">
					Selectable Nested Single
				</h2>
				<p class="mt-1 text-sm text-neutral-500">
					Pilih kategori atau kopi. Chevron hanya membuka dan menutup child.
				</p>
				<Dropdown
					v-model="selectableNestedSingleValue"
					class="mt-4"
					placeholder="Pilih kopi atau kategori"
				>
					<DropdownItem
						value="espresso-based"
						label="Espresso based"
						selectable-parent
					>
						<DropdownItem value="Espresso">Espresso</DropdownItem>
						<DropdownItem value="Americano">Americano</DropdownItem>
					</DropdownItem>
					<DropdownItem
						value="milk-based"
						label="Milk based"
						selectable-parent
					>
						<DropdownItem value="Latte">Latte</DropdownItem>
						<DropdownItem value="Cappuccino">Cappuccino</DropdownItem>
					</DropdownItem>
					<DropdownItem value="Mocha">Mocha</DropdownItem>
				</Dropdown>
				<p class="mt-3 text-xs text-neutral-500">
					Terpilih:
					<span class="font-medium text-main">{{
						selectableNestedSingleValue || '-'
					}}</span>
				</p>
			</section>

			<section
				class="rounded-lg border border-main bg-white p-5 shadow-sm dark:bg-neutral-100"
			>
				<h2 class="text-base font-semibold text-main">
					Nested Multiple Searchable
				</h2>
				<p class="mt-1 text-sm text-neutral-500">
					Cari kategori atau kopi, lalu pilih kategori untuk memilih seluruh
					item di dalamnya.
				</p>
				<Dropdown
					v-model="nestedValues"
					multiple
					searchable
					class="mt-4"
					placeholder="Pilih kopi"
					@typing="filterNestedSearch"
				>
					<template
						v-for="option in filteredNestedCoffeeOptions"
						:key="option.label"
					>
						<DropdownItem v-if="option.children" :label="option.label">
							<template v-for="child in option.children" :key="child.label">
								<DropdownItem v-if="child.children" :label="child.label">
									<DropdownItem
										v-for="leaf in child.children"
										:key="leaf.value"
										:value="leaf.value"
									>
										{{ leaf.label }}
									</DropdownItem>
								</DropdownItem>
								<DropdownItem v-else :value="child.value">
									{{ child.label }}
								</DropdownItem>
							</template>
						</DropdownItem>
						<DropdownItem v-else :value="option.value">
							{{ option.label }}
						</DropdownItem>
					</template>
					<p
						v-if="!hasNestedSearchResults"
						class="p-3 text-sm text-neutral-500"
					>
						Kopi atau kategori tidak ditemukan.
					</p>
				</Dropdown>
				<p class="mt-3 text-xs text-neutral-500">
					Terpilih:
					<span class="font-medium text-main">{{
						nestedValues.join(', ') || '-'
					}}</span>
				</p>
			</section>

			<section
				class="rounded-lg border border-main bg-white p-5 shadow-sm dark:bg-neutral-100"
			>
				<h2 class="text-base font-semibold text-main">Multiple</h2>
				<p class="mt-1 text-sm text-neutral-500">
					Pilih lebih dari satu jenis kopi. Badge ditampilkan di dalam dropdown
					untuk setiap item yang dipilih.
				</p>
				<Dropdown
					v-model="multipleValues"
					multiple
					searchable
					class="w-64"
					placeholder="Pilih kopi"
				>
					<template
						#multiple-label="{
							labels,
							selectedCount,
							allOptionsSelected,
							placeholder,
						}"
					>
						<span class="truncate">
							{{
								selectedCount === 0
									? placeholder
									: allOptionsSelected
										? 'Semua'
										: selectedCount > 2
											? 'Item dipilih'
											: labels.join(', ')
							}}
						</span>
					</template>
					<template #footer="{ selectedCount, optionCount, allSelected }">
						<div class="flex items-center justify-end gap-2 w-full p-1">
							<Button
								size="sm"
								variant="tertiary-neutral"
								:disabled="selectedCount === 0"
								@click.stop="handleResetMultiple"
							>
								Reset
							</Button>
							<Button
								size="sm"
								variant="tertiary-primary"
								:disabled="allSelected || optionCount === 0"
								@click.stop="handleSelectAllMultiple"
							>
								Pilih Semua
							</Button>
						</div>
					</template>
					<DropdownItem
						v-for="coffee in coffees"
						:key="coffee.value"
						:value="coffee.value"
					>
						{{ coffee.label }}
					</DropdownItem>
				</Dropdown>
				<p class="mt-3 text-xs text-neutral-500">
					Terpilih:
					<span class="font-medium text-main">{{
						multipleValues.join(', ') || '-'
					}}</span>
				</p>
			</section>

			<section
				class="rounded-lg border border-main bg-white p-5 shadow-sm dark:bg-neutral-100"
			>
				<h2 class="text-base font-semibold text-main">Searchable</h2>
				<p class="mt-1 text-sm text-neutral-500">
					Gunakan kolom pencarian bawaan untuk menyaring opsi.
				</p>
				<Dropdown
					v-model="searchableValue"
					searchable
					class="mt-4"
					placeholder="Cari kopi"
					@typing="filterSearch"
				>
					<DropdownItem
						v-for="coffee in filteredCoffees"
						:key="coffee.value"
						:value="coffee.value"
					>
						{{ coffee.label }}
					</DropdownItem>
					<template #empty-search="{ query }">
						<p class="px-4 py-2 text-sm text-placeholder">
							Role tidak ditemukan
						</p>
					</template>
				</Dropdown>
				<p class="mt-3 text-xs text-neutral-500">
					Terpilih:
					<span class="font-medium text-main">{{
						searchableValue || '-'
					}}</span>
				</p>
			</section>

			<section
				class="rounded-lg border border-main bg-white p-5 shadow-sm dark:bg-neutral-100"
			>
				<h2 class="text-base font-semibold text-main">Custom Trigger</h2>
				<p class="mt-1 text-sm text-neutral-500">
					Input dapat digunakan sebagai trigger dan kolom pencarian.
				</p>
				<Dropdown v-model="customTriggerValue" class="mt-4" fit-content>
					<template #trigger>
						<Input
							v-model="customSearch"
							placeholder="Ketik untuk mencari kopi"
						>
							<template #prefix>
								<i class="si-search text-lg text-neutral-500" />
							</template>
						</Input>
					</template>
					<DropdownItem
						v-for="coffee in customFilteredCoffees"
						:key="coffee.value"
						:value="coffee.value"
					>
						{{ coffee.label }}
					</DropdownItem>
					<p
						v-if="customFilteredCoffees.length === 0"
						class="p-3 text-sm text-neutral-500"
					>
						Kopi tidak ditemukan.
					</p>
				</Dropdown>
				<p class="mt-3 text-xs text-neutral-500">
					Terpilih:
					<span class="font-medium text-main">{{
						customTriggerValue || '-'
					}}</span>
				</p>
			</section>

			<section
				class="rounded-lg border border-main bg-white p-5 shadow-sm dark:bg-neutral-100"
			>
				<h2 class="text-base font-semibold text-main">Empty State</h2>
				<p class="mt-1 text-sm text-neutral-500">
					Gunakan slot <code>empty</code> untuk menampilkan pesan ketika dropdown
					tidak memiliki opsi.
				</p>
				<Dropdown v-model="emptyStateValue" class="mt-4" placeholder="Pilih kopi">
					<template #empty>
						<TableEmpty >
							<div class="flex flex-col items-center justify-center">
								<i class="si-coffee text-2xl text-neutral-500" />
								Belum ada pilihan kopi yang tersedia.
							</div>
						</TableEmpty>
					</template>
				</Dropdown>
			</section>

			<section
				class="rounded-lg border border-main bg-white p-5 shadow-sm dark:bg-neutral-100"
			>
				<h2 class="text-base font-semibold text-main">Backend Search</h2>
				<p class="mt-1 text-sm text-neutral-500">
					Opsi dirender dari hasil pencarian parent, seperti respons dari backend.
				</p>
				<Dropdown
					v-model="backendSearchValues"
					multiple
					searchable
					class="mt-4"
					placeholder="Cari kopi"
					@typing="filterBackendSearch"
				>
					<DropdownItem
						v-for="coffee in coffeeFiltered"
						:key="coffee.value"
						:value="coffee.value"
					>
						{{ coffee.label }}
					</DropdownItem>
					<template #empty-search="{ query }">
						<p class="px-4 py-2 text-sm text-placeholder">
							Kopi "{{ query }}" tidak ditemukan.
						</p>
					</template>
				</Dropdown>
				<p class="mt-3 text-xs text-neutral-500">
					Terpilih:
					<span class="font-medium text-main">{{
						backendSearchValues.join(', ') || '-'
					}}</span>
				</p>
			</section>

			<section
				class="rounded-lg border border-main bg-white p-5 shadow-sm dark:bg-neutral-100"
			>
				<h2 class="text-base font-semibold text-main">
					Single Value dari Page Lain
				</h2>
				<p class="mt-1 text-sm text-neutral-500">
					Nilai awal <code>user-4</code> berasal dari page 2, sementara daftar
					aktif adalah page 1. <code>valueFormatter</code> menjaga nama user tetap
					terlihat.
				</p>
				<div class="mt-4 flex gap-2">
					<Button
						size="sm"
						:variant="paginatedPage === 1 ? 'primary' : 'neutral'"
						@click="setPaginatedPage(1)"
					>
						Page 1
					</Button>
					<Button
						size="sm"
						:variant="paginatedPage === 2 ? 'primary' : 'neutral'"
						@click="setPaginatedPage(2)"
					>
						Page 2
					</Button>
				</div>
				<Dropdown
					v-model="paginatedUserId"
					searchable
					class="mt-3"
					placeholder="Pilih user"
					:value-formatter="formatPaginatedUser"
					@typing="paginatedSearchQuery = $event"
				>
					<DropdownItem
						v-for="user in visiblePaginatedUsers"
						:key="user.id"
						:value="user.id"
					>
						{{ user.name }}
					</DropdownItem>
				</Dropdown>
				<p class="mt-3 text-xs text-neutral-500">
					Page aktif: {{ paginatedPage }} · Model value:
					<span class="font-medium text-main">{{ paginatedUserId }}</span>
				</p>
			</section>

			<section
				class="rounded-lg border border-main bg-white p-5 shadow-sm dark:bg-neutral-100"
			>
				<h2 class="text-base font-semibold text-main">Disabled</h2>
				<p class="mt-1 text-sm text-neutral-500">
					Dropdown yang dinonaktifkan tetap menampilkan nilai terpilih, tetapi
					tidak dapat dibuka atau diubah.
				</p>
				<Dropdown v-model="disabledValue" disabled class="mt-4">
					<DropdownItem
						v-for="coffee in coffees"
						:key="coffee.value"
						:value="coffee.value"
					>
						{{ coffee.label }}
					</DropdownItem>
				</Dropdown>
			</section>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, defineComponent, h, ref } from 'vue'
import Dropdown from '@/components/dropdown/Dropdown.vue'
import DropdownItem from '@/components/dropdown/DropdownItem.vue'
import Input from '@/components/input/Input.vue'
import Button from '@/components/button/Button.vue'
import { Textarea } from '@/components/text-area'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/dialog'
import { FormInput } from '@/components/form-input'
import TableEmpty from '@/components/table/TableEmpty.vue'
import { dropdownUnitsResponse } from './dropdown-units'

const coffees = [
	{ label: 'Espresso disabled', value: 'Espresso', disabled: true },
	{ label: 'Latte', value: 'Latte' },
	{ label: 'Cappuccino', value: 'Cappuccino' },
	{ label: 'Americano', value: 'Americano' },
	{ label: 'Mocha', value: 'Mocha' },
	{ label: 'Flat White', value: 'Flat White' },
]
const paginatedUsers = [
	{ id: 'user-1', name: 'Andi Wijaya', page: 1 },
	{ id: 'user-2', name: 'Bunga Permata', page: 1 },
	{ id: 'user-3', name: 'Cahyo Pratama', page: 2 },
	{ id: 'user-4', name: 'Dewi Lestari', page: 2 },
]
const largeNestedCategories = Array.from({ length: 5 }, (_, categoryIndex) => ({
	label: `Kategori ${categoryIndex + 1}`,
	subcategories: Array.from({ length: 2 }, (_, subcategoryIndex) => ({
		label: `Subkategori ${categoryIndex + 1}.${subcategoryIndex + 1}`,
		items: Array.from({ length: 5 }, (_, itemIndex) =>
			`Item ${categoryIndex * 10 + subcategoryIndex * 5 + itemIndex + 1}`,
		),
	})),
}))
const LOCKED_AUDIT_UNIT = 'idgafry ganteng banget'
const auditUnits = [
	LOCKED_AUDIT_UNIT,
	'Fakultas Ekonomi',
	'Pusat Layanan Konseling',
]

interface NestedCoffeeOption {
	label: string
	value?: string
	children?: NestedCoffeeOption[]
}

interface Unit {
	id: string
	name: string
	parent_id: string
	level: number
	items?: Unit[]
}

const units: Unit[] = [
	{
		id: 'faculty-a',
		name: 'Fakultas A',
		parent_id: '',
		level: 1,
		items: [
			{
				id: 'faculty-a-program-1',
				name: 'Program Studi A1',
				parent_id: 'faculty-a',
				level: 2,
				items: [],
			},
		],
	},
	{
		id: 'faculty-b',
		name: 'Fakultas B',
		parent_id: '',
		level: 1,
		items: [
			{
				id: 'faculty-b-program-1',
				name: 'Program Studi B1',
				parent_id: 'faculty-b',
				level: 2,
				items: [],
			},
		],
	},
	{
		id: 'faculty-c',
		name: 'Fakultas C',
		parent_id: '',
		level: 1,
		items: [],
	},
	{
		id: 'faculty-d',
		name: 'Fakultas D',
		parent_id: '',
		level: 1,
		items: [],
	},
]

const RecursiveUnitDropdownItem = defineComponent({
	name: 'RecursiveUnitDropdownItem',
	props: {
		unit: { type: Object as () => Unit, required: true },
	},
	setup(props) {
		return () => {
			if (props.unit.items?.length) {
				return h(
					DropdownItem,
					{ value: props.unit, label: props.unit.name },
					{
						default: () =>
							props.unit.items?.map(unit =>
								h(RecursiveUnitDropdownItem, { key: unit.id, unit }),
							),
					},
				)
			}
			return h(DropdownItem, { value: props.unit }, () => props.unit.name)
		}
	},
})

const nestedCoffeeOptions: NestedCoffeeOption[] = [
	{
		label: 'Espresso based',
		children: [
			{
				label: 'Classic coffee',
				children: [
					{ label: 'Espresso', value: 'Espresso' },
					{ label: 'Americano', value: 'Americano' },
				],
			},
		],
	},
	{
		label: 'Milk based',
		children: [
			{ label: 'Latte', value: 'Latte' },
			{ label: 'Cappuccino', value: 'Cappuccino' },
		],
	},
	{ label: 'Mocha', value: 'Mocha' },
]

const defaultValue = ref('')
const auditUnitValues = ref<string[]>([LOCKED_AUDIT_UNIT, 'Fakultas Ekonomi'])
const requiredValue = ref('')
const isDropdownDialogOpen = ref(false)
const dialogValidationValue = ref('')
const dialogNotes = ref('')
const requiredSubmitResult = ref('')
const nestedSingleValue = ref('')
const selectableNestedSingleValue = ref('')
const multipleValues = ref<string[]>([])
const nestedValues = ref<string[]>([])
const selectedApiUnits = ref<typeof dropdownUnitsResponse.data>([])
const largeNestedValues = ref<string[]>([])
const nestedParentValues = ref<string[]>([])
const nonSelectableUnitValues = ref<string[]>([])
const nonSelectableNestedValues = ref<string[]>([])
const selectedUnits = ref<Unit[]>([{
				id: 'faculty-b-program-1',
				name: 'Program Studi B1',
				parent_id: 'faculty-b',
				level: 2,
				items: [],
			},])
const nestedSearchQuery = ref('')
const searchableValue = ref('')
const searchableQuery = ref('')
const backendSearchValues = ref<string[]>([])
const coffeeFiltered = ref(coffees)
const paginatedUserId = ref('user-4')
const paginatedPage = ref(1)
const paginatedSearchQuery = ref('')
const customTriggerValue = ref('')
const customSearch = ref('')
const emptyStateValue = ref('')
const disabledValue = ref('Cappuccino')

const filteredCoffees = computed(() => filterCoffees(searchableQuery.value))
const customFilteredCoffees = computed(() => filterCoffees(customSearch.value))
const visiblePaginatedUsers = computed(() => {
	const query = paginatedSearchQuery.value.trim().toLowerCase()
	return paginatedUsers.filter(user => {
		if (user.page !== paginatedPage.value) return false
		if (!query) return true
		return user.name.toLowerCase().includes(query)
	})
})
const filteredNestedCoffeeOptions = computed(() =>
	filterNestedCoffeeOptions(nestedCoffeeOptions, nestedSearchQuery.value),
)
const hasNestedSearchResults = computed(
	() => filteredNestedCoffeeOptions.value.length > 0,
)

function isAuditUnitLocked(option: Option): boolean {
	return option === LOCKED_AUDIT_UNIT
}

function filterSearch(value: string) {
	searchableQuery.value = value
}

function filterBackendSearch(value: string) {
	coffeeFiltered.value = filterCoffees(value)
}

function formatPaginatedUser(value: Option): string {
	return paginatedUsers.find(user => user.id === value)?.name ?? String(value)
}

function setPaginatedPage(page: number) {
	paginatedPage.value = page
}

function handleResetMultiple() {
	multipleValues.value = []
}

function handleSelectAllMultiple() {
	multipleValues.value = coffees.map(coffee => coffee.value)
}

function onRequiredSubmit(valid: boolean) {
	if (!valid) {
		requiredSubmitResult.value = ''
		return
	}
	requiredSubmitResult.value = `Form valid! Kopi terpilih: ${requiredValue.value}`
}

function filterCoffees(query: string) {
	const normalizedQuery = query.trim().toLowerCase()
	if (!normalizedQuery) return coffees
	return coffees.filter(coffee =>
		coffee.label.toLowerCase().includes(normalizedQuery),
	)
}

function filterNestedCoffeeOptions(
	options: NestedCoffeeOption[],
	query: string,
): NestedCoffeeOption[] {
	const normalizedQuery = query.trim().toLowerCase()
	if (!normalizedQuery) return options

	return options.flatMap(option => {
		const matchesOption = option.label.toLowerCase().includes(normalizedQuery)
		if (!option.children) return matchesOption ? [option] : []
		if (matchesOption) return [option]

		const children = filterNestedCoffeeOptions(option.children, query)
		if (children.length === 0) return []
		return [{ ...option, children }]
	})
}
</script>
