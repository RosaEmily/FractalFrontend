<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { mdiCertificateOutline, mdiEyeOutline } from "@mdi/js";
import {
  ButtonCore,
  HeroCore,
  ModalCore,
  TextAreaCore,
} from "@/shared/components";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import studentService from "../services/student.service";
import AulaStarRating from "./aula-star-rating.vue";
import type { StudentTestimonial } from "../models/testimonial.model";

/**
 * `AulaTestimonialModal` (diseño `shell.jsx:436`). Reemplaza la simulación en
 * `localStorage['aula_testimonios']` por el endpoint real: crea/edita (upsert)
 * el testimonio del alumno sobre un curso puntual o una línea de carrera.
 *
 * `offer` sigue la forma que ya usa el diseño: `{ code, name, existing }`,
 * donde `code` es `enrollment_course_id` (curso) o el id de la línea
 * (`enrollment_item_id`) — nunca los dos. `existing` llega precargado por la
 * pantalla que abre el modal (ya sabe si el alumno tiene testimonio o no).
 */
const props = defineProps<{
  offer: {
    enrollmentCourseId?: number;
    enrollmentItemId?: number;
    name: string;
    existing: StudentTestimonial | null;
  } | null;
}>();

const emit = defineEmits<{
  close: [];
  saved: [testimonial: StudentTestimonial];
}>();

const toastStore = useToastStore();

/*
 * `ModalCore.visible` es un `defineModel`: necesita `v-model`, no un prop +
 * evento sueltos. Como el estado real vive en `offer` (el padre lo pone a
 * null para cerrar), se refleja acá con un getter/setter y el `set` avisa al
 * padre por `close` cuando PrimeVue cierra el modal solo (Esc, clic afuera).
 */
const open = computed({
  get: () => !!props.offer,
  set: (value: boolean) => {
    if (!value) emit("close");
  },
});
const isEdit = computed(() => !!props.offer?.existing);

const rating = ref<number>(5);
const body = ref<string>("");
const saving = ref(false);
const done = ref(false);

// Cada apertura precarga lo existente, o el default del diseño (5 estrellas).
watch(
  () => props.offer,
  (offer) => {
    if (!offer) return;
    saving.value = false;
    done.value = false;
    rating.value = offer.existing?.rating ?? 5;
    body.value = offer.existing?.body ?? "";
  },
  { immediate: true },
);

const MAX_BODY = 2000;
const LABELS = ["Muy malo", "Malo", "Regular", "Bueno", "Excelente"];
const ratingLabel = computed(
  () => LABELS[Math.max(0, Math.ceil(rating.value) - 1)] ?? "",
);

// El límite lo exige la API; acá se corta antes para no perder el envío por 2001 letras.
watch(body, (value) => {
  if (value.length > MAX_BODY) body.value = value.slice(0, MAX_BODY);
});

/** Input numérico espejo: se puede escribir el número exacto. */
function onRatingInput(event: Event) {
  const value = Number((event.target as HTMLInputElement).value);
  if (Number.isNaN(value)) return;
  rating.value = Math.max(0.5, Math.min(5, value));
}

async function onSubmit() {
  if (!props.offer || !body.value.trim()) {
    toastStore.showToastWarning({ detail: "Cuéntanos tu experiencia." });
    return;
  }

  saving.value = true;
  const { status, data, error } = await safeRequest(
    () =>
      studentService.saveTestimonial({
        enrollment_course_id: props.offer?.enrollmentCourseId ?? null,
        enrollment_item_id: props.offer?.enrollmentItemId ?? null,
        rating: rating.value,
        body: body.value.trim(),
      }),
    { showAlert: false },
  );
  saving.value = false;

  if (status && data) {
    done.value = true;
    emit("saved", data);
    return;
  }

  toastStore.showToastError({
    detail: error?.message ?? "No se pudo guardar el testimonio.",
  });
}

/** El submit vive en el footer fijo, fuera del <form>: se enlaza por `form`. */
const FORM_ID = "aula-testimonial-form";

function close() {
  emit("close");
}
</script>

<template>
  <ModalCore
    v-model:visible="open"
    modal
    :header="
      done ? ' ' : isEdit ? 'Editar tu testimonio' : 'Deja tu testimonio'
    "
    class="w-[min(40rem,94vw)]"
  >
    <!-- Confirmación dentro del modal, mismo patrón que el cambio de contraseña. -->
    <div v-if="done" class="py-6 text-center">
      <p class="font-display text-adm-xl font-bold text-secondary-900">
        {{ isEdit ? "Testimonio actualizado" : "¡Gracias por tu testimonio!" }}
      </p>
      <p
        class="mx-auto mt-2 max-w-sm text-adm-base leading-relaxed text-secondary-500"
      >
        Coordinación lo revisa antes de publicarlo en la web.
      </p>
      <div class="mt-6 flex justify-center">
        <ButtonCore label="Listo" size="small" class="!w-auto" @click="close" />
      </div>
    </div>

    <form
      v-else
      :id="FORM_ID"
      class="flex flex-col gap-6 pt-1"
      @submit.prevent="onSubmit"
    >
      <div
        class="flex items-center gap-3.5 rounded-adm-md border border-line bg-surface-sand px-4 py-3.5"
      >
        <span
          class="inline-flex size-10 shrink-0 items-center justify-center rounded-adm-sm bg-surface-paper text-primary-600"
        >
          <HeroCore :path="mdiCertificateOutline" class="size-5" />
        </span>
        <div class="min-w-0">
          <p
            class="font-mono text-adm-xs uppercase tracking-wider text-secondary-400"
          >
            Estás opinando sobre
          </p>
          <p
            class="font-display text-adm-lg font-bold leading-snug text-secondary-900"
          >
            {{ offer?.name }}
          </p>
        </div>
      </div>

      <div>
        <span class="mb-2.5 block text-adm-sm font-semibold text-secondary-900">
          ¿Cómo calificas tu experiencia?
        </span>
        <div class="flex flex-wrap items-center gap-x-5 gap-y-3">
          <AulaStarRating v-model="rating" />
          <div class="flex items-center gap-3">
            <span
              class="min-w-20 font-display text-adm-lg font-bold text-amber-DEFAULT"
            >
              {{ ratingLabel }}
            </span>
            <input
              type="number"
              min="0.5"
              max="5"
              step="0.5"
              :value="rating"
              aria-label="Calificación exacta"
              class="w-16 rounded-adm-sm border-[1.5px] border-line bg-surface-page px-2.5 py-1.5 text-adm-sm text-secondary-900 outline-none focus:border-primary-500"
              @input="onRatingInput"
            />
          </div>
        </div>
        <span class="mt-2 block text-adm-xs text-secondary-400">
          Clic en la mitad de la estrella para medias, o escribe el número
          exacto.
        </span>
      </div>

      <div>
        <TextAreaCore
          v-model="body"
          label="Tu experiencia"
          required
          :rows="8"
          class="[&_textarea]:min-h-44 [&_textarea]:w-full"
          placeholder="¿Qué aprendiste? ¿Cómo te ayudó en tu trabajo o tus proyectos? ¿Qué le dirías a alguien que duda en llevar este curso?"
        />
        <p class="mt-1 text-right font-mono text-adm-xs text-secondary-400">
          {{ body.length }} / {{ MAX_BODY }}
        </p>
      </div>

      <p
        class="flex items-start gap-2 rounded-adm-sm bg-surface-page px-3.5 py-3 text-adm-xs leading-relaxed text-secondary-500"
      >
        <HeroCore
          :path="mdiEyeOutline"
          class="mt-0.5 size-4 shrink-0 text-secondary-400"
        />
        <span>
          Coordinación lo revisa antes de publicarlo. Si se publica, aparecerá
          en la web con tu nombre, tu carrera y el nombre del curso. Puedes
          editarlo cuando quieras.
        </span>
      </p>
    </form>

    <template v-if="!done" #footer>
      <ButtonCore
        label="Cancelar"
        size="small"
        text
        class="!w-auto"
        @click="close"
      />
      <ButtonCore
        :label="isEdit ? 'Guardar cambios' : 'Enviar testimonio'"
        size="small"
        type="submit"
        class="!w-auto"
        :form="FORM_ID"
        :loading="saving"
      />
    </template>
  </ModalCore>
</template>
