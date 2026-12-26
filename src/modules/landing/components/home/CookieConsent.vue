<script setup lang="ts">
/**
 * Aviso flotante, preferencias y confirmación de cookies. El pie abre las
 * preferencias con `window.dispatchEvent(new Event('hv7:cookies'))`.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import CookiePreferences from './CookiePreferences.vue'
import { useCookieConsent, type CookieChoice } from '../../composables/useCookieConsent'
import { useGeneralStore } from '../../stores/useGeneralStore'
import './cookie-consent.css'

const general = useGeneralStore()
const { choice, summary, save } = useCookieConsent()

/* Solo si el pie publicado enlaza una página de privacidad. */
const privacyHref = computed(() =>
  (general.data?.footer.columns ?? [])
    .flatMap((column) => column.links)
    .find((link) => link.href.startsWith('/info/') && /privacidad|privacy/i.test(`${link.label} ${link.href}`))
    ?.href,
)

const open = ref(false)
const toast = ref(false)
const toastKey = ref(0)
let timer: number | undefined
let opener: HTMLElement | null = null
let fromBanner = false

function hideToast() {
  clearTimeout(timer)
  toast.value = false
}
function wait() {
  clearTimeout(timer)
  if (toast.value) timer = window.setTimeout(hideToast, 6000)
}
const pause = () => clearTimeout(timer)

function openPreferences(from?: HTMLElement | null) {
  opener = from ?? (document.activeElement as HTMLElement | null)
  fromBanner = !!opener?.closest('.ck-banner')
  hideToast()
  open.value = true
}
const openFromEvent = () => openPreferences()

/* Con teclado, al desaparecer el aviso el foco va al inicio de la cabecera. */
const focusStart = () => document.querySelector<HTMLElement>('header a')?.focus({ preventScroll: true })

let refocus: (() => void) | null = null
function choose(next: CookieChoice, keyboard: boolean) {
  const inBanner = !open.value || fromBanner
  save(next)
  const back = () => {
    if (!inBanner && opener?.isConnected) opener.focus({ preventScroll: true })
    else if (keyboard) focusStart()
  }
  if (open.value) {
    refocus = back
    open.value = false
  } else back()
  toastKey.value++
  toast.value = true
  wait()
}

function onHidden() {
  if (refocus) refocus()
  else if (opener?.isConnected) opener.focus({ preventScroll: true })
  refocus = null
}

/* "Cambiar" desaparece con el aviso: el foco vuelve al control del pie. */
const change = () => openPreferences(document.querySelector<HTMLElement>('.ck-link'))

onMounted(() => window.addEventListener('hv7:cookies', openFromEvent))
onBeforeUnmount(() => {
  window.removeEventListener('hv7:cookies', openFromEvent)
  clearTimeout(timer)
})

const all = (value: boolean): CookieChoice => ({ analytics: value, marketing: value })
</script>

<template>
  <section v-if="!choice" class="ck-banner" aria-label="Aviso de cookies">
    <div class="ck-head">
      <div>
        <h2>Usamos cookies</h2>
        <p>
          Solo están activas las necesarias. Las demás, únicamente si las aceptas.
          <RouterLink v-if="privacyHref" class="ck-pol" :to="privacyHref">Política de privacidad</RouterLink>
        </p>
      </div>
    </div>
    <div class="ck-actions">
      <button type="button" class="ck-main" @click="choose(all(false), !$event.detail)">Rechazar</button>
      <button type="button" class="ck-main" @click="choose(all(true), !$event.detail)">Aceptar todas</button>
    </div>
    <button type="button" class="ck-pick" @click="openPreferences($event.currentTarget as HTMLElement)">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="2.5" /><circle cx="8" cy="17" r="2.5" />
      </svg>Elegir una por una
    </button>
  </section>

  <CookiePreferences v-model:visible="open" :privacy-href="privacyHref" @choose="choose" @hidden="onHidden" />

  <div class="ck-toast" :class="{ show: toast }" role="status" @pointerenter="pause" @pointerleave="wait">
    <template v-if="toast">
      <svg class="ck-ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg>
      <p><b>Listo, quedó guardado</b><span>Cookies: {{ summary }}.</span></p>
      <button type="button" class="ck-change" @click="change">Cambiar</button>
      <button type="button" class="ck-shut" aria-label="Cerrar aviso" @click="hideToast">×</button>
      <i :key="toastKey" class="ck-time" aria-hidden="true" />
    </template>
  </div>
</template>
