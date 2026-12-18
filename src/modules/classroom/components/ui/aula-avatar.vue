<script setup lang="ts">
import { computed, ref, watch } from "vue";

/**
 * Avatar de iniciales del aula (`AulaAvatar`, aula/shell.jsx:78).
 *
 * ⚠️ NO es `AvatarCell` del admin: ese pinta todas las iniciales en el mismo
 * naranja, y el aula ROTA seis colores por posición en la lista. Con 10 filas
 * de alumnos el color es lo que distingue una de otra de un vistazo.
 */
const props = withDefaults(
  defineProps<{
    name: string;
    /** Posición en la lista: de ahí sale el color. */
    index?: number;
    size?: number;
    /** Foto de perfil. Si falta o falla, caen las iniciales. */
    photo?: string | null;
  }>(),
  { index: 0, size: 32, photo: null },
);

/*
 * La URL puede estar caída o el archivo borrado. Sin esto quedaría el icono de
 * imagen rota, que se ve peor que no tener foto — mismo criterio que
 * `AvatarCell` del admin.
 */
const failed = ref(false);

// Una foto nueva merece otro intento.
watch(
  () => props.photo,
  () => (failed.value = false),
);

const showPhoto = computed(() => !!props.photo && !failed.value);

/*
 * Seis acentos rotativos. Van como clases literales (fondo al 12% + texto) para
 * que Tailwind las genere. El diseño usa además un violeta y un rosa que el
 * tema no tiene: se sustituyen por los tonos existentes más cercanos.
 */
const ACCENTS = [
  "bg-primary-500/12 text-primary-500",
  "bg-info-DEFAULT/12 text-info-DEFAULT",
  "bg-success-DEFAULT/12 text-success-DEFAULT",
  "bg-amber-DEFAULT/12 text-amber-DEFAULT",
  "bg-info-deep/12 text-info-deep",
  "bg-danger-DEFAULT/12 text-danger-DEFAULT",
] as const;

const accent = computed(
  () => ACCENTS[props.index % ACCENTS.length] ?? ACCENTS[0],
);

const initials = computed(() => {
  const value = props.name?.trim();
  if (!value) return "?";

  return value
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? "")
    .join("")
    .toUpperCase();
});
</script>

<template>
  <img
    v-if="showPhoto"
    :src="photo ?? undefined"
    alt=""
    class="shrink-0 rounded-full object-cover"
    :style="{ width: `${size}px`, height: `${size}px` }"
    @error="failed = true"
  />
  <span
    v-else
    class="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-display font-extrabold leading-none tracking-[-0.02em]"
    :class="accent"
    :style="{
      width: `${size}px`,
      height: `${size}px`,
      fontSize: `${size * 0.38}px`,
      /*
       * ⚠️ `letter-spacing` se aplica también DESPUÉS de la última letra, así
       * que con un valor negativo el contenido queda corrido a la izquierda.
       * Se compensa con el mismo espacio del otro lado.
       */
      paddingLeft: '0.02em',
    }"
  >
    {{ initials }}
  </span>
</template>
