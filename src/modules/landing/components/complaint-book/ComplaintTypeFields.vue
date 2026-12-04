<script setup lang="ts">
import { RadioButton } from 'primevue'
import { useComplaintFormContext } from '../../composables/complaintForm'
import { COMPLAINT_TYPES as TYPES } from '../../composables/complaintSchema'

const { form } = useComplaintFormContext()
</script>

<template>
  <!-- 1. Tipo -->
  <fieldset class="flex flex-col gap-3">
    <legend class="font-mono text-[0.625rem] tracking-widest uppercase text-secondary-400 mb-3">1 · ¿QUÉ QUIERES REGISTRAR?</legend>
    <div class="grid grid-cols-1 xs:grid-cols-2 gap-3">
      <label
        v-for="t in TYPES"
        :key="t.value"
        class="flex gap-3 items-start border rounded-lg p-4 cursor-pointer transition-colors"
        :class="form.type === t.value ? 'border-primary-500 bg-accent-soft/40' : 'border-line bg-surface-page hover:border-primary-500/40'"
      >
        <RadioButton v-model="form.type" :value="t.value" name="type" class="mt-0.5 shrink-0" />
        <span>
          <span class="block font-display font-bold text-[1rem] text-secondary-900">{{ t.title }}</span>
          <span class="block font-body text-[0.75rem] text-secondary-500 leading-snug mt-0.5">{{ t.text }}</span>
        </span>
      </label>
    </div>
  </fieldset>
</template>
