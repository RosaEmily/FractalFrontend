<script setup lang="ts">
import ToggleCheck from "@/modules/admin/components/ui/toggle-check.vue";
import AvatarCell from "@/modules/admin/components/ui/avatar-cell.vue";
import type { RosterDTO } from "../../dto/teacher.dto";
import {
  AulaCard,
  AulaEmpty,
  AulaLoadError,
  AulaPill,
  AulaSkeleton,
} from "../ui";
import { CAREER_LABEL } from "../../constants/labels";
import { ATTENDANCE_OPTIONS, OPTION_CLASS, entryTime } from "./attendance";

defineProps<{
  roster: RosterDTO | null;
  loadingRoster: boolean;
  rosterFailed?: boolean;
  editable: boolean;
  allSelected: boolean;
  selected: number[];
  marks: Record<number, number>;
  saving: boolean;
}>();

defineEmits<{
  retry: [];
  toggleAll: [];
  toggleOne: [id: number];
  mark: [id: number, value: number];
}>();
</script>

<template>
  <!--
    `pad="none"` para que la cabecera crema llegue hasta el borde y se
    recorte con el radio de la tarjeta. El esqueleto y el vacío llevan
    su propio padding, porque no son tabla.
  -->
  <AulaCard pad="none">
    <div v-if="loadingRoster" class="p-4">
      <AulaSkeleton kind="table" :rows="5" />
    </div>

    <AulaLoadError
      v-else-if="rosterFailed"
      title="No pudimos cargar la lista de alumnos"
      @retry="$emit('retry')"
    />

    <AulaEmpty
      v-else-if="!roster?.students.length"
      title="Sin alumnos matriculados"
      sub="Este curso todavía no tiene alumnos en su grupo."
    />

    <template v-else>
      <div class="min-w-0 overflow-x-auto">
        <table class="w-full min-w-185 text-adm-base">
          <thead>
            <!-- Cabecera con fondo crema, como el resto de tablas. -->
            <tr
              class="font-mono text-[0.656rem] font-semibold text-secondary-400 uppercase tracking-[0.05em] bg-surface-page"
            >
              <!--
                ⚠️ La columna se mantiene SIEMPRE, solo se vacía cuando
                la clase está cerrada: con `v-if` desaparecía y las 5
                columnas se redistribuían, así que la tabla cambiaba de
                forma según el estado de la sesión.
              -->
              <th class="px-4.5 py-3.25 w-9">
                <ToggleCheck
                  v-if="editable"
                  label=""
                  :on="allSelected"
                  @toggle="$emit('toggleAll')"
                />
              </th>
              <th class="text-left px-4.5 py-3.25 font-semibold">
                Alumno
              </th>
              <th
                class="text-left px-4.5 py-3.25 font-semibold w-32"
              >
                Carrera
              </th>
              <th
                class="text-left px-4.5 py-3.25 font-semibold w-26"
              >
                Entrada
              </th>
              <!-- 250px reservados: 3 botones píldora no deben apretarse. -->
              <th
                class="text-left px-4.5 py-3.25 font-semibold w-62"
              >
                {{ editable ? "Marcar asistencia" : "Asistencia" }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="student in roster.students"
              :key="student.enrollment_course_id"
              class="border-t border-line-soft"
            >
              <td class="px-4.5 py-3.25">
                <ToggleCheck
                  v-if="editable"
                  label=""
                  :on="selected.includes(student.enrollment_course_id)"
                  @toggle="$emit('toggleOne', student.enrollment_course_id)"
                />
              </td>
              <!--
                ⚠️ `AvatarCell` ya pinta nombre y línea secundaria:
                envolverlo repetía el nombre. Y el prop de la foto es
                `photo`, no `src` — con `src` nunca se mostraba.
              -->
              <td class="px-4.5 py-3.25">
                <AvatarCell
                  :name="student.full_name"
                  :photo="student.photo_url"
                  :secondary="`DNI ${student.document_number}`"
                />
              </td>
              <td
                class="px-4.5 py-3.25 text-adm-sm text-secondary-500"
              >
                {{
                  student.career
                    ? (CAREER_LABEL[student.career] ?? student.career)
                    : "—"
                }}
              </td>
              <!--
                Hora real de ingreso (`attendances.join_time`). En ámbar
                cuando llegó tarde: es el dato que justifica la marca.
              -->
              <td
                class="px-4.5 py-3.25 font-mono text-adm-sm"
                :class="
                  student.attended === 2
                    ? 'text-amber-DEFAULT'
                    : 'text-secondary-400'
                "
              >
                {{ entryTime(student) }}
              </td>
              <td class="px-4.5 py-3.25">
                <div v-if="editable" class="flex gap-1">
                  <button
                    v-for="option in ATTENDANCE_OPTIONS"
                    :key="option.value"
                    type="button"
                    class="inline-flex items-center px-3 py-1.5 rounded-pill border-[1.5px] text-adm-sm font-semibold cursor-pointer transition-colors"
                    :class="
                      marks[student.enrollment_course_id] === option.value
                        ? OPTION_CLASS[option.tone]
                        : 'border-line text-secondary-500'
                    "
                    :disabled="saving"
                    @click="
                      $emit('mark', student.enrollment_course_id, option.value)
                    "
                  >
                    {{ option.label }}
                  </button>
                </div>
                <AulaPill
                  v-else-if="student.attended !== null"
                  :tone="
                    (student.attended === 1
                      ? 'success'
                      : student.attended === 2
                        ? 'warning'
                        : 'danger') as never
                  "
                  size="sm"
                >
                  {{ student.attended_name }}
                </AulaPill>
                <!--
                  También como pill: en el diseño la columna Asistencia
                  es siempre una etiqueta, así se lee en bloque.
                -->
                <AulaPill v-else tone="neutral" size="sm">
                  Sin registro
                </AulaPill>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </AulaCard>
</template>
