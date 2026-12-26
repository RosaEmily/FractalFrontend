import { computed, ref, type ComputedRef, type Ref } from "vue";
import { useRouter } from "vue-router";
import {
  mdiCheck,
  mdiClose,
  mdiFileUploadOutline,
  mdiTrashCanOutline,
} from "@mdi/js";
import type { GridUiTableExpose } from "@/shared/components/type";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import { useConfirmStore } from "@/shared/stores/useConfirmStore";
import type { SectionListProps } from "@/modules/admin/components/Section/list/types";

interface Options<T> {
  props: SectionListProps<T>;
  gripUiRefs: Readonly<Ref<GridUiTableExpose | null>>;
  keys: ComputedRef<{ identifier: string; status: string }>;
  allowStatus: ComputedRef<boolean>;
  allowDelete: ComputedRef<boolean>;
  allowImport: ComputedRef<boolean>;
}

export function useSectionBulkActions<T>({
  props,
  gripUiRefs,
  keys,
  allowStatus,
  allowDelete,
  allowImport,
}: Options<T>) {
  const router = useRouter();
  const toastStore = useToastStore();
  const confirmStore = useConfirmStore();

  const rowsSelect = computed<T[]>(
    () => (gripUiRefs.value?.rowsSelected as T[] | undefined) ?? [],
  );

  const getSelectedIds = () =>
    rowsSelect.value.map(
      (item) =>
        (item as Record<string, number | string>)[keys.value.identifier] as
          number | string,
    );

  const validateSelection = (ids: (number | string)[]) => {
    if (ids.length === 0) {
      toastStore.showToastWarning({
        summary: "Advertencia",
        detail: "Seleccione uno o más registros",
      });
      return false;
    }
    return true;
  };

  /** Mientras corre una acción masiva la barra se bloquea: evita el doble clic. */
  const busy = ref(false);

  const executeAction = async ({
    action,
    successToast,
  }: {
    action:
      | ((ids: (number | string)[]) => Promise<null>)
      | ((ids: (number | string)[], state?: 0 | 1) => Promise<null>);
    successToast: () => void;
  }) => {
    const ids = getSelectedIds();
    if (!validateSelection(ids)) return;

    if (busy.value) return;
    busy.value = true;
    try {
      const { status, error } = await safeRequest(() => action(ids));

      // Si falla, la selección se conserva para poder reintentar.
      if (status && !error) {
        successToast();
        // Idem: los datos cambiaron en el servidor aunque orden y filtros sigan
        // iguales, así que el refetch va forzado.
        await gripUiRefs.value?.refreshData(false, true);
      }
    } finally {
      busy.value = false;
    }
  };

  /*
   * Las tres acciones viven en funciones porque el diseño las ofrece en DOS
   * sitios a la vez: el menú del botón "Crear" (`AdmCreateDropdown`) y la barra
   * flotante (`AdmBulkBar`). Duplicar la lógica en ambos era la vía rápida a que
   * se desincronizaran.
   */
  const enableSelected = () =>
    executeAction({
      action: (ids: (number | string)[]) =>
        props.services.status?.(ids) ?? Promise.resolve(null),
      successToast: () =>
        toastStore.showToastSuccess({
          summary: "Actualización de estado",
          detail: "Los registros seleccionados se habilitaron correctamente.",
        }),
    });

  const disableSelected = () =>
    executeAction({
      action: (ids: (number | string)[]) =>
        props.services.status?.(ids, 0) ?? Promise.resolve(null),
      successToast: () =>
        toastStore.showToastError({
          summary: "Actualización de estado",
          detail:
            "Los registros seleccionados se deshabilitaron correctamente.",
        }),
    });

  const deleteSelected = () => {
    const ids = getSelectedIds();
    if (!validateSelection(ids)) return;

    confirmStore.confirmDelete({
      message:
        "¿Estás seguro de que deseas eliminar los registros seleccionados?",
      accept: () =>
        executeAction({
          action: (ids: (number | string)[]) =>
            props.services.delete?.(ids) ?? Promise.resolve(null),
          successToast: () =>
            toastStore.showToastError({
              summary: "Eliminación",
              detail:
                "Los registros seleccionados se eliminaron correctamente.",
            }),
        }),
    });
  };

  /** Cuántas filas hay marcadas: lo leen la barra y la cabecera del dropdown. */
  const selectedCount = computed<number>(() => rowsSelect.value.length);

  /*
   * El diseño deshabilita los ítems del menú cuando no hay selección y muestra
   * una cabecera "N SELECCIONADOS" encima. Antes estaban siempre activos y al
   * pulsarlos solo salía un toast de advertencia.
   */
  const actionsMassive = computed(() => {
    const noSelection = selectedCount.value === 0;
    const items: Record<string, unknown>[] = [];

    if (props.importRoute && allowImport.value) {
      items.push(
        {
          label: "Importar desde Excel/CSV",
          icon: mdiFileUploadOutline,
          tone: "default",
          command: () => router.push({ name: props.importRoute }),
        },
        { separator: true },
      );
    }

    /*
     * Cabecera "N SELECCIONADOS" del diseño. PrimeVue no expone un slot para la
     * cabecera del menú, así que viaja como un ítem más marcado con `header` y
     * el slot `#item` lo pinta distinto. Sin selección no se muestra.
     */
    if (!noSelection) {
      items.push({
        label: `${selectedCount.value} ${
          selectedCount.value === 1 ? "SELECCIONADO" : "SELECCIONADOS"
        }`,
        header: true,
        disabled: true,
      });
    }

    /*
     * El `tone` y el `icon` los pinta el slot `#item`: el diseño da a cada
     * acción un icono en cuadrito de color (verde / ámbar / rojo), no una lista
     * de texto plano.
     */
    if (allowStatus.value && props.services.status) {
      items.push(
        {
          label: "Habilitar",
          icon: mdiCheck,
          tone: "ok",
          disabled: noSelection,
          command: enableSelected,
        },
        {
          label: "Deshabilitar",
          icon: mdiClose,
          tone: "warn",
          disabled: noSelection,
          command: disableSelected,
        },
      );
    }

    if (allowDelete.value && props.services.delete) {
      if (items.length) items.push({ separator: true });
      items.push({
        label: "Eliminar",
        icon: mdiTrashCanOutline,
        tone: "danger",
        disabled: noSelection,
        command: deleteSelected,
      });
    }

    return items;
  });

  return {
    busy,
    selectedCount,
    actionsMassive,
    enableSelected,
    disableSelected,
    deleteSelected,
    /** Corre una acción propia del listado sobre las filas marcadas. */
    runBulkAction: (index: number) => {
      const ids = getSelectedIds();
      if (!validateSelection(ids)) return;
      return props.bulkActions?.[index]?.handler(ids, rowsSelect.value);
    },
  };
}
