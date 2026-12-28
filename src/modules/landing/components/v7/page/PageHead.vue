<script setup lang="ts">
import { computed } from 'vue'
import './page.css'

const props = defineProps<{
  /** Una línea, o varias: cada una entra por separado y la última se resalta. */
  title: string | string[]
  /** Signo final de color (".", "?"). */
  mark?: string
  eyebrow?: string
  lead?: string
}>()

const lines = computed(() => (Array.isArray(props.title) ? props.title : [props.title]))
const long = computed(() => lines.value.join(' ').length > 60)
</script>

<template>
  <section class="pg-head" :class="{ solo: !$slots.art }">
    <div class="wrap">
      <nav v-if="$slots.crumbs" class="pg-crumbs" aria-label="Ruta">
        <slot name="crumbs" />
      </nav>
      <div class="pg-intro">
        <p v-if="eyebrow" class="pg-eye">{{ eyebrow }}</p>
        <h1 :class="{ long }">
          <slot name="title">
            <template v-for="(line, i) in lines" :key="i">
              <span :class="{ hi: i > 0 && i === lines.length - 1 }">{{ line }}<i v-if="mark && i === lines.length - 1">{{ mark }}</i></span>
              {{ ' ' }}
            </template>
          </slot>
        </h1>
        <p v-if="lead" class="pg-lead">{{ lead }}</p>
        <slot />
      </div>
      <div v-if="$slots.art" class="pg-aside">
        <slot name="art" />
      </div>
    </div>
  </section>
</template>
