<script setup lang="ts">
/**
 * Verificación pública de un certificado. Se llega desde el QR del documento
 * (`/verificar/CODIGO`) o escribiendo el código en `/verificar`. Diseño v7.
 */
import { computed, nextTick, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import PageShell from '../../components/v7/page/PageShell.vue'
import ClosingSection from '../../components/home/ClosingSection.vue'
import CodeForm from '../../components/v7/verify/CodeForm.vue'
import CertificateCard from '../../components/v7/verify/CertificateCard.vue'
import VerifyArt from '../../components/v7/verify/VerifyArt.vue'
import { isUncertainFailure, safeRequest } from '@/shared/utils/request'
import { useServiceReload } from '@/shared/composables/useServiceStatus'
import { useSiteContact } from '../../composables/useSiteContact'
import { certificateVerifyService } from '../../services/certificate-verify.service'
import type { CertificateVerifyDTO } from '../../dto/certificate-verify.dto'
import '../../components/v7/verify/verify.css'

const route = useRoute()
const router = useRouter()
const { whatsappHref } = useSiteContact()
const code = computed(() => String(route.params.code ?? '').trim())

const certificate = ref<CertificateVerifyDTO | null>(null)
const loading = ref(!!code.value)
/** Falló la conexión: no es lo mismo que "el certificado no existe". */
const failed = ref(false)
const said = ref('')
let loadVersion = 0

async function load(value: string) {
  const version = ++loadVersion
  certificate.value = null
  failed.value = false
  loading.value = !!value
  if (!value) return
  const { data, error } = await safeRequest(() => certificateVerifyService.get(value), { showAlert: false })
  if (version !== loadVersion) return
  certificate.value = data
  failed.value = !!error && isUncertainFailure(error)
  loading.value = false
}

type State = 'idle' | 'load' | 'valid' | 'void' | 'none' | 'fail'
const state = computed<State>(() => {
  if (!code.value) return 'idle'
  if (loading.value) return 'load'
  if (certificate.value) return certificate.value.valid ? 'valid' : 'void'
  return failed.value ? 'fail' : 'none'
})
const TITLES: Record<State, string> = {
  idle: 'Comprueba la autenticidad de un certificado',
  load: 'Verificando…',
  valid: 'Certificado auténtico',
  void: 'Certificado anulado',
  none: 'No encontramos este certificado',
  fail: 'No pudimos verificar el certificado',
}
const alerting = computed(() => ['void', 'none', 'fail'].includes(state.value))

const title = ref<HTMLElement | null>(null)

/* Al buscar desde esta misma página el foco va al resultado (no al abrir el enlace del QR). */
let searched = false
watch(code, (value) => {
  searched = true
  void load(value)
})
void load(code.value)
watch(state, async () => {
  if (!searched) return
  await nextTick()
  title.value?.focus({ preventScroll: true })
})
watch(state, (value) => (said.value = value === 'idle' ? '' : value === 'load' ? 'Verificando' : TITLES[value]))
useServiceReload(() => (failed.value ? load(code.value) : undefined))

function verify(value: string) {
  if (value === code.value) void load(value)
  else void router.push({ name: 'certificate-verify', params: { code: value } })
}

/* El documento se inclina hacia el puntero y cada tecla deja una onda en el QR. */
const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
const art = ref<InstanceType<typeof VerifyArt> | null>(null)
const artBox = () => art.value?.$el as HTMLElement | undefined
const clamp = (v: number) => Math.max(-1, Math.min(1, v))

function lean(event: PointerEvent) {
  const el = artBox()
  if (still || event.pointerType === 'touch' || !el) return
  const r = el.getBoundingClientRect()
  const y = clamp((event.clientX - r.left - r.width / 2) / r.width) * 9
  const x = clamp((r.top + r.height / 2 - event.clientY) / r.height) * 7
  el.style.transform = `perspective(60rem) rotateY(${y}deg) rotateX(${x}deg)`
}
function settle() {
  const el = artBox()
  if (el) el.style.transform = ''
}
function ripple() {
  if (!still) artBox()?.querySelector('.qr')?.animate?.([{ opacity: 0.25 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' })
}

const closing = computed(() => {
  const chat = whatsappHref()
  return {
    title: 'El próximo certificado puede ser el tuyo.',
    text: 'Elige un programa y empieza en la siguiente fecha disponible.',
    primary: { label: 'Ver programas', to: '/programs' },
    secondary: chat ? { label: 'Prefiero WhatsApp', href: chat } : null,
  }
})
</script>

<template>
  <PageShell class="vf" :data-state="state">
    <section class="pg-head vf-head" @pointermove="lean" @pointerleave="settle">
      <div class="wrap">
        <div class="vf-intro">
          <p class="vf-eyebrow">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5" /></svg>Verificación de certificados
          </p>
          <h1 :key="state" ref="title" tabindex="-1">{{ TITLES[state] }}</h1>
          <div :key="`lead-${state}`" :role="alerting ? 'alert' : undefined" id="vf-lead">
            <p v-if="state === 'idle'">Ingresa el código que figura en el documento, o escanea su código QR.</p>
            <p v-else-if="state === 'load'">Consultando el código <b class="vf-mono">{{ code }}</b>.</p>
            <p v-else-if="state === 'valid'">Registrado y vigente en {{ certificate!.issuer }}</p>
            <template v-else-if="state === 'void'">
              <p>El certificado <b class="vf-mono">{{ certificate!.code }}</b> existió, pero {{ certificate!.issuer }} lo anuló y ya no tiene validez.</p>
              <p class="vf-small">Si crees que es un error, contacta a {{ certificate!.issuer }}.</p>
            </template>
            <template v-else-if="state === 'none'">
              <p>El código <b class="vf-mono">{{ code }}</b> no corresponde a un certificado vigente.</p>
              <p class="vf-small">Revisa que esté completo, sin espacios. Si el documento es real y no se valida, contacta a Fractal Studio.</p>
            </template>
            <template v-else>
              <p>Hubo un problema de conexión. Esto no significa que el certificado sea inválido.</p>
              <button type="button" class="btn solid" @click="load(code)">Reintentar</button>
            </template>
          </div>
          <template v-if="state === 'idle'">
            <CodeForm @submit="verify" @typing="ripple" />
            <p class="vf-privacy">Por privacidad solo se muestra el nombre y la inicial del apellido. <RouterLink to="/contact">Contacto</RouterLink></p>
          </template>
        </div>
        <VerifyArt ref="art" />
      </div>
    </section>

    <div v-if="state !== 'idle'" class="wrap vf-main">
      <div id="vf-result" :aria-busy="state === 'load'">
        <div v-if="state === 'load'" class="vf-card vf-sk" aria-hidden="true">
          <div class="vf-who"><i style="width: 30%" /><i class="big" style="width: 65%" /><i style="width: 25%" /><i class="mid" style="width: 80%" /></div>
          <div class="vf-stub"><i style="width: 70%" /><i class="mid" /><i class="mid" /></div>
          <dl><div v-for="n in 3" :key="n"><i /><i class="mid" /></div></dl>
        </div>
        <CertificateCard
          v-else-if="state === 'valid'" :key="certificate!.code" :certificate="certificate!"
          @copied="said = $event ? 'Copiado' : 'No se pudo copiar'"
        />
      </div>
      <section class="vf-again">
        <h2>Verificar otro certificado</h2>
        <CodeForm @submit="verify" @typing="ripple" />
        <p class="vf-privacy">Por privacidad solo se muestra el nombre y la inicial del apellido. <RouterLink to="/contact">Contacto</RouterLink></p>
      </section>
    </div>
    <p class="vh" role="status">{{ said }}</p>
    <ClosingSection v-bind="closing" compact />
  </PageShell>
</template>
