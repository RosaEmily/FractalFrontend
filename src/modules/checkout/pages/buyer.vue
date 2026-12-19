<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { SkeletonCore } from "@/shared/components";
import { useOnline } from "@/shared/composables/useOnline";
import { safeRequest } from "@/shared/utils/request";
import profileService from "@/modules/admin/services/auth.service";
import StepState from "../components/StepState.vue";
import CheckoutLayout from "../layouts/main.vue";
import StepLayout from "../components/StepLayout.vue";
import { useCartStore } from "../stores/useCartStore";

const router = useRouter();
const cart = useCartStore();
const profile = ref<{ first_name?: string; last_name?: string; email?: string } | null>(null);
const loading = ref(true);
const failed = ref(false);

/*
 * Se muestran los datos de la cuenta, no un formulario: el nombre y el correo
 * ya están en el perfil, y el documento —lo único que la matrícula necesita de
 * más— lo administra el centro, no el alumno.
 *
 * ⚠️ Los datos de FACTURACIÓN (boleta/factura, RUC, razón social) no se piden
 * todavía: no existe dónde guardarlos. Cuando el esquema los soporte, este es
 * el paso donde entran.
 */
onMounted(async () => {
  if (cart.isEmpty) {
    router.replace({ name: "checkout-cart" });
    return;
  }

  // Repone los totales del resumen tras una recarga directa a este paso.
  cart.ensureValidated();

  await loadProfile();
});

const online = useOnline();
watch(online, (isOnline) => {
  if (isOnline && failed.value) loadProfile();
});

async function loadProfile() {
  loading.value = true;
  failed.value = false;
  const { data } = await safeRequest(() => profileService.me(), { showAlert: false });
  profile.value = data;
  failed.value = !data;
  loading.value = false;
}
</script>

<template>
  <CheckoutLayout
    step="buyer"
    primary="Continuar al pago"
    :primary-disabled="loading || failed"
    @primary="router.push({ name: 'checkout-method' })"
  >
    <StepLayout
      :index="3"
      eyebrow="Datos del comprador"
      title="¿A nombre de quién va?"
      sub="Usaremos estos datos para registrar tu matrícula."
      @back="router.push({ name: 'checkout-cart' })"
    >
      <StepState
        v-if="failed"
        title="No pudimos cargar tus datos"
        text="Revisa tu conexión e inténtalo de nuevo."
        action="Reintentar"
        @action="loadProfile"
      />

      <div v-else class="rounded-adm-lg border border-line bg-surface-paper p-6">
        <dl class="space-y-4">
          <div>
            <dt class="font-mono text-caption tracking-[0.08em] text-secondary-400 uppercase">
              Nombre
            </dt>
            <dd class="mt-1 text-[0.938rem] font-medium text-secondary-900">
              <SkeletonCore v-if="loading" class="bg-surface-cream! rounded-adm-sm!" width="12rem" height="1.25rem" />
              <template v-else>{{ `${profile?.first_name ?? ""} ${profile?.last_name ?? ""}`.trim() || "—" }}</template>
            </dd>
          </div>
          <div>
            <dt class="font-mono text-caption tracking-[0.08em] text-secondary-400 uppercase">
              Correo
            </dt>
            <dd class="mt-1 text-[0.938rem] font-medium text-secondary-900">
              <SkeletonCore v-if="loading" class="bg-surface-cream! rounded-adm-sm!" width="14rem" height="1.25rem" />
              <template v-else>{{ profile?.email ?? "—" }}</template>
            </dd>
          </div>
        </dl>

        <p class="mt-5 border-t border-line pt-4 text-small leading-relaxed text-secondary-400">
          ¿Algún dato incorrecto? Puedes corregir tu nombre desde
          <span class="font-medium text-secondary-500">Mi cuenta</span> en el aula.
          El documento y el correo los actualiza administración.
        </p>
      </div>
    </StepLayout>
  </CheckoutLayout>
</template>
