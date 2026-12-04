<script setup lang="ts">
import {
  ButtonCore,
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
import { AulaCard } from "../ui";
import { useAulaProfileForm } from "../../composables/useAulaProfileForm";

/** Columna izquierda del perfil: lo que el usuario sí puede cambiar. */
const props = defineProps<{ profile: Profile | null }>();
const emit = defineEmits<{ updated: [Profile] }>();

const { editing, saving, isTeacher, form, rows, save, cancel } =
  useAulaProfileForm(
    () => props.profile,
    (profile) => emit("updated", profile),
  );
</script>

<template>
  <!-- Columna izquierda: lo que el usuario sí puede cambiar -->
  <AulaCard pad="lg">
    <div class="mb-4.5 flex items-center justify-between gap-3">
      <span
        class="font-mono text-adm-xs uppercase tracking-[0.06em] text-secondary-400"
      >
        Datos que puedes editar
      </span>

      <div v-if="editing" class="flex gap-2">
        <ButtonCore
          label="Guardar"
          size="small"
          class="!w-auto"
          :loading="saving"
          @click="save"
        />
        <ButtonCore
          label="Cancelar"
          size="small"
          text
          class="!w-auto"
          @click="cancel"
        />
      </div>
      <ButtonCore
        v-else
        label="Editar"
        size="small"
        class="!w-auto v3-btn-soft"
        @click="editing = true"
      />
    </div>

    <!-- Modo edición -->
    <div v-if="editing" class="flex flex-col gap-3.5">
      <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <InputTextCore v-model="form.first_name" label="Nombres" />
        <InputTextCore v-model="form.last_name" label="Apellidos" />
      </div>

      <!--
        El diseño empareja los campos cortos de dos en dos: el alumno lleva
        `Fecha de nacimiento + Teléfono` y luego `Género` (student2.jsx:341),
        y el docente `Género + Teléfono` (teacher.jsx:898). Un campo corto
        suelto a ancho completo desalinea la columna entera.
      -->
      <div v-if="isTeacher" class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <SelectCore
          v-model="form.gender"
          label="Género"
          :options="GENDER_OPTIONS"
          option-label="label"
          option-value="value"
        />
        <InputPhoneCore v-model="form.phone" name="phone" label="Teléfono" />
      </div>

      <template v-else>
        <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <DatePicketCore
            v-model="form.birth_date"
            label="Fecha de nacimiento"
            dayjs-format-value="YYYY-MM-DD"
          />
          <InputPhoneCore v-model="form.phone" name="phone" label="Teléfono" />
        </div>

        <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <SelectCore
            v-model="form.gender"
            label="Género"
            :options="GENDER_OPTIONS"
            option-label="label"
            option-value="value"
          />
        </div>
      </template>

      <template v-if="isTeacher">
        <SelectCore
          v-model="form.academic_degree"
          label="Grado académico"
          :options="ACADEMIC_DEGREE_OPTIONS"
          option-label="label"
          option-value="value"
        />
        <!-- "Otro" abre el campo libre: es lo que guarda la columna aparte. -->
        <InputTextCore
          v-if="form.academic_degree === 'other'"
          v-model="form.other_academic_degree"
          label="¿Cuál?"
        />
        <InputTextCore
          v-model="form.specialty"
          label="Especialidad"
        />
        <InputNumberCore
          v-model="form.experience_years"
          label="Años de experiencia"
          :min="0"
          :max="70"
        />
        <TextAreaCore
          v-model="form.description"
          label="Biografía"
          :rows="4"
        />
      </template>

      <template v-else>
        <InputTextCore v-model="form.address" label="Dirección" />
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
        </div>
        <InputTextCore
          v-if="form.career === 'other'"
          v-model="form.other_career"
          label="¿Cuál?"
        />
      </template>
    </div>

    <!-- Modo lectura -->
    <div
      v-for="[label, value] in rows"
      v-else
      :key="label"
      class="flex justify-between gap-3.5 border-b border-line-soft py-[0.8125rem] last:border-0"
    >
      <span class="shrink-0 text-adm-base text-secondary-500">
        {{ label }}
      </span>
      <span
        class="max-w-[65%] text-right text-adm-md font-semibold text-secondary-900"
      >
        {{ value }}
      </span>
    </div>
  </AulaCard>
</template>
