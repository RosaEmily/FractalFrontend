<script setup lang="ts">
/** Proveedor (del panel) y tres fichas de ayuda. */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useServiceReload } from '@/shared/composables/useServiceStatus'
import { useSiteContact } from '../../../composables/useSiteContact'
import { useLandingScroller } from '../../../composables/useLandingScroller'
import { useGeneralStore } from '../../../stores/useGeneralStore'

const { loaded, footer, phone, email, telHref, mailHref } = useSiteContact()
const general = useGeneralStore()
const failed = computed(() => !loaded.value && !!general.error)
useServiceReload(() => (failed.value ? general.fetch() : undefined))

const legalName = computed(() => footer.value?.legalName ?? 'FRACTAL STUDIO S.A.C.')
const ruc = computed(() => footer.value?.ruc ?? null)
const legalAddress = computed(() => footer.value?.legalAddress ?? null)

/* La columna acompaña el scroll; si no cabe, se detiene al llegar a su final. */
const scroller = useLandingScroller()
const side = ref<HTMLElement | null>(null)
const top = ref(16)
let observer: ResizeObserver | null = null
onMounted(() => {
  if (typeof ResizeObserver === 'undefined') return
  observer = new ResizeObserver(() => {
    const height = scroller?.value?.clientHeight ?? window.innerHeight
    top.value = Math.min(16, height - (side.value?.offsetHeight ?? 0) - 16)
  })
  observer.observe(side.value!)
  if (scroller?.value) observer.observe(scroller.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div ref="side" class="lr-side" :style="{ top: `${top}px` }">
    <section class="lr-prov">
      <svg viewBox="0 0 220 150" aria-hidden="true"><g class="book"><path d="M110 34C86 18 52 18 26 28v96c26-10 60-10 84 6 24-16 58-16 84-6V28c-26-10-60-10-84 6zM110 34v96" /><path class="thin" d="M46 52q22-6 44 4M46 74q22-6 44 4M46 96q22-6 44 4" /></g><g class="seal"><circle cx="160" cy="74" r="24" /><path d="M149 74l8 8 15-17" /></g></svg>
      <div>
        <h2>Proveedor</h2>
        <template v-if="failed">
          <p>No pudimos cargar los datos del proveedor.</p>
          <button type="button" class="lr-retry" @click="general.fetch()">Reintentar</button>
        </template>
        <p v-else-if="loaded" class="nm">{{ legalName }}</p>
        <template v-else><i class="lr-sk" /><i class="lr-sk s" /></template>
      </div>
      <dl v-if="ruc || legalAddress">
        <div v-if="ruc"><dt>RUC</dt><dd>{{ ruc }}</dd></div>
        <div v-if="legalAddress"><dt>Domicilio</dt><dd>{{ legalAddress }}</dd></div>
      </dl>
    </section>

    <div class="lr-help">
      <section class="lr-card">
        <h2><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M5 7h14M5 7l-3 7h6zM19 7l-3 7h6zM8 21h8" /></svg>¿Reclamo o queja?</h2>
        <dl class="vs">
          <div><dt>Reclamo</dt><dd>Es por lo que contrataste: el programa o producto no fue lo esperado.</dd></div>
          <div><dt>Queja</dt><dd>Es por el trato o la atención que recibiste.</dd></div>
        </dl>
      </section>
      <section class="lr-card">
        <h2><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4h6v3H9zM9 5H5v16h14V5h-4M8 18h8" /><path class="tk" pathLength="1" d="M8 12l2 2 4-4" /></svg>Ten a mano</h2>
        <ul>
          <li>Tu DNI, carné de extranjería o pasaporte</li>
          <li>Un correo que revises y tu domicilio</li>
          <li>El nombre del programa y el monto, si lo hay</li>
          <li>Las fechas de lo que ocurrió</li>
          <li>Si eres menor, los datos de tu padre, madre o tutor</li>
        </ul>
      </section>
      <section class="lr-card">
        <h2><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>Plazo de respuesta</h2>
        <p class="big"><b>15</b> días hábiles como máximo, por escrito a tu correo.</p>
        <template v-if="phone || email">
          <p class="ask">¿Dudas antes de registrar?</p>
          <a v-if="phone && telHref" :href="telHref">{{ phone }}</a>
          <a v-if="email && mailHref" :href="mailHref">{{ email }}</a>
        </template>
      </section>
    </div>
  </div>
</template>
