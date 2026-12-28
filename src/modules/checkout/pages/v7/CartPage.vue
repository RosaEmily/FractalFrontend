<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { useSiteContact } from "@/modules/landing/composables/useSiteContact";
import { hasRole, hasSession } from "@/shared/utils/session";
import BrandMark from "../../components/v7/BrandMark.vue";
import CartLineCard from "../../components/v7/CartLineCard.vue";
import CartRecommendations from "../../components/v7/CartRecommendations.vue";
import CartTotal from "../../components/v7/CartTotal.vue";
import CheckoutDialog from "../../components/v7/CheckoutDialog.vue";
import CheckoutIntro from "../../components/v7/CheckoutIntro.vue";
import CheckoutShell from "../../components/v7/CheckoutShell.vue";
import CkIcon from "../../components/v7/CkIcon.vue";
import type { CartLine } from "../../models/checkout.model";
import { useCartStore } from "../../stores/useCartStore";

const PAYMENT_BRANDS = ["visa", "mastercard", "amex", "diners"];

const cart = useCartStore();
const router = useRouter();
const { advisorHref } = useSiteContact();

/* Docente o coordinador con sesión de aula: ven el carrito como vista previa. */
const logged = hasSession("classroom");
const previewOnly = logged && !hasRole("classroom", "STUDENT");

onMounted(() => {
  if (!cart.isEmpty) cart.validate();
});
watch(
  () => cart.ids.join(","),
  () => {
    if (!cart.isEmpty) cart.validate();
  },
);

const loading = computed(() => cart.validating && !cart.lines.length);
const primary = computed(() => {
  if (cart.isEmpty || previewOnly) return "";
  return logged ? "Proceder al pago" : "Iniciar sesión para pagar";
});
const bar = computed(() => ({
  primary: primary.value,
  off: cart.validating || cart.validateFailed || cart.problems.length > 0,
  busy: cart.validating,
}));

const goNext = () => router.push({ name: logged ? "checkout-method" : "checkout-auth" });

const removing = ref<CartLine | null>(null);
const added = ref<number | null>(null);
const remove = () => {
  if (removing.value) cart.remove(removing.value.offerId);
  removing.value = null;
};
</script>

<template>
  <CheckoutShell view="carrito" step="carrito" :busy="loading" :bar="bar" @primary="goNext">
    <template #intro="{ loggedIn }">
      <CheckoutIntro v-if="cart.isEmpty" eyebrow="Carrito vacío" title="Aún no agregas" accent="nada" :logged-in="loggedIn">
        Explora nuestras líneas de carrera y cursos certificados por Autodesk. Puedes combinar varios en una sola compra.
      </CheckoutIntro>
      <CheckoutIntro v-else step="carrito" title="Revisa tu" accent="compra" :logged-in="loggedIn">
        Puedes combinar <strong>cursos individuales</strong> y <strong>líneas de carrera</strong> en una sola compra.
      </CheckoutIntro>
    </template>

    <div v-if="previewOnly" class="cp-note warn" role="status">
      <CkIcon name="alert" />
      <p><b>Vista previa:</b> no puedes comprar con esta cuenta porque no es de alumno. Para inscribirte necesitas una cuenta de alumno.</p>
    </div>

    <div v-if="cart.isEmpty" class="cp-card cp-state">
      <span class="ic"><CkIcon name="cart" /></span>
      <h2>Tu carrito está vacío</h2>
      <p>Elige un programa y vuelve aquí para completar tu matrícula.</p>
      <div class="cp-actions">
        <button type="button" class="btn cp-main" @click="router.push({ name: 'programs' })">Ver programas<CkIcon name="go" /></button>
        <a
          class="btn cp-line"
          :href="advisorHref('Hola, quiero información sobre los programas de Fractal')"
          target="_blank"
          rel="noopener noreferrer"
        >Hablar con un asesor<CkIcon name="go" /></a>
      </div>
    </div>

    <div v-else class="cp-grid first">
      <div class="cp-col">
        <div v-for="problem in cart.globalProblems" :key="problem.code" class="cp-note bad" role="alert">
          <CkIcon name="alert" />
          <p>{{ problem.message }}</p>
        </div>
        <div v-if="cart.validateFailed" class="cp-note bad" role="alert">
          <CkIcon name="alert" />
          <p>No pudimos validar tu carrito. Revisa tu conexión e inténtalo de nuevo.</p>
          <button type="button" class="btn cp-line" @click="cart.validate()">Reintentar<CkIcon name="re" /></button>
        </div>

        <ul v-if="loading" class="cp-items" aria-label="Cargando tu carrito">
          <li v-for="id in cart.ids" :key="id" class="cp-item">
            <i class="sk cppic" style="width: 100%; height: 100%" />
            <div class="cpinfo">
              <i class="sk" style="width: 7rem; height: 1.4rem" />
              <i class="sk" style="width: 90%; height: 1.3rem" />
              <i class="sk" style="width: 55%; height: 1rem" />
            </div>
            <div class="cpbuy">
              <i class="sk" style="width: 7rem; height: 1.8rem" />
              <i class="sk" style="width: 6rem; height: 0.8rem" />
              <i class="sk" style="width: 4rem; height: 2.75rem" />
            </div>
          </li>
        </ul>
        <TransitionGroup v-else tag="ul" class="cp-items" name="cp">
          <CartLineCard
            v-for="(line, i) in cart.lines"
            :key="line.offerId"
            :class="{ new: line.offerId === added }"
            :style="{ '--k': i }"
            :line="line"
            :problem="cart.problemOf(line.offerId)"
            @remove="removing = line"
          />
        </TransitionGroup>

        <CartRecommendations v-if="!previewOnly && !loading && !cart.validateFailed" @added="added = $event" />
      </div>

      <div class="cp-side">
        <div class="cp-sum">
          <header>
            <span>Resumen del pedido</span>
            <em>{{ cart.count }} {{ cart.count === 1 ? "ítem" : "ítems" }}</em>
          </header>
          <div class="tot"><span>Total a pagar</span><CartTotal /></div>
          <p v-if="cart.validateFailed" class="err" role="alert">
            No pudimos calcular el total. <button type="button" @click="cart.validate()">Reintentar</button>
          </p>
          <RouterLink v-if="!logged" class="cp-gate" :to="{ name: 'checkout-auth' }">
            <i><CkIcon name="user" /></i>
            <span><b>Falta un paso: tu cuenta</b><small>Inicia sesión para pagar. Tu carrito se conserva.</small></span>
            <CkIcon name="go" />
          </RouterLink>
          <p class="safe"><CkIcon name="lock" /> Pago protegido · datos cifrados</p>
        </div>
        <div class="cp-guard">
          <CkIcon name="shield" />
          <div>
            <b>Garantía de 7 días</b>
            <p>Si en la primera semana el programa no es para ti, te devolvemos el 100%. Sin preguntas.</p>
          </div>
        </div>
        <div class="cp-marks"><BrandMark v-for="brand in PAYMENT_BRANDS" :key="brand" :name="brand" /></div>
      </div>
    </div>

    <CheckoutDialog
      :open="!!removing"
      icon="x"
      title="¿Quitar este programa?"
      keep="Mantenerlo"
      confirm="Sí, quitar"
      @dismiss="removing = null"
      @confirm="remove"
    >
      <p>Se eliminará «{{ removing?.name }}» de tu carrito. Puedes volver a agregarlo desde el catálogo.</p>
    </CheckoutDialog>
  </CheckoutShell>
</template>
