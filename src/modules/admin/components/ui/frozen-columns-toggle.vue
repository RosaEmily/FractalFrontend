<script setup lang="ts">
import { mdiDockLeft, mdiDockRight } from "@mdi/js";
import { HeroCore } from "@/shared/components";
import { NARROW_SCREEN } from "@/shared/components/ui/grid/constants";
import { useMediaQuery } from "@/shared/composables/useMediaQuery";
import { useToastStore } from "@/shared/stores/useToastStore";
import {
  type FrozenSide,
  useFrozenColumns,
} from "@/shared/components/ui/grid/composables/use-frozen-columns";

/**
 * Fijar columnas: un botón por lado. Activo = relleno oscuro con el icono
 * blanco; suelto = blanco con el icono tenue. Al pulsar se avisa con un toast,
 * porque el cambio solo se nota cuando la tabla hace scroll horizontal.
 */
const { frozen, toggle } = useFrozenColumns();
const toastStore = useToastStore();
// En pantallas angostas las acciones nunca se fijan: su botón no haría nada.
const isNarrow = useMediaQuery(NARROW_SCREEN);

const SIDES: { side: FrozenSide; icon: string; name: string }[] = [
  { side: "left", icon: mdiDockLeft, name: "la selección" },
  { side: "right", icon: mdiDockRight, name: "las acciones" },
];

const label = (side: FrozenSide, name: string) =>
  `${frozen[side] ? "Soltar" : "Fijar"} ${name}`;

const onToggle = (side: FrozenSide, name: string) => {
  toggle(side);
  toastStore.showToastSuccess({
    summary: frozen[side] ? "Columna fija" : "Columna suelta",
    detail: frozen[side]
      ? `Se fijó ${name}: quedan visibles al hacer scroll.`
      : `Se soltó ${name}: se mueven con la tabla.`,
  });
};
</script>

<template>
  <div
    class="adm-pin-group"
    role="group"
    aria-label="Fijar columnas al hacer scroll"
  >
    <button
      v-for="item in isNarrow ? SIDES.slice(0, 1) : SIDES"
      :key="item.side"
      type="button"
      class="adm-pin-btn"
      :aria-pressed="frozen[item.side]"
      :aria-label="label(item.side, item.name)"
      :title="label(item.side, item.name)"
      @click="onToggle(item.side, item.name)"
    >
      <HeroCore :path="item.icon" size="16" />
    </button>
  </div>
</template>
