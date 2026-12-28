<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { PageAction } from './types'
import './page.css'

withDefaults(
  defineProps<{
    kind?: 'empty' | 'nomatch' | 'error' | 'missing'
    title: string
    text?: string
    /** La primera acción es la principal. */
    actions?: PageAction[]
    level?: 1 | 2 | 3
  }>(),
  { kind: 'empty', text: undefined, actions: () => [], level: 2 },
)
const emit = defineEmits<{ action: [key: string] }>()
const external = (href: string) => /^https?:/.test(href)
</script>

<template>
  <div class="pg-empty" :class="kind" :role="kind === 'error' ? 'alert' : undefined">
    <slot name="art">
      <svg viewBox="0 0 320 190" aria-hidden="true">
        <path class="ground" d="M14 172H306" />
        <path class="ghost-line" d="M62 112l52-26 52 26-52 26zM62 112v34l52 26 52-26v-34M114 138v34" />
        <path class="mast" d="M248 172V26M234 172h28M248 26H104M248 12l-62 14M248 12v14M248 12l30 14h-30" />
        <g class="load">
          <path class="cable" d="M114 26v32M114 58L92 74M114 58l22 16" />
          <path class="block" d="M114 62l22 11-22 11-22-11zM92 73v14l22 11 22-11V73" />
        </g>
        <path v-if="kind === 'error'" class="thin" d="M190 118l24 24M214 118l-24 24" />
        <path v-else-if="kind === 'missing'" class="thin" d="M190 118c0-16 24-16 24 0 0 9-12 9-12 20M202 150v1" />
      </svg>
    </slot>
    <component :is="`h${level}`" class="pg-empty-title">{{ title }}</component>
    <p v-if="text">{{ text }}</p>
    <div v-if="actions.length || $slots.default" class="actions">
      <slot>
        <template v-for="(a, i) in actions" :key="a.label">
          <RouterLink v-if="a.to" :to="a.to" class="btn" :class="i ? 'ghost' : 'solid'">{{ a.label }}</RouterLink>
          <a
            v-else-if="a.href" :href="a.href" class="btn" :class="i ? 'ghost' : 'solid'"
            :target="external(a.href) ? '_blank' : undefined" :rel="external(a.href) ? 'noopener noreferrer' : undefined"
          >{{ a.label }}</a>
          <button v-else type="button" class="btn" :class="i ? 'ghost' : 'solid'" @click="emit('action', a.key ?? a.label)">
            {{ a.label }}
          </button>
        </template>
      </slot>
    </div>
  </div>
</template>
