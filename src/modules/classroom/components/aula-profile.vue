<script setup lang="ts">
import type { Profile } from "@/modules/admin/modules/profile/models/profile.model";
import AulaProfileDataCard from "./profile/aula-profile-data-card.vue";
import AulaProfilePhotoCard from "./profile/aula-profile-photo-card.vue";
import AulaProfileLockedCard from "./profile/aula-profile-locked-card.vue";
import AulaProfilePasswordCard from "./profile/aula-profile-password-card.vue";

/**
 * Perfil del aula (`StuProfile` / `StaffProfile` del diseño).
 *
 * ⚠️ NO es el `PersonalInfo` del admin, que solo edita nombre, género y
 * `max_sessions`. El diseño del aula pide la ficha académica completa —
 * teléfono, dirección, formación— y la reparte en DOS columnas: lo editable a
 * la izquierda, y a la derecha la foto, lo que corrige administración y la
 * contraseña.
 */
defineProps<{ profile: Profile | null }>();
const emit = defineEmits<{
  updated: [Profile];
  "change-password": [];
}>();
</script>

<template>
  <div class="grid grid-cols-1 gap-5 lg:grid-cols-[1.25fr_1fr]">
    <!-- Columna izquierda: lo que el usuario sí puede cambiar -->
    <AulaProfileDataCard :profile="profile" @updated="emit('updated', $event)" />

    <!-- Columna derecha: foto, datos bloqueados y contraseña -->
    <div class="order-first flex flex-col gap-5 lg:order-none">
      <AulaProfilePhotoCard
        :profile="profile"
        @updated="emit('updated', $event)"
      />

      <AulaProfileLockedCard
        v-if="profile?.document_number || profile?.email"
        :profile="profile"
      />

      <AulaProfilePasswordCard
        :profile="profile"
        @change-password="emit('change-password')"
      />
    </div>
  </div>
</template>
