import { computed, onMounted, ref } from "vue";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import teacherService from "../services/teacher.service";
import type { MaterialDTO } from "../dto/classroom.dto";

/** Mismo tope que la API (`Classroom::MATERIAL_MAX_KB`): evita subir de más para que lo rechace. */
const MAX_BYTES = 50 * 1024 * 1024;

export function useSessionMaterials(props: {
  classSessionId: number;
  sessionDate?: string | null;
}) {
  const toastStore = useToastStore();

  const materials = ref<MaterialDTO[]>([]);
  // Arranca en true: se carga al montar, y sin esto un fotograma dice «sin material».
  const loading = ref(true);
  const loadFailed = ref(false);
  const uploading = ref(false);

  /** Difiere la publicación hasta el día de la clase. */
  const scheduled = ref(false);

  const totalSize = computed(() =>
    materials.value.reduce((total, m) => total + (m.size ?? 0), 0),
  );

  /** `silent`: recarga tras subir o quitar, sin volver al esqueleto. */
  const load = async (silent = false) => {
    if (!silent) loading.value = true;
    loadFailed.value = false;
    const { data, error } = await safeRequest(
      () => teacherService.materials(props.classSessionId),
      { showAlert: false },
    );
    loadFailed.value = !data && !!error;
    // Si falla se conserva lo que ya se veía en vez de vaciar la lista.
    if (data || !error) materials.value = data ?? [];
    loading.value = false;
  };

  /*
   * Los archivos elegidos NO se suben al instante: quedan en esta lista para que
   * el docente pueda quitar el que eligió por error antes de publicarlo, y se
   * suben todos juntos con "Guardar".
   */
  const pending = ref<File[]>([]);

  const addFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const known = new Set(pending.value.map((f) => `${f.name}:${f.size}`));
    const incoming = Array.from(files).filter(
      (f) => !known.has(`${f.name}:${f.size}`),
    );
    const tooBig = incoming.filter((f) => f.size > MAX_BYTES);
    if (tooBig.length) {
      toastStore.showToastError({
        detail: `Supera los 50 MB y no se agregó: ${tooBig.map((f) => f.name).join(", ")}.`,
      });
    }
    pending.value = [
      ...pending.value,
      ...incoming.filter((f) => f.size <= MAX_BYTES),
    ];
  };

  const removePending = (index: number) => {
    pending.value = pending.value.filter((_, i) => i !== index);
  };

  const saveAll = async () => {
    if (!pending.value.length || uploading.value) return;

    uploading.value = true;
    const failed: File[] = [];
    for (const file of pending.value) {
      const { status } = await safeRequest(() =>
        teacherService.uploadMaterial(props.classSessionId, file, {
          visibleFrom: scheduled.value ? props.sessionDate : null,
        }),
      );
      if (!status) failed.push(file);
    }
    uploading.value = false;

    // Los que fallaron se quedan en la lista para reintentar o quitarlos.
    const saved = pending.value.length - failed.length;
    pending.value = failed;
    if (saved) {
      toastStore.showToastSuccess({
        detail: saved === 1 ? "Material subido." : `${saved} archivos subidos.`,
      });
      await load(true);
    }
  };

  const remove = async (materialId: number) => {
    const { data } = await safeRequest(() =>
      teacherService.deleteMaterial(materialId),
    );
    if (data) {
      toastStore.showToastSuccess({ detail: "Material eliminado." });
      await load(true);
    }
  };

  /*
   * ⚠️ Solo `onMounted`, NO un `watch` sobre `classSessionId`.
   *
   * El padre monta este componente con `:key="currentSession.id"`, así que al
   * cambiar de clase lo DESTRUYE y lo vuelve a crear. Un watch `immediate` sobre
   * la misma prop se disparaba además del montaje: dos GET seguidos a
   * `materials` por cada cambio de sesión.
   */
  onMounted(() => load());

  return {
    materials,
    loading,
    loadFailed,
    load,
    uploading,
    scheduled,
    totalSize,
    pending,
    addFiles,
    removePending,
    saveAll,
    remove,
  };
}
