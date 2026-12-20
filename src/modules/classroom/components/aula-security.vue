<script setup lang="ts">
import type { Profile } from "@/modules/admin/modules/profile/models/profile.model";
import { useSecurityConfigStore } from "@/shared/stores/useSecurityConfigStore";
import AulaProfilePasswordCard from "./profile/aula-profile-password-card.vue";
import AulaProfileTwoFactorCard from "./profile/aula-profile-two-factor-card.vue";

/**
 * Seguridad de la cuenta: contraseña y verificación en dos pasos.
 *
 * Vive en su propio tab para que Perfil quede solo con la ficha del usuario.
 * La verificación en dos pasos se oculta si el servidor la tiene apagada.
 */
const security = useSecurityConfigStore();
void security.ensureLoaded();

defineProps<{ profile: Profile | null }>();
const emit = defineEmits<{ "change-password": [] }>();
</script>

<template>
  <div
    class="grid min-w-0 grid-cols-1 items-start gap-5"
    :class="{ 'lg:grid-cols-2': security.showMfa }"
  >
    <AulaProfilePasswordCard
      :profile="profile"
      @change-password="emit('change-password')"
    />
    <AulaProfileTwoFactorCard v-if="security.showMfa" />
  </div>
</template>
