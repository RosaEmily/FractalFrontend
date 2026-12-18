<script setup lang="ts">
  import { XMarkIcon } from '@heroicons/vue/24/solid'
  import { DrawerCore } from '@/shared/components'

  const open = defineModel<boolean>('open', { required: true })
</script>

<template>
  <DrawerCore
    v-model:visible="open"
    position="right"
    aria-label="Filtros"
    mask-class="lg:hidden"
    class="!w-80 !max-w-[85vw] lg:hidden"
  >
    <template #container="{ closeCallback }">
      <div class="flex h-full flex-col bg-white">
        <div class="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <span class="text-sm font-semibold uppercase tracking-wider text-gray-700">Filtros</span>
          <button type="button" aria-label="Cerrar filtros" @click="closeCallback" class="text-gray-500 hover:text-gray-700 cursor-pointer">
            <XMarkIcon class="size-5" />
          </button>
        </div>
        <div class="flex-1 overflow-y-auto px-5 py-2">
          <slot />
        </div>
      </div>
    </template>
  </DrawerCore>
</template>
