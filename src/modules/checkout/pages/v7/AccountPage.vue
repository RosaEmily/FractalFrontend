<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useSiteContact } from "@/modules/landing/composables/useSiteContact";
import { hasSession } from "@/shared/utils/session";
import CheckoutIntro from "../../components/v7/CheckoutIntro.vue";
import CheckoutShell from "../../components/v7/CheckoutShell.vue";
import CkIcon from "../../components/v7/CkIcon.vue";
import OfferThumb from "../../components/v7/OfferThumb.vue";
import OrderPanel from "../../components/v7/OrderPanel.vue";
import { useCartStore } from "../../stores/useCartStore";
import { formatMoney } from "../../utils/money";

const router = useRouter();
const cart = useCartStore();
const { advisorHref } = useSiteContact();

const STEPS = [
  ["Escríbenos", "Cuéntanos qué programas quieres llevar."],
  ["Creamos tu acceso", "Registramos tus datos y tu documento."],
  ["Entra y paga", "Vuelve aquí e inicia sesión con tu correo."],
];

onMounted(() => {
  if (hasSession("classroom")) return router.replace({ name: "checkout-method" });
  if (cart.isEmpty) return router.replace({ name: "checkout-cart" });
  cart.ensureValidated();
});

/* El mismo login del aula; `redirect` trae de vuelta con el carrito intacto. */
const goLogin = () => router.push({ name: "classroom-login", query: { redirect: "/checkout/pago" } });

const waiting = computed(() => !cart.lines.length && !cart.validateFailed);
const extra = computed(() => cart.lines.length - 3);
const access = computed(() =>
  advisorHref(`Hola, es mi primera compra y necesito mi acceso: ${cart.lines.map((l) => l.name).join(", ")}`),
);
</script>

<template>
  <CheckoutShell view="cuenta" step="cuenta" :bar="{ primary: 'Iniciar sesión' }" @primary="goLogin">
    <template #intro="{ loggedIn }">
      <CheckoutIntro
        step="cuenta"
        title="Entra y"
        accent="continúa"
        :logged-in="loggedIn"
        :back="{ label: 'Carrito', name: 'checkout-cart' }"
      >
        Con tu cuenta entras al aula virtual y guardas tus certificados.
      </CheckoutIntro>
    </template>

    <div class="cp-grid gate">
      <div class="cp-col">
        <div class="cp-doors">
          <div class="cp-doors-in">
            <section class="cp-door mine" aria-labelledby="door-a">
              <h2 id="door-a"><span class="ic"><CkIcon name="user" /></span>Ya tengo cuenta</h2>
              <p>Entra con el correo con el que te matriculaste y sigues directo al pago.</p>
              <button type="button" class="btn cp-main cp-pay" @click="goLogin">Iniciar sesión y continuar<CkIcon name="go" /></button>
              <div v-if="waiting" class="cp-wait-cart">
                <i class="sk" style="width: 9rem; height: 3.5rem" /><i class="sk" style="width: 12rem; height: 2rem" />
              </div>
              <div v-else-if="cart.lines.length" class="cp-stack">
                <ul aria-hidden="true">
                  <li v-for="(line, i) in cart.lines.slice(0, 3)" :key="line.offerId" :style="{ '--k': i }">
                    <OfferThumb :src="line.imageUrl" />
                  </li>
                  <li v-if="extra > 0" class="more" style="--k: 3">+{{ extra }}</li>
                </ul>
                <p>
                  <span>{{ cart.lines.length === 1 ? "1 programa te espera" : `${cart.lines.length} programas te esperan` }}</span>
                  <b>{{ cart.totals ? formatMoney(cart.totals.total, cart.currency) : "—" }}</b>
                </p>
              </div>
            </section>
            <section class="cp-door new" aria-labelledby="door-b">
              <h2 id="door-b"><span class="ic"><CkIcon name="chat" /></span>Es mi primera compra</h2>
              <p>Tu acceso se crea con tu matrícula. Te acompañamos:</p>
              <ol>
                <li v-for="([title, text], i) in STEPS" :key="title" :style="{ '--k': i }"><b>{{ title }}</b><span>{{ text }}</span></li>
              </ol>
              <a class="btn cp-line cp-pay" :href="access" target="_blank" rel="noopener noreferrer">Pedir mi acceso por WhatsApp<CkIcon name="go" /></a>
            </section>
          </div>
        </div>
        <p class="soft cp-keep"><CkIcon name="lock" /> Tu carrito se conserva mientras no cierres esta pestaña.</p>
      </div>
      <div class="cp-side"><OrderPanel /></div>
    </div>
  </CheckoutShell>
</template>
