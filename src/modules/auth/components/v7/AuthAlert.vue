<script setup lang="ts">
/** Aviso del formulario. Sin traducción conocida se muestra el mensaje tal cual. */
import AuthIcon from "./AuthIcon.vue";
import type { AuthAlert } from "../../utils/auth-alert";

defineProps<{ alert: AuthAlert | null; message?: string | null }>();
</script>

<template>
  <div id="top" v-if="alert || message">
    <div v-if="alert" :key="alert.title" class="acc-alert" :class="alert.tone" role="alert">
      <span class="acc-alert-ico"><AuthIcon :name="alert.icon" /></span>
      <div>
        <b>{{ alert.title }}</b>
        <p>{{ alert.text }}</p>
        <button v-if="alert.retry" type="submit"><AuthIcon name="refresh" />{{ alert.retry }}</button>
      </div>
    </div>
    <div v-else class="p-message p-component p-message-error p-message-sm w-full" role="alert">
      <div class="p-message-content-wrapper">
        <div class="p-message-content"><div class="p-message-text">{{ message }}</div></div>
      </div>
    </div>
  </div>
</template>
