<script setup lang="ts">
  import { XMarkIcon } from '@heroicons/vue/24/solid'
  import { DrawerCore } from '@/shared/components'
  import { useMediaQuery } from '@/shared/composables/useMediaQuery'
  import { watch } from 'vue'

  const open = defineModel<boolean>('open', { required: true })

  // En escritorio el drawer se oculta por CSS: si seguía abierto, el scroll quedaba bloqueado.
  const isDesktop = useMediaQuery('(min-width: 64rem)')
  watch(isDesktop, (desktop) => { if (desktop) open.value = false })
</script>

<template>
  <DrawerCore
    v-model:visible="open"
    position="right"
    aria-label="Filtros"
    mask-class="lg:hidden bg-black/50!"
    class="!w-80 !max-w-[85vw] lg:hidden"
  >
    <template #container="{ closeCallback }">
      <div class="flex h-full flex-col bg-surface-paper">
        <div class="flex items-center justify-between px-6 py-4 border-b border-line">
          <span class="font-display text-[0.9375rem] font-bold text-secondary-900">Filtros</span>
          <button type="button" aria-label="Cerrar filtros" @click="closeCallback" class="text-secondary-500 hover:text-secondary-900 cursor-pointer">
            <XMarkIcon class="size-5" />
          </button>
        </div>
        <div class="flex min-h-0 flex-1 flex-col">
          <slot />
        </div>
      </div>
    </template>
  </DrawerCore>
</template>
