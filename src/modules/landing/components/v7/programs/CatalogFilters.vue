<script setup lang="ts">
/** Secciones del panel de filtros. Cada cambio entrega el estado nuevo del catálogo. */
import { computed, reactive } from 'vue'
import RangeField from './RangeField.vue'
import type { OfferFilters } from '../../../models/offer.model'
import { resolvePriceCurrency } from '../../../utils/price-currency'
import {
  filterGroups, isSelected, money, monthsText, narrowed, priceBounds, toggled,
  type CatalogState, type FilterGroup,
} from '../../../utils/program-catalog'

const props = defineProps<{ options: OfferFilters; state: CatalogState }>()
const emit = defineEmits<{ change: [state: CatalogState, replace?: boolean] }>()

const groups = computed(() => filterGroups(props.options))
const before = computed(() => groups.value.filter((g) => g.key !== 'teachers'))
const teachers = computed(() => groups.value.filter((g) => g.key === 'teachers'))

const price = computed(() => priceBounds(props.options, props.state.currencies))
const currency = computed(() => resolvePriceCurrency(props.options.currencies, props.state.currencies, props.options.defaultCurrencyId))
const priceValue = computed(() => narrowed(props.state.priceMin, props.state.priceMax, price.value))
const duration = computed(() => props.options.durationRange)
const durationValue = computed(() => narrowed(props.state.durationMin, props.state.durationMax, duration.value))
const priceFormat = (v: number) => money(v, currency.value?.symbol ?? '')

function setRange(kind: 'price' | 'duration', [low, high]: [number, number]) {
  const bounds = kind === 'price' ? price.value : duration.value
  const from = low > bounds.min ? low : undefined
  const to = high < bounds.max ? high : undefined
  const change = kind === 'price' ? { priceMin: from, priceMax: to } : { durationMin: from, durationMax: to }
  emit('change', { ...props.state, ...change, page: 1 }, true)
}

/* Plegados al entrar: lo que menos se usa. */
const shut = reactive<Record<string, boolean>>({ currencies: true, duration: true, teachers: true, days: true, shifts: true })
const onToggle = (key: string, event: Event) => { shut[key] = !(event.target as HTMLDetailsElement).open }
const selected = (g: FilterGroup) => g.items.filter((i) => isSelected(props.state, g.key, i.value)).length

/* Buscador de las secciones largas, sin distinguir tildes. */
const find = reactive<Record<string, string>>({})
const searchable = (g: FilterGroup) => g.items.length > 8 && (g.key === 'tags' || g.key === 'teachers')
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const matches = (g: FilterGroup, label: string) => plain(label).includes(plain(find[g.key] ?? ''))

const ICONS: Record<string, string> = {
  course: 'M4 5h7a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-7v14a2 2 0 0 1 2-2h5z',
  learning_path: 'M6 19a2.5 2.5 0 1 0 0-.1M18 5a2.5 2.5 0 1 0 0-.1M8.5 19H16a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h7.5',
  morning: 'M3 18h18M7 18a5 5 0 0 1 10 0M12 5v4M5 11l2 2M19 11l-2 2',
  afternoon: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5',
  night: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
}
const DOTS: Record<string, string> = { open: '#2f8a57', upcoming: '#2f6fb0', ongoing: '#d98a12' }
const initials = (name: string) => name.split(' ').filter(Boolean).map((w) => w[0]).slice(0, 2).join('')

/* Moneda va antes que los rangos y docente después, como en la maqueta. */
const sections = computed(() => [
  ...before.value,
  ...(price.value.max > price.value.min ? [{ key: 'price' as const }] : []),
  ...(duration.value.max > duration.value.min ? [{ key: 'duration' as const }] : []),
  ...teachers.value,
])
</script>

<template>
  <details
    v-for="g in sections" :key="g.key" class="pg-group" :open="!shut[g.key]" @toggle="onToggle(g.key, $event)"
  >
    <template v-if="g.key === 'price'">
      <summary>Precio<template v-if="currency"> ({{ currency.code }})</template><em v-if="priceValue">1</em></summary>
      <div>
        <RangeField
          label="Precio" :min="price.min" :max="price.max" :value="priceValue" :format="priceFormat"
          :step="(price.max - price.min) % 50 ? 1 : 50" @change="setRange('price', $event)"
        />
      </div>
    </template>
    <template v-else-if="g.key === 'duration'">
      <summary>Duración (meses)<em v-if="durationValue">1</em></summary>
      <div>
        <RangeField
          label="Duración (meses)" :min="duration.min" :max="duration.max" :value="durationValue" :format="monthsText"
          @change="setRange('duration', $event)"
        />
      </div>
    </template>
    <template v-else>
      <summary>{{ g.label }}<em v-if="selected(g)">{{ selected(g) }}</em></summary>
      <div>
        <input
          v-if="searchable(g)" v-model="find[g.key]" type="search" class="pg-find"
          :placeholder="`Buscar ${g.label.toLowerCase()}`" :aria-label="`Buscar ${g.label.toLowerCase()}`"
        >
        <div :class="{ 'pg-more': searchable(g) }">
          <div class="pg-set" :class="g.kind">
            <label
              v-for="item in g.items" v-show="matches(g, item.label)" :key="item.value" class="pg-opt"
              :class="{ off: !item.count && !isSelected(state, g.key, item.value) }" :title="`${item.label} · ${item.count}`"
            >
              <input
                type="checkbox" :checked="isSelected(state, g.key, item.value)"
                :disabled="!item.count && !isSelected(state, g.key, item.value)"
                @change="emit('change', toggled(state, g.key, item.value))"
              >
              <i v-if="g.key === 'statuses'" class="dot" :style="{ '--c': DOTS[item.value] }" />
              <i v-else-if="g.key === 'teachers'" class="ava" aria-hidden="true">{{ initials(item.label) }}</i>
              <svg v-else-if="ICONS[item.value]" viewBox="0 0 24 24" aria-hidden="true"><path :d="ICONS[item.value]" /></svg>
              <span>{{ item.label }}</span>
              <small>{{ item.count }}</small>
            </label>
          </div>
        </div>
      </div>
    </template>
  </details>
</template>
