<script setup lang="ts">
import type { Profile } from "@/modules/admin/modules/profile/models/profile.model";
import { ButtonCore } from "@/shared/components";
import { AulaEmpty, AulaSkeleton } from "./ui";
import AulaProfileDataCard from "./profile/aula-profile-data-card.vue";
import AulaProfilePhotoCard from "./profile/aula-profile-photo-card.vue";
import AulaProfileLockedCard from "./profile/aula-profile-locked-card.vue";

/**
 * Perfil del aula (`StuProfile` / `StaffProfile` del diseño).
 *
 * ⚠️ NO es el `PersonalInfo` del admin, que solo edita nombre, género y
 * `max_sessions`. El diseño del aula pide la ficha académica completa —
 * teléfono, dirección, formación— y la reparte en DOS columnas: lo editable a
 * la izquierda, y a la derecha la foto y lo que corrige administración. La
 * contraseña y los dos pasos están en el tab Seguridad.
 */
defineProps<{ profile: Profile | null; loading?: boolean }>();
const emit = defineEmits<{
  retry: [];
  updated: [Profile];
}>();
</script>

<template>
  <!-- Mientras llega el perfil: la forma de las dos columnas, no tarjetas vacías -->
  <div v-if="loading" class="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
    <AulaSkeleton kind="panel" />
    <div class="flex flex-col gap-5">
      <AulaSkeleton kind="panel" />
      <AulaSkeleton kind="panel" />
    </div>
  </div>

  <AulaEmpty
    v-else-if="!profile"
    title="No pudimos cargar tu perfil"
    sub="Revisa tu conexión e inténtalo de nuevo."
  >
    <ButtonCore
      label="Reintentar"
      size="small"
      class="!w-auto"
      @click="emit('retry')"
    />
  </AulaEmpty>

  <div v-else class="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
    <!-- Columna izquierda: lo que el usuario sí puede cambiar -->
    <AulaProfileDataCard
      :profile="profile"
      @updated="emit('updated', $event)"
    />

    <!-- Columna derecha: foto y datos bloqueados -->
    <div class="order-first flex flex-col gap-5 lg:order-none">
      <AulaProfilePhotoCard
        :profile="profile"
        @updated="emit('updated', $event)"
      />

      <AulaProfileLockedCard
        v-if="profile?.document_number || profile?.email"
        :profile="profile"
      />
    </div>
  </div>
</template>
