import { computed, onBeforeUnmount, ref, watch } from "vue";
import dayjs from "dayjs";
import { formatMoment } from "@/shared/utils/viewer-time";

import offerService from "@/modules/admin/modules/catalog/modules/offers/services/offer.service";
import type { Offer } from "@/modules/admin/modules/catalog/modules/offers/models/offer.model";
import bannerService from "../services/banner.service";
import type { BannerMeta } from "../models/banner.model";
import { useLatestRequest } from "@/shared/composables/useLatestRequest";
import { safeRequest } from "@/shared/utils/request";
import { BusinessError } from "@/shared/errors/business.error";
import type { BannerBodyDTO } from "../dto/banner.dto";

/** "NUEVO CURSO"/"NUEVA LÍNEA DE CARRERA" — derivado del tipo real, nunca texto de cohorte inventado. */
const OFFER_TYPE_TAG: Record<Offer["type"], string> = {
  course: "NUEVO CURSO",
  learning_path: "NUEVA LÍNEA DE CARRERA",
};

interface UseBannerFormOptions {
  /** Persiste el banner (crear o actualizar); recibe el body con `desktop`/`mobile`. */
  save: (payload: BannerBodyDTO) => Promise<unknown>;
  /**
   * Edición: el `meta` guardado sirve de punto de partida del preview, pero en
   * cuanto el admin toca el select se deriva en vivo de la oferta elegida.
   */
  useStoredMeta?: boolean;
}

export function useBannerForm(options: UseBannerFormOptions) {
  /*
   * `string` = URL sugerida de la oferta asociada (ya está en S3, viaja tal
   * cual al backend); `File` = archivo real elegido por el admin, se manda
   * como multipart. Ver `onOfferChange` para cómo se sugiere y se limpia.
   */
  const desktop = ref<File | string | null>(null);
  const mobile = ref<File | string | null>(null);
  const currentDesktop = ref<string | null>(null);
  const currentMobile = ref<string | null>(null);

  /*
   * Distingue "el admin subió su propio archivo" de "sigue la sugerencia de la
   * oferta": si cambia o se desasocia la oferta, solo se limpia la sugerencia,
   * nunca un archivo que el admin ya haya elegido.
   */
  const desktopIsSuggested = ref(false);
  const mobileIsSuggested = ref(false);

  /*
   * `desktop`/`mobile` viven FUERA del schema de Zod (`formSchema`), así que
   * `CrudForm` no tiene dónde guardar un error de backend sobre esos dos
   * campos — un 422 en `desktop`/`mobile` quedaba invisible: el formulario
   * "no hacía nada" al enviar, sin decir por qué. Se capturan acá aparte.
   */
  const desktopError = ref<string | null>(null);
  const mobileError = ref<string | null>(null);

  /*
   * URL local del archivo recién elegido; se libera al reemplazarlo y al
   * desmontar. Manda sobre la imagen guardada: es lo que se va a publicar. Una
   * sugerencia de oferta (string) ya es una URL real: no necesita esto.
   */
  const desktopUrl = ref<string | null>(null);

  watch(desktop, (value) => {
    if (desktopUrl.value) URL.revokeObjectURL(desktopUrl.value);
    desktopUrl.value =
      value instanceof File ? URL.createObjectURL(value) : null;
  });

  onBeforeUnmount(() => {
    if (desktopUrl.value) URL.revokeObjectURL(desktopUrl.value);
  });

  const previewImage = computed(
    () =>
      desktopUrl.value ??
      (typeof desktop.value === "string" ? desktop.value : null) ??
      currentDesktop.value,
  );

  /** `ImageField` de cada campo muestra la sugerencia de la oferta como `current`, mientras siga siendo la sugerencia (no un archivo ya elegido). */
  const desktopSuggestedUrl = computed(() =>
    desktopIsSuggested.value && typeof desktop.value === "string"
      ? desktop.value
      : currentDesktop.value,
  );
  const mobileSuggestedUrl = computed(() =>
    mobileIsSuggested.value && typeof mobile.value === "string"
      ? mobile.value
      : currentMobile.value,
  );

  const selectedOffer = ref<Offer | null>(null);
  const selectedOfferTouched = ref(false);
  const initialMeta = ref<BannerMeta | null>(null);
  // El mismo `meta` que el backend guardará: lo calcula él, no este formulario.
  const selectedMeta = ref<BannerMeta | null>(null);
  const previewMeta = computed(() =>
    options.useStoredMeta && !selectedOfferTouched.value
      ? initialMeta.value
      : selectedMeta.value,
  );

  /*
   * Ficha de resumen ("Vigente desde/hasta") entre el selector y el preview:
   * a diferencia de `previewMeta` (inicio + duración calculada, tal como se ve
   * en el home), acá se muestra el RANGO real de matrícula de la oferta, dato
   * que el preview no expone.
   */
  const validityDay = (instant?: string | null, value?: string | null) =>
    value
      ? formatMoment(instant, value, (day) => dayjs(day).format("DD MMM YYYY"))
      : "—";

  const selectedOfferValidity = computed(() => ({
    from: validityDay(
      selectedOffer.value?.enrollmentStartsAt,
      selectedOffer.value?.enrollmentStartDate,
    ),
    to: validityDay(
      selectedOffer.value?.enrollmentEndsAt,
      selectedOffer.value?.enrollmentEndDate,
    ),
  }));

  /** Limpia la sugerencia de imagen (nunca un archivo que el admin ya haya elegido). */
  const clearSuggestedImages = () => {
    if (desktopIsSuggested.value) {
      desktop.value = null;
      desktopIsSuggested.value = false;
    }
    if (mobileIsSuggested.value) {
      mobile.value = null;
      mobileIsSuggested.value = false;
    }
  };

  /**
   * `fields` solo existe en el slot del `CrudForm` (`#default="{ fields }"`),
   * así que la sugerencia de Título/Etiqueta se aplica desde el template,
   * pasando `fields` como parámetro — acá solo se resuelve la oferta.
   */
  const latest = useLatestRequest();

  const onOfferChange = async (
    offerId: string | number | null,
    fields?: { title: { value: unknown }; tag: { value: unknown } },
  ) => {
    const isCurrent = latest.begin();
    selectedOfferTouched.value = true;
    selectedOffer.value = null;
    selectedMeta.value = null;
    clearSuggestedImages();
    if (!offerId) return;

    const { data: meta } = await safeRequest(
      () => bannerService.metaPreview(offerId),
      { showAlert: false },
    );
    // Cambió de programa mientras llegaba: sus datos no deben aplicarse al nuevo.
    if (!isCurrent()) return;
    selectedMeta.value = meta;

    const { data } = await safeRequest(() => offerService.edit(offerId), {
      showAlert: false,
    });
    if (!isCurrent()) return;
    selectedOffer.value = data;
    if (!data || !fields) return;

    // Solo SUGIERE: no pisa lo que el admin ya haya escrito a mano.
    if (!fields.title.value) fields.title.value = `**${data.name}**`;
    if (!fields.tag.value) fields.tag.value = OFFER_TYPE_TAG[data.type];

    // Ídem con las imágenes: solo si el admin todavía no eligió su propio
    // archivo (`desktop`/`mobile` siguen `null`).
    if (data.imageUrl) {
      if (desktop.value === null) {
        desktop.value = data.imageUrl;
        desktopIsSuggested.value = true;
      }
      if (mobile.value === null) {
        mobile.value = data.imageUrl;
        mobileIsSuggested.value = true;
      }
    }
  };

  const onSelectDesktop = (file: File) => {
    desktop.value = file;
    desktopIsSuggested.value = false;
    desktopError.value = null;
  };
  const onClearDesktop = () => {
    desktop.value = null;
    desktopIsSuggested.value = false;
  };
  const onClearMobile = () => {
    mobile.value = null;
    mobileIsSuggested.value = false;
  };
  const onSelectMobile = (file: File) => {
    mobile.value = file;
    mobileIsSuggested.value = false;
    mobileError.value = null;
  };

  /*
   * `CrudForm` ya envuelve `service(values)` en su propio `safeRequest` y usa
   * `error.details` para pintar el error en `errors.<campo>` — pero eso solo
   * funciona para campos registrados en el schema de Zod. Un 422 sobre
   * `desktop`/`mobile` se intercepta acá, dejando que la excepción siga su
   * curso normal hacia `CrudForm` (que sigue mostrando el toast genérico).
   */
  const submitBanner = async (body: BannerBodyDTO) => {
    desktopError.value = null;
    mobileError.value = null;
    try {
      return await options.save({
        ...body,
        desktop: desktop.value,
        mobile: mobile.value,
      });
    } catch (e: unknown) {
      if (e instanceof BusinessError && e.errors && !Array.isArray(e.errors)) {
        desktopError.value = e.errors.desktop?.[0] ?? null;
        mobileError.value = e.errors.mobile?.[0] ?? null;
      }
      throw e;
    }
  };

  return {
    currentDesktop,
    currentMobile,
    initialMeta,
    selectedOffer,
    desktopError,
    mobileError,
    previewImage,
    previewMeta,
    desktopSuggestedUrl,
    mobileSuggestedUrl,
    selectedOfferValidity,
    onOfferChange,
    onSelectDesktop,
    onSelectMobile,
    onClearDesktop,
    onClearMobile,
    submitBanner,
  };
}
