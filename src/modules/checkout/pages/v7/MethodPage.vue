<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { useOnline } from "@/shared/composables/useOnline";
import BrandMark from "../../components/v7/BrandMark.vue";
import CheckoutIntro from "../../components/v7/CheckoutIntro.vue";
import CheckoutShell from "../../components/v7/CheckoutShell.vue";
import CkIcon from "../../components/v7/CkIcon.vue";
import OrderPanel from "../../components/v7/OrderPanel.vue";
import { useNotice } from "../../composables/v7/useNotice";
import { usePaymentMethods } from "../../composables/v7/usePaymentMethods";
import { useCartStore } from "../../stores/useCartStore";

const router = useRouter();
const cart = useCartStore();
const { show } = useNotice();
const { methods, loading, failed, load } = usePaymentMethods();

const selected = ref<number | null>(null);
const checking = ref(false);
const method = computed(() => methods.value.find((m) => m.id === selected.value) ?? null);

const CARD_BRANDS = ["visa", "mastercard", "amex", "diners"];
/* Solo lo que ocurre de verdad mientras el cobro es simulado. */
const HOW = ["Escribes el código de seguridad", "Registras tu matrícula", "Ves tu constancia y se activa tu acceso"];

// Preselecciona el primero: negocio ya decidió el orden con `sort_order`.
watch(methods, (list) => {
  if (!list.some((m) => m.id === selected.value)) selected.value = list[0]?.id ?? null;
});

const online = useOnline();
watch(online, (isOnline) => {
  if (isOnline && failed.value) load();
});

onMounted(async () => {
  if (cart.isEmpty) return router.replace({ name: "checkout-cart" });
  cart.ensureValidated();
  await load();
});

const next = async () => {
  if (!selected.value || checking.value) return;

  // Revalida antes de avanzar: el cupo pudo llenarse mientras elegía.
  checking.value = true;
  let ok = false;
  try {
    ok = await cart.validate();
  } catch {
    checking.value = false;
    return show("No pudimos validar tu carrito. Inténtalo de nuevo.");
  }
  checking.value = false;

  if (!ok && cart.validateFailed) return show("No pudimos validar tu carrito. Inténtalo de nuevo.");
  if (!ok) {
    show("Revisa tu carrito: hay programas que ya no se pueden comprar.");
    return router.push({ name: "checkout-cart" });
  }
  router.push({ name: "checkout-pay", query: { method: String(selected.value) } });
};

const ready = computed(() => !loading.value && !!selected.value);
const bar = computed(() => ({
  primary: ready.value ? "Continuar al cobro" : "Selecciona un método",
  off: !ready.value,
  busy: checking.value,
  method: method.value?.type === "card" ? "Tarjeta" : method.value?.name,
}));
</script>

<template>
  <CheckoutShell view="pago" step="metodo" :busy="loading" :bar="bar" @primary="next">
    <template #intro="{ loggedIn }">
      <CheckoutIntro
        step="metodo"
        title="Elige"
        accent="cómo pagar"
        :logged-in="loggedIn"
        :back="{ label: 'Carrito', name: 'checkout-cart' }"
      >
        Aún no se cobra nada: el pago se hace en el siguiente paso.
      </CheckoutIntro>
    </template>

    <div class="cp-grid">
      <div class="cp-col">
        <template v-if="loading">
          <div class="cp-methods" role="status" aria-label="Cargando métodos de pago">
            <div v-for="n in 4" :key="n" class="cp-method">
              <i class="sk round" style="width: 1.4rem; height: 1.4rem" />
              <span class="txt"><i class="sk" style="width: 12rem; height: 1.1rem" /><i class="sk" style="width: 16rem; height: 0.85rem" /></span>
              <span class="marks"><i class="sk" style="width: 4rem; height: 1.6rem" /></span>
            </div>
          </div>
        </template>
        <div v-else-if="failed" class="cp-card cp-state" role="alert">
          <span class="ic"><CkIcon name="alert" /></span>
          <h2>No pudimos cargar los métodos de pago</h2>
          <p>Revisa tu conexión e inténtalo de nuevo.</p>
          <button type="button" class="btn cp-line" @click="load">Reintentar<CkIcon name="re" /></button>
        </div>
        <div v-else-if="!methods.length" class="cp-card cp-state" role="status">
          <span class="ic"><CkIcon name="card" /></span>
          <h2>Aún no hay métodos de pago disponibles</h2>
          <p>Inténtalo de nuevo en unos minutos o contacta a soporte.</p>
          <button type="button" class="btn cp-line" @click="load">Actualizar<CkIcon name="re" /></button>
        </div>
        <template v-else>
          <fieldset class="cp-methods">
            <legend class="vh">Método de pago</legend>
            <label v-for="(item, i) in methods" :key="item.id" class="cp-method" :style="{ '--k': i }">
              <input v-model="selected" type="radio" name="payment-method" :value="item.id" />
              <span class="txt"><b>{{ item.name }}</b><small>{{ item.description }}</small></span>
              <span class="marks">
                <BrandMark v-for="brand in item.type === 'card' ? CARD_BRANDS : [item.name]" :key="brand" :name="brand" />
              </span>
            </label>
          </fieldset>
          <div v-if="method" :key="method.id" class="cp-card cp-how">
            <h2>Qué pasa al pagar con {{ method.name }}</h2>
            <ol><li v-for="text in HOW" :key="text">{{ text }}</li></ol>
          </div>
        </template>
      </div>
      <div class="cp-side"><OrderPanel /></div>
    </div>
  </CheckoutShell>
</template>
