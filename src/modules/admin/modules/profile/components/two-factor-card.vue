<script setup lang="ts">
import { CardCore } from "@/shared/components";
import TwoFactorPanel from "@/modules/auth/components/two-factor-panel.vue";

/** Verificación en dos pasos del perfil del panel (la lógica vive en el módulo `auth`). */
</script>

<template>
  <CardCore class="h-full">
    <template #title>
      <span
        class="font-display text-adm-xl font-bold tracking-tight text-secondary-900"
      >
        Verificación en dos pasos
      </span>
    </template>
    <TwoFactorPanel />
  </CardCore>
</template>
