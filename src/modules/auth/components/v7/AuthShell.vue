<script setup lang="ts">
/**
 * Marco de las pantallas de acceso: logo (vuelve a la home), titular con el
 * edificio y el carnet donde cada pantalla pone su contenido. Sin cabecera
 * pública.
 */
import { computed, onMounted, ref, useTemplateRef } from "vue";
import AuthBuilding from "./AuthBuilding.vue";
import { DOORS } from "../../constants/doors";
import type { LoginVariantKey } from "../../constants/login";
import logo from "@/assets/fractal.png";
import logoLight from "@/assets/fractal-claro.png";
import "@/modules/landing/components/home/base.css";
import "./access.css";
import "./carnet.css";

const props = defineProps<{ door: LoginVariantKey; solo?: boolean; done?: boolean }>();

const content = computed(() => DOORS[props.door]);

const card = useTemplateRef<HTMLElement>("card");
const view = useTemplateRef<HTMLElement>("view");
const cardEl = ref<HTMLElement | null>(null);
const viewEl = ref<HTMLElement | null>(null);
onMounted(() => {
  cardEl.value = card.value;
  viewEl.value = view.value;
});
</script>

<template>
  <div class="hv7">
    <div id="split" class="lm" :class="{ solo }" :data-door="door">
      <header class="lm-top">
        <RouterLink class="lm-logo" :to="{ name: 'home' }" aria-label="Ir al inicio">
          <img :src="logo" alt="Fractal Studio" class="lg-o" />
          <img :src="logoLight" alt="Fractal Studio" class="lg-c" />
        </RouterLink>
      </header>
      <section class="lm-scene">
        <h1 :key="door" id="title">
          <span>{{ content.headline[0] }}</span> <span class="hi">{{ content.headline[1] }}<i>.</i></span>
        </h1>
        <p class="lm-intro">{{ content.intro }}</p>
        <AuthBuilding v-if="cardEl && viewEl" :door="door" :names="content.levels" :card="cardEl" :view="viewEl" />
        <ul class="sr-only" aria-label="Qué hay dentro">
          <li v-for="level in content.levels" :key="level">{{ level }}</li>
        </ul>
      </section>
      <div class="lm-main">
        <div ref="card" class="acc-card acc-carnet" :class="{ ok: done }">
          <div class="acc-band">Fractal Studio</div>
          <span class="acc-pass">{{ content.pass }}</span>
          <div id="view" ref="view">
            <slot />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
