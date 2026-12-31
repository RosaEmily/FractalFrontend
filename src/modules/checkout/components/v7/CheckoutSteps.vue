<script setup lang="ts">
import { computed } from "vue";
import CkIcon from "./CkIcon.vue";
import { stepKeys, type StepKey } from "./stepKeys";

const props = defineProps<{ now: StepKey; fail?: boolean; loggedIn: boolean }>();

/** Nombre, bajada y trazos del dibujo de cada paso. */
const ART: Record<StepKey, { title: string; sub: string; paths: string[] }> = {
  carrito: {
    title: "Carrito",
    sub: "Tus programas",
    paths: ["M20 30h25l22 78h70l18-56H52", "M80 135a9 9 0 1 0 .1 0M128 135a9 9 0 1 0 .1 0", "M92 20h34v26H92z"],
  },
  cuenta: {
    title: "Cuenta",
    sub: "Tu acceso",
    paths: ["M80 25a28 28 0 1 0 .1 0", "M30 140c0-38 22-56 50-56s50 18 50 56", "M128 72a13 13 0 1 0 .1 0M128 98v38M128 122h14M128 136h10"],
  },
  metodo: {
    title: "Método",
    sub: "Cómo pagas",
    paths: ["M15 40h130v80H15z", "M15 64h130M30 98h38", "M108 88h22v18h-22z"],
  },
  cobro: {
    title: "Cobro",
    sub: "Pagas",
    paths: ["M80 22a58 58 0 1 0 .1 0", "M96 58c-4-8-30-12-32 4s34 12 32 30-30 16-34 4", "M80 44v10M80 108v10"],
  },
  constancia: {
    title: "Constancia",
    sub: "Tu matrícula",
    paths: ["M40 20h80v120l-13-10-14 10-13-10-13 10-14-10-13 10z", "M58 52h44M58 74h44", "M62 100l12 12 26-28"],
  },
};

const items = computed(() => {
  const keys = stepKeys(props.loggedIn);
  const current = keys.indexOf(props.now);
  return keys.map((key, i) => {
    const active = i === current;
    const state = i < current
      ? "done"
      : !active ? "next" : props.fail ? "now fail" : key === "constancia" ? "done" : "now";
    return { key, ...ART[key], state, active };
  });
});
</script>

<template>
  <ol class="pg-art cp-steps" :style="{ '--c': items.length }" aria-label="Pasos de la compra">
    <li v-for="(step, i) in items" :key="step.key" :class="step.state" :aria-current="step.active ? 'step' : undefined">
      <figure :style="{ '--n': i / 3 }">
        <svg viewBox="0 0 160 160" aria-hidden="true">
          <path v-for="(d, j) in step.paths" :key="j" class="d" :style="{ '--i': j }" pathLength="1" :d="d" />
        </svg>
        <figcaption>
          <b>
            <i>
              <CkIcon v-if="step.state === 'done'" name="ok" />
              <template v-else>{{ fail && step.active ? "!" : i + 1 }}</template>
            </i>{{ step.title }}<span class="vh">{{ step.state === "done" ? ", completado" : step.active ? (fail ? ", con problema" : ", paso actual") : "" }}</span>
          </b>
          <span>{{ step.sub }}</span>
        </figcaption>
      </figure>
    </li>
  </ol>
</template>
