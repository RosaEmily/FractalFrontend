<script setup lang="ts">
import { ButtonCore } from "@/shared/components";
import { AulaCard } from "../ui";
import { formatScore } from "../../utils/format";

defineProps<{
  courseLabel: string;
  missingFinals: number;
  passingScore: number;
  closing: boolean;
}>();

defineEmits<{
  confirm: [];
  cancel: [];
}>();
</script>

<template>
  <!-- Confirmación: el cierre no se puede deshacer -->
  <AulaCard class="border-primary-500 border-2">
    <span
      class="mb-3 block font-mono text-adm-xs uppercase tracking-[0.06em] text-primary-600"
    >
      Confirmar cierre del acta
    </span>
    <p
      class="font-display text-adm-lg font-bold text-secondary-900 tracking-tight"
    >
      Vas a cerrar el acta de {{ courseLabel }}
    </p>
    <p class="text-adm-base text-secondary-500 mt-2 max-w-155">
      Se calcularán las {{ missingFinals }} notas finales que faltan con la suma
      ponderada del cuadro de evaluación, comparadas contra la mínima
      aprobatoria de {{ formatScore(passingScore) }}, y todas quedarán
      publicadas para los alumnos. El acta guarda tu nombre y la hora del
      cierre, y
      <strong class="text-secondary-900">no se puede reabrir</strong>:
      cualquier corrección posterior la autoriza coordinación académica.
    </p>
    <div class="flex flex-wrap gap-2 mt-4">
      <ButtonCore
        label="Sí, cerrar y publicar"
        :loading="closing"
        @click="$emit('confirm')"
      />
      <button
        type="button"
        class="px-4 py-2 rounded-pill border border-line text-adm-base text-secondary-500 cursor-pointer"
        @click="$emit('cancel')"
      >
        Volver a revisar
      </button>
    </div>
  </AulaCard>
</template>
