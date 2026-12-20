<script setup lang="ts">
import {
  mdiAccountOutline,
  mdiBriefcaseOutline,
  mdiPhoneOutline,
  mdiSchoolOutline,
} from "@mdi/js";
import {
  ButtonCore,
  HeroCore,
  InputPhoneCore,
  InputTextCore,
  SelectCore,
  DatePicketCore,
  TextAreaCore,
  InputNumberCore,
} from "@/shared/components";
import type { Profile } from "@/modules/admin/modules/profile/models/profile.model";
import {
  GENDER_OPTIONS,
  CAREER_OPTIONS,
  ACADEMIC_DEGREE_OPTIONS,
  EDUCATION_LEVEL_OPTIONS,
} from "@/modules/admin/constants/options";
import {
  AGE_LIMIT,
  birthDateMax,
  birthDateMin,
} from "@/modules/admin/constants/age-limits";
import { AulaCard } from "../ui";
import { useAulaProfileForm } from "../../composables/useAulaProfileForm";

/** Columna izquierda del perfil: lo que el usuario sí puede cambiar. */
const props = defineProps<{ profile: Profile | null }>();
const emit = defineEmits<{ updated: [Profile] }>();

const {
  editing,
  saving,
  isTeacher,
  isStudent,
  form,
  errors,
  sections,
  completion,
  dirty,
  startEditing,
  save,
  cancel,
} = useAulaProfileForm(
  () => props.profile,
  (profile) => emit("updated", profile),
);

const SECTION_ICON = {
  personal: mdiAccountOutline,
  contact: mdiPhoneOutline,
  studies: mdiSchoolOutline,
  professional: mdiBriefcaseOutline,
} as const;
</script>

<template>
  <AulaCard pad="lg">
    <!-- Encabezado: título claro y, en lectura, cuánto falta para completar la ficha. -->
    <div class="mb-5 flex items-start justify-between gap-3">
      <div class="min-w-0">
        <h2 class="font-display text-adm-lg font-bold text-secondary-900">
          Mis datos
        </h2>
        <p class="mt-0.5 text-adm-sm text-secondary-500">
          {{
            editing
              ? "Edita lo que necesites y guarda al final."
              : "Mantén tu ficha al día: se usa en tus certificados y avisos."
          }}
        </p>
      </div>
      <ButtonCore
        v-if="!editing"
        label="Editar"
        size="small"
        class="!w-auto shrink-0 v3-btn-soft"
        @click="startEditing"
      />
    </div>

    <!-- Avance de la ficha (solo lectura) -->
    <div
      v-if="!editing && profile?.profile"
      class="mb-6 rounded-adm-md border border-line bg-surface-sand px-4 py-3.5"
    >
      <div class="flex items-center justify-between gap-3">
        <span class="text-adm-sm font-semibold text-secondary-900">
          {{
            completion.percent === 100
              ? "Ficha completa"
              : "Ficha al " + completion.percent + "%"
          }}
        </span>
        <span class="font-mono text-adm-xs text-secondary-400"
          >{{ completion.percent }}%</span
        >
      </div>
      <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
        <div
          class="h-full rounded-full bg-primary-500 transition-all duration-300"
          :style="{ width: completion.percent + '%' }"
        />
      </div>
      <p
        v-if="completion.missing.length"
        class="mt-2 text-adm-xs leading-relaxed text-secondary-500"
      >
        Te falta: {{ completion.missing.join(", ").toLowerCase() }}.
      </p>
    </div>

    <!-- Modo edición: secciones con título, no una columna larga de campos -->
    <form v-if="editing" class="flex flex-col gap-7" @submit.prevent="save">
      <section class="flex flex-col gap-3.5">
        <h3
          class="flex items-center gap-2 text-adm-sm font-semibold uppercase tracking-wider text-secondary-400"
        >
          <HeroCore :path="SECTION_ICON.personal" class="size-4" />
          Personal
        </h3>
        <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <InputTextCore
            v-model="form.first_name"
            label="Nombres"
            autocomplete="given-name"
            :invalid="!!errors.first_name"
            :message-error="errors.first_name"
            :maxlength="100"
          />
          <InputTextCore
            v-model="form.last_name"
            label="Apellidos"
            autocomplete="family-name"
            :invalid="!!errors.last_name"
            :message-error="errors.last_name"
            :maxlength="100"
          />
          <DatePicketCore
            v-if="isStudent"
            v-model="form.birth_date"
            label="Fecha de nacimiento"
            dayjs-format-value="YYYY-MM-DD"
            :min-date="birthDateMin()"
            :max-date="birthDateMax()"
            :hint-label="`${AGE_LIMIT.min}–${AGE_LIMIT.max} años`"
            :invalid="!!errors.birth_date"
            :message-error="errors.birth_date"
          />
          <SelectCore
            v-model="form.gender"
            label="Género"
            :options="GENDER_OPTIONS"
            option-label="label"
            option-value="value"
          />
          <!-- El docente no tiene dirección: su teléfono va con sus datos personales, sin una sección de un solo campo. -->
          <InputPhoneCore
            v-if="isTeacher"
            v-model="form.phone"
            name="phone"
            label="Teléfono"
            :invalid="!!errors.phone"
            :message-error="errors.phone"
          />
        </div>
      </section>

      <section v-if="isStudent" class="flex flex-col gap-3.5">
        <h3
          class="flex items-center gap-2 text-adm-sm font-semibold uppercase tracking-wider text-secondary-400"
        >
          <HeroCore :path="SECTION_ICON.contact" class="size-4" />
          Contacto
        </h3>
        <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <InputPhoneCore
            v-model="form.phone"
            name="phone"
            label="Teléfono"
            :invalid="!!errors.phone"
            :message-error="errors.phone"
          />
          <InputTextCore
            v-model="form.address"
            label="Dirección"
            autocomplete="street-address"
            :maxlength="255"
            :invalid="!!errors.address"
            :message-error="errors.address"
          />
        </div>
      </section>

      <section v-if="isStudent" class="flex flex-col gap-3.5">
        <h3
          class="flex items-center gap-2 text-adm-sm font-semibold uppercase tracking-wider text-secondary-400"
        >
          <HeroCore :path="SECTION_ICON.studies" class="size-4" />
          Formación
        </h3>
        <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <SelectCore
            v-model="form.education_level"
            label="Nivel educativo"
            :options="EDUCATION_LEVEL_OPTIONS"
            option-label="label"
            option-value="value"
          />
          <SelectCore
            v-model="form.career"
            label="Carrera"
            :options="CAREER_OPTIONS"
            option-label="label"
            option-value="value"
          />
          <InputTextCore
            v-if="form.career === 'other'"
            v-model="form.other_career"
            label="¿Cuál?"
            class="sm:col-span-2"
            :maxlength="100"
            :invalid="!!errors.other_career"
            :message-error="errors.other_career"
          />
        </div>
      </section>

      <section v-else-if="isTeacher" class="flex flex-col gap-3.5">
        <h3
          class="flex items-center gap-2 text-adm-sm font-semibold uppercase tracking-wider text-secondary-400"
        >
          <HeroCore :path="SECTION_ICON.professional" class="size-4" />
          Perfil profesional
        </h3>
        <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          <SelectCore
            v-model="form.academic_degree"
            label="Grado académico"
            :options="ACADEMIC_DEGREE_OPTIONS"
            option-label="label"
            option-value="value"
          />
          <InputTextCore
            v-model="form.specialty"
            label="Especialidad"
            :maxlength="150"
            :invalid="!!errors.specialty"
            :message-error="errors.specialty"
          />
          <InputNumberCore
            v-model="form.experience_years"
            label="Años de experiencia"
            :min="0"
            :max="80"
            :invalid="!!errors.experience_years"
            :message-error="errors.experience_years"
          />
          <!-- "Otro" abre el campo libre: es lo que guarda la columna aparte. -->
          <InputTextCore
            class="sm:col-span-2 lg:col-span-3"
            v-if="form.academic_degree === 'other'"
            v-model="form.other_academic_degree"
            label="¿Cuál?"
            :maxlength="100"
            :invalid="!!errors.other_academic_degree"
            :message-error="errors.other_academic_degree"
          />
          <TextAreaCore
            v-model="form.description"
            label="Biografía"
            :rows="4"
            :maxlength="1000"
            :messages-info="`${form.description?.length ?? 0}/1000`"
            :invalid="!!errors.description"
            :message-error="errors.description"
            class="sm:col-span-2 lg:col-span-3"
          />
        </div>
      </section>

      <!--
        Barra de acciones fija abajo: con el formulario largo, Guardar siempre
        está a la vista. Guardar se activa solo si hay cambios.
      -->
      <div
        class="sticky bottom-0 z-10 -mx-7 -mb-7 flex items-center justify-between gap-3 rounded-b-adm-lg border-t border-line bg-surface-paper/95 px-7 py-4 backdrop-blur"
      >
        <span
          class="flex items-center gap-2 text-adm-sm whitespace-nowrap"
          :class="dirty ? 'text-primary-600' : 'text-secondary-400'"
        >
          <span
            class="size-2 rounded-full"
            :class="dirty ? 'bg-primary-500' : 'bg-line'"
          />
          <span class="hidden sm:inline">{{
            dirty ? "Cambios sin guardar" : "Sin cambios"
          }}</span>
        </span>
        <div class="flex gap-2">
          <ButtonCore
            label="Cancelar"
            size="small"
            text
            class="!w-auto"
            @click="cancel"
          />
          <ButtonCore
            label="Guardar"
            size="small"
            type="submit"
            class="!w-auto whitespace-nowrap"
            :loading="saving"
            :disabled="!dirty"
          />
        </div>
      </div>
    </form>

    <!-- Modo lectura: mismas secciones -->
    <div v-else class="flex flex-col gap-6">
      <section v-for="section in sections" :key="section.key">
        <h3
          class="mb-1 flex items-center gap-2 text-adm-sm font-semibold uppercase tracking-wider text-secondary-400"
        >
          <HeroCore :path="SECTION_ICON[section.key]" class="size-4" />
          {{ section.title }}
        </h3>
        <div
          v-for="[label, value] in section.rows"
          :key="label"
          class="flex justify-between gap-3.5 border-b border-line-soft py-3 last:border-0"
        >
          <span class="shrink-0 text-adm-base text-secondary-500">{{
            label
          }}</span>
          <span
            class="max-w-[65%] text-right text-adm-md font-semibold"
            :class="value === '—' ? 'text-secondary-300' : 'text-secondary-900'"
          >
            {{ value }}
          </span>
        </div>
      </section>
    </div>
  </AulaCard>
</template>
