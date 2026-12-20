<script setup lang="ts">
import { z } from "zod";
import { computed, ref, watchEffect } from "vue";

import { useFormFields } from "@/shared/composables/useFormFields";
import { withRefinements } from "@/shared/utils/zod/withRefinements";
import { lettersSpaces } from "@/shared/utils/zod/shortcuts";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import { useUserStore } from "@/modules/admin/stores/useUserStore";
import { ButtonCore, InputTextCore, SelectCore } from "@/shared/components";
import { AulaCard } from "@/modules/classroom/components/ui";
import AulaProfilePhotoCard from "@/modules/classroom/components/profile/aula-profile-photo-card.vue";
import AulaProfileLockedCard from "@/modules/classroom/components/profile/aula-profile-locked-card.vue";
import {
  GENDER_OPTIONS,
  MAX_SESSIONS_OPTIONS,
} from "@/modules/admin/constants/options";
import { MAX_SESSIONS_LIMIT } from "@/modules/admin/constants/numeric-limits";

import FormSkeleton from "@/modules/admin/components/ui/form-skeleton.vue";
import AccountCard from "./personal-info/account-card.vue";
import profileService from "../services/profile.service";
import type { ProfileUpdateBodyDTO } from "../dto/profile.dto";
import type { Profile } from "../models/profile.model";

interface Props {
  profile: Profile | null;
}
const props = defineProps<Props>();
const emit = defineEmits<{ (e: "updated", profile: Profile): void }>();

const loading = ref<boolean>(false);

const formSchema = z.object({
  first_name: withRefinements(
    z
      .string({ message: "El campo nombre es obligatorio" })
      .min(2, { message: "Debe tener al menos 2 caracteres" })
      .max(100, { message: "No puede tener más de 100 caracteres" }),
    lettersSpaces,
  ),
  last_name: withRefinements(
    z
      .string({ message: "El campo apellido es obligatorio" })
      .min(2, { message: "Debe tener al menos 2 caracteres" })
      .max(100, { message: "No puede tener más de 100 caracteres" }),
    lettersSpaces,
  ),
  gender: z.enum(["m", "f", "o"], { message: "Debes seleccionar un género" }),
  max_sessions: z
    .number({ message: "Indica cuántas sesiones permites" })
    .int()
    .min(MAX_SESSIONS_LIMIT.min, {
      message: `Debes permitir al menos ${MAX_SESSIONS_LIMIT.min} sesión`,
    })
    .max(MAX_SESSIONS_LIMIT.max, {
      message: `No puedes permitir más de ${MAX_SESSIONS_LIMIT.max} sesiones`,
    }),
});

const { fields, errors, handleSubmit, setValues, setFieldError } =
  useFormFields<ProfileUpdateBodyDTO>({
    initialValues: {
      first_name: props.profile?.first_name ?? null,
      last_name: props.profile?.last_name ?? null,
      gender: props.profile?.gender ?? null,
      max_sessions: props.profile?.max_sessions ?? null,
    },
    schema: formSchema,
  });

// El padre carga el perfil; al llegar (o cambiar) se refleja en el form.
watchEffect(() => {
  if (!props.profile) return;
  setValues({
    first_name: props.profile.first_name,
    last_name: props.profile.last_name,
    gender: props.profile.gender,
    max_sessions: props.profile.max_sessions,
  });
});

/** Guardar solo se activa si algo cambió respecto al perfil cargado. */
const dirty = computed(
  () =>
    !!props.profile &&
    (fields.first_name.value !== props.profile.first_name ||
      fields.last_name.value !== props.profile.last_name ||
      fields.gender.value !== props.profile.gender ||
      fields.max_sessions.value !== props.profile.max_sessions),
);

/** La tarjeta de foto guarda sola; el header debe mostrar la nueva imagen. */
const onPhotoUpdated = (data: Profile) => {
  useUserStore().setUserData({
    firstName: data.first_name,
    lastName: data.last_name,
    photo: data.photo_url,
  });
  emit("updated", data);
};

/** Descarta los cambios y restaura los valores que vinieron de la API. */
const onCancel = () => {
  if (!props.profile) return;
  setValues({
    first_name: props.profile.first_name,
    last_name: props.profile.last_name,
    gender: props.profile.gender,
    max_sessions: props.profile.max_sessions,
  });
};

const onSubmit = handleSubmit(async (values: ProfileUpdateBodyDTO) => {
  loading.value = true;
  const toastStore = useToastStore();

  const { status, data, error } = await safeRequest(
    () => profileService.update(values, null),
    { showAlert: false },
  );
  loading.value = false;

  if (status && !error) {
    toastStore.showToastSuccess({
      detail: "Cambios guardados correctamente",
    });

    if (data) {
      const userStore = useUserStore();
      userStore.setUserData({
        firstName: data.first_name,
        lastName: data.last_name,
        photo: data.photo_url,
      });
      emit("updated", data);
    }
    return;
  }

  if (error?.details && !Array.isArray(error.details)) {
    const details = error.details as Record<string, string[]>;
    (Object.keys(details) as (keyof ProfileUpdateBodyDTO)[]).forEach((key) => {
      setFieldError(key, details[key as string]?.[0]);
    });
  }
  toastStore.showToastError({ detail: error?.message });
});
</script>

<template>
  <div class="grid grid-cols-1 gap-5 lg:grid-cols-[1.25fr_1fr]">
    <AulaCard pad="lg">
      <div class="mb-5">
        <h2 class="font-display text-adm-lg font-bold text-secondary-900">
          Mis datos
        </h2>
        <p class="mt-0.5 text-adm-sm text-secondary-500">
          Edita lo que necesites y guarda al final.
        </p>
      </div>

      <form @submit.prevent="onSubmit">
        <!-- Sin perfil todavía: nunca un formulario vacío y editable. -->
        <FormSkeleton v-if="!profile" :fields="4" />
        <div v-else class="flex flex-col gap-4">
          <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <InputTextCore
              v-model="fields.first_name.value"
              label="Nombres"
              :invalid="!!errors.first_name"
              :message-error="errors.first_name"
              v-keyfilter.lettersSpaces
            />
            <InputTextCore
              v-model="fields.last_name.value"
              label="Apellidos"
              :invalid="!!errors.last_name"
              :message-error="errors.last_name"
              v-keyfilter.lettersSpaces
            />
          </div>

          <SelectCore
            v-model="fields.gender.value"
            label="Género"
            :options="GENDER_OPTIONS"
            option-label="label"
            option-value="value"
            placeholder="Selecciona un género"
            :invalid="!!errors.gender"
            :message-error="errors.gender"
          />

          <!-- SelectCore no expone messagesInfo: el aviso va aparte. -->
          <div>
            <SelectCore
              v-model="fields.max_sessions.value"
              label="Sesiones simultáneas permitidas"
              :options="MAX_SESSIONS_OPTIONS"
              option-label="label"
              option-value="value"
              placeholder="Selecciona un máximo"
              :invalid="!!errors.max_sessions"
              :message-error="errors.max_sessions"
            />
            <span class="text-adm-sm text-secondary-400">
              Si lo reduces se cerrarán tus sesiones más antiguas.
            </span>
          </div>
        </div>

        <!-- Barra fija abajo: Guardar siempre a la vista y solo con cambios. -->
        <div
          class="sticky bottom-0 z-10 -mx-7 -mb-7 mt-7 flex items-center justify-between gap-3 rounded-b-adm-lg border-t border-line bg-surface-paper/95 px-7 py-4 backdrop-blur"
        >
          <span
            class="flex items-center gap-2 whitespace-nowrap text-adm-sm"
            :class="dirty ? 'text-primary-600' : 'text-secondary-400'"
          >
            <span class="size-2 rounded-full" :class="dirty ? 'bg-primary-500' : 'bg-line'" />
            <span class="hidden sm:inline">{{ dirty ? "Cambios sin guardar" : "Sin cambios" }}</span>
          </span>
          <div class="flex gap-2">
            <ButtonCore label="Cancelar" size="small" text class="!w-auto" :disabled="!dirty" @click="onCancel" />
            <ButtonCore
              label="Guardar"
              size="small"
              type="submit"
              class="!w-auto whitespace-nowrap"
              :loading="loading"
              :disabled="!profile || !dirty"
            />
          </div>
        </div>
      </form>
    </AulaCard>

    <!-- Columna derecha: foto (con recorte), datos que solo cambia TI y cuenta. -->
    <div class="order-first flex flex-col gap-5 lg:order-none">
      <AulaProfilePhotoCard v-if="profile" :profile="profile" @updated="onPhotoUpdated" />
      <AulaProfileLockedCard v-if="profile" :profile="profile" />
      <AccountCard :profile="profile" />
    </div>
  </div>
</template>
