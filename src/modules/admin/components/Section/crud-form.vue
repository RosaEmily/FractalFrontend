<script setup lang="ts" generic="T extends GenericObject">
import { ref, watch } from "vue";
import { useRouter } from "vue-router";
import type { GenericObject, Path } from "vee-validate";
import type { PartialDeep } from "type-fest";
import { ZodSchema } from "zod";
import { useFormFields } from "@/shared/composables/useFormFields";
import { useToastStore } from "@/shared/stores/useToastStore";
import { safeRequest } from "@/shared/utils/request";
import { CardCore, ButtonCore } from "@/shared/components";
import FormSkeleton from "@/modules/admin/components/ui/form-skeleton.vue";

const router = useRouter();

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
}

const props = withDefaults(defineProps<Props<T>>(), {
  cancelLabel: "Cancelar",
  submitLabel: "Guardar",
  loadingData: false,
  skeletonFields: 2,
  skeletonTextarea: false,
  bare: false,
});
const loading = ref<boolean>(false);

const { fields, handleSubmit, errors, setValues, setFieldError } =
  useFormFields<T>({
    initialValues: props.initialValues as PartialDeep<T>,
    schema: props.schema,
  });

const onSubmit = handleSubmit(async (values: T) => {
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
      detail: "Registro creado o actualizado correctamente",
    });
    router.replace({ name: props.redirectOnSuccess ?? props.redirect });
  } else if (error?.details && !Array.isArray(error.details)) {
    Object.entries(error.details).forEach(([key, messages]) => {
      setFieldError(key as Path<T>, messages[0]);
    });
    toastStore.showToastError({
      detail: error.message,
    });
  }
});

watch(
  () => props.initialValues,
  (newValues) => {
    if (!newValues) return;
    setValues(newValues as Parameters<typeof setValues>[0]);
  },
  { deep: true },
);
</script>

<template>
  <form v-if="props.bare" @submit.prevent="onSubmit">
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

    <form @submit.prevent="onSubmit">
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
        class="flex gap-2.5 justify-end items-center mt-7 -mx-5 -mb-5 px-7 py-4.5 border-t border-line-soft bg-admin-bg rounded-b-adm-lg"
      >
        <ButtonCore
          as="RouterLink"
          :to="{ name: redirectOnCancel ?? props.redirect }"
          class="!w-auto"
          severity="secondary"
          outlined
          :label="cancelLabel"
        />
        <ButtonCore
          class="!w-auto"
          type="submit"
          :label="submitLabel"
          :loading="loading"
          :disabled="props.loadingData"
        />
      </div>
    </form>
  </CardCore>
</template>
