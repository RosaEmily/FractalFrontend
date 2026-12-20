<script setup lang="ts">
import ReauthDialog from "@/modules/auth/components/reauth-dialog.vue";
import OfflineBanner from "@/shared/components/ui/offline-banner/index.vue";
</script>

<template>
  <OfflineBanner />
  <router-view />
  <!-- Reconfirmación de identidad para acciones sensibles (se abre sola ante un 428). -->
  <ReauthDialog />
</template>
