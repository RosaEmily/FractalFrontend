<script setup lang="ts">
import { AUTH_ICONS, type AuthIconName } from "../../constants/icons";

defineProps<{ name: AuthIconName }>();
</script>

<template>
  <svg class="acc-ico" viewBox="0 0 24 24" aria-hidden="true">
    <path :d="AUTH_ICONS[name]" />
  </svg>
</template>
