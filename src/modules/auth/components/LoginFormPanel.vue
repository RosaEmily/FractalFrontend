<script lang="ts" setup>
import {
  InputPasswordCore,
  InputTextCore,
  ButtonCore,
  MessageCore,
  HeroCore,
  ImageCore,
} from "@/shared/components";
import {
  mdiAccountSwitchOutline,
  mdiArrowRight,
  mdiDevices,
  mdiInformationOutline,
} from "@mdi/js";
import Logo from "@/assets/fractal.png";
import {
  CLASSROOM_ACCESS_NOTE,
  LOGIN_SUPPORT_EMAIL,
  type LoginVariant,
} from "../constants/login";

defineProps<{
  variant: LoginVariant;
  isClassroom: boolean;
  wrongDoor: boolean;
  messageError: string | null;
  loading: boolean;
  errors: { email?: string; password?: string };
}>();

defineEmits<{ submit: [] }>();

const email = defineModel<string>("email", { required: true });
const password = defineModel<string>("password", { required: true });
</script>

<template>
  <!-- ── Formulario ─────────────────────────────────────────────── -->
  <main
    class="bg-surface-paper px-6 py-12 sm:px-16 flex flex-col justify-center"
  >
    <div class="w-full max-w-105 mx-auto">
      <!-- El logo solo aquí cuando no hay panel de marca -->
      <ImageCore image-class="h-9 mb-8 lg:hidden" :src="Logo" />

      <span class="font-mono text-adm-xs text-secondary-400 tracking-widest">
        FORMULARIO DE ACCESO
      </span>
      <h2
        class="font-display text-[2rem] font-bold text-secondary-900 mt-2.5 mb-1.5 tracking-tight leading-none"
      >
        {{ variant.formTitle }}
      </h2>
      <p class="text-adm-md text-secondary-500 mb-7">
        {{ variant.formIntro }}
      </p>

      <!--
        Puerta equivocada: la credencial es válida pero el rol es de la otra
        zona. Se ofrece el enlace en vez de dejarlo en un 403 sin salida.
      -->
      <div
        v-if="wrongDoor"
        role="alert"
        class="mb-6 rounded-adm-md border border-line bg-surface-page p-4"
      >
        <div class="flex items-start gap-3">
          <span
            class="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-primary-500"
          >
            <HeroCore :path="mdiAccountSwitchOutline" class="size-5" />
          </span>
          <div class="min-w-0">
            <p class="text-adm-md font-semibold leading-snug text-secondary-900">
              {{ variant.wrongDoorTitle }}
            </p>
            <p class="mt-1 text-adm-sm leading-relaxed text-secondary-500">
              {{ variant.wrongDoorMessage }}
            </p>
          </div>
        </div>
        <RouterLink
          :to="{ name: variant.wrongDoorLink.to }"
          :state="{ loginEmail: email.trim() }"
          class="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-pill bg-secondary-900 px-4 py-2.5 text-adm-sm font-semibold text-white transition-colors hover:bg-secondary-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
        >
          {{ variant.wrongDoorLink.label }}
          <HeroCore :path="mdiArrowRight" class="size-3.5" />
        </RouterLink>
      </div>

      <form class="space-y-4" @submit.prevent="$emit('submit')">
        <MessageCore
          v-if="messageError"
          :text="messageError"
          severity="error"
        />
        <InputTextCore
          v-model="email"
          :label="isClassroom ? 'Correo electrónico' : 'Correo institucional'"
          required
          :placeholder="
            isClassroom ? 'tucorreo@gmail.com' : 'usuario@proyectofractal.com'
          "
          :invalid="!!errors.email"
          :message-error="errors.email"
        />
        <InputPasswordCore
          v-model="password"
          label="Contraseña"
          required
          autocomplete="current-password"
          placeholder="••••••••••••"
          :invalid="!!errors.password"
          :message-error="errors.password"
        />
        <!--
          El label va como prop, no por slot: sin `label` PrimeVue trata al
          botón como icon-only (cuadrado de ancho fijo) y, con el radio
          pill del preset, se deforma en un círculo.
        -->
        <ButtonCore
          type="submit"
          :label="isClassroom ? 'Entrar al aula' : 'Acceder al panel'"
          icon-pos="right"
          :loading="loading"
        >
          <template #icon>
            <HeroCore :path="mdiArrowRight" class="size-3.5" />
          </template>
        </ButtonCore>
      </form>

      <!-- Regla real del sistema: el login falla al superar el límite -->
      <p
        class="flex items-start gap-2 mt-3.5 text-adm-sm text-secondary-400 leading-relaxed"
      >
        <HeroCore :path="mdiDevices" class="size-3.5 shrink-0 mt-0.5" />
        Tu cuenta permite un número limitado de sesiones abiertas a la vez. Al
        llegar al límite deberás cerrar una desde otro dispositivo.
      </p>

      <div
        class="mt-6 px-3.5 py-3 bg-accent-soft border border-accent-tint rounded-adm-sm flex items-start gap-2.5"
      >
        <HeroCore
          :path="mdiInformationOutline"
          class="size-3.5 shrink-0 mt-0.5 text-primary-500"
        />
        <p class="text-adm-sm text-primary-600 leading-relaxed">
          <template v-if="isClassroom">
            {{ CLASSROOM_ACCESS_NOTE }}
          </template>
          <template v-else>
            ¿Problemas para acceder? Contacta a TI:
            <strong>{{ LOGIN_SUPPORT_EMAIL }}</strong>
          </template>
        </p>
      </div>

      <!-- El aula no tiene registro: la matrícula es la que abre la cuenta -->
      <RouterLink
        v-if="isClassroom"
        :to="{ name: 'programs' }"
        class="inline-flex items-center gap-1.5 mt-5 text-adm-sm text-primary-500 hover:opacity-70"
      >
        Ver programas y matricularme
        <HeroCore :path="mdiArrowRight" class="size-3.5" />
      </RouterLink>
    </div>
  </main>
</template>
