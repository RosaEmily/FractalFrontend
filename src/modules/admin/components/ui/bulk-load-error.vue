<script setup lang="ts">
import { Message } from "primevue";
import { ButtonCore } from "@/shared/components";

/**
 * Aviso de que la carga del programa/matrícula FALLÓ en un alta masiva.
 *
 * Sin él, una caída de red se veía igual que "no tiene cursos": el usuario
 * concluía que el dato no existía en vez de reintentar.
 */
defineProps<{ message?: string }>();
const emit = defineEmits<{ (e: "retry"): void }>();
</script>

<template>
  <Message severity="error" role="alert" class="w-full">
    <div class="flex flex-wrap items-center gap-3">
      <span>{{ message ?? "No se pudieron cargar los datos." }}</span>
      <ButtonCore
        class="!w-auto"
        type="button"
        severity="secondary"
        outlined
        label="Reintentar"
        @click="emit('retry')"
      />
    </div>
  </Message>
</template>
