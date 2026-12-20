<script setup lang="ts">
import { computed, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import Popover from "primevue/popover";
import { mdiCartOutline, mdiClose, mdiUndo } from "@mdi/js";
import { HeroCore } from "@/shared/components";
import { useCartStore } from "@/modules/checkout/stores/useCartStore";
import { formatMoney } from "@/modules/checkout/utils/money";
import type { CartLine } from "@/modules/checkout/models/checkout.model";
import LandingButton from "../ui/LandingButton.vue";
import LandingImage from "../ui/LandingImage.vue";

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

/** Con el carrito vacío pero algo por deshacer, el resumen sigue disponible. */
const visible = computed(() => cart.count > 0 || removed.value !== null);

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
  <template v-if="visible">
    <button
      type="button"
      :aria-label="label"
      aria-haspopup="dialog"
      :aria-expanded="expanded"
      class="group relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border bg-surface-paper text-secondary-900 transition-all duration-150 hover:-translate-y-px hover:border-primary-500/40 hover:text-primary-500 hover:shadow-md active:translate-y-0"
      :class="
        expanded ? 'border-primary-500/40 text-primary-500' : 'border-line'
      "
      @click="toggle"
    >
      <HeroCore
        :path="mdiCartOutline"
        class="size-5 transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-110"
      />
      <span
        v-if="cart.count > 0"
        :key="cart.count"
        aria-hidden="true"
        class="animate-cart-pop absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-primary-500 px-1 font-display text-caption font-bold leading-5 text-white ring-2 ring-surface-page"
      >
        {{ badge }}
      </span>
    </button>

    <Popover ref="popover" class="adm-popover cart-popover" @show="onShow" @hide="onHide">
      <section
        aria-label="Resumen de tu carrito"
        class="w-[min(23rem,calc(100vw-2rem-2px))]"
      >
        <header
          class="flex items-center justify-between border-b border-line px-4 py-3.5"
        >
          <h2 class="font-display text-base font-bold text-secondary-900">
            Tu carrito
          </h2>
          <span
            v-if="cart.count > 0"
            class="rounded-pill bg-accent-soft px-2.5 py-0.5 font-mono text-caption font-semibold tracking-[0.06em] text-primary-600 uppercase"
          >
            {{ cart.count }} {{ noun }}
          </span>
        </header>

        <!-- Aviso de lo recién quitado, con la salida a mano. -->
        <div
          v-if="removed"
          role="status"
          class="animate-fadeup flex items-center justify-between gap-3 border-b border-line bg-surface-page px-4 py-2.5"
        >
          <span
            class="min-w-0 truncate font-body text-small text-secondary-500"
          >
            Quitaste «{{ removed.name }}»
          </span>
          <button
            type="button"
            class="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-pill px-2.5 min-h-9 py-1 font-body text-small font-semibold text-primary-600 transition-colors duration-150 hover:bg-accent-soft"
            @click="undo"
          >
            <HeroCore :path="mdiUndo" class="size-4" />
            Deshacer
          </button>
        </div>

        <ul
          v-if="cart.count > 0"
          class="max-h-[min(18rem,50dvh)] divide-y divide-line overflow-y-auto"
        >
          <template v-if="cart.lines.length">
            <li
              v-for="line in cart.lines"
              :key="line.offerId"
              class="group/line relative flex items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-surface-page"
            >
              <!-- Toda la fila lleva a la ficha del programa; "quitar" queda aparte. -->
              <RouterLink
                :to="`/programs/${line.offerId}`"
                class="flex min-w-0 flex-1 items-center gap-3 rounded-adm-sm focus-visible:outline-2 focus-visible:outline-primary-500"
                @click="popover?.hide()"
              >
                <LandingImage
                  :src="line.imageUrl"
                  :alt="`Imagen de ${line.name}`"
                  :fallback-src="placeholder"
                  img-class="size-12 shrink-0 rounded-adm-sm object-cover transition-transform duration-300 group-hover/line:scale-105"
                />
                <span class="min-w-0 flex-1">
                  <span
                    class="block truncate font-display text-small font-bold text-secondary-900"
                  >
                    {{ line.name }}
                  </span>
                  <span
                    class="mt-0.5 block font-mono text-caption tracking-[0.04em] text-secondary-400"
                  >
                    {{ line.kind }}
                  </span>
                </span>
                <span
                  class="shrink-0 font-display text-small font-extrabold text-secondary-900"
                >
                  {{ formatMoney(line.price, line.currency) }}
                </span>
              </RouterLink>
              <button
                type="button"
                :aria-label="`Quitar ${line.name} del carrito`"
                class="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-secondary-400 transition-colors duration-150 hover:bg-danger-soft hover:text-danger-DEFAULT focus-visible:bg-danger-soft focus-visible:text-danger-DEFAULT"
                @click="removeLine(line)"
              >
                <HeroCore :path="mdiClose" class="size-4" />
              </button>
            </li>
            <!-- Programa recién agregado: su línea aún viene en camino. -->
            <li
              v-for="n in pendingRows"
              :key="`pending-${n}`"
              class="flex items-center gap-3 px-4 py-3"
              aria-hidden="true"
            >
              <span class="adm-skeleton size-12 shrink-0 rounded-adm-sm" />
              <span class="flex-1 space-y-2">
                <span class="adm-skeleton block h-3 w-3/4 rounded-pill" />
                <span class="adm-skeleton block h-2.5 w-1/3 rounded-pill" />
              </span>
            </li>
          </template>
          <!-- Cargando: esqueleto, no un "carrito vacío" que sería falso. -->
          <template v-else-if="cart.validating">
            <li
              v-for="n in SKELETON_ROWS"
              :key="n"
              class="flex items-center gap-3 px-4 py-3"
              aria-hidden="true"
            >
              <span class="adm-skeleton size-12 shrink-0 rounded-adm-sm" />
              <span class="flex-1 space-y-2">
                <span class="adm-skeleton block h-3 w-3/4 rounded-pill" />
                <span class="adm-skeleton block h-2.5 w-1/3 rounded-pill" />
              </span>
            </li>
          </template>
          <li
            v-else
            class="px-4 py-5 text-center text-small text-secondary-500"
          >
            No pudimos cargar el detalle. Puedes revisarlo en tu carrito.
          </li>
        </ul>

        <!-- Vacío tras quitar el último: se ofrece seguir mirando programas. -->
        <div v-else class="px-4 py-6 text-center">
          <p class="font-display text-base font-bold text-secondary-900">
            Tu carrito está vacío
          </p>
          <p class="mt-1 text-small text-secondary-500">
            Elige un programa para empezar tu matrícula.
          </p>
        </div>

        <footer class="border-t border-line px-4 py-4">
          <template v-if="cart.count > 0">
            <div class="mb-3.5 flex items-end justify-between">
              <span class="font-body text-small text-secondary-500">
                Total a pagar
                <span class="block text-caption text-secondary-400"
                  >IGV incluido</span
                >
              </span>
              <span
                v-if="total"
                class="font-display text-[1.375rem] leading-none font-extrabold text-secondary-900"
              >
                {{ total }}
              </span>
              <span
                v-else
                class="adm-skeleton block h-6 w-24 rounded-pill"
                aria-hidden="true"
              />
            </div>
            <LandingButton
              size="md"
              class="w-full"
              @click="goTo('checkout-cart')"
              >Ir a pagar</LandingButton
            >
          </template>
          <LandingButton
            variant="ghost"
            size="sm"
            :arrow="false"
            class="mt-1 w-full"
            :class="cart.count > 0 ? 'text-secondary-500' : ''"
            @click="goTo('programs')"
          >
            Seguir viendo programas
          </LandingButton>
        </footer>
      </section>
    </Popover>
  </template>
</template>
