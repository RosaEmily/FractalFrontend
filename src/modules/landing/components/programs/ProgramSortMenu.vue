<script setup lang="ts">
import { computed, ref } from 'vue'
import Popover from 'primevue/popover'
import { mdiCheck, mdiChevronDown, mdiSwapVertical } from '@mdi/js'
import { HeroCore } from '@/shared/components'
import { sortGroups, sortOptions } from '@/modules/landing/utils/program-params'

const sortBy = defineModel<string>({ required: true })

const popover = ref<InstanceType<typeof Popover> | null>(null)
const open = ref(false)
const current = computed(() => sortOptions.find((o) => o.value === sortBy.value)?.label)

function choose(value: string) {
  sortBy.value = value
  popover.value?.hide()
}
</script>

<template>
  <div>
    <button
      type="button"
      aria-haspopup="dialog"
      :aria-expanded="open"
      class="flex h-11 w-full cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-surface-paper px-3 font-body text-small transition-colors hover:bg-surface-cream aria-expanded:border-primary-500 lg:h-9"
      @click="popover?.toggle($event)"
    >
      <HeroCore :path="mdiSwapVertical" class="size-4 shrink-0 text-primary-600" />
      <span class="sr-only text-secondary-400 lg:not-sr-only">Ordenar:</span>
      <span class="truncate font-semibold text-secondary-900">{{ current }}</span>
      <HeroCore
        :path="mdiChevronDown"
        class="ml-auto size-4 shrink-0 text-secondary-400 transition-transform"
        :class="open && 'rotate-180'"
      />
    </button>

    <Popover ref="popover" class="landing-sort-popover" @show="open = true" @hide="open = false">
      <!-- Lista simple, como en las tiendas: una opción por fila; la línea separa criterios -->
      <ul class="w-60 font-body" aria-label="Ordenar por">
        <li v-for="{ group, items } in sortGroups" :key="group" class="border-line-soft not-first:mt-1 not-first:border-t not-first:pt-1">
          <button
            v-for="option in items"
            :key="option.value"
            type="button"
            :aria-pressed="sortBy === option.value"
            class="flex h-9 w-full cursor-pointer items-center justify-between gap-3 rounded-md px-3 text-small transition-colors hover:bg-surface-cream"
            :class="sortBy === option.value ? 'font-semibold text-primary-600' : 'text-secondary-700'"
            @click="choose(option.value)"
          >
            {{ option.label }}
            <HeroCore v-if="sortBy === option.value" :path="mdiCheck" class="size-4 shrink-0" />
          </button>
        </li>
      </ul>
    </Popover>
  </div>
</template>
