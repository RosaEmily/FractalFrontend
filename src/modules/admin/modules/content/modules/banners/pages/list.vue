<script setup lang="ts">
import { h, useTemplateRef } from "vue";
import BannerReorder from "../components/banner-reorder.vue";
import SectionList from "@/modules/admin/components/Section/list.vue";
import StackedCell from "@/modules/admin/components/ui/stacked-cell.vue";
import StatusPill, { type PillTone } from "@/modules/admin/components/ui/status-pill.vue";
import bannerService from "../services/banner.service";
import type { Banner } from "../models/banner.model";
import type { GridUiColumnProps } from "@/shared/components/type";
import dayjs from "dayjs";
import { formatMoment } from "@/shared/utils/viewer-time";
import { loadActiveOffers } from "@/modules/admin/modules/catalog/modules/offers/services/offer.service";
import { FilterMatchMode } from "@primevue/core";
import { minValueFilter, textFilter } from "@/modules/admin/utils/column-filters";

/** Quita el `**acento**` del título para el listado: es marcado, no contenido. */
const plainTitle = (title: string | null): string =>
  (title ?? "").replace(/\*\*/g, "") || "—";

const formatShortDate = (date: string | null): string =>
  date ? dayjs(date).format("DD MMM").toUpperCase() : "—";

const SERVING: Record<Banner["servingStatus"], { label: string; tone: PillTone }> = {
  active: { label: "Vigente", tone: "success" },
  expired: { label: "Vencido", tone: "warning" },
  unavailable: { label: "Oferta no disponible (no se muestra)", tone: "danger" },
  no_offer: { label: "Sin oferta", tone: "neutral" },
};

const listRef = useTemplateRef<{ refresh: () => void }>("listRef");

const columns: GridUiColumnProps<Banner>[] = [
  {
    field: "desktop",
    header: "Escritorio",
    type: "image",
    showFilterMenu: false,
    // Banner apaisado: se muestra completo, sin recortar.
    image: { fit: "contain", class: "h-12 w-auto max-w-56" },
  },
  {
    field: "mobile",
    header: "Móvil",
    type: "image",
    showFilterMenu: false,
    // El de móvil es más vertical: menos ancho máximo.
    image: { fit: "contain", class: "h-12 w-auto max-w-28" },
  },
  {
    field: "title",
    header: "Contenido",
    ...textFilter("Título del banner", "title"),
    sortable: true,
    type: "custom",
    render: (row: Banner) =>
      h(StackedCell, {
        primary: plainTitle(row.title),
        secondary: [row.tag, row.kicker].filter(Boolean).join(" · ") || null,
        mono: false,
        plain: true,
      }),
  },
  {
    field: "cta",
    header: "Botones",
    ...textFilter("Texto del botón", "cta"),
    sortable: true,
    sortField: "cta",
    type: "custom",
    render: (row: Banner) =>
      row.cta
        ? h("div", { class: "flex flex-col gap-1 items-start" }, [
            h(StatusPill, { label: row.cta, tone: "accent", dot: false }),
            row.cta2
              ? h(StatusPill, { label: row.cta2, tone: "neutral", dot: false })
              : null,
          ])
        : h("span", { class: "text-adm-sm text-secondary-400" }, "Sin botón"),
  },
  {
    field: "offerId",
    header: "Oferta asociada",
    filterKey: "offer_id",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.EQUALS },
    filterConfig: {
      component: "select",
      selectProps: {
        filter: true,
        optionLabel: "name",
        optionValue: "id",
        placeholder: "Selecciona un programa",
        service: loadActiveOffers,
        autoLoad: true,
      },
    },
    type: "custom",
    render: (row: Banner) =>
      row.meta?.offerName
        ? h(StackedCell, {
            primary: row.meta.offerName,
            secondary: `${formatMoment(row.meta.offerEnrollmentStartsAt, row.meta.offerEnrollmentStartDate, formatShortDate)} – ${formatMoment(row.meta.offerEnrollmentEndsAt, row.meta.offerEnrollmentEndDate, formatShortDate)}`,
            mono: false,
            plain: true,
          })
        : h("span", { class: "text-adm-sm text-secondary-400" }, "Sin oferta"),
  },
  {
    field: "servingStatus",
    header: "Vigencia",
    showFilterMenu: false,
    type: "custom",
    render: (row: Banner) => {
      const status = SERVING[row.servingStatus];
      return h(StatusPill, { label: status.label, tone: status.tone });
    },
  },
  {
    field: "order",
    header: "Orden",
    style: "width: 5.625rem",
    sortable: true,
    ...minValueFilter("Orden mínimo, ej. 2", "order"),
    type: "custom",
    render: (row: Banner) =>
      h(
        "span",
        { class: "font-mono text-adm-sm text-secondary-900" },
        row.order ?? "—",
      ),
  },
];
</script>
<template>
  <div class="mb-3 flex justify-end">
    <BannerReorder @saved="listRef?.refresh()" />
  </div>
  <SectionList
    exportable
    ref="listRef"
    sort-field="order"
    :sort-order="1"
    :columns="columns"
    :services="{
      exportPath: bannerService.exportPath,
      list: (params: unknown) => bannerService.list(params),
      delete: (ids: (number | string)[]) => bannerService.delete(ids),
    }"
    :show-status="false"
    :show-updated-at="false"
    title="Lista de banners"
    module="content/banners"
  />
</template>
