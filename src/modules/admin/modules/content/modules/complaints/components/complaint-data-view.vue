<script setup lang="ts">
/** Datos de la hoja tal como los escribió el consumidor (solo lectura). */
import { computed } from "vue";
import StatusPill from "@/modules/admin/components/ui/status-pill.vue";
import { COMPLAINT_STATE_LABEL, COMPLAINT_STATE_TONE } from "../constants/complaint.constant";
import type { Complaint } from "../models/complaint.model";

const props = defineProps<{ complaint: Complaint }>();

type Row = { label: string; value: string | null | undefined; wide?: boolean };
type Section = { title: string; rows: Row[] };

const isAnswered = computed(() => props.complaint.state === "answered");

// Recorrido de la hoja: lo ya recorrido se pinta, lo pendiente queda apagado.
const STEPS = [
  { state: "pending", label: "Recibida" },
  { state: "in_progress", label: "En proceso" },
  { state: "answered", label: "Respondida" },
] as const;
const currentStep = computed(() => STEPS.findIndex((step) => step.state === props.complaint.state));

const dates = computed(() => {
  const c = props.complaint;
  return [
    { label: "Recibido", value: c.createdAt, danger: false },
    {
      label: isAnswered.value ? "Respondido" : "Responder antes del",
      value: isAnswered.value ? c.respondedAt : c.dueAtLabel,
      danger: c.isOverdue,
    },
  ].filter((item) => !!item.value);
});

// Solo se muestran las filas con valor; una sección sin filas no se dibuja.
const sections = computed<Section[]>(() => {
  const c = props.complaint;
  const all: Section[] = [
    {
      title: "Consumidor",
      rows: [
        { label: "Nombre", value: c.fullName },
        { label: "Documento", value: `${c.documentType} ${c.documentNumber}`.trim() },
        { label: "Correo", value: c.email },
        { label: "Celular", value: c.phone },
        { label: "Domicilio", value: c.address, wide: true },
      ],
    },
    {
      title: "Padre, madre o tutor",
      rows: c.isMinor
        ? [
            { label: "Nombre", value: c.guardianName },
            { label: "Documento", value: [c.guardianDocumentType, c.guardianDocument].filter(Boolean).join(" ") },
          ]
        : [],
    },
    {
      title: "Bien contratado",
      rows: [
        { label: "Tipo", value: c.contractedLabel },
        { label: "Monto reclamado", value: c.amountFormat ?? (c.amount ? Number(c.amount).toFixed(2) : null) },
        { label: "Descripción", value: c.goodDescription, wide: true },
      ],
    },
  ];
  return all
    .map((section) => ({ ...section, rows: section.rows.filter((row) => !!row.value) }))
    .filter((section) => section.rows.length > 0);
});
</script>

<template>
  <div class="flex flex-col gap-5">
    <div class="rounded-adm-lg bg-admin-bg p-4 flex flex-col gap-3">
      <div class="flex flex-wrap items-center gap-2">
        <span class="font-mono text-adm-md font-semibold text-secondary-900">{{ complaint.code }}</span>
        <StatusPill :label="complaint.typeLabel" tone="accent" />
        <StatusPill :label="COMPLAINT_STATE_LABEL[complaint.state]" :tone="COMPLAINT_STATE_TONE[complaint.state]" />
        <StatusPill v-if="complaint.isOverdue" label="Vencido" tone="danger" />
      </div>
      <ol class="flex items-center gap-2" aria-label="Avance de la hoja">
        <template v-for="(step, i) in STEPS" :key="step.state">
          <li class="flex items-center gap-2 text-adm-sm" :class="i <= currentStep ? 'text-secondary-900 font-medium' : 'text-secondary-400'">
            <span
              class="size-2.5 rounded-full"
              :class="i <= currentStep ? 'bg-primary-500' : 'border border-line bg-surface-paper'"
              aria-hidden="true"
            />
            {{ step.label }}
          </li>
          <li v-if="i < STEPS.length - 1" class="h-px w-6" :class="i < currentStep ? 'bg-primary-500' : 'bg-line'" aria-hidden="true" />
        </template>
      </ol>
      <dl class="flex flex-wrap gap-x-8 gap-y-2">
        <div v-for="item in dates" :key="item.label">
          <dt class="text-adm-xs uppercase tracking-wider text-secondary-400">{{ item.label }}</dt>
          <dd class="text-adm-base font-medium" :class="item.danger ? 'text-danger-DEFAULT' : 'text-secondary-900'">
            {{ item.value }}
          </dd>
        </div>
      </dl>
    </div>

    <section v-for="section in sections" :key="section.title">
      <h3 class="text-adm-sm font-semibold text-secondary-900 pb-2 mb-3 border-b border-line">{{ section.title }}</h3>
      <dl class="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
        <div v-for="row in section.rows" :key="row.label" class="min-w-0" :class="row.wide && 'sm:col-span-2'">
          <dt class="text-adm-xs uppercase tracking-wider text-secondary-400">{{ row.label }}</dt>
          <dd class="text-adm-base text-secondary-900 break-words">{{ row.value }}</dd>
        </div>
      </dl>
    </section>

    <section>
      <h3 class="text-adm-sm font-semibold text-secondary-900 pb-2 mb-3 border-b border-line">
        {{ complaint.typeLabel }} del consumidor
      </h3>
      <div class="space-y-3">
        <div>
          <p class="text-adm-xs uppercase tracking-wider text-secondary-400 mb-1">Detalle</p>
          <p class="text-adm-base text-secondary-900 whitespace-pre-line rounded-adm-md border border-line p-3">{{ complaint.detail }}</p>
        </div>
        <div>
          <p class="text-adm-xs uppercase tracking-wider text-secondary-400 mb-1">Lo que solicita</p>
          <p class="text-adm-base text-secondary-900 whitespace-pre-line rounded-adm-md border border-line p-3">{{ complaint.consumerRequest }}</p>
        </div>
      </div>
    </section>

    <section v-if="isAnswered">
      <h3 class="text-adm-sm font-semibold text-secondary-900 pb-2 mb-3 border-b border-line">Respuesta enviada</h3>
      <p class="text-adm-base text-secondary-900 whitespace-pre-line bg-admin-bg rounded-adm-md p-3">{{ complaint.response }}</p>
    </section>
  </div>
</template>
