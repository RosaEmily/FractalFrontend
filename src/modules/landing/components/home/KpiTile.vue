<script setup lang="ts">
import { computed } from 'vue'
import type { Kpi } from '../../models/general.model'
import { kpiAffix, kpiArt, kpiCounts } from './kpiArt'

const props = defineProps<{ kpi: Kpi; skeleton?: boolean }>()

const art = computed(() => kpiArt(props.kpi))
const prefix = computed(() => kpiAffix(props.kpi.prefix))
const suffix = computed(() => kpiAffix(props.kpi.suffix))

/** Largo de la cifra: con él el CSS achica la letra para que entre. */
const length = computed(() => {
  const symbols = [prefix.value, suffix.value].reduce((n, a) => n + (a?.symbol ? a.text.length : 0), 0)
  return Math.max(3, String(props.kpi.value).length + symbols)
})
</script>

<template>
  <li class="rv v4num-card" :data-kind="art.kind" :style="{ '--len': length }">
    <div class="v4num-in">
      <p class="v4num-text">
        <b>
          <component :is="prefix.symbol ? 'i' : 'small'" v-if="prefix" :class="{ 'v4num-gap': prefix.gap }">{{ prefix.text }}</component>
          <span :data-count="!skeleton && kpiCounts(kpi) ? kpi.value : undefined" v-text="kpi.value" />
          <component :is="suffix.symbol ? 'i' : 'small'" v-if="suffix" :class="{ 'v4num-gap': suffix.gap }">{{ suffix.text }}</component>
        </b>
        <span :title="kpi.label">{{ kpi.label }}</span>
      </p>
      <figure class="v4num-fig">
        <div class="v4num-art" aria-hidden="true">
          <div v-if="art.kind === 'pct'" class="v4num-grid">
            <i v-for="i in 100" :key="i" :class="{ 'v4num-on': i <= art.full }" :style="{ '--d': i - 1 }" />
          </div>
          <div v-else-if="art.kind === 'cubes'" class="v4num-cubes" :style="{ '--per': art.per, '--rows': art.rows }">
            <svg v-for="i in art.total" :key="i" viewBox="0 0 22 26" preserveAspectRatio="xMidYMax meet">
              <g class="v4num-cube" :class="{ 'v4num-ghost': i > art.value }" :style="{ '--d': i - 1 }">
                <path d="M11 1l10 6-10 6L1 7z" />
                <path d="M1 7l10 6v12L1 19z" />
                <path d="M21 7l-10 6v12l10-6z" />
              </g>
            </svg>
          </div>
          <svg v-else-if="art.kind === 'marks'" class="v4num-marks" :viewBox="art.box" preserveAspectRatio="none">
            <path :d="art.path" />
          </svg>
          <div v-else class="v4num-rule" />
        </div>
        <figcaption v-if="art.note">{{ art.note }}</figcaption>
      </figure>
    </div>
  </li>
</template>
