<script setup lang="ts">
import { ButtonCore } from "@/shared/components";
import type { Profile } from "@/modules/admin/modules/profile/models/profile.model";
import { AulaCard } from "../ui";
import { formatDate } from "../../utils/format";

/** Tarjeta de contraseña. */
defineProps<{ profile: Profile | null }>();
const emit = defineEmits<{ "change-password": [] }>();
</script>

<template>
    <AulaCard pad="lg">
      <span
        class="mb-3 block font-mono text-adm-xs uppercase tracking-[0.06em] text-secondary-400"
      >
        Contraseña
      </span>
      <p class="text-adm-base leading-relaxed text-secondary-500">
        Al cambiarla se cierran las demás sesiones y solo queda abierta la
        actual.
      </p>
      <p
        v-if="profile?.password_changed_at"
        class="mt-2.5 text-adm-sm text-secondary-400"
      >
        Último cambio: {{ formatDate(profile.password_changed_at, true) }}
      </p>
      <div class="mt-4">
        <!--
          `secondary` del diseño (teacher.jsx:967): borde e ink principal, no
          el gris de `outlined`. Vive en `styles/buttons.css` como `.v3-btn-secondary`.
        -->
        <ButtonCore
          label="Cambiar contraseña"
          size="small"
          class="!w-auto v3-btn-secondary"
          @click="emit('change-password')"
        />
      </div>
    </AulaCard>
</template>
