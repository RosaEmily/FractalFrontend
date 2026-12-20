<script setup lang="ts">
import TwoFactorPanel from "@/modules/auth/components/two-factor-panel.vue";
import { AulaCard } from "../ui";

/** Verificación en dos pasos del perfil del aula (la lógica vive en el módulo `auth`). */
</script>

<template>
  <AulaCard pad="lg">
    <span
      class="mb-3 block font-mono text-adm-xs uppercase tracking-[0.06em] text-secondary-400"
    >
      Verificación en dos pasos
    </span>
    <TwoFactorPanel />
  </AulaCard>
</template>
