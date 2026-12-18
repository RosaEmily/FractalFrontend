<script setup lang="ts">
/**
 * Verificación pública de un certificado. Se llega desde el QR del documento
 * (`/verificar/CODIGO`) o escribiendo el código en `/verificar`.
 */
import { computed, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { mdiAlertOctagonOutline, mdiCloseOctagonOutline, mdiShieldCheckOutline } from "@mdi/js";
import { HeroCore, SkeletonCore } from "@/shared/components";
import { isUncertainFailure, safeRequest } from "@/shared/utils/request";
import LandingLayout from "../layouts/LandingLayout.vue";
import VerifyCard from "../components/certificate-verify/verify-card.vue";
import CodeSearch from "../components/certificate-verify/code-search.vue";
import { certificateVerifyService } from "../services/certificate-verify.service";
import type { CertificateVerifyDTO } from "../dto/certificate-verify.dto";

const route = useRoute();
const certificate = ref<CertificateVerifyDTO | null>(null);
const loading = ref(false);
/** Falló la conexión: no es lo mismo que "el certificado no existe". */
const failed = ref(false);
let loadVersion = 0;

const code = computed(() => String(route.params.code ?? "").trim());

const load = async (value: string) => {
  const version = ++loadVersion;
  certificate.value = null;
  failed.value = false;
  if (!value) return;
  loading.value = true;
  const { data, error } = await safeRequest(() => certificateVerifyService.get(value), {
    showAlert: false,
  });
  if (version !== loadVersion) return;
  certificate.value = data;
  failed.value = !!error && isUncertainFailure(error);
  loading.value = false;
};

watch(code, load, { immediate: true });
</script>

<template>
  <LandingLayout>
    <section class="min-h-[60vh] bg-surface-page px-4 py-12 sm:px-6 md:py-20">
      <div class="mx-auto max-w-2xl">
        <div class="mb-8 text-center">
          <span class="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-surface-cream text-primary-600">
            <HeroCore :path="mdiShieldCheckOutline" size="26" />
          </span>
          <p class="font-mono text-adm-xs uppercase tracking-widest text-secondary-400">
            Verificación de certificados
          </p>
          <h1 v-if="!code" class="mt-2 font-display text-3xl font-bold text-secondary-900">
            Comprueba la autenticidad de un certificado
          </h1>
          <p v-if="!code" class="mt-2 text-secondary-500">
            Ingresa el código que figura en el documento, o escanea su código QR.
          </p>
        </div>

        <div v-if="loading" aria-busy="true">
          <SkeletonCore class="bg-surface-sand!" border-radius="0.75rem" height="20rem" />
        </div>

        <div
          v-else-if="certificate && !certificate.valid"
          class="rounded-xl border border-danger-line bg-surface-paper p-8 text-center shadow-md"
          role="alert"
        >
          <HeroCore :path="mdiAlertOctagonOutline" size="40" class="mx-auto mb-3 text-danger-DEFAULT" />
          <h2 class="mb-2 font-display text-xl font-bold text-danger-deep">Certificado anulado</h2>
          <p class="mb-1 text-secondary-500">
            El certificado <span class="font-mono font-bold text-secondary-900">{{ certificate.code }}</span>
            existió, pero {{ certificate.issuer }} lo anuló y ya no tiene validez.
          </p>
          <p class="text-adm-sm text-secondary-400">
            Si crees que es un error, contacta a {{ certificate.issuer }}.
          </p>
        </div>

        <VerifyCard v-else-if="certificate" :certificate="certificate" />

        <div
          v-else-if="failed"
          class="rounded-xl border border-line bg-surface-paper p-8 text-center shadow-md"
          role="alert"
        >
          <h2 class="mb-2 font-display text-xl font-bold text-secondary-900">No pudimos verificar el certificado</h2>
          <p class="mb-4 text-secondary-500">
            Hubo un problema de conexión. Esto no significa que el certificado sea inválido.
          </p>
          <button
            type="button"
            class="rounded-full bg-primary-500 px-5 py-2 text-sm font-semibold text-white hover:bg-primary-600"
            @click="load(code)"
          >
            Reintentar
          </button>
        </div>

        <div
          v-else-if="code"
          class="rounded-xl border border-danger-line bg-surface-paper p-8 text-center shadow-md"
          role="alert"
        >
          <HeroCore :path="mdiCloseOctagonOutline" size="40" class="mx-auto mb-3 text-danger-DEFAULT" />
          <h2 class="mb-2 font-display text-xl font-bold text-secondary-900">No encontramos este certificado</h2>
          <p class="mb-1 text-secondary-500">
            El código <span class="font-mono font-bold text-secondary-900">{{ code }}</span> no corresponde a un
            certificado vigente.
          </p>
          <p class="text-adm-sm text-secondary-400">
            Revisa que esté completo, sin espacios. Si el documento es real y no se valida, contacta a Fractal Studio.
          </p>
        </div>

        <div class="mt-8">
          <p v-if="code" class="mb-3 text-center text-adm-sm font-semibold text-secondary-500">
            Verificar otro certificado
          </p>
          <CodeSearch :key="code" :initial="''" />
        </div>

        <p class="mt-6 text-center text-adm-xs text-secondary-400">
          Por privacidad solo se muestra el nombre y la inicial del apellido.
          <RouterLink to="/contact" class="font-semibold text-primary-500 hover:underline">Contacto</RouterLink>
        </p>
      </div>
    </section>
  </LandingLayout>
</template>
