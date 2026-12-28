<script setup lang="ts">
/**
 * Página informativa o legal: cabecera y contenido en bandas de color. Lo usan
 * la web pública y la vista previa del panel (Sitio web → Páginas). `html` ya
 * viene saneado por `toRichHtml`. Va siempre dentro de un `.hv7`.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import '../../home/base.css'
import '../page/page.css'
import InfoHead from './InfoHead.vue'
import { honorColors, splitInfoBands } from '../../../utils/info-bands'
import { useInfoReading } from './useInfoReading'
import './info.css'

const props = withDefaults(
  defineProps<{
    title: string
    html: string
    /** Entrada al hacer scroll, guía de lectura e inclinación de fichas. Apagado en la vista previa. */
    reveal?: boolean
  }>(),
  { reveal: true },
)
const emit = defineEmits<{ (e: 'content-click', event: MouseEvent): void }>()

const info = computed(() => splitInfoBands(props.html, props.title))
const sheet = ref<HTMLElement | null>(null)
const bar = ref<HTMLElement | null>(null)
const reading = useInfoReading(sheet, bar)

async function decorate() {
  await nextTick()
  if (!sheet.value) return
  honorColors(sheet.value)
  if (props.reveal) reading.start()
}
onMounted(decorate)
watch(info, decorate)
onBeforeUnmount(reading.stop)
</script>

<template>
  <div class="nf-doc">
    <InfoHead :long="title.length > 60">
      <h1>{{ title }}<i>.</i></h1>
    </InfoHead>
    <div class="nf-main">
      <article
        ref="sheet" class="nf-sheet nf-flow" :class="{ dense: info.dense, num: info.numbered }"
        @click="emit('content-click', $event)"
      >
        <section
          v-for="band in info.bands" :id="band.id" :key="`${band.id}-${band.tone}`"
          class="nf-band" :class="[`t-${band.tone}`, { 'nf-intro': band.intro, 'nf-end': band.end }]"
        >
          <div class="nf-col" v-html="band.html" />
        </section>
      </article>
    </div>
    <i v-if="reveal" ref="bar" class="nf-read" aria-hidden="true" />
  </div>
</template>
