<script setup lang="ts">
import {
  ButtonCore,
  HeroCore,
  InputNumberCore,
  InputTextCore,
  SelectCore,
} from "@/shared/components";
import {
  mdiChartBoxOutline,
  mdiClose,
  mdiContentSaveOutline,
  mdiLockOutline,
  mdiPencilOutline,
  mdiPlus,
} from "@mdi/js";
import { AulaCard, AulaEmpty, AulaPill, AulaSpinner } from "../ui";
import { formatScore } from "../../utils/format";
import { useInjectedEvaluationsBoard } from "../../composables/useEvaluationsBoard";

const {
  rows,
  types,
  editing,
  savingRows,
  savingScore,
  rowsError,
  maxScore,
  draftWeight,
  draftOk,
  typeName,
  addRow,
  removeRow,
  saveRows,
} = useInjectedEvaluationsBoard();
</script>

<template>
    <AulaCard pad="none">
      <div class="overflow-x-auto">
        <table class="w-full min-w-195 text-adm-base">
          <thead>
            <!-- La cabecera lleva fondo crema: separa la tabla del resto. -->
            <tr
              class="font-mono text-[0.656rem] font-semibold text-secondary-400 uppercase tracking-[0.05em] bg-surface-page"
            >
              <th class="text-left font-semibold px-[1.125rem] py-[0.813rem] w-11">#</th>
              <th class="text-left font-semibold px-[1.125rem] py-[0.813rem]">Evaluación</th>
              <th class="text-left font-semibold px-[1.125rem] py-[0.813rem] w-38">Tipo</th>
              <th class="text-left font-semibold px-[1.125rem] py-[0.813rem] w-25">Peso</th>
              <th class="text-left font-semibold px-[1.125rem] py-[0.813rem] w-25">Nota máx.</th>
              <th class="text-left font-semibold px-[1.125rem] py-[0.813rem] w-28">Estado</th>
              <!--
                Acciones del cuadro: en lectura un lápiz; en edición, ✚ para
                agregar y 💾 para guardar (así lo dibuja el diseño).
              -->
              <th class="px-[1.125rem] py-[0.813rem] w-18">
                <div v-if="editing" class="flex gap-2.5 justify-end">
                  <button
                    type="button"
                    class="cursor-pointer text-secondary-400 hover:text-secondary-900"
                    title="Agregar evaluación"
                    @click="addRow"
                  >
                    <HeroCore :path="mdiPlus" class="size-4" />
                  </button>
                  <button
                    type="button"
                    class="text-primary-500 disabled:opacity-60"
                    :class="savingRows ? 'cursor-default' : 'cursor-pointer'"
                    title="Guardar cuadro"
                    :disabled="Boolean(rowsError) || savingRows || savingScore"
                    @click="saveRows()"
                  >
                    <AulaSpinner v-if="savingRows" :size="15" />
                    <HeroCore
                      v-else
                      :path="mdiContentSaveOutline"
                      class="size-4"
                    />
                  </button>
                </div>
                <button
                  v-else
                  type="button"
                  class="cursor-pointer text-secondary-400 hover:text-secondary-900 flex ml-auto"
                  title="Editar cuadro"
                  @click="editing = true"
                >
                  <HeroCore :path="mdiPencilOutline" class="size-3.5" />
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(row, index) in rows"
              :key="index"
              class="border-t border-line-soft"
            >
              <td class="px-[1.125rem] py-[0.813rem] font-mono text-adm-sm text-secondary-400">
                {{ index + 1 }}
              </td>
              <td class="px-[1.125rem] py-[0.813rem]">
                <InputTextCore
                  v-if="editing"
                  v-model="row.name"
                  class="aula-field"
                  placeholder="Nombre de la evaluación"
                  :maxlength="100"
                />
                <span v-else class="font-semibold text-secondary-900">
                  {{ row.name || "—" }}
                </span>
              </td>
              <td class="px-[1.125rem] py-[0.813rem]">
                <SelectCore
                  v-if="editing"
                  v-model="row.evaluation_type_id"
                  class="aula-field"
                  :options="types"
                  option-label="name"
                  option-value="id"
                  placeholder="Tipo"
                />
                <span v-else class="text-secondary-500">
                  {{ typeName(row.evaluation_type_id) }}
                </span>
              </td>
              <td class="px-[1.125rem] py-[0.813rem]">
                <span
                  v-if="!editing"
                  class="font-mono font-semibold text-secondary-900"
                >
                  {{ row.weight ?? 0 }}%
                </span>
                <div v-else class="flex items-center gap-1.5">
                  <!--
                    Una evaluación ya calificada no cambia de peso: alteraría
                    las notas emitidas (regla del cuadro en el diseño).
                  -->
                  <InputNumberCore
                    v-model="row.weight"
                    class="aula-score w-16"
                    :min="0"
                    :max="100"
                    :max-fraction-digits="2"
                    :show-buttons="false"
                    :disabled="row.graded_count > 0"
                  />
                  <span class="font-mono text-adm-sm text-secondary-400">%</span>
                </div>
              </td>
              <!-- La escala es del cuadro, no de la fila: solo se muestra. -->
              <td class="px-[1.125rem] py-[0.813rem] font-mono text-adm-sm text-secondary-500">
                {{ formatScore(maxScore) }}
              </td>
              <td class="px-[1.125rem] py-[0.813rem]">
                <AulaPill
                  :tone="row.graded_count ? 'success' : 'neutral'"
                  size="sm"
                >
                  {{ row.graded_count ? "Calificada" : "Sin calificar" }}
                </AulaPill>
              </td>
              <td class="px-[1.125rem] py-[0.813rem] text-right">
                <template v-if="!editing" />
                <HeroCore
                  v-else-if="row.graded_count"
                  :path="mdiLockOutline"
                  class="size-4 text-secondary-400 inline-block"
                />
                <button
                  v-else
                  type="button"
                  class="cursor-pointer text-secondary-400 hover:text-danger-DEFAULT"
                  aria-label="Quitar evaluación"
                  @click="removeRow(index)"
                >
                  <HeroCore :path="mdiClose" class="size-4" />
                </button>
              </td>
            </tr>

            <!-- Suma de pesos: el diseño la pone como última fila. -->
            <tr
              v-if="rows.length"
              class="border-t-[1.5px] border-line bg-surface-page"
            >
              <td class="px-[1.125rem] py-[0.813rem]" />
              <td
                class="px-2 py-2.5 text-adm-base font-bold text-secondary-900"
              >
                Suma de pesos
              </td>
              <td class="px-[1.125rem] py-[0.813rem]" />
              <td
                class="px-2 py-2.5 font-display text-adm-lg font-extrabold"
                :class="draftOk ? 'text-success-DEFAULT' : 'text-danger-DEFAULT'"
              >
                {{ draftWeight }}%
              </td>
              <td class="px-[1.125rem] py-[0.813rem]" />
              <!-- 7 celdas como las filas: la pill cae bajo "Estado". -->
              <td class="px-[1.125rem] py-[0.813rem]">
                <AulaPill :tone="draftOk ? 'success' : 'danger'" size="sm">
                  {{ draftOk ? "Válido" : "Inválido" }}
                </AulaPill>
              </td>
              <td class="px-[1.125rem] py-[0.813rem]" />
            </tr>
          </tbody>
        </table>
      </div>

      <AulaEmpty
        v-if="!rows.length"
        :icon="mdiChartBoxOutline"
        title="Este curso aún no tiene cuadro de evaluación"
        sub="Agrega las evaluaciones con sus pesos antes del inicio: el alumno debe conocerlas antes de rendir."
      >
        <ButtonCore
          label="Agregar la primera"
          class="w-auto"
          size="small"
          @click="addRow"
        />
      </AulaEmpty>
    </AulaCard>
</template>
