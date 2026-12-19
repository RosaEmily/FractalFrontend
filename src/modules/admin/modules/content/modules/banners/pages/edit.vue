<script setup lang="ts">
import { useEditLoad } from "@/modules/admin/composables/useEditLoad";
import { ref } from "vue";
import { useRoute } from "vue-router";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import BannerFormFields from "../components/banner-form-fields.vue";
import bannerService from "../services/banner.service";
import offerService from "@/modules/admin/modules/catalog/modules/offers/services/offer.service";
import { safeRequest } from "@/shared/utils/request";
import { useBannerForm } from "../composables/useBannerForm";
import { bannerFormSchema as formSchema } from "../utils/banner-form.schema";
import type { BannerBodyDTO } from "../dto/banner.dto";

const initialValues = ref<BannerBodyDTO>({
  alt_desktop: null,
  alt_mobile: null,
  tag: null,
  kicker: null,
  title: null,
  sub: null,
  cta: null,
  cta2: null,
  dark: false,
  order: null,
  offer_id: null,
});

const route = useRoute();
const identifier = ref<string>(String(route.params.id));

const form = useBannerForm({
  save: (payload) => bannerService.update(identifier.value, payload),
  useStoredMeta: true,
});
const { currentDesktop, currentMobile, initialMeta, selectedOffer } = form;

const { loadingData, loadFailed, load } = useEditLoad(
  () => bannerService.edit(identifier.value),
  async (resp) => {
    initialValues.value = {
      alt_desktop: resp.alt_desktop,
      alt_mobile: resp.alt_mobile,
      tag: resp.tag,
      kicker: resp.kicker,
      title: resp.title,
      sub: resp.sub,
      cta: resp.cta,
      cta2: resp.cta2,
      // `resp.dark` puede llegar `undefined` en un banner viejo, creado antes
      // de que este campo existiera (confirmado en BD: hay banners con solo
      // `id, desktop, mobile`). Zod (`z.boolean()`, sin `.optional()`) rechaza
      // `undefined` en silencio — el submit fallaba sin mostrar ningún error
      // porque la validación bloqueaba el envío antes de llegar al backend.
      dark: resp.dark ?? false,
      order: resp.order,
      offer_id: resp.offerId,
    };
    currentDesktop.value = resp.desktop;
    currentMobile.value = resp.mobile;
    initialMeta.value = resp.meta;

    // La ficha de resumen ("Vigente desde/hasta") necesita la oferta completa,
    // no solo el snapshot `meta`: se carga de entrada si el banner ya tiene una
    // asociada, sin esperar a que el admin toque el select.
    if (resp.offerId) {
      const { data } = await safeRequest(
        () => offerService.edit(resp.offerId as number),
        {
          showAlert: false,
        },
      );
      selectedOffer.value = data;
    }
  },
);
</script>

<template>
  <CrudForm
    title="Actualizar Banner"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="banners.list"
    :service="form.submitBanner"
    :loading-data="loadingData"
    :load-failed="loadFailed"
    @retry="load"
    :skeleton-fields="10"
    submit-label="Actualizar"
  >
    <template #default="{ fields, errors }">
      <BannerFormFields
        :fields="fields"
        :errors="errors"
        image-hint="Déjalo vacío para conservar la imagen actual."
        :desktop-suggested-url="form.desktopSuggestedUrl.value"
        :mobile-suggested-url="form.mobileSuggestedUrl.value"
        :desktop-error="form.desktopError.value"
        :mobile-error="form.mobileError.value"
        :selected-offer="form.selectedOffer.value"
        :selected-offer-validity="form.selectedOfferValidity.value"
        :preview-image="form.previewImage.value"
        :preview-meta="form.previewMeta.value"
        @offer-change="(value) => form.onOfferChange(value, fields)"
        @select-desktop="form.onSelectDesktop"
        @select-mobile="form.onSelectMobile"
        @clear-desktop="form.onClearDesktop"
        @clear-mobile="form.onClearMobile"
      />
    </template>
  </CrudForm>
</template>
