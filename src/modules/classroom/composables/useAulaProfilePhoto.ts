import { computed, ref, watch, type Ref } from "vue";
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
 * ⚠️ El límite es 900 KB, el que el propio texto promete ("JPG o PNG, hasta
 * 900 KB"). La API acepta hasta 2 MB (`photo_url` → `max:2048`), así que este
 * es el más estricto de los dos: rechazar acá da un mensaje claro en vez de un
 * 422 genérico, y nunca deja pasar algo que el backend fuera a rechazar.
 */
const MAX_PHOTO_BYTES = 900 * 1024;
const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png"];
/** Mínimo del diseño (admin/profile.jsx:166): por debajo se ve pixelada. */
const MIN_PHOTO_SIDE = 200;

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

/**
 * Ancho y alto reales del archivo.
 *
 * Hay que CARGAR la imagen para saberlos: el `File` solo trae tipo y tamaño.
 * Se resuelve `null` si el archivo no es una imagen legible, que también es un
 * rechazo — un .png con contenido corrupto pasa el filtro de `type`.
 */
const readImageSize = (file: File): Promise<{ w: number; h: number } | null> =>
  new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ w: img.naturalWidth, h: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };

    img.src = url;
  });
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

/** Formatea el peso con la misma unidad del texto de ayuda. */
const kb = (bytes: number) => `${Math.round(bytes / 1024)} KB`;

/**
 * Valida y sube. La usan tanto el selector como el arrastre.
 *
 * Cada rechazo dice QUÉ tiene el archivo, no solo cuál es el límite: "pesa
 * 1.4 MB" se corrige mirando el archivo; "no debe superar 900 KB" obliga a
 * adivinar cuál de las dos cosas falló.
 */
const uploadPhoto = async (file: File | undefined) => {
  if (!file) return;

  photoError.value = null;

  if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
    photoError.value = `Solo se admite JPG o PNG. Este archivo es ${
      file.type || "de un tipo desconocido"
    }.`;

    return;
  }

  if (file.size > MAX_PHOTO_BYTES) {
    photoError.value = `La imagen pesa ${kb(file.size)} y el máximo es ${kb(
      MAX_PHOTO_BYTES,
    )}.`;

    return;
  }

  const size = await readImageSize(file);

  if (!size) {
    photoError.value = "No se pudo leer la imagen: puede estar dañada.";

    return;
  }

  if (size.w < MIN_PHOTO_SIDE || size.h < MIN_PHOTO_SIDE) {
    photoError.value = `La imagen mide ${size.w}×${size.h}px y el mínimo es ${MIN_PHOTO_SIDE}×${MIN_PHOTO_SIDE}px.`;

    return;
  }

  // Validada: se muestra y espera a que confirmen con Guardar.
  releasePreview();
  localPhoto.value = URL.createObjectURL(file);
  pendingPhoto.value = file;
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
