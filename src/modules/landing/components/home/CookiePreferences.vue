<script setup lang="ts">
/** Diálogo de preferencias: PrimeVue pone el foco atrapado, Escape y el fondo; el aspecto es propio. */
import { reactive, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import Dialog from 'primevue/dialog'
import ToggleSwitch from 'primevue/toggleswitch'
import { COOKIE_NAME_EXPIRES, COOKIE_NAME_USER } from '@/shared/config/env.config'
import { CONSENT_COOKIE, useCookieConsent, type CookieChoice } from '../../composables/useCookieConsent'

defineProps<{ privacyHref?: string }>()
const emit = defineEmits<{ choose: [choice: CookieChoice, keyboard: boolean]; hidden: [] }>()
const visible = defineModel<boolean>('visible', { required: true })

const { choice } = useCookieConsent()
const selection = reactive<CookieChoice>({ analytics: false, marketing: false })
watch(visible, (open) => {
  if (open) Object.assign(selection, choice.value ?? { analytics: false, marketing: false })
})

const title = ref<HTMLElement | null>(null)

const categories = [
  { key: 'analytics', title: 'Analíticas', text: 'Medirían cómo se usa el sitio para mejorarlo. Hoy no usamos ninguna.' },
  { key: 'marketing', title: 'Marketing', text: 'Servirían para medir campañas y mostrarte publicidad. Hoy no usamos ninguna.' },
] as const

const stored = [
  {
    icon: 'M12 3l7 3v6c0 4.500-3 7.500-7 9-4-1.500-7-4.500-7-9V6zM9 12l2 2 4-4',
    title: 'Tu elección de cookies',
    keep: '6 meses',
    names: [CONSENT_COOKIE],
    note: '',
  },
  {
    icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20c1-3.6 4-5.500 7.500-5.500s6.500 1.900 7.500 5.500',
    title: 'Tu sesión, solo si ingresas',
    keep: 'Lo que dure la sesión',
    names: ['fractal_aula_session', `${COOKIE_NAME_USER}_aula`, `${COOKIE_NAME_EXPIRES}_aula`, `${COOKIE_NAME_USER}_role_aula`],
    note: 'O sus equivalentes del panel.',
  },
  {
    icon: 'M6 8h12l1 12H5zM9 10V6.500a3 3 0 0 1 6 0V10',
    title: 'Tu carrito',
    keep: 'Hasta cerrar la pestaña',
    names: [],
    note: 'Se guarda en tu navegador.',
  },
  {
    icon: 'M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M8 16v4',
    title: 'Permisos y ajustes de pantalla',
    keep: 'Permisos: hasta cerrar sesión',
    names: [],
    note: 'Se guardan en tu navegador.',
  },
]

/* La tarjeta entera también enciende el permiso. */
function toggle(event: MouseEvent, key: keyof CookieChoice) {
  if ((event.target as HTMLElement).closest('label, .p-toggleswitch')) return
  selection[key] = !selection[key]
}

/* `detail` 0 = se activó con teclado. */
const choose = (event: MouseEvent, value: CookieChoice) => emit('choose', { ...value }, !event.detail)
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    append-to="self"
    class="ck-panel"
    :draggable="false"
    :pt="{ root: { 'aria-labelledby': 'ck-title' }, mask: { class: 'ck-mask' } }"
    @show="title?.focus()"
    @after-hide="emit('hidden')"
  >
    <template #container>
      <div class="ck-form">
        <header>
          <h2 id="ck-title" ref="title" tabindex="-1">Preferencias de cookies</h2>
          <button type="button" class="ck-x" aria-label="Cerrar sin guardar" @click="visible = false">×</button>
        </header>
        <div class="ck-body">
          <p>
            Activa las que quieras. Puedes retirar tu permiso cuando quieras, desde el pie de la página.
            <RouterLink v-if="privacyHref" class="ck-pol" :to="privacyHref">Política de privacidad</RouterLink>
          </p>
          <ul class="ck-cards">
            <li class="ck-card ck-fixed on">
              <div><b>Necesarias</b><p>Hacen que el sitio funcione y recuerdan tu elección.</p></div>
              <span class="ck-always">Siempre activas</span>
              <details>
                <summary>Ver qué se guarda</summary>
                <ul class="ck-store">
                  <li v-for="item in stored" :key="item.title">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="item.icon" /></svg>
                    <b>{{ item.title }}</b>
                    <span class="ck-keep">{{ item.keep }}</span>
                    <p>
                      <code v-for="name in item.names" :key="name">{{ name }}</code>
                      <small v-if="item.note">{{ item.note }}</small>
                    </p>
                  </li>
                </ul>
              </details>
            </li>
            <li
              v-for="c in categories"
              :key="c.key"
              class="ck-card"
              :class="{ on: selection[c.key] }"
              @click="toggle($event, c.key)"
            >
              <div>
                <label :for="`ck-${c.key}`">{{ c.title }}</label>
                <p :id="`ck-${c.key}-d`">{{ c.text }}</p>
              </div>
              <ToggleSwitch
                v-model="selection[c.key]"
                class="ck-switch"
                :input-id="`ck-${c.key}`"
                :pt="{ input: { 'aria-describedby': `ck-${c.key}-d` } }"
              />
            </li>
          </ul>
        </div>
        <footer>
          <button type="button" class="ck-main" @click="choose($event, { analytics: false, marketing: false })">Rechazar</button>
          <button type="button" class="ck-main" @click="choose($event, { analytics: true, marketing: true })">Aceptar todas</button>
          <button type="button" class="ck-alt" @click="choose($event, selection)">Guardar mi selección</button>
        </footer>
      </div>
    </template>
  </Dialog>
</template>
