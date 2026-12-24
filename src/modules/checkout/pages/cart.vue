<script setup lang="ts">
import { MessageCore, SkeletonCore } from "@/shared/components";
import { onMounted, watch } from "vue";
import { useRouter } from "vue-router";
import { hasRole, hasSession } from "@/shared/utils/session";
import LandingButton from "@/modules/landing/components/ui/LandingButton.vue";
import LandingEyebrow from "@/modules/landing/components/ui/LandingEyebrow.vue";
import CartGuarantee from "../components/CartGuarantee.vue";
import CartItemRow from "../components/CartItemRow.vue";
import CartUpsell from "../components/CartUpsell.vue";
import CheckoutSummary from "../components/CheckoutSummary.vue";
import PayMark from "../components/PayMark.vue";
import CheckoutLayout from "../layouts/main.vue";
import { useCartStore } from "../stores/useCartStore";
import { useSiteContact } from "@/modules/landing/composables/useSiteContact";

const PAYMENT_BRANDS = ["visa", "mastercard", "amex", "diners"];

const cart = useCartStore();
const router = useRouter();

/*
 * Docente o coordinador con sesión de aula: ven el carrito como vista previa.
 * La compra matricula una ficha de alumno, que ellos no tienen.
 */
const previewOnly = hasSession("classroom") && !hasRole("classroom", "STUDENT");

/*
 * Se revalida al entrar, no solo al pagar: el carrito sobrevive en
 * `localStorage`, así que puede traer un programa cuyo cupo se llenó hace días.
 * Enterarse al final del flujo sería peor.
 */
onMounted(async () => {
  if (cart.isEmpty) return;

  await cart.validate();
});

/*
 * Agregar o quitar un programa cambia el carrito: hay que volver a pedir los
 * totales y los problemas (cupo, moneda) al servidor. Va acá y no en el store
 * porque `add()` también se usa desde la landing, donde aún no hay sesión.
 */
watch(
  () => cart.ids.join(","),
  () => {
    if (!cart.isEmpty) cart.validate();
  },
);

// Con sesión de aula no hay paso Cuenta: se va directo a elegir cómo pagar.
const goNext = () =>
  router.push({ name: hasSession("classroom") ? "checkout-method" : "checkout-auth" });

const { advisorHref } = useSiteContact();
const openAdvisor = () =>
  window.open(advisorHref("Hola, quiero información sobre los programas de Fractal"), "_blank", "noopener");
</script>

<style scoped src="./cart.css"></style>

<template>
  <CheckoutLayout
    step="cart"
    :primary="cart.isEmpty || previewOnly ? '' : 'Proceder al pago'"
    :primary-disabled="cart.validating || cart.validateFailed || cart.problems.length > 0"
    :loading="cart.validating"
    @primary="goNext"
  >
    <div v-if="previewOnly" class="mb-6" role="status">
      <MessageCore
        severity="warn"
        size="medium"
        text="Vista previa: no puedes comprar con esta cuenta porque no es de alumno. Para inscribirte necesitas una cuenta de alumno."
      />
    </div>

    <!-- ── Carrito vacío ─────────────────────────────────────────────── -->
    <div v-if="cart.isEmpty" class="flex flex-1 flex-col items-center justify-center py-6 text-center sm:py-8">
      <div class="relative mb-3 grid size-50 place-items-center">
        <div class="absolute inset-0 rounded-pill bg-accent-soft opacity-70" />
        <div class="cart-empty-dots absolute inset-0 rounded-pill" />
        <svg width="92" height="92" viewBox="0 0 92 92" fill="none" class="relative text-primary-500" aria-hidden="true">
          <path d="M16 22H26L33 56H68L75 32H31" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
          <circle cx="37" cy="70" r="5" fill="currentColor" />
          <circle cx="64" cy="70" r="5" fill="currentColor" />
          <path d="M52 38V48M47 43H57" class="stroke-surface-paper" stroke-width="2.6" stroke-linecap="round" />
        </svg>
      </div>
      <LandingEyebrow>Carrito vacío</LandingEyebrow>
      <h1 class="mt-4 font-display text-[2rem] font-bold tracking-[-0.02em] text-secondary-900 sm:text-[2.5rem]">
        Aún no agregas nada<span class="text-primary-500">.</span>
      </h1>
      <p class="mt-3.5 mb-7 max-w-110 text-base leading-[1.55] text-secondary-500">
        Explora nuestras líneas de carrera y cursos certificados por Autodesk. Puedes combinar varios en una sola compra.
      </p>
      <div class="flex flex-wrap justify-center gap-3">
        <LandingButton variant="primary" size="lg" @click="router.push({ name: 'programs' })">
          Ver programas
        </LandingButton>
        <LandingButton variant="secondary" size="lg" :arrow="false" @click="openAdvisor">
          Hablar con un asesor
        </LandingButton>
      </div>
    </div>

    <!-- ── Carrito con ítems (layout A: lista + resumen lateral) ─────── -->
    <template v-else>
    <header class="mb-7">
      <LandingEyebrow :index="1">Tu carrito</LandingEyebrow>
      <h1
        class="mt-3.5 font-display text-[2.125rem] leading-[1.1] font-bold tracking-[-0.02em] text-secondary-900 sm:text-[2.875rem]"
      >
        Revisa tu compra<span class="text-primary-500">.</span>
      </h1>
      <p class="mt-2.5 max-w-135 text-base text-secondary-500">
        Puedes combinar <strong class="text-secondary-900">cursos individuales</strong> y
        <strong class="text-secondary-900">líneas de carrera</strong> en una sola compra.
      </p>
    </header>

    <div class="grid items-start gap-8 min-[56.25rem]:grid-cols-[1.6fr_1fr]">
      <section class="min-w-0">
        <!-- Los problemas sin línea concreta (moneda mixta) van arriba: no
             pertenecen a ningún ítem en particular. -->
        <div
          v-for="problem in cart.globalProblems"
          :key="problem.code"
          class="mb-3.5 rounded-adm-md border border-danger-DEFAULT/40 bg-danger-soft px-4 py-3 text-[0.875rem] text-danger-DEFAULT"
        >
          {{ problem.message }}
        </div>

        <div
          v-if="cart.validateFailed"
          role="alert"
          class="mb-3.5 flex flex-wrap items-center justify-between gap-3 rounded-adm-md border border-danger-DEFAULT/40 bg-danger-soft px-4 py-3 text-[0.875rem] text-danger-DEFAULT"
        >
          <span>No pudimos validar tu carrito. Revisa tu conexión e inténtalo de nuevo.</span>
          <button type="button" class="font-semibold underline cursor-pointer" @click="cart.validate()">
            Reintentar
          </button>
        </div>

        <div class="space-y-3.5">
          <CartItemRow
            v-for="item in cart.lines"
            :key="item.offerId"
            :item="item"
            :problem="cart.problemOf(item.offerId)"
            @remove="cart.remove"
          />
          <!-- Las líneas llegan del servidor: mientras responde, esqueleto. -->
          <template v-if="!cart.lines.length && cart.validating">
            <SkeletonCore
              v-for="id in cart.ids"
              :key="id"
              class="bg-surface-cream! rounded-adm-lg!"
              height="8rem"
            />
          </template>
        </div>

        <!-- Recomendaciones: solo se dibuja si hay algo que recomendar. -->
        <CartUpsell v-if="!previewOnly" />
      </section>

      <!-- En una columna el resumen va ARRIBA: el total y el CTA a la vista sin bajar. -->
      <aside class="flex flex-col gap-4 min-[56.25rem]:sticky min-[56.25rem]:-top-5 min-[56.25rem]:order-0">
        <CheckoutSummary />
        <CartGuarantee />
        <div class="flex flex-wrap items-center justify-center gap-3.5 py-1.5">
          <PayMark v-for="brand in PAYMENT_BRANDS" :key="brand" :name="brand" :height="22" />
        </div>
      </aside>
    </div>
    </template>
  </CheckoutLayout>
</template>
