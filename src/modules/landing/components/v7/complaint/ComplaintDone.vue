<script setup lang="ts">
/** Constancia: código, estado del correo, plazo, copiar e imprimir. */
import { ref } from 'vue'
import { useComplaintFormContext } from '../../../composables/complaintForm'
import { formatComplaintDate } from '../../../composables/complaintSchema'
import './print.css'

const { receipt, reset } = useComplaintFormContext()
const today = new Date().toLocaleDateString('es-PE')
const copied = ref(false)
const code = ref<HTMLElement | null>(null)

async function copy() {
  try {
    await navigator.clipboard.writeText(receipt.value!.code)
    copied.value = true
  } catch {
    /* Sin permiso de portapapeles: se deja seleccionado para copiarlo a mano. */
    window.getSelection()?.selectAllChildren(code.value!)
  }
}
const print = () => window.print()
</script>

<template>
  <div id="lr-done" class="lr-done" tabindex="-1">
    <header>
      <svg viewBox="0 0 96 96" aria-hidden="true"><circle class="ring" cx="48" cy="48" r="44" pathLength="1" /><circle class="disc" cx="48" cy="48" r="34" /><path class="chk" pathLength="1" d="M33 49l10 10 21-22" /></svg>
      <div>
        <p class="lr-kicker">Libro de reclamaciones</p>
        <h2>Hoja registrada</h2>
      </div>
    </header>

    <div v-if="receipt" class="lr-code" :class="{ warn: !receipt.mail_sent }">
      <div><p>TU CÓDIGO</p><strong ref="code">{{ receipt.code }}</strong></div>
      <button id="lr-copy" type="button" @click="copy">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 9h11v11H9zM5 15H4V4h11v1" /></svg>
        <span aria-live="polite">{{ copied ? 'Código copiado' : 'Copiar código' }}</span>
      </button>
    </div>

    <h3>Qué pasa ahora</h3>
    <ol class="lr-steps">
      <li class="ok"><p>Hoja registrada</p><span>{{ today }}</span></li>
      <li :class="!receipt ? 'next' : receipt.mail_sent ? 'ok' : 'warn'">
        <p v-if="!receipt">Te enviaremos una copia a tu correo.</p>
        <p v-else-if="receipt.mail_sent">Te enviamos una copia a tu correo.</p>
        <p v-else>No pudimos enviarte la copia por correo: guarda tu código.</p>
      </li>
      <li v-if="receipt" class="next lr-due"><p>Te responderemos a más tardar el <strong>{{ formatComplaintDate(receipt.due_at) }}</strong></p></li>
    </ol>

    <div class="lr-actions">
      <button v-if="receipt" type="button" @click="print">Imprimir constancia</button>
      <button id="lr-again" type="button" @click="reset">Registrar otra hoja</button>
    </div>
  </div>
</template>
