<script setup lang="ts">
/** Tarjeta de inscripción: precio, estado, cupos y compra. */
import { computed, nextTick, ref, toRef } from "vue";
import { useProgramEnrollment } from "../../../composables/useProgramEnrollment";
import { useSiteContact } from "../../../composables/useSiteContact";
import type { Offer } from "../../../models/offer.model";
import { courseDay } from "./detail-format";

const props = defineProps<{ offer: Offer }>();

const { soldOut, enrollmentClosed, canBuy, inCart, cartCount, enroll, addToCart, removeFromCart, priceFormatted } =
  useProgramEnrollment(toRef(props, "offer"));
const { advisorHref } = useSiteContact();

const root = ref<HTMLElement | null>(null);
/* Tras el primer cambio de carrito no se repiten las entradas de la tarjeta. */
const again = ref(false);
/* Quitar está a un clic: se ofrece deshacerlo en la misma ficha. */
const removed = ref(false);

const advisor = computed(() => advisorHref(`Hola, quiero información sobre el programa ${props.offer.name}`));
const external = computed(() => advisor.value.startsWith("http"));

const seats = computed(() => {
  const o = props.offer;
  return canBuy.value && o.available_slots != null && o.max_students ? o.available_slots / o.max_students : null;
});
const until = computed(() => (canBuy.value ? courseDay(props.offer.enrollment_end_date) : ""));

const features = computed(() => [
  ...(props.offer.courses.length > 1 ? [`${props.offer.courses.length} cursos incluidos`] : []),
  "Clases virtuales en vivo por Zoom",
  "Aula virtual con material, notas y asistencia",
  "Certificado de Centro Autodesk ATC, verificable en línea",
]);

const focusAct = async (act: string) => {
  await nextTick();
  root.value?.querySelector<HTMLElement>(`[data-act="${act}"]`)?.focus({ preventScroll: true });
};
function add() {
  addToCart();
  again.value = true;
  removed.value = false;
  focusAct("enroll");
}
function remove() {
  removeFromCart();
  again.value = true;
  removed.value = true;
  focusAct("add");
}

defineExpose({ root });
</script>

<template>
  <aside ref="root" class="dt-buy" :class="{ again }" aria-label="Inscripción">
    <header>
      <b>Inversión</b>
      <em class="dt-state" :class="soldOut ? 'full' : offer.status">{{ soldOut ? "Cupo lleno" : offer.status_label }}</em>
    </header>
    <div class="dt-buy-body">
      <p class="dt-price">{{ priceFormatted }}</p>
      <p class="dt-fine">Pago único, con IGV incluido. ¿Necesitas financiamiento? Escríbenos por WhatsApp.</p>
      <p v-if="offer.status === 'ongoing' && canBuy" class="dt-ongoing">
        <b>Las clases ya comenzaron</b>, pero la matrícula sigue abierta: aún puedes unirte.
      </p>
      <dl v-if="until || seats !== null" class="dt-dl">
        <div v-if="until"><dt>Inscripción hasta</dt><dd>{{ until }}</dd></div>
        <div v-if="seats !== null">
          <dt>Cupos libres</dt>
          <dd>{{ offer.available_slots }}<i class="dt-seats" :style="{ '--v': seats }" /></dd>
        </div>
      </dl>
      <div class="dt-cta">
        <template v-if="canBuy">
          <button type="button" class="btn solid" data-act="enroll" @click="enroll">
            {{ inCart ? "Ver mi carrito" : "Inscribirme ahora" }}
          </button>
          <div v-if="inCart" class="dt-incart" role="status">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
            <span><b>En tu carrito</b><small>{{ cartCount === 1 ? "1 programa" : `${cartCount} programas` }}</small></span>
            <button type="button" data-act="remove" @click="remove">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>Quitar
            </button>
          </div>
          <template v-else>
            <button type="button" class="btn dt-line" data-act="add" @click="add">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.5 11h11l2-8H6M9 20h.01M17 20h.01M13 8v5M10.5 10.5h5" /></svg>
              Agregar al carrito
            </button>
            <p v-if="removed" class="dt-undo" role="status">
              Quitado del carrito
              <button type="button" @click="add">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14l-5-5 5-5M4 9h10a6 6 0 0 1 0 12h-3" /></svg>Deshacer
              </button>
            </p>
          </template>
        </template>
        <div v-else class="dt-warn" role="status">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v15H4zM4 10h16M8 3v4M16 3v4" /></svg>
          <p v-if="enrollmentClosed">
            <b>Matrícula no disponible</b>Por ahora no hay inscripciones abiertas para este programa. Escríbenos y te avisamos cuando se abran.
          </p>
          <p v-else><b>Cupo lleno</b>Este grupo alcanzó su cupo máximo. Escríbenos y te avisamos del siguiente.</p>
        </div>
        <a
          class="btn" :class="canBuy ? 'dt-ghost' : 'solid'" :href="advisor"
          :target="external ? '_blank' : undefined" :rel="external ? 'noopener noreferrer' : undefined"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.5-4.5A8 8 0 1 1 8.500 18.500z" /></svg>
          Hablar con un asesor
        </a>
      </div>
      <ul class="dt-feat">
        <li v-for="f in features" :key="f"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>{{ f }}</li>
      </ul>
    </div>
  </aside>
</template>
