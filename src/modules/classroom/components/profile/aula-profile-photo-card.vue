<script setup lang="ts">
import { computed, ref } from "vue";
import { mdiAlertCircleOutline, mdiCheckCircle, mdiTrayArrowUp } from "@mdi/js";
import { ButtonCore, HeroCore, ModalCore } from "@/shared/components";
import type { Profile } from "@/modules/admin/modules/profile/models/profile.model";
import ImageCropper from "@/modules/admin/components/ui/image-cropper.vue";
import type { CropRect } from "@/shared/utils/image-source";
import AulaProfilePhotoSaving from "./aula-profile-photo-saving.vue";
import { AulaAvatar, AulaCard, AulaSpinner } from "../ui";
import { useAulaProfilePhoto } from "../../composables/useAulaProfilePhoto";
import { formatDate, localDay } from "../../utils/format";

/** Tarjeta de foto de perfil, con su propio modo edición. */
const props = defineProps<{ profile: Profile | null }>();
const emit = defineEmits<{ updated: [Profile] }>();

const photoInput = ref<HTMLInputElement | null>(null);
const cropperRef = ref<InstanceType<typeof ImageCropper> | null>(null);
/** Recortando la imagen final tras pulsar Listo (no al girar). */
const confirming = ref(false);

const {
  crop,
  onCropConfirm: confirmCrop,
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
} = useAulaProfilePhoto(
  () => props.profile,
  (profile) => emit("updated", profile),
  photoInput,
);

const onCropConfirm = async (rect: CropRect) => {
  confirming.value = true;
  try {
    await confirmCrop(rect);
  } finally {
    confirming.value = false;
  }
};

/**
 * "Alumna desde 10 ago 2025": el género decide la palabra. Quien no es alumno
 * ni docente (personal administrativo) lleva el nombre de su rol.
 */
const memberSince = computed(() => {
  const p = props.profile;
  if (!p) return "";

  const kind = p.profile?.kind;
  const noun =
    kind === "teacher"
      ? "Docente"
      : kind
        ? p.gender === "f"
          ? "Alumna"
          : "Alumno"
        : (p.roles?.[0]?.description ?? "Miembro");

  return `${noun} desde ${formatDate(localDay(p.created_at), true)}`;
});
</script>

<template>
  <!--
      ⚠️ `@dragover/@drop.prevent` en TODA la tarjeta: sin esto, soltar la
      imagen un pixel fuera del avatar hace que el navegador la ABRA y saque
      al usuario de la página con el formulario a medio editar.
    -->
  <AulaCard
    pad="lg"
    class="relative text-center"
    @dragover.prevent
    @drop.prevent="onPhotoDrop"
  >
    <!--
        Toda la zona del avatar acepta ARRASTRAR una imagen, no solo el botón:
        es el gesto que la gente intenta primero al ver una foto de perfil.
        El anillo de acento confirma que soltará ahí.
      -->
    <div
      class="relative inline-flex rounded-full ring-offset-4 ring-offset-surface-paper transition-shadow"
      :class="draggingPhoto ? 'ring-2 ring-primary-500' : ''"
      @dragover.prevent="editingPhoto && (draggingPhoto = true)"
      @dragleave.prevent="draggingPhoto = false"
      @drop.prevent="onPhotoDrop"
    >
      <!--
          La foto real si existe; si no —o si la URL falla—, las iniciales.
          Mismo criterio que `AvatarCell`: un icono de imagen rota se ve peor
          que no tener foto.
        -->
      <img
        v-if="photoPreview && !photoFailed"
        :src="photoPreview"
        alt=""
        class="size-23 shrink-0 rounded-full object-cover"
        @error="photoFailed = true"
      />
      <AulaAvatar
        v-else
        :name="`${profile?.first_name} ${profile?.last_name}`"
        :size="92"
      />

      <!--
          El botón de subir aparece SOLO en modo edición, como el resto del
          perfil (`photoEdit`, teacher.jsx:932). Fuera de ese modo la tarjeta
          es de lectura y el icono flotando invitaba a un cambio accidental.
        -->
      <button
        v-if="editingPhoto"
        type="button"
        class="absolute -right-1 -bottom-1 inline-flex size-8 cursor-pointer items-center justify-center rounded-pill border border-line bg-surface-paper shadow-sm disabled:cursor-wait"
        v-tooltip.top="uploading ? 'Subiendo…' : 'Cambiar foto'"
        :disabled="uploading"
        @click="pickPhoto"
        :aria-label="uploading ? 'Subiendo…' : 'Cambiar foto'"
      >
        <AulaSpinner v-if="uploading" :size="14" />
        <HeroCore
          v-else
          :path="mdiTrayArrowUp"
          class="size-4 text-secondary-500"
        />
      </button>

      <!--
          El `input file` va oculto: es el disparador del diálogo del SO, no
          un control visible (la excepción conocida a la regla PrimeVue).
        -->
      <input
        ref="photoInput"
        type="file"
        accept="image/jpeg,image/png"
        class="hidden"
        @change="onPhotoChange"
      />
    </div>

    <p
      class="mt-3.5 font-display text-adm-xl font-bold text-secondary-900 tracking-tight"
    >
      {{ profile?.first_name }} {{ profile?.last_name }}
    </p>
    <p class="mt-1 text-adm-base text-secondary-500">{{ memberSince }}</p>
    <!--
        El motivo del rechazo OCUPA EL LUGAR del texto de ayuda: repetir las
        reglas debajo del error las vuelve ruido, y el error ya las nombra.
        Se limpia al elegir otro archivo.
      -->
    <p
      v-if="photoError"
      class="mt-3 text-adm-sm leading-relaxed text-danger-DEFAULT"
    >
      {{ photoError }}
    </p>
    <p v-else class="mt-3 text-adm-sm text-secondary-400">
      JPG o PNG de cualquier tamaño. Podrás recortarla antes de guardar.
    </p>

    <!--
        La foto tiene su PROPIO modo edición (teacher.jsx:941), separado del
        de los datos: son dos guardados distintos contra el mismo endpoint y
        mezclarlos obligaría a subir una imagen para corregir un teléfono.
      -->
    <div class="mt-4 flex justify-center gap-2">
      <template v-if="editingPhoto">
        <ButtonCore
          label="Guardar"
          size="small"
          class="!w-auto"
          :loading="uploading"
          :disabled="!pendingPhoto"
          @click="savePhoto"
        />
        <ButtonCore
          label="Cancelar"
          size="small"
          text
          class="!w-auto"
          @click="cancelPhoto"
        />
      </template>
      <ButtonCore
        v-else
        label="Editar"
        size="small"
        class="!w-auto v3-btn-soft"
        @click="editingPhoto = true"
      />
    </div>

    <!-- Guardando: la foto en círculo con un anillo que gira, como en Google. -->
    <AulaProfilePhotoSaving
      v-if="uploading"
      :photo="photoPreview"
      label="Guardando foto de perfil…"
    />

    <!-- La foto sale cuadrada y optimizada: se puede elegir cualquier imagen. -->
    <ModalCore
      :visible="!!crop.pending.value"
      modal
      header="Recorta tu foto"
      class="w-[min(40rem,94vw)]"
      @update:visible="(v: boolean | undefined) => !v && crop.cancel()"
    >
      <div v-if="crop.pending.value" class="relative">
        <ImageCropper
          ref="cropperRef"
          :key="crop.pending.value.image.proxyUrl"
          :image="crop.pending.value.image"
          :aspect="crop.pending.value.plan.aspect"
          :min-crop-width="crop.pending.value.plan.minCropWidth"
          :describe-output="crop.describeOutput"
          :chips="['Cuadrada', `${PHOTO_SIDE}×${PHOTO_SIDE} px`]"
          :enlarges="crop.enlarges"
          :busy="crop.busy.value"
          embedded
          preview="circle"
          rotatable
          @rotate="crop.rotate"
          @confirm="onCropConfirm"
          @cancel="crop.cancel"
        />
        <AulaProfilePhotoSaving
          v-if="confirming"
          :photo="null"
          label="Preparando tu foto…"
        />
      </div>

      <!-- Footer fijo del modal: solo el contenido hace scroll -->
      <template v-if="crop.pending.value" #footer>
        <p
          class="mr-auto flex min-w-0 items-center gap-1.5 text-adm-sm font-semibold"
          :class="
            cropperRef?.tooSmall ? 'text-danger-DEFAULT' : 'text-secondary-900'
          "
          role="status"
        >
          <HeroCore
            :path="
              cropperRef?.tooSmall ? mdiAlertCircleOutline : mdiCheckCircle
            "
            class="size-4 shrink-0"
            :class="
              cropperRef?.tooSmall
                ? 'text-danger-DEFAULT'
                : 'text-success-DEFAULT'
            "
          />
          <span class="truncate">{{ cropperRef?.info }}</span>
        </p>
        <ButtonCore
          label="Restablecer"
          size="small"
          text
          class="!w-auto"
          :disabled="crop.busy.value || cropperRef?.loading"
          @click="cropperRef?.reset()"
        />
        <ButtonCore
          label="Cancelar"
          size="small"
          severity="secondary"
          outlined
          class="!w-auto"
          :disabled="crop.busy.value"
          @click="crop.cancel()"
        />
        <ButtonCore
          label="Listo"
          size="small"
          class="!w-auto"
          :loading="crop.busy.value"
          :disabled="
            crop.busy.value ||
            cropperRef?.loading ||
            cropperRef?.tooSmall ||
            !cropperRef?.rect
          "
          @click="cropperRef?.confirm()"
        />
      </template>
    </ModalCore>
  </AulaCard>
</template>
