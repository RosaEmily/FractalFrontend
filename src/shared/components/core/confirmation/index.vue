<script setup lang="ts">
import ConfirmDialog from "primevue/confirmdialog";
import ConfirmPanel from "./confirm-panel.vue";

/* Mismo contenido para el grupo por defecto y para "confirmation". */
const DIALOG_CLASS = "w-[27rem] max-w-[calc(100vw-2rem)]";
</script>
<template>
  <ConfirmDialog :class="DIALOG_CLASS">
    <template #container="{ message, acceptCallback, rejectCallback }">
      <ConfirmPanel
        :message="message"
        :accept="acceptCallback"
        :reject="rejectCallback"
      />
    </template>
  </ConfirmDialog>
  <ConfirmDialog group="confirmation" :class="DIALOG_CLASS">
    <template #container="{ message, acceptCallback, rejectCallback }">
      <ConfirmPanel
        :message="message"
        :accept="acceptCallback"
        :reject="rejectCallback"
      />
    </template>
  </ConfirmDialog>
</template>
