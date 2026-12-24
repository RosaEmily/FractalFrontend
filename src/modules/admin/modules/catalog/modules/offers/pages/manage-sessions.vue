<script setup lang="ts">
import { useRouter } from "vue-router";
import { mdiArrowLeft, mdiAutoFix } from "@mdi/js";

import { HeroCore, ButtonCore } from "@/shared/components";
import BulkLoadError from "@/modules/admin/components/ui/bulk-load-error.vue";
import FormSkeleton from "@/modules/admin/components/ui/form-skeleton.vue";
import BulkFormShell from "@/modules/admin/components/ui/bulk-form-shell.vue";
import BulkCourseCard from "@/modules/admin/components/ui/bulk-course-card.vue";
import SessionsScheduleBlock from "../components/SessionsScheduleBlock.vue";
import { useManageSessions } from "../composables/useManageSessions";
import { useUnsavedGuard } from "@/shared/composables/useUnsavedGuard";

/**
 * Gestión de las sesiones de UN programa: crea las que faltan y actualiza las
 * que ya existen, todo en el mismo envío.
 *
 * Es la contraparte editable de `sessions.vue` (el calendario, solo lectura).
 * A diferencia del masivo general (`class-sessions/pages/create-bulk.vue`), acá
 * el programa viene fijado por la ruta y las clases YA CREADAS se cargan como
 * filas editables: la pregunta que responde la pantalla es "¿qué le falta y qué
 * hay que corregir a este programa?", y para eso hay que ver lo que ya existe.
 *
 * ⚠️ La jerarquía es CURSO → HORARIO → sesiones, no una tarjeta por horario.
 * Un curso con lunes y martes salía como dos tarjetas con el mismo título, y
 * con 2 cursos × 2 horarios la pantalla eran 4 bloques repetidos donde no se
 * veía a qué curso pertenecía cada uno.
 *
 * ⚠️ Va contra `actions/bulk-store`, que hace UPSERT sobre
 * `schedule_id` + `session_date` y NUNCA borra. El endpoint parecido
 * `offers/actions/sessions/{offer}` sincroniza: purga las clases del horario
 * ausentes del payload, con su asistencia ya tomada.
 */
const router = useRouter();

const {
  offer,
  rows,
  schedules,
  loading,
  loadFailed,
  reload,
  saving,
  incomplete,
  dirty,
  groups,
  missingTotal,
  submitLabel,
  fillSchedule,
  fillAll,
  onFillCourse,
  addRow,
  removeRow,
  takenDatesFor,
  onSubmit,
} = useManageSessions();

useUnsavedGuard(() => dirty.value);
</script>

<template>
  <div>
    <!--
      Enlace, no `ButtonCore`: con el texto en el slot por defecto PrimeVue no
      reserva ancho (lo calcula del `label`) y la etiqueta sale CORTADA. Y una
      vuelta atrás es navegación, no una acción.
    -->
    <button
      type="button"
      class="inline-flex items-center gap-2 mb-4 cursor-pointer text-adm-base font-semibold text-primary-600 hover:text-primary-500"
      @click="router.push({ name: 'offers.list' })"
    >
      <HeroCore :path="mdiArrowLeft" class="size-4 shrink-0" />
      Volver a programas
    </button>

    <BulkFormShell
      :title="`Sesiones de ${offer?.name ?? '—'}`"
      :submit-label="submitLabel"
      redirect="offers.list"
      :loading="saving"
      :disabled="loading || loadFailed || !rows.length || incomplete"
      @submit="onSubmit"
    >
      <!--
        Orden del diseño: carga → vacío → datos. Nunca se afirma que no hay
        nada mientras todavía está cargando.
      -->
      <FormSkeleton v-if="loading" :fields="4" />

      <BulkLoadError
        v-else-if="loadFailed"
        message="No pudimos cargar el programa ni sus sesiones."
        @retry="reload"
      />

      <div
        v-else-if="!schedules.length"
        class="rounded-adm-sm border-[1.5px] border-dashed border-control-border px-3.5 py-5 text-center text-sm text-secondary-400"
      >
        Este programa no tiene horarios cargados. Agrégalos en el programa antes
        de generar sus sesiones.
      </div>

      <template v-else>
        <!-- Generar en bloque: el cronograma del ciclo entero de una vez. -->
        <div class="flex items-center justify-between gap-3 flex-wrap">
          <p class="text-adm-sm text-secondary-500">
            Las fechas salen del horario de cada curso. Completa el tema y el
            enlace de las que falten.
          </p>
          <ButtonCore
            class="!w-auto"
            severity="secondary"
            outlined
            size="small"
            :label="
              missingTotal
                ? `Generar ${missingTotal} faltante(s)`
                : 'Cronograma completo'
            "
            :disabled="!missingTotal"
            @click="fillAll"
          >
            <template #icon>
              <HeroCore :path="mdiAutoFix" size="14" />
            </template>
          </ButtonCore>
        </div>

        <div class="flex flex-col gap-2.5">
          <!-- Una tarjeta por CURSO; sus horarios van dentro. -->
          <BulkCourseCard
            v-for="group in groups"
            :key="group.key"
            :title="group.name"
            :meta="`${group.range} · ${group.total} sesión(es)`"
          >
            <template #action>
              <ButtonCore
                class="!w-auto"
                severity="secondary"
                outlined
                size="small"
                :label="group.missing ? `Generar ${group.missing}` : 'Completo'"
                :disabled="!group.missing"
                :title="
                  group.missing
                    ? 'Agregar las sesiones que faltan en todos los horarios de este curso.'
                    : 'Este curso ya tiene todas sus sesiones.'
                "
                @click="onFillCourse(group.name, group.schedules)"
              >
                <template #icon>
                  <HeroCore :path="mdiAutoFix" size="14" />
                </template>
              </ButtonCore>
            </template>

            <div class="flex flex-col gap-3">
              <SessionsScheduleBlock
                v-for="block in group.blocks"
                :key="block.schedule.scheduleId"
                :block="block"
                :range="group.range"
                :taken-dates-for="takenDatesFor"
                @fill="fillSchedule(block.schedule)"
                @add="addRow(block.schedule)"
                @remove="removeRow"
              />
            </div>
          </BulkCourseCard>
        </div>
      </template>
    </BulkFormShell>
  </div>
</template>
