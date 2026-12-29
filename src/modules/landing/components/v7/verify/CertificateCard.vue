<script setup lang="ts">
/**
 * Constancia de un certificado válido: hoja con talón. El apellido llega
 * abreviado desde la API; no se expone nada más del alumno.
 */
import { computed, onBeforeUnmount, ref } from 'vue'
import type { CertificateVerifyDTO } from '../../../dto/certificate-verify.dto'

const props = defineProps<{ certificate: CertificateVerifyDTO }>()
const emit = defineEmits<{ copied: [ok: boolean] }>()

const ICON = {
  cal: 'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4M9 15l2 2 4-4',
  home: 'M4 21V5l8-2v18M12 9h8v12M3 21h18M7 8h2M7 12h2M7 16h2',
  cap: 'M3 9l9-5 9 5-9 5zM7 12v5c3 2 7 2 10 0v-5M21 9v6',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
}

const isPath = computed(() => props.certificate.type === 'learning_path')
const issued = computed(() =>
  props.certificate.issued_date
    ? new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(props.certificate.issued_date))
    : '—',
)
const facts = computed(() => [
  { icon: ICON.cal, term: 'Emisión', value: issued.value },
  { icon: ICON.home, term: 'Emitido por', value: props.certificate.issuer },
  { icon: ICON.cap, term: 'Tipo', value: isPath.value ? 'Diploma de línea de carrera' : 'Certificado de curso' },
])
const checkedAt = new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeStyle: 'short' }).format(new Date())

const COPIES = [
  { kind: 'code', icon: ICON.copy, label: 'Copiar código' },
  { kind: 'link', icon: ICON.link, label: 'Copiar enlace' },
] as const
const copied = ref<'code' | 'link' | null>(null)
let timer: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => clearTimeout(timer))

async function copy(kind: 'code' | 'link') {
  try {
    await navigator.clipboard.writeText(kind === 'code' ? props.certificate.code : window.location.href)
    copied.value = kind
    clearTimeout(timer)
    timer = setTimeout(() => (copied.value = null), 2000)
    emit('copied', true)
  } catch {
    emit('copied', false)
  }
}
</script>

<template>
  <article class="vf-card">
    <div class="vf-who">
      <p class="vf-k">Se certifica que</p>
      <h2>{{ certificate.student ?? '—' }}</h2>
      <p class="vf-k">{{ isPath ? 'completó la línea de carrera' : 'aprobó el curso' }}</p>
      <h3>{{ certificate.subject }}</h3>
      <p v-if="certificate.program" class="vf-coh">Cohorte: {{ certificate.program }}</p>
    </div>
    <div class="vf-stub">
      <svg class="vf-seal" viewBox="0 0 132 132" aria-hidden="true"><circle cx="66" cy="66" r="62" /><circle class="thin" cx="66" cy="66" r="52" /><path class="mark" d="M44 56l16 16 30-32" /><text x="66" y="98">AUTÉNTICO</text></svg>
      <p class="vf-k">Código de verificación</p>
      <p class="vf-code">{{ certificate.code }}</p>
      <div class="vf-copy">
        <button v-for="c in COPIES" :key="c.kind" type="button" :class="{ done: copied === c.kind }" @click="copy(c.kind)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="c.icon" /></svg><span>{{ copied === c.kind ? 'Copiado' : c.label }}</span>
        </button>
      </div>
    </div>
    <dl>
      <div v-for="f in facts" :key="f.term">
        <dt><svg viewBox="0 0 24 24" aria-hidden="true"><path :d="f.icon" /></svg>{{ f.term }}</dt>
        <dd>{{ f.value }}</dd>
      </div>
    </dl>
    <p class="vf-when">Verificado en tiempo real contra el registro oficial el {{ checkedAt }}</p>
  </article>
</template>
