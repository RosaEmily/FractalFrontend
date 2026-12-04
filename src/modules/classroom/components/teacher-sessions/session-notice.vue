<script setup lang="ts">
import { ButtonCore } from "@/shared/components";
import type { RosterDTO } from "../../dto/teacher.dto";
import { AulaNotice } from "../ui";

defineProps<{
  roster: RosterDTO | null;
  editable: boolean;
  markedCount: number;
  saving: boolean;
}>();

defineEmits<{ close: [] }>();
</script>

<template>
  <!--
    El resumen va en el TÍTULO y la consecuencia en el cuerpo: el
    docente necesita el conteo de un vistazo, no leer un párrafo.
  -->
  <AulaNotice
    v-if="!editable"
    tone="info"
    :title="`Asistencia cerrada: ${roster?.summary.present ?? 0} presentes, ${roster?.summary.late ?? 0} tarde, ${roster?.summary.absent ?? 0} ausentes`"
  >
    La sesión quedó marcada como dictada. Cualquier corrección posterior
    la hace coordinación académica.
  </AulaNotice>

  <AulaNotice
    v-else
    tone="warning"
    :title="`Sesión pendiente de cierre · ${markedCount} de ${roster?.students.length ?? 0} alumnos marcados`"
  >
    Marca a cada alumno y cierra la sesión. Al cerrarla, la clase pasa a
    dictada y los alumnos ven su asistencia.
    <template #action>
      <!--
        Primario solo cuando están todos marcados: mientras falten, la
        acción existe pero no se ofrece como el paso natural.

        ⚠️ La variante en espera es `soft` del diseño (V3Button,
        components.jsx:76) —fondo relleno `accent-soft`—, NO `outlined`:
        un botón transparente sobre el aviso ámbar se leía apagado y
        casi desaparecía.
      -->
      <ButtonCore
        label="Marcar como dictada"
        size="small"
        :class="[
          '!w-auto',
          markedCount < (roster?.students.length ?? 0) ? 'v3-btn-soft' : '',
        ]"
        :loading="saving"
        @click="$emit('close')"
      />
    </template>
  </AulaNotice>
</template>
