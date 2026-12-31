<script setup lang="ts">
import CkIcon, { type CkIconName } from "./CkIcon.vue";
import OfferThumb from "./OfferThumb.vue";

/** Comprobante con sello. Cada dato que no llega simplemente no se pinta. */
defineProps<{
  tone: "ok" | "wait" | "bad";
  title: string;
  amount?: string | null;
  tiles?: { label: string; value: string; icon: CkIconName; wide?: boolean }[];
  lines?: { name: string; kind: string; image?: string | null; price?: string | null }[];
  tax?: { base: string; igv: string; rate: number } | null;
}>();

const STAMP = { ok: "PAGADO", bad: "RECHAZADO", wait: "POR CONFIRMAR" } as const;
const HEAD_ICON = { ok: "ok", bad: "x", wait: "clock" } as const;
</script>

<template>
  <article class="cp-ticket" :class="tone">
    <header>
      <div class="tk-blocks" aria-hidden="true"><i v-for="n in 6" :key="n" /></div>
      <p class="tk-brand">Fractal Studio<span>Comprobante de pago</span></p>
      <h2><i><CkIcon :name="HEAD_ICON[tone]" /></i>{{ title }}</h2>
      <strong v-if="amount">{{ amount }}</strong>
      <p class="tk-stamp" aria-hidden="true"><span>{{ STAMP[tone] }}</span></p>
    </header>
    <div class="tk-tear" aria-hidden="true" />
    <dl class="tk-meta">
      <div v-for="tile in tiles" :key="tile.label" :class="{ wide: tile.wide }">
        <i aria-hidden="true"><CkIcon :name="tile.icon" /></i>
        <dt>{{ tile.label }}</dt>
        <dd>{{ tile.value }}</dd>
      </div>
    </dl>
    <template v-if="lines?.length">
      <div class="tk-items">
        <h3>Lo que te llevas <span>{{ lines.length }}</span></h3>
        <ul>
          <li v-for="(line, i) in lines" :key="i" :style="{ '--k': i }">
            <OfferThumb :src="line.image" />
            <div><b>{{ line.name }}</b><small>{{ line.kind }}</small></div>
            <em v-if="line.price">{{ line.price }}</em>
          </li>
        </ul>
      </div>
      <template v-if="tax">
        <dl class="tk-tax">
          <div><dt>Base imponible</dt><dd>{{ tax.base }}</dd></div>
          <div><dt>IGV ({{ tax.rate }}%)</dt><dd>{{ tax.igv }}</dd></div>
        </dl>
      </template>
      <p v-if="amount" class="tk-total"><span>Total cobrado</span><b>{{ amount }}</b></p>
      <p class="tk-note">No es boleta ni factura.</p>
    </template>
  </article>
</template>
