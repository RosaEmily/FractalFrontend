import { computed, ref, watch, type Ref } from "vue";
import { useImageCrop } from "@/shared/composables/useImageCrop";
import type { CropRect } from "@/shared/utils/image-source";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import profileService from "@/modules/admin/modules/profile/services/profile.service";
import type { Profile } from "@/modules/admin/modules/profile/models/profile.model";

export function useAulaProfilePhoto(
  getProfile: () => Profile | null,
  onUpdated: (profile: Profile) => void,
  photoInput: Ref<HTMLInputElement | null>,
) {
  const toastStore = useToastStore();

  /*
   * FOTO DE PERFIL
   *
   * La foto se RECORTA siempre a un cuadrado: el usuario elige el encuadre en el
   * recortador y la imagen final sale de PHOTO_SIDE×PHOTO_SIDE px y cabe en
   * MAX_PHOTO_KB (la API acepta hasta 2 MB, este es el más estricto). Así puede
   * elegir una foto grande, de cualquier proporción, sin rechazos por peso.
   */
  const PHOTO_SIDE = 400;
  const MAX_PHOTO_KB = 900;
  const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png"];

  const crop = useImageCrop(() => ({
    spec: { width: PHOTO_SIDE, height: PHOTO_SIDE },
    allowed: ALLOWED_PHOTO_TYPES,
    maxKb: MAX_PHOTO_KB,
    maxInputMb: 25,
    alwaysCrop: true,
  }));

  const uploading = ref(false);
  const photoFailed = ref(false);
  /** Modo edición propio de la tarjeta de foto. */
  const editingPhoto = ref(false);
  /**
   * Archivo elegido y todavía sin subir.
   *
   * ⚠️ El diseño nuevo (teacher.jsx:941) separa ELEGIR de GUARDAR: se ve la
   * imagen antes de confirmarla, y Cancelar la descarta sin haber tocado el
   * servidor.
   */
  const pendingPhoto = ref<File | null>(null);
  /**
   * Motivo del rechazo, VISIBLE en la tarjeta.
   *
   * ⚠️ No basta un toast: desaparece solo y el usuario se queda mirando el
   * avatar sin cambiar, sin saber si falló o si todavía está subiendo.
   */
  const photoError = ref<string | null>(null);

  /** URL local mientras sube; después, la que devuelve el servidor. */
  const localPhoto = ref<string | null>(null);

  const photoPreview = computed(
    () => localPhoto.value ?? getProfile()?.photo_url ?? null,
  );

  // Una foto nueva merece otro intento de carga.
  watch(photoPreview, () => (photoFailed.value = false));

  const pickPhoto = () => photoInput.value?.click();

  /** Resalta la zona mientras se arrastra encima. */
  const draggingPhoto = ref(false);

  const onPhotoDrop = (event: DragEvent) => {
    draggingPhoto.value = false;
    void uploadPhoto(event.dataTransfer?.files?.[0]);
  };

  const onPhotoChange = (event: Event) => {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];

    // Permite volver a elegir el MISMO archivo tras un error.
    target.value = "";

    void uploadPhoto(file);
  };

  /** Muestra la foto lista y espera a que confirmen con Guardar. */
  const deliver = (file: File) => {
    releasePreview();
    localPhoto.value = URL.createObjectURL(file);
    pendingPhoto.value = file;
  };

  /**
   * Procesa el archivo elegido (selector o arrastre): lo acepta, lo reduce o abre
   * el recortador. Los rechazos de medida o peso los avisa `useImageCrop`.
   */
  const uploadPhoto = async (file: File | undefined) => {
    if (!file || crop.busy.value) return;

    photoError.value = null;

    if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
      photoError.value = `Solo se admite JPG o PNG. Este archivo es ${
        file.type || "de un tipo desconocido"
      }.`;

      return;
    }

    const ready = await crop.start(file);
    if (ready) deliver(ready);
  };

  const onCropConfirm = async (rect: CropRect) => {
    const file = await crop.confirm(rect);
    if (file) deliver(file);
  };

  /** Suelta la URL local: reserva memoria hasta revocarse explícitamente. */
  const releasePreview = () => {
    if (!localPhoto.value) return;

    URL.revokeObjectURL(localPhoto.value);
    localPhoto.value = null;
  };

  /** Sube la foto elegida. Solo desde el botón Guardar. */
  const savePhoto = async () => {
    const file = pendingPhoto.value;

    if (!file) return;

    uploading.value = true;
    const { data, error } = await safeRequest(
      () => profileService.update({}, file),
      { showAlert: false },
    );
    uploading.value = false;

    if (error || !data) {
      // El fallo del servidor va al mismo sitio que los de validación.
      photoError.value = error?.message ?? "No se pudo subir la imagen.";

      return;
    }

    releasePreview();
    pendingPhoto.value = null;
    editingPhoto.value = false;

    onUpdated(data);
    toastStore.showToastSuccess({ detail: "Foto actualizada" });
  };

  /** Descarta la elección sin haber tocado el servidor. */
  const cancelPhoto = () => {
    releasePreview();
    pendingPhoto.value = null;
    photoError.value = null;
    editingPhoto.value = false;
  };

  return {
    crop,
    onCropConfirm,
    PHOTO_SIDE,
    uploading,
    photoFailed,
    editingPhoto,
    pendingPhoto,
    photoError,
    photoPreview,
    pickPhoto,
    draggingPhoto,
    onPhotoDrop,
    onPhotoChange,
    savePhoto,
    cancelPhoto,
  };
}
