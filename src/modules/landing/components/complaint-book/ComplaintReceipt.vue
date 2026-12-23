<script setup lang="ts">
import { useComplaintFormContext } from '../../composables/complaintForm'
import { formatComplaintDate } from '../../composables/complaintSchema'

const { receipt, reset } = useComplaintFormContext()
</script>

<template>
  <!-- Constancia -->
  <div class="flex flex-col items-center text-center gap-4 py-8">
    <div class="w-14 h-14 rounded-full bg-accent-soft text-primary-500 flex items-center justify-center">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17L4 12"/></svg>
    </div>
    <p class="font-display font-bold text-[1.375rem] text-secondary-900">Hoja registrada</p>
    <template v-if="receipt">
      <div class="bg-surface-page border border-line rounded-lg px-8 py-4">
        <p class="font-mono text-[0.594rem] tracking-widest uppercase text-secondary-400 mb-1">TU CÓDIGO</p>
        <p class="font-mono text-[1.5rem] font-semibold text-primary-500 tracking-wide">{{ receipt.code }}</p>
      </div>
      <p class="font-body text-[0.9375rem] text-secondary-500 max-w-md">
        <template v-if="receipt.mail_sent">Te enviamos una copia a tu correo.</template>
        <template v-else>No pudimos enviarte la copia por correo: guarda tu código.</template>
        Te responderemos a más tardar el
        <strong class="text-secondary-900">{{ formatComplaintDate(receipt.due_at) }}</strong>.
      </p>
    </template>
    <p v-else class="font-body text-[0.9375rem] text-secondary-500">Te enviaremos una copia a tu correo.</p>
    <button class="font-mono text-[0.75rem] text-primary-500 uppercase tracking-widest hover:underline mt-2" @click="reset">
      Registrar otra hoja
    </button>
  </div>
</template>
