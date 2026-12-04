<script setup lang="ts">
import { onMounted, ref } from "vue";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import BannerFormFields from "../components/banner-form-fields.vue";
import bannerService from "../services/banner.service";
import { useBannerForm } from "../composables/useBannerForm";
import { bannerFormSchema as formSchema } from "../utils/banner-form.schema";
import { nextOrder } from "../../../utils/content-ux";
import type { BannerBodyDTO } from "../dto/banner.dto";

const initialValues = ref<BannerBodyDTO>({
  alt_desktop: null,
  alt_mobile: null,
  tag: null,
  kicker: null,
  title: null,
  sub: null,
  // Precargados como valor real (no solo placeholder): el admin los borra o
  // cambia si no aplican, pero la mayoría de banners sí usa este par de CTAs.
  cta: "Inscribirme ahora",
  cta2: "Ver malla curricular",
  dark: false,
  order: null,
  offer_id: null,
});

// "Orden" arranca en el último + 1; si la consulta falla se deja vacío.
onMounted(async () => {
  try {
    const banners = await bannerService.all();
    initialValues.value = {
      ...initialValues.value,
      order: nextOrder(banners.map((b) => b.order)),
    };
  } catch {
    /* sin sugerencia de orden */
  }
});

const form = useBannerForm({
  save: (payload) => bannerService.create(payload),
});
</script>

<template>
  <CrudForm
    title="Crear Banner"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="banners.list"
    :service="form.submitBanner"
  >
    <template #default="{ fields, errors }">
      <BannerFormFields
        :fields="fields"
        :errors="errors"
        image-hint="JPG, PNG o WEBP. Máximo 800 KB."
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
      />
    </template>
  </CrudForm>
</template>
