<script setup lang="ts">
/** Con la sesión abierta y más de un rol: con cuál entrar. */
import { onMounted, useTemplateRef } from "vue";
import AuthIcon from "./AuthIcon.vue";
import AuthHead from "./AuthHead.vue";
import { CLASSROOM_ROLE_CARDS } from "../../constants/doors";

defineProps<{ roles: string[] }>();
defineEmits<{ choose: [role: string] }>();

const list = useTemplateRef<HTMLElement>("list");
onMounted(() => list.value?.querySelector("button")?.focus({ preventScroll: true }));
</script>

<template>
  <AuthHead icon="swap" title="Elige cómo entrar">
    Tienes más de un rol. Puedes cambiar después sin volver a iniciar sesión.
  </AuthHead>
  <div ref="list" class="acc-roles">
    <button v-for="role in roles" :key="role" type="button" @click="$emit('choose', role)">
      <span class="acc-badge mini"><AuthIcon :name="CLASSROOM_ROLE_CARDS[role]?.icon ?? 'school'" /></span>
      <span><b>{{ CLASSROOM_ROLE_CARDS[role]?.label ?? role }}</b><small>{{ CLASSROOM_ROLE_CARDS[role]?.text }}</small></span>
      <AuthIcon name="chev" class="chev" />
    </button>
  </div>
</template>
