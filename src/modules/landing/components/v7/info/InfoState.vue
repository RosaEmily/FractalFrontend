<script setup lang="ts">
/** Carga, "no existe" y "sin conexión": la misma estructura que una página publicada. */
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import InfoHead from './InfoHead.vue'
import { useSiteContact } from '../../../composables/useSiteContact'
import './info.css'

const props = defineProps<{ state: 'loading' | 'missing' | 'error' }>()
const emit = defineEmits<{ retry: [] }>()

const { whatsappHref } = useSiteContact()
const whatsapp = computed(() => whatsappHref())

const NEXT = [
  { name: 'Programas', text: 'Cursos y líneas de carrera disponibles.', to: '/programs', label: 'Ver programas' },
  { name: 'Instructores', text: 'Conoce a quienes dictan las clases.', to: '/instructors', label: 'Ver instructores' },
  { name: 'Contacto', text: 'Escríbenos y un asesor te responde.', to: '/contact', label: 'Ir a contacto' },
]

const bars = (kind: string, ...widths: number[]) => widths.map((width) => ({ kind, width }))
</script>

<template>
  <div class="nf-doc">
    <InfoHead>
      <template v-if="props.state === 'loading'">
        <h1><i class="nf-sk h" /></h1>
        <p class="vh" role="status">Cargando la página</p>
      </template>
      <h1 v-else-if="props.state === 'error'">No pudimos cargar la página<i>.</i></h1>
      <h1 v-else>Página no disponible<i>.</i></h1>
    </InfoHead>

    <div class="nf-main" :aria-busy="state === 'loading'">
      <div v-if="state === 'loading'" class="nf-sheet nf-flow nf-st" aria-hidden="true">
        <section class="nf-band t-paper nf-intro">
          <div class="nf-col">
            <i v-for="(b, i) in [...bars('lead', 92, 64), ...bars('', 100, 96, 58)]" :key="i" class="nf-sk" :class="b.kind" :style="{ width: `${b.width}%` }" />
          </div>
        </section>
        <section class="nf-band t-cream">
          <div class="nf-col">
            <i class="nf-sk title" style="width: 46%" />
            <ul>
              <li v-for="n in 3" :key="n">
                <i v-for="(b, i) in [...bars('lead', 55), ...bars('', 96, 72)]" :key="i" class="nf-sk" :class="b.kind" :style="{ width: `${b.width}%` }" />
              </li>
            </ul>
          </div>
        </section>
        <section class="nf-band t-ink nf-end">
          <div class="nf-col">
            <i class="nf-sk title" style="width: 38%" />
            <i class="nf-sk" style="width: 88%" />
            <i class="nf-sk" style="width: 62%" />
          </div>
        </section>
      </div>

      <div v-else class="nf-sheet nf-flow nf-st">
        <section class="nf-band t-paper nf-intro">
          <div v-if="state === 'error'" class="nf-col" role="alert">
            <p>Revisa tu conexión e inténtalo otra vez.</p>
            <p>El contenido no llegó.<template v-if="whatsapp"> Si vuelve a pasar, escríbenos por WhatsApp y te damos la información.</template></p>
            <div class="nf-act">
              <button type="button" class="btn solid" @click="emit('retry')">Reintentar</button>
              <a v-if="whatsapp" class="btn ghost" :href="whatsapp" target="_blank" rel="noopener noreferrer">Escribir por WhatsApp</a>
            </div>
          </div>
          <div v-else class="nf-col">
            <p>No encontramos lo que buscabas.</p>
            <p>Puede que la página se haya movido o que todavía no esté publicada.</p>
            <div class="nf-act">
              <RouterLink class="btn solid" to="/">Volver al inicio</RouterLink>
              <RouterLink class="btn ghost" to="/programs">Ver programas</RouterLink>
            </div>
          </div>
        </section>
        <section class="nf-band t-cream">
          <div class="nf-col">
            <h2 class="nf-title">Sigue por aquí</h2>
            <ul>
              <li v-for="card in NEXT" :key="card.to">
                <strong class="nf-lead">{{ card.name }}</strong>{{ card.text }} <RouterLink :to="card.to">{{ card.label }}</RouterLink>
              </li>
            </ul>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>
