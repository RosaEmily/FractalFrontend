import { computed, onMounted, ref } from "vue";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import teacherService from "../services/teacher.service";
import type { MaterialDTO } from "../dto/classroom.dto";

export function useSessionMaterials(props: {
  classSessionId: number;
  sessionDate?: string | null;
}) {
  const toastStore = useToastStore();

  const materials = ref<MaterialDTO[]>([]);
  const loading = ref(false);
  const uploading = ref(false);

  /** Difiere la publicación hasta el día de la clase. */
  const scheduled = ref(false);

  const totalSize = computed(() =>
    materials.value.reduce((total, m) => total + (m.size ?? 0), 0),
  );

  const load = async () => {
    loading.value = true;
    const { data } = await safeRequest(
      () => teacherService.materials(props.classSessionId),
      { showAlert: false },
    );
    materials.value = data ?? [];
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
    pending.value = [
      ...pending.value,
      ...Array.from(files).filter((f) => !known.has(`${f.name}:${f.size}`)),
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
      await load();
    }
  };

  const remove = async (materialId: number) => {
    const { data } = await safeRequest(() =>
      teacherService.deleteMaterial(materialId),
    );
    if (data) {
      toastStore.showToastSuccess({ detail: "Material eliminado." });
      await load();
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
  onMounted(load);

  return {
    materials,
    loading,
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
