<script setup lang="ts">
import { computed, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import Popover from "primevue/popover";
import { useCartStore } from "@/modules/checkout/stores/useCartStore";
import { formatMoney } from "@/modules/checkout/utils/money";
import type { CartLine } from "@/modules/checkout/models/checkout.model";
import HomePicture from "../home/HomePicture.vue";
import "./carrito.css";

const BADGE_MAX = 9;
const SKELETON_ROWS = 2;

/* Sin imagen propia, la del sistema: nunca un recuadro con texto. */
const placeholder = new URL("@/assets/course/placeholder.jpg", import.meta.url)
  .href;

const cart = useCartStore();
const router = useRouter();

const popover = ref<InstanceType<typeof Popover> | null>(null);
const expanded = ref(false);

/*
 * Lo último que se quitó desde el resumen, para ofrecer "Deshacer": quitar es
 * un clic al lado del precio y es fácil de pulsar por error. Se olvida al
 * cerrar el resumen.
 */
const removed = ref<CartLine | null>(null);

/** "9+" para no desbordar el badge; el lector de pantalla oye el número real. */
const badge = computed(() =>
  cart.count > BADGE_MAX ? `${BADGE_MAX}+` : String(cart.count),
);
const noun = computed(() => (cart.count === 1 ? "programa" : "programas"));
const label = computed(
  () => `Ver resumen del carrito, ${cart.count} ${noun.value}`,
);
const total = computed(() =>
  cart.totals ? formatMoney(cart.totals.total, cart.currency) : null,
);

/*
 * El resumen es un popover, no un salto de página: se ve lo elegido sin perder
 * el sitio donde se estaba. Las líneas las calcula la API, así que se piden al
 * abrir (una sola vez mientras el carrito no cambie).
 */
/** Programas del carrito cuya línea todavía no llegó del servidor. */
const pendingRows = computed(() =>
  cart.validating
    ? cart.ids.filter((id) => !cart.lines.some((l) => l.offerId === id)).length
    : 0,
);

const toggle = (event: Event) => popover.value?.toggle(event);

function onShow() {
  expanded.value = true;
  void cart.ensureValidated();
}
function onHide() {
  expanded.value = false;
  removed.value = null;
}

function removeLine(line: CartLine) {
  removed.value = line;
  cart.remove(line.offerId);
  void cart.ensureValidated();
}
function undo() {
  if (!removed.value) return;
  cart.add(removed.value.offerId);
  removed.value = null;
  void cart.ensureValidated();
}

function goTo(name: "checkout-cart" | "programs") {
  popover.value?.hide();
  void router.push({ name });
}
</script>

<template>
  <button type="button" class="fc-btn" :aria-label="label" aria-haspopup="dialog" :aria-expanded="expanded" @click="toggle">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 8h13l1 12.5h-15zM9 10.5V7a3 3 0 0 1 6 0v3.5" /></svg>
    <b v-if="cart.count > 0" :key="cart.count" class="animate-cart-pop" aria-hidden="true">{{ badge }}</b>
  </button>

  <Popover ref="popover" class="adm-popover cart-popover fc-pop" @show="onShow" @hide="onHide">
    <section aria-label="Resumen de tu carrito" class="fc-panel">
      <header class="fc-head">
        <h2>Tu carrito</h2>
        <span v-if="cart.count > 0">{{ cart.count }} {{ noun }}</span>
      </header>

      <!-- Aviso de lo recién quitado, con la salida a mano. -->
      <div v-if="removed" class="fc-undo" role="status">
        <span>Quitaste «{{ removed.name }}»</span>
        <button type="button" @click="undo">Deshacer</button>
      </div>

      <ul v-if="cart.count > 0">
        <template v-if="cart.lines.length">
          <li v-for="line in cart.lines" :key="line.offerId">
            <!-- Toda la fila lleva a la ficha del programa; "quitar" queda aparte. -->
            <RouterLink :to="`/programs/${line.offerId}`" class="fc-item" @click="popover?.hide()">
              <span class="fc-pic">
                <img :src="placeholder" alt="" />
                <HomePicture :src="line.imageUrl" :alt="`Imagen de ${line.name}`" />
              </span>
              <span class="fc-data">
                <small>{{ line.kind }}</small>
                <strong :title="line.name">{{ line.name }}</strong>
                <em>{{ formatMoney(line.price, line.currency) }}</em>
              </span>
            </RouterLink>
            <button type="button" class="fc-del" :aria-label="`Quitar ${line.name} del carrito`" @click="removeLine(line)">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </li>
          <!-- Programa recién agregado: su línea aún viene en camino. -->
          <li v-for="n in pendingRows" :key="`pending-${n}`" class="fc-wait" aria-hidden="true">
            <span class="adm-skeleton" /><span class="adm-skeleton" />
          </li>
        </template>
        <!-- Cargando: esqueleto, no un "carrito vacío" que sería falso. -->
        <template v-else-if="cart.validating">
          <li v-for="n in SKELETON_ROWS" :key="n" class="fc-wait" aria-hidden="true">
            <span class="adm-skeleton" /><span class="adm-skeleton" />
          </li>
        </template>
        <li v-else class="fc-fail">No pudimos cargar el detalle. Puedes revisarlo en tu carrito.</li>
      </ul>

      <!-- Vacío: se ofrece seguir mirando programas. -->
      <div v-else class="fc-empty">
        <p>Tu carrito está vacío</p>
        <p>Elige un programa para empezar tu matrícula.</p>
      </div>

      <footer class="fc-foot">
        <template v-if="cart.count > 0">
          <p class="fc-total">
            <span>Total a pagar<small>IGV incluido</small></span>
            <b v-if="total">{{ total }}</b>
            <span v-else class="adm-skeleton fc-total-wait" aria-hidden="true" />
          </p>
          <button type="button" class="fc-pay" @click="goTo('checkout-cart')">Ir a pagar →</button>
        </template>
        <button type="button" class="fc-more" @click="goTo('programs')">Seguir viendo programas</button>
      </footer>
    </section>
  </Popover>
</template>
