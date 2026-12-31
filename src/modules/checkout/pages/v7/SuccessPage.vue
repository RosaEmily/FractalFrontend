<script setup lang="ts">
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import studentService from "@/modules/classroom/services/student.service";
import { useSiteContact } from "@/modules/landing/composables/useSiteContact";
import { useAsyncLoad } from "@/shared/composables/useAsyncLoad";
import CheckoutIntro from "../../components/v7/CheckoutIntro.vue";
import CheckoutShell from "../../components/v7/CheckoutShell.vue";
import CheckoutVoucher from "../../components/v7/CheckoutVoucher.vue";
import CkIcon, { type CkIconName } from "../../components/v7/CkIcon.vue";
import { moneyByCode } from "../../composables/v7/money";

const route = useRoute();
const router = useRouter();
const { advisorHref } = useSiteContact();

/** El id de la matrícula es el número de pedido. */
const enrollmentId = route.query.enrollment as string | undefined;

/* La URL no prueba nada: solo lo que devuelve la API (pagadas y propias). */
const { data: enrollment, loading, run } = useAsyncLoad(
  // `background`: un 5xx se avisa aquí, sin salir a /500 justo después de cobrar.
  () => studentService.enrollment(enrollmentId!, { background: true }),
  { showAlert: false },
);
if (enrollmentId && /^\d+$/.test(enrollmentId)) run();
else router.replace({ name: "checkout-cart" });

const state = computed(() => (loading.value ? "verificando" : enrollment.value ? "ok" : "no"));

const currency = computed(() => enrollment.value?.payment?.currency ?? enrollment.value?.totals?.currency);
const paidTotal = computed(() => enrollment.value?.payment?.total ?? enrollment.value?.totals?.total);
const amount = computed(() => (paidTotal.value === undefined ? null : moneyByCode(paidTotal.value, currency.value)));

const tiles = computed(() => {
  const payment = enrollment.value?.payment;
  const out: { label: string; value: string; icon: CkIconName; wide?: boolean }[] = [];
  if (payment?.paidAt) {
    const date = new Date(payment.paidAt).toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short" });
    out.push({ label: "Fecha y hora", value: date, icon: "clock" });
  }
  if (payment?.methodName) out.push({ label: "Método", value: payment.methodName, icon: "lock" });
  if (payment?.operationNumber) out.push({ label: "N.º de operación", value: payment.operationNumber, icon: "ok", wide: true });
  out.push({ label: "Matrícula", value: `#${enrollmentId}`, icon: "ok" });
  return out;
});

const KIND = { course: "Curso individual", learning_path: "Línea de carrera" } as const;
/* Sin líneas en la respuesta, se listan los programas de la matrícula sin precio. */
const lines = computed(
  () =>
    enrollment.value?.lines?.map((line) => ({
      name: line.name ?? "Programa",
      kind: KIND[line.type],
      image: line.imageUrl,
      price: moneyByCode(line.price, currency.value),
    })) ??
    enrollment.value?.summary.offers.map((offer) => ({
      name: offer.name,
      kind: `${offer.count} ${offer.count === 1 ? "curso" : "cursos"}`,
    })),
);

const tax = computed(() => {
  const totals = enrollment.value?.totals;
  if (!totals) return null;
  return {
    base: moneyByCode(totals.base, currency.value),
    igv: moneyByCode(totals.igv, currency.value),
    rate: Math.round(totals.igvRate * 100),
  };
});
</script>

<template>
  <CheckoutShell view="exito" step="constancia" :fail="state === 'no'" :busy="state === 'verificando'">
    <template #intro="{ loggedIn }">
      <CheckoutIntro v-if="state === 'ok'" step="constancia" title="Matrícula" accent="registrada" :logged-in="loggedIn">
        Guardamos tu matrícula <strong>#{{ enrollmentId }}</strong> y te enviamos los datos a tu correo.
      </CheckoutIntro>
      <CheckoutIntro v-else-if="state === 'verificando'" eyebrow="Un momento" title="Verificando tu" accent="matrícula" :logged-in="loggedIn">
        Estamos confirmando tu compra.
      </CheckoutIntro>
      <CheckoutIntro v-else eyebrow="Sin confirmar" title="No pudimos verificar" accent="tu matrícula" :logged-in="loggedIn">
        Revisa tus cursos en el aula antes de intentar pagar de nuevo.
      </CheckoutIntro>
    </template>

    <div v-if="state === 'verificando'" class="cp-grid">
      <div class="cp-col">
        <div class="cp-card" role="status">
          <i class="sk" style="width: 100%; height: 4rem" />
          <i class="sk" style="width: 100%; height: 1rem" />
          <i class="sk" style="width: 100%; height: 1rem" />
          <i class="sk" style="width: 70%; height: 1rem" />
          <span class="vh">Verificando tu matrícula…</span>
        </div>
      </div>
      <div class="cp-side">
        <div class="cp-card"><i class="sk pill" style="width: 100%; height: 3rem" /><i class="sk pill" style="width: 100%; height: 3rem" /></div>
      </div>
    </div>

    <div v-else-if="state === 'no'" class="cp-card cp-state" role="alert">
      <span class="ic"><CkIcon name="alert" /></span>
      <h2>No pudimos verificar tu matrícula</h2>
      <p>Revisa tus cursos en el aula antes de intentar pagar de nuevo.</p>
      <div class="cp-actions">
        <button type="button" class="btn cp-main" @click="run()">Reintentar<CkIcon name="re" /></button>
        <button type="button" class="btn cp-line" @click="router.push({ name: 'classroom-home' })">Ir al aula<CkIcon name="go" /></button>
      </div>
    </div>

    <div v-else class="cp-grid">
      <div class="cp-col">
        <CheckoutVoucher tone="ok" title="Cobro aprobado" :amount="amount" :tiles="tiles" :lines="lines" :tax="tax" />
      </div>
      <div class="cp-side">
        <div class="cp-sum">
          <header><span>Tu acceso ya está activo</span></header>
          <p>Tus cursos ya aparecen en el aula virtual: entra cuando quieras con tu correo.</p>
          <button type="button" class="btn white" @click="router.push({ name: 'classroom-home' })">Ir al aula<CkIcon name="go" /></button>
          <button type="button" class="btn cp-ghost" @click="router.push({ name: 'programs' })">Ver más programas</button>
        </div>
        <div class="cp-card cp-help">
          <CkIcon name="chat" />
          <p>¿Tienes dudas? <a class="cp-link" :href="advisorHref('Hola, tengo una duda sobre mi matrícula')" target="_blank" rel="noopener noreferrer">Escríbenos</a></p>
        </div>
      </div>
    </div>
  </CheckoutShell>
</template>
