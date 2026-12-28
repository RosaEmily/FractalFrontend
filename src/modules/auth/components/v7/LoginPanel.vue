<script setup lang="ts">
/** Formulario de ingreso dentro del carnet, con la ayuda en su reverso. */
import { computed, nextTick, ref, useTemplateRef, watch } from "vue";
import AuthIcon from "./AuthIcon.vue";
import AuthHead from "./AuthHead.vue";
import AuthField from "./AuthField.vue";
import AuthAlert from "./AuthAlert.vue";
import { DOORS } from "../../constants/doors";
import { LOGIN_SUPPORT_EMAIL, type LoginVariant } from "../../constants/login";
import { toAuthAlert, type AuthFailure } from "../../utils/auth-alert";

const props = defineProps<{
  variant: LoginVariant;
  wrongDoor: boolean;
  messageError: string | null;
  failure: AuthFailure | null;
  loading: boolean;
  errors: { email?: string; password?: string };
}>();

defineEmits<{ submit: [] }>();

const email = defineModel<string>("email", { required: true });
const password = defineModel<string>("password", { required: true });

const door = computed(() => DOORS[props.variant.zone]);
const isClassroom = computed(() => props.variant.zone === "classroom");

const alert = computed(() =>
  props.messageError
    ? toAuthAlert("login", { ...props.failure, message: props.messageError }, navigator.onLine)
    : null,
);
const badCredentials = computed(() => alert.value?.icon === "key");

const helpOpen = ref(false);
const sheet = useTemplateRef<HTMLElement>("sheet");
const helpButton = useTemplateRef<HTMLButtonElement>("helpButton");

/** La hoja tapa la tarjeta: lo de debajo queda inerte y el foco va y vuelve. */
const toggleHelp = async (open: boolean) => {
  helpOpen.value = open;
  await nextTick();
  const target = open ? sheet.value?.querySelector("button") : helpButton.value;
  target?.focus({ preventScroll: true });
};

watch(() => props.variant.zone, () => (helpOpen.value = false));
</script>

<template>
  <AuthHead :icon="door.icon" :title="door.title" :inert="helpOpen">{{ door.formIntro }}</AuthHead>

  <!-- Credencial válida con el rol de la otra zona: se ofrece el enlace. -->
  <div v-if="wrongDoor" id="wrong" class="acc-wrong" role="alert" :inert="helpOpen">
    <div>
      <span class="acc-badge mini"><AuthIcon name="swap" /></span>
      <span><b>{{ variant.wrongDoorTitle }}</b><small>{{ variant.wrongDoorMessage }}</small></span>
    </div>
    <RouterLink class="acc-dark" :to="{ name: variant.wrongDoorLink.to }" :state="{ loginEmail: email.trim() }">
      {{ door.wrongDoorCta }}<AuthIcon name="go" />
    </RouterLink>
  </div>

  <form novalidate :inert="helpOpen" @submit.prevent="$emit('submit')">
    <AuthAlert :alert="alert" :message="messageError" />
    <AuthField
      v-model="email"
      name="email"
      :label="door.emailLabel"
      :placeholder="door.emailPlaceholder"
      autocomplete="email"
      inputmode="email"
      :error="errors.email"
      :invalid="badCredentials"
    />
    <AuthField
      v-model="password"
      name="password"
      type="password"
      label="Contraseña"
      placeholder="Ingresa tu contraseña"
      autocomplete="current-password"
      :error="errors.password"
      :invalid="badCredentials"
    >
      <RouterLink class="acc-link brick acc-forgot" :to="{ name: variant.forgotRoute }" :state="{ loginEmail: email.trim() }">
        <AuthIcon name="key" />Recuperar contraseña
      </RouterLink>
    </AuthField>
    <slot name="captcha" />
    <button id="send" type="submit" class="acc-send" :class="{ busy: loading }" :disabled="loading">
      {{ door.cta }}<span><AuthIcon name="go" /></span>
    </button>
  </form>

  <div class="lm-foot" :inert="helpOpen">
    <RouterLink v-if="isClassroom" class="acc-tile" :to="{ name: 'programs' }">
      <AuthIcon name="school" /><span><b>Ver programas</b><small>Cursos y carreras</small></span><AuthIcon name="go" class="acc-arr" />
    </RouterLink>
    <button
      ref="helpButton"
      type="button"
      class="acc-tile acc-help"
      :aria-expanded="helpOpen"
      aria-controls="help"
      @click="toggleHelp(true)"
    >
      <AuthIcon name="info" /><span><b>{{ door.helpTile[0] }}</b><small>{{ door.helpTile[1] }}</small></span><AuthIcon name="go" class="acc-arr" />
    </button>
  </div>

  <div
    id="help"
    ref="sheet"
    class="acc-sheet"
    role="dialog"
    aria-labelledby="help-h"
    :hidden="!helpOpen"
    @keydown.esc="toggleHelp(false)"
  >
    <div class="acc-sheet-top">
      <h3 id="help-h">{{ door.helpTitle }}</h3>
      <button type="button" aria-label="Cerrar la ayuda" @click="toggleHelp(false)"><AuthIcon name="close" /></button>
    </div>
    <ul>
      <li v-for="item in door.help" :key="item.title">
        <span><AuthIcon :name="item.icon" /></span>
        <div><b>{{ item.title }}</b><p>{{ item.text }}</p></div>
      </li>
    </ul>
    <div class="acc-sheet-act">
      <RouterLink v-if="isClassroom" class="acc-send" :to="{ name: 'programs' }">{{ door.helpAction.label }}</RouterLink>
      <a v-else class="acc-send" :href="`mailto:${LOGIN_SUPPORT_EMAIL}`">{{ door.helpAction.label }}</a>
      <small v-if="door.helpAction.note">{{ door.helpAction.note }}</small>
    </div>
  </div>
</template>
