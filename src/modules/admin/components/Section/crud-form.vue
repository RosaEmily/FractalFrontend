<script setup lang="ts" generic="T extends GenericObject">
import { computed, ref, watch } from "vue";
import { useEventListener } from "@/shared/composables/useEventListener";
import { onBeforeRouteLeave, useRoute, useRouter } from "vue-router";
import type { GenericObject, Path } from "vee-validate";
import type { PartialDeep } from "type-fest";
import { ZodSchema } from "zod";
import { useFormFields } from "@/shared/composables/useFormFields";
import { useToastStore } from "@/shared/stores/useToastStore";
import { useConfirmStore } from "@/shared/stores/useConfirmStore";
import { safeRequest } from "@/shared/utils/request";
import { ErrorCode } from "@/shared/constants/error-code";
import { CardCore, ButtonCore } from "@/shared/components";
import FormSkeleton from "@/modules/admin/components/ui/form-skeleton.vue";
import BulkLoadError from "@/modules/admin/components/ui/bulk-load-error.vue";

const emit = defineEmits<{ (e: "retry"): void }>();
const router = useRouter();
const route = useRoute();
const confirmStore = useConfirmStore();

interface Props<T> {
  title: string;
  schema: ZodSchema;
  initialValues: T;
  service: (payload: T) => Promise<unknown>;
  redirect: string;
  redirectOnCancel?: string;
  redirectOnSuccess?: string;
  submitLabel?: string;
  cancelLabel?: string;
  /**
   * Cargando el registro a editar. Dibuja el esqueleto en vez del formulario
   * vacío: sin esto los campos se rellenan de golpe y el layout salta.
   */
  loadingData?: boolean;
  /** La carga del registro falló: error con "Reintentar" en vez de campos vacíos. */
  loadFailed?: boolean;
  /** Campos a aproximar en el esqueleto; debe calzar con los del slot. */
  skeletonFields?: number;
  /** El esqueleto termina en un textarea. */
  skeletonTextarea?: boolean;
  /**
   * Sin tarjeta ni pie de acciones: la página arma su propio layout y pone el
   * botón donde el diseño lo pide (p. ej. el resumen de "Crear programa").
   * El slot recibe `submit` y `loading` para eso.
   */
  bare?: boolean;
  /** Texto del aviso al guardar; por defecto depende de si se crea o se edita. */
  successMessage?: string;
  /** Ofrece "Guardar y crear otro" al crear (no aplica con `bare`). */
  allowCreateAnother?: boolean;
}

const props = withDefaults(defineProps<Props<T>>(), {
  cancelLabel: "Cancelar",
  submitLabel: "Guardar",
  loadingData: false,
  loadFailed: false,
  skeletonFields: 2,
  skeletonTextarea: false,
  bare: false,
  allowCreateAnother: true,
});
const loading = ref<boolean>(false);
/** Crear = la ruta termina en `/create`; así el comportamiento vale para todos los módulos. */
const isCreating = computed(() => route.path.endsWith("/create"));
/** Tras guardar con éxito ya no hay nada que perder al salir. */
const saved = ref(false);
const keepCreating = ref(false);
let initialSnapshot = JSON.parse(JSON.stringify(props.initialValues ?? {}));

const { fields, handleSubmit, errors, setFieldError, resetForm, meta } =
  useFormFields<T>({
    initialValues: props.initialValues as PartialDeep<T>,
    schema: props.schema,
  });

const onSubmit = handleSubmit(async (values: T) => {
  // Enter en un campo mientras guarda reenvía el form aunque el botón esté bloqueado.
  if (loading.value) return;
  loading.value = true;
  const toastStore = useToastStore();
  const { status, error } = await safeRequest(
    () => {
      return props.service(values);
    },
    { showAlert: false },
  );
  loading.value = false;
  if (status && !error) {
    toastStore.showToastSuccess({
      detail:
        props.successMessage ??
        (isCreating.value
          ? "Registro creado correctamente"
          : "Cambios guardados correctamente"),
    });
    if (keepCreating.value) {
      keepCreating.value = false;
      resetForm({ values: JSON.parse(JSON.stringify(initialSnapshot)) });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    saved.value = true;
    router.replace({ name: props.redirectOnSuccess ?? props.redirect });
  } else if (error && error.code !== ErrorCode.REQUEST_CANCELLED) {
    // Si "Guardar y crear otro" falló, el siguiente "Guardar" no debe resetear el form.
    keepCreating.value = false;
    // Los errores de red, permisos o conflicto no traen detalle por campo.
    if (error.details && !Array.isArray(error.details)) {
      Object.entries(error.details).forEach(([key, messages]) => {
        setFieldError(key as Path<T>, messages[0]);
      });
    }
    toastStore.showToastError({
      detail: error.message,
    });
  }
});

/** Guarda y deja el formulario limpio para el siguiente registro. */
const submitAndCreateAnother = async () => {
  keepCreating.value = true;
  try {
    await onSubmit();
  } finally {
    // Si la validación falló, el callback no corrió: el siguiente "Guardar" no debe resetear.
    keepCreating.value = false;
  }
};

watch(
  () => props.initialValues,
  (newValues) => {
    if (!newValues) return;
    // "Guardar y crear otro" vuelve al último punto de partida (p. ej. moneda por defecto ya cargada).
    initialSnapshot = JSON.parse(JSON.stringify(newValues));
    // Los datos que llegan del servidor son el punto de partida: no cuentan como cambios.
    resetForm({
      values: newValues as NonNullable<
        Parameters<typeof resetForm>[0]
      >["values"],
    });
  },
  { deep: true },
);

/** Avisa antes de salir si hay cambios sin guardar (no al cancelar tras guardar). */
onBeforeRouteLeave(() => {
  if (saved.value || !meta.value.dirty) return true;
  return new Promise<boolean>((resolve) => {
    confirmStore.showConfirm({
      header: "Cambios sin guardar",
      message: "Si sales ahora se perderá lo que escribiste. ¿Quieres salir?",
      acceptLabel: "Salir sin guardar",
      rejectLabel: "Seguir editando",
      acceptProps: { severity: "danger" },
      defaultFocus: "reject",
      accept: () => resolve(true),
      reject: () => resolve(false),
      onHide: () => resolve(false),
    });
  });
});

const onBeforeUnload = (event: BeforeUnloadEvent) => {
  if (!saved.value && meta.value.dirty) event.preventDefault();
};
useEventListener(window, "beforeunload", onBeforeUnload);
</script>

<template>
  <form v-if="props.bare" novalidate @submit.prevent="onSubmit">
    <slot
      :fields="fields"
      :errors="errors"
      :submit="onSubmit"
      :loading="loading"
    />
  </form>
  <CardCore v-else>
    <template #title>
      <span
        class="font-display text-adm-xl font-bold tracking-tight text-secondary-900"
      >
        {{ title }}
      </span>
    </template>

    <form novalidate @submit.prevent="onSubmit">
      <!-- FORM CONTENT -->
      <div class="space-y-4">
        <!--
          Orden del diseño: carga → datos. Nunca el formulario vacío mientras
          todavía está llegando el registro.
        -->
        <FormSkeleton
          v-if="props.loadingData"
          :fields="props.skeletonFields"
          :textarea="props.skeletonTextarea"
        />
        <BulkLoadError
          v-else-if="props.loadFailed"
          message="No pudimos cargar el registro."
          @retry="emit('retry')"
        />
        <slot
          v-else
          :fields="fields"
          :errors="errors"
          :submit="onSubmit"
          :loading="loading"
        />
      </div>

      <!-- ACTIONS -->
      <div
        class="sticky -bottom-6 z-10 flex flex-wrap gap-2.5 justify-end items-center mt-7 -mx-5 -mb-5 px-4 sm:px-7 py-4.5 border-t border-line-soft bg-surface-paper shadow-(--shadow-sticky-bar) rounded-b-adm-lg"
      >
        <ButtonCore
          as="RouterLink"
          :to="{ name: redirectOnCancel ?? props.redirect }"
          class="!w-auto flex-1 sm:flex-none"
          severity="secondary"
          outlined
          :label="cancelLabel"
        />
        <ButtonCore
          v-if="isCreating && allowCreateAnother"
          class="!w-auto flex-1 sm:flex-none"
          type="button"
          severity="secondary"
          outlined
          label="Guardar y crear otro"
          :loading="loading"
          :disabled="props.loadingData || props.loadFailed"
          @click="submitAndCreateAnother"
        />
        <ButtonCore
          class="!w-auto flex-1 sm:flex-none"
          type="submit"
          :label="submitLabel"
          :loading="loading"
          :disabled="props.loadingData || props.loadFailed"
        />
      </div>
    </form>
  </CardCore>
</template>
