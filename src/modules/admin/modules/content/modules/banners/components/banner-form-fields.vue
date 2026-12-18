<script setup lang="ts">
import { IMAGE_SPECS } from "@/modules/admin/constants/image-specs";
/* eslint-disable vue/no-mutating-props -- `fields` son los Ref de vee-validate del slot de CrudForm: se escribe en `.value`, no se reasigna la prop. */
import type { Ref } from "vue";

import {
  InputNumberCore,
  InputTextCore,
  TextAreaCore,
  SelectCore,
} from "@/shared/components";
import ImageField from "@/modules/admin/components/ui/image-field.vue";
import ToggleCheck from "@/modules/admin/components/ui/toggle-check.vue";
import FieldPreview from "../../../components/field-preview.vue";
import BannerPreview from "./banner-preview.vue";
import offerService from "@/modules/admin/modules/catalog/modules/offers/services/offer.service";
import type { Offer } from "@/modules/admin/modules/catalog/modules/offers/models/offer.model";
import type { BannerMeta } from "../models/banner.model";
import type { BannerBodyDTO } from "../dto/banner.dto";

const props = defineProps<{
  fields: { [K in keyof BannerBodyDTO]: Ref<BannerBodyDTO[K]> };
  errors: Partial<Record<keyof BannerBodyDTO, string | undefined>>;
  imageHint: string;
  desktopSuggestedUrl: string | null;
  mobileSuggestedUrl: string | null;
  desktopError: string | null;
  mobileError: string | null;
  selectedOffer: Offer | null;
  selectedOfferValidity: { from: string; to: string };
  previewImage: string | null;
  previewMeta: BannerMeta | null;
}>();

const emit = defineEmits<{
  (e: "offer-change", value: string | number | null): void;
  (e: "select-desktop", file: File): void;
  (e: "select-mobile", file: File): void;
  (e: "clear-desktop"): void;
  (e: "clear-mobile"): void;
}>();

/*
 * La landing muestra la imagen de escritorio a un máximo de 420 px de ancho
 * (BannerSection) sin fijar proporción; el doble de ese ancho cubre pantallas
 * retina. La móvil no se pinta hoy en la landing, se recomienda un formato vertical.
 */

const text = (key: "tag" | "kicker" | "title" | "sub" | "cta" | "cta2") =>
  props.fields[key].value as string | null;

const loadOffers = async (): Promise<Offer[]> =>
  await offerService.all({ status: 1 });
</script>

<template>
  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
    <SelectCore
      v-model="fields.offer_id.value"
      label="Oferta asociada"
      hint-label="Los datos de inicio, duración, cupos y precio se calculan desde la oferta y se guardan como foto: si la oferta cambia después, hay que volver a guardar el banner."
      filter
      show-clear
      option-label="name"
      option-value="id"
      placeholder="Sin oferta asociada"
      :service="loadOffers"
      auto-load
      :invalid="!!errors.offer_id"
      :message-error="errors.offer_id"
      @update:model-value="
        (value: string | number | null) => emit('offer-change', value)
      "
    />
    <InputNumberCore
      v-model="fields.order.value"
      label="Orden en el carrusel"
      placeholder="Al final"
      :min="1"
      :invalid="!!errors.order"
      :message-error="errors.order"
    />
  </div>

  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
    <ImageField
      label="Imagen de escritorio"
      :hint="`${imageHint} Recomendado: 1920×1080 px (16:9), mínimo ${IMAGE_SPECS.bannerDesktop.minWidth} px de ancho.`"
      v-bind="IMAGE_SPECS.bannerDesktop"
      accept="image/jpeg,image/png,image/webp"
      :current="desktopSuggestedUrl"
      :invalid="!!desktopError"
      :message-error="desktopError"
      @select="(file) => emit('select-desktop', file)"
      @clear="emit('clear-desktop')"
    />
    <ImageField
      label="Imagen móvil"
      :hint="`${imageHint} Recomendado: 750×1000 px (3:4), mínimo ${IMAGE_SPECS.bannerMobile.minWidth} px de ancho.`"
      v-bind="IMAGE_SPECS.bannerMobile"
      accept="image/jpeg,image/png,image/webp"
      :current="mobileSuggestedUrl"
      :invalid="!!mobileError"
      :message-error="mobileError"
      @select="(file) => emit('select-mobile', file)"
      @clear="emit('clear-mobile')"
    />
  </div>
  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
    <InputTextCore
      v-model="fields.alt_desktop.value"
      label="Texto alternativo (escritorio)"
      :invalid="!!errors.alt_desktop"
      :message-error="errors.alt_desktop"
    />
    <InputTextCore
      v-model="fields.alt_mobile.value"
      label="Texto alternativo (móvil)"
      :invalid="!!errors.alt_mobile"
      :message-error="errors.alt_mobile"
    />
  </div>

  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
    <InputTextCore
      v-model="fields.tag.value"
      label="Etiqueta"
      hint-label="Ej: NUEVA COHORTE · JUL 2025"
      :invalid="!!errors.tag"
      :message-error="errors.tag"
    />
    <InputTextCore
      v-model="fields.kicker.value"
      label="Texto secundario"
      hint-label="Ej: 15 cupos disponibles"
      :invalid="!!errors.kicker"
      :message-error="errors.kicker"
    />
  </div>
  <InputTextCore
    v-model="fields.title.value"
    label="Título"
    hint-label="Envuelve la parte a resaltar entre ** ** (ej: Conviértete en el **modelador BIM** que la industria busca)."
    :invalid="!!errors.title"
    :message-error="errors.title"
  />
  <TextAreaCore
    v-model="fields.sub.value"
    label="Subtítulo"
    :invalid="!!errors.sub"
    :message-error="errors.sub"
  />
  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
    <InputTextCore
      v-model="fields.cta.value"
      label="Botón principal"
      hint-label="Ej: Inscribirme ahora"
      :invalid="!!errors.cta"
      :message-error="errors.cta"
    />
    <InputTextCore
      v-model="fields.cta2.value"
      label="Botón secundario"
      hint-label="Ej: Ver malla curricular"
      :invalid="!!errors.cta2"
      :message-error="errors.cta2"
    />
  </div>
  <ToggleCheck
    label="Fondo oscuro"
    hint="El carrusel del home alterna banners claros y oscuros."
    :on="!!fields.dark.value"
    @toggle="fields.dark && (fields.dark.value = $event)"
  />

  <div
    v-if="selectedOffer"
    class="bg-surface-page border border-line rounded-adm-md px-4 py-3.5 grid grid-cols-2 md:grid-cols-4 gap-3.5"
  >
    <div>
      <p
        class="font-mono text-adm-xs text-secondary-400 uppercase tracking-wide"
      >
        Vigente desde
      </p>
      <p class="font-display text-adm-base font-bold text-secondary-900 mt-0.5">
        {{ selectedOfferValidity.from }}
      </p>
    </div>
    <div>
      <p
        class="font-mono text-adm-xs text-secondary-400 uppercase tracking-wide"
      >
        Vigente hasta
      </p>
      <p class="font-display text-adm-base font-bold text-secondary-900 mt-0.5">
        {{ selectedOfferValidity.to }}
      </p>
    </div>
    <div>
      <p
        class="font-mono text-adm-xs text-secondary-400 uppercase tracking-wide"
      >
        Cupos
      </p>
      <p class="font-display text-adm-base font-bold text-secondary-900 mt-0.5">
        {{ selectedOffer.seats }}
      </p>
    </div>
    <div>
      <p
        class="font-mono text-adm-xs text-secondary-400 uppercase tracking-wide"
      >
        Precio
      </p>
      <p class="font-display text-adm-base font-bold text-secondary-900 mt-0.5">
        {{ selectedOffer.price ?? "—" }}
      </p>
    </div>
  </div>

  <FieldPreview hint="así se ve en el carrusel principal del home">
    <BannerPreview
      :image="previewImage"
      :tag="text('tag')"
      :kicker="text('kicker')"
      :title="text('title')"
      :sub="text('sub')"
      :cta="text('cta')"
      :cta2="text('cta2')"
      :dark="!!fields.dark.value"
      :meta="previewMeta"
    />
  </FieldPreview>
</template>
