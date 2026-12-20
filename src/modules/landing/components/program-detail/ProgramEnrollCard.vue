<script setup lang="ts">
import { ref, toRef } from "vue";
import { mdiCalendarClock, mdiCartPlus, mdiCheckCircle, mdiTrashCanOutline, mdiUndo } from "@mdi/js";
import { HeroCore } from "@/shared/components";
import LandingButton from "../ui/LandingButton.vue";
import { useProgramEnrollment } from "../../composables/useProgramEnrollment";
import type { Offer } from "../../models/offer.model";

const props = defineProps<{ offer: Offer; features: string[] }>();

const { soldOut, enrollmentClosed, canBuy, inCart, cartCount, enroll, addToCart, removeFromCart, openAdvisor, priceFormatted } = useProgramEnrollment(
  toRef(props, "offer"),
);

/*
 * Tras quitar, se ofrece "Deshacer" en la misma ficha: quitar está a un clic y
 * es fácil de pulsar por error. Se apaga al volver a agregar por cualquier vía.
 */
const justRemoved = ref(false);

const remove = () => {
  removeFromCart();
  justRemoved.value = true;
};
const add = () => {
  addToCart();
  justRemoved.value = false;
};
</script>

<template>
<div class="self-start lg:sticky lg:top-6">
  <div
    class="bg-surface-paper border border-line rounded-xl p-5 shadow-md sm:p-7"
  >
    <div class="flex justify-between items-center mb-4">
      <span
        class="font-mono text-[0.5625rem] tracking-widest uppercase text-secondary-400"
        >INVERSIÓN</span
      >
      <!-- El estado se deriva del cupo y de la ventana de matrícula;
           antes decía "Matrícula abierta" fijo, incluso agotado. -->
      <span
        v-if="soldOut"
        class="inline-flex items-center gap-1.5 font-mono text-caption font-semibold uppercase tracking-wide bg-amber-soft text-amber-DEFAULT rounded-full px-2.5 py-1"
      >
        Cupo lleno
      </span>
      <span
        v-else
        class="inline-flex items-center gap-1.5 font-mono text-caption font-semibold uppercase tracking-wide rounded-full px-2.5 py-1"
        :class="offer?.status_class"
      >
        <span
          v-if="offer?.status === 'open'"
          class="w-1.5 h-1.5 rounded-full bg-success-DEFAULT animate-pulse-dot"
        />
        {{ offer?.status_label }}
      </span>
    </div>

    <div
      class="font-display text-[2.75rem] font-extrabold sm:text-[3.5rem] text-secondary-900 leading-none tracking-tight"
    >
      {{ priceFormatted }}
    </div>
    <p class="font-body text-small text-secondary-500 mt-2">
      Pago único, con IGV incluido. ¿Necesitas financiamiento? Escríbenos por WhatsApp.
    </p>

    <p
      v-if="offer?.status === 'ongoing' && canBuy"
      class="mt-4 rounded-xl bg-success-soft px-4 py-3 font-body text-small leading-snug text-secondary-500"
    >
      <span class="font-semibold text-success-DEFAULT">Las clases ya comenzaron</span>,
      pero la matrícula sigue abierta: aún puedes unirte.
    </p>

    <div class="flex flex-col gap-2 mt-6">
      <!-- Agotado no ofrece comprar: el botón llevaría a un carrito
           que el backend rechaza. Se ofrece el asesor en su lugar. -->
      <LandingButton
        v-if="canBuy"
        variant="primary"
        size="lg"
        class="w-full justify-center"
        @click="enroll"
      >
        {{ inCart ? "Ver mi carrito" : "Inscribirme ahora" }}
      </LandingButton>
      <template v-if="canBuy && !inCart">
        <LandingButton
          variant="secondary"
          size="lg"
          :arrow="false"
          class="w-full justify-center"
          @click="add"
        >
          <HeroCore :path="mdiCartPlus" class="size-5 shrink-0" />
          Agregar al carrito
        </LandingButton>
        <!-- Confirmación: sin ella, agregar no se nota (el botón solo cambia de texto) -->
        <p
          v-if="justRemoved"
          role="status"
          class="animate-fadeup flex items-center justify-center gap-2 font-body text-small text-secondary-500"
        >
          Quitado del carrito
          <button
            type="button"
            class="inline-flex cursor-pointer items-center gap-1 min-h-9 rounded-full px-2.5 py-1 font-semibold text-primary-600 transition-colors duration-150 hover:bg-accent-soft"
            @click="add"
          >
            <HeroCore :path="mdiUndo" class="size-4" />
            Deshacer
          </button>
        </p>
      </template>
      <!-- En el carrito: confirmación con la salida ("Quitar") en el mismo bloque. -->
      <div
        v-else-if="canBuy"
        role="status"
        class="animate-fadeup flex items-center gap-3 rounded-full bg-success-soft py-1.5 pr-1.5 pl-4"
      >
        <HeroCore :path="mdiCheckCircle" class="size-5 shrink-0 text-success-DEFAULT" />
        <span class="min-w-0 flex-1 font-body text-small leading-tight font-semibold text-success-DEFAULT">
          <span class="whitespace-nowrap">En tu carrito</span>
          <span class="block font-normal whitespace-nowrap text-secondary-500">
            {{ cartCount === 1 ? "1 programa" : `${cartCount} programas` }}
          </span>
        </span>
        <button
          type="button"
          class="inline-flex shrink-0 cursor-pointer items-center gap-1.5 min-h-11 rounded-full bg-surface-paper px-3 py-2 font-body text-small font-semibold text-secondary-500 shadow-sm transition-all duration-150 hover:bg-danger-soft hover:text-danger-DEFAULT hover:shadow-md focus-visible:bg-danger-soft focus-visible:text-danger-DEFAULT active:scale-95"
          @click="remove"
        >
          <HeroCore :path="mdiTrashCanOutline" class="size-4" />
          Quitar
        </button>
      </div>
      <div
        v-else-if="enrollmentClosed"
        role="status"
        class="flex items-start gap-3 rounded-xl border border-amber-DEFAULT/30 bg-amber-soft p-4"
      >
        <span class="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-paper text-amber-DEFAULT">
          <HeroCore :path="mdiCalendarClock" class="size-5" />
        </span>
        <p class="min-w-0 font-body text-small leading-snug text-secondary-500">
          <span class="block font-semibold text-secondary-900">Matrícula no disponible</span>
          Por ahora no hay inscripciones abiertas para este programa. Escríbenos y te avisamos cuando se abran.
        </p>
      </div>
      <div
        v-else
        class="rounded-adm-md border border-amber-DEFAULT/40 bg-amber-soft px-4 py-3 text-center font-body text-small leading-relaxed text-secondary-500"
      >
        Esta cohorte alcanzó su cupo máximo. Escríbenos y te avisamos
        de la siguiente.
      </div>
      <LandingButton
        :variant="canBuy ? 'ghost' : 'secondary'"
        :size="canBuy ? 'md' : 'lg'"
        :arrow="false"
        class="w-full justify-center"
        @click="openAdvisor"
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="currentColor"
        >
          <path
            d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"
          />
          <path
            d="M11.5 2C6.261 2 2 6.261 2 11.5c0 1.852.537 3.576 1.459 5.033L2 22l5.612-1.437A9.5 9.5 0 0011.5 21c5.239 0 9.5-4.261 9.5-9.5S16.739 2 11.5 2z"
          />
        </svg>
        Hablar con un asesor
      </LandingButton>
    </div>

    <div class="mt-6 pt-5 border-t border-line flex flex-col gap-3">
      <div
        v-for="(item, i) in features"
        :key="i"
        class="flex items-center gap-2.5 font-body text-small text-secondary-900"
      >
        <span
          class="w-4.5 h-4.5 rounded-full bg-primary-500 text-white flex items-center justify-center shrink-0"
        >
          <svg width="10" height="10" viewBox="0 0 16 16" fill="none">
            <path
              d="M3 8l3.5 3.5L13 5"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </span>
        {{ item }}
      </div>
    </div>
  </div>
</div>
</template>
