<script setup lang="ts">
/** Buscador de código. Emite el código ya en mayúsculas. */
import { ref } from 'vue'

const emit = defineEmits<{ submit: [code: string]; typing: [] }>()
const value = ref('')

function send() {
  const code = value.value.trim().toUpperCase()
  if (!code) return
  value.value = ''
  emit('submit', code)
}
</script>

<template>
  <form class="vf-form" novalidate @submit.prevent="send">
    <label class="vh" for="verify-code">Código del certificado</label>
    <input
      id="verify-code" v-model="value" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false"
      maxlength="40" placeholder="Ej. FRAC-2026-00001" @input="emit('typing')"
    >
    <button type="submit" class="btn solid" :disabled="!value.trim()">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M16 16l5 5" /></svg>Verificar
    </button>
  </form>
</template>
