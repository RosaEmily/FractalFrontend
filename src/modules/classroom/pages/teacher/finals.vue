<script setup lang="ts">
import { ButtonCore } from "@/shared/components";
import {
  AulaCourseSelect,
  AulaEmpty,
  AulaLoadError,
  AulaNotice,
  AulaPageHeader,
  AulaSkeleton,
} from "../../components/ui";
import FinalsStats from "../../components/finals/finals-stats.vue";
import FinalsConfirm from "../../components/finals/finals-confirm.vue";
import FinalsRequirements from "../../components/finals/finals-requirements.vue";
import FinalsTable from "../../components/finals/finals-table.vue";
import { useFinals } from "../../composables/useFinals";

/**
 * ⚠️ El selector es el MISMO de las otras pantallas del docente, no pestañas.
 *
 * Estuvo con `AulaTabs` y el comentario decía que era "como en el diseño": no
 * lo era. `teacher.jsx` no usa `AulaTabs` ni una sola vez — las 4 pantallas
 * usan `AulaCourseSwitch`, y el estado del curso se comunica atenuando el que
 * no se puede cerrar, no metiéndolo en la etiqueta.
 */
const {
  courses,
  groups,
  data,
  selectedCourse,
  loading,
  loadingTable,
  loadFailed,
  coursesFailed,
  init,
  reload,
  closing,
  confirming,
  courseLabel,
  courseEndDate,
  blockedCourses,
  missingFinals,
  classAverage,
  weightTotal,
  requirements,
  blockingReason,
  closeActa,
} = useFinals();
</script>

<template>
  <!--
    El contenedor reparte con `gap`, como el diseño: los `mb-4` por hijo daban
    un resultado distinto y se olvidaban en alguno.
  -->
  <div class="flex flex-col gap-4">
    <AulaPageHeader
      eyebrow="CIERRE DE CURSO"
      title="Actas y notas finales"
      sub="El acta convierte las notas ponderadas en la nota final de cada alumno. Se cierra una vez: con eso queda el aprobado o desaprobado y se habilitan los certificados."
    />

    <AulaSkeleton v-if="loading" kind="page" :rows="5" />

    <AulaLoadError
      v-else-if="coursesFailed"
      title="No pudimos cargar tus cursos"
      @retry="init"
    />

    <AulaEmpty
      v-else-if="!courses.length"
      title="Sin cursos asignados"
      sub="Cuando coordinación te asigne un curso podrás cerrar su acta al terminarlo."
    />

    <template v-else>
      <AulaCourseSelect
        v-model="selectedCourse"
        :groups="groups"
        :filter="(c) => !c.acta_blocked"
        disabled-hint="Sin evaluaciones que cerrar todavía"
      />

      <AulaSkeleton v-if="loadingTable" kind="table" :rows="7" />

      <AulaLoadError
        v-else-if="loadFailed"
        title="No pudimos cargar el acta"
        @retry="reload"
      />

      <template v-else-if="data">
        <!--
          Un curso que no aparece habilitado en el selector: se dice POR QUÉ.
          Sin esto el docente busca el problema en los alumnos inscritos.
        -->
        <AulaNotice
          v-for="blocked in blockedCourses"
          :key="blocked.id"
          :title="`${blocked.name} · ${blocked.group} no aparece habilitado aquí`"
        >
          No es por falta de alumnos inscritos: {{ blocked.reason }}. El acta se
          habilita cuando el docente registra el cuadro de evaluación y rinde al
          menos una evaluación.
        </AulaNotice>

        <FinalsStats
          :data="data"
          :missing-finals="missingFinals"
          :class-average="classAverage"
          :weight-total="weightTotal"
        />

        <!-- Acta cerrada: estado final, no hay nada que hacer -->
        <AulaNotice
          v-if="data.is_closed"
          tone="info"
          title="Acta cerrada y publicada"
        >
          Las {{ data.totals.students }} notas finales quedaron registradas y
          visibles para los alumnos, con tu nombre y la fecha del cierre en el
          acta. Los aprobados pasan a la cola de emisión de certificados de
          coordinación académica.
        </AulaNotice>

        <FinalsConfirm
          v-else-if="confirming"
          :course-label="courseLabel"
          :missing-finals="missingFinals"
          :passing-score="data.totals.passing_score"
          :closing="closing"
          @confirm="closeActa"
          @cancel="confirming = false"
        />

        <!--
          El aviso dice CUÁNTO falta; la lista de abajo, QUÉ. El diseño los
          pone juntos (`teacher.jsx:771`) porque con la lista sola hay que
          entrar a cada pantalla para saber el tamaño del pendiente.
        -->
        <AulaNotice
          v-else-if="blockingReason"
          tone="danger"
          title="Este curso todavía no se puede cerrar"
        >
          {{ blockingReason }} Corrige el cuadro de evaluación y registra las
          notas.
        </AulaNotice>

        <!--
          Acta lista para cerrar: el diseño (`teacher.jsx:802`) NO pinta la
          lista de requisitos —están todos cumplidos— sino este aviso con el
          botón DENTRO, a la derecha.
        -->
        <AulaNotice
          v-if="!data.is_closed && !confirming && data.can_close"
          :title="`${missingFinals} alumnos sin nota final`"
        >
          <template #action>
            <ButtonCore label="Cerrar el acta" @click="confirming = true" />
          </template>
          El curso terminó el {{ courseEndDate }}. Revisa el cuadro y ciérralo:
          mientras el acta esté abierta, esos alumnos ven "nota final pendiente
          de cálculo" y no reciben certificado.
        </AulaNotice>

        <FinalsRequirements
          v-if="!data.is_closed && !confirming && !data.can_close"
          :requirements="requirements"
        />

        <FinalsTable v-if="data.students.length" :students="data.students" />

        <!--
          El pie va FUERA de la tarjeta, como en el diseño (jsx:851: el `<div>`
          es hermano de `AulaTable`, no su hijo). Dentro parecía una fila más de
          la tabla y además le impedía cerrar con su propio borde.
        -->
        <!--
          ⚠️ SIN los nombres de columna que el diseño intercala
          (`final_grades.closed_by` y `closed_at`): son anotaciones del mockup
          para quien construye, como `COURSE_EVALUATIONS.MAX_SCORE`. Al docente
          no le dicen nada y están en inglés. La frase se sostiene sin ellos.
        -->
        <p v-if="data.students.length" class="text-adm-sm text-secondary-400">
          Al cerrar el acta se guarda quién y cuándo lo hizo, y con eso los
          aprobados pasan a la cola de certificados. El cálculo ponderado y la
          comparación contra la mínima aprobatoria los hace la aplicación, no
          la base de datos.
        </p>

        <AulaEmpty
          v-else
          title="Sin alumnos matriculados"
          sub="Este curso todavía no tiene alumnos en su grupo."
        />
      </template>
    </template>
  </div>
</template>
