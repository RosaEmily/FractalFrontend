<script lang="ts" setup>
import { onBeforeUnmount, ref } from "vue";
import {
  mdiAlertOutline,
  mdiCheck,
  mdiContentCopy,
  mdiDownload,
  mdiKeyOutline,
  mdiPrinterOutline,
} from "@mdi/js";
import { ButtonCore, CheckboxCore, HeroCore } from "@/shared/components";
import { useToastStore } from "@/shared/stores/useToastStore";

/**
 * Códigos de recuperación: se muestran UNA sola vez. No se puede continuar
 * hasta marcar que se guardaron, para que nadie se quede sin ellos por prisa.
 */
const props = defineProps<{ codes: string[]; actionLabel?: string }>();
const emit = defineEmits<{ saved: [] }>();

const saved = ref(false);

const COPIED_MS = 2000;
/** Margen para que el navegador inicie la descarga / cierre el diálogo de impresión antes de liberar recursos. */
const DOWNLOAD_REVOKE_MS = 1000;
const PRINT_CLEANUP_MS = 60000;
const copied = ref(false);
let copiedTimer: ReturnType<typeof setTimeout> | null = null;
onBeforeUnmount(() => copiedTimer && clearTimeout(copiedTimer));

const copy = async () => {
  try {
    await navigator.clipboard.writeText(props.codes.join("\n"));
  } catch {
    // Sin permiso o sin HTTPS no hay portapapeles: no se anuncia una copia que no ocurrió.
    useToastStore().showToastError({
      detail: "No pudimos copiar. Usa Descargar o Imprimir.",
    });
    return;
  }
  copied.value = true;
  if (copiedTimer) clearTimeout(copiedTimer);
  copiedTimer = setTimeout(() => (copied.value = false), COPIED_MS);
  useToastStore().showToastSuccess({ detail: "Códigos copiados." });
};

/** Imprime solo los códigos, en un marco oculto: no se imprime el resto de la página. */
const print = () => {
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;width:0;height:0;border:0;";
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  if (!doc) return frame.remove();
  doc.write(
    `<!doctype html><meta charset="utf-8"><title>Códigos de recuperación</title>` +
      `<style>body{font:16px system-ui;margin:2rem}li{font:600 18px monospace;margin:.5rem 0;list-style:none}</style>` +
      `<h1>Códigos de recuperación</h1><p>Cada código sirve una sola vez. Guárdalos en un lugar seguro.</p><ul style="padding:0"></ul>`,
  );
  doc.close();
  // Con `textContent`: los códigos nunca se interpretan como HTML.
  const list = doc.querySelector("ul");
  props.codes.forEach((c, i) => {
    const item = doc.createElement("li");
    item.textContent = `${i + 1}. ${c}`;
    list?.appendChild(item);
  });
  const cleanup = () => frame.remove();
  frame.contentWindow?.addEventListener("afterprint", cleanup);
  // Respaldo: si `afterprint` no llega, el marco no queda huérfano en el DOM.
  setTimeout(cleanup, PRINT_CLEANUP_MS);
  frame.contentWindow?.focus();
  frame.contentWindow?.print();
};

const download = () => {
  const blob = new Blob([props.codes.join("\n") + "\n"], {
    type: "text/plain",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "codigos-de-recuperacion.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), DOWNLOAD_REVOKE_MS);
};
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-col items-center gap-3 text-center">
      <span
        class="inline-flex size-14 items-center justify-center rounded-pill bg-success-soft text-success-deep"
      >
        <HeroCore :path="mdiKeyOutline" class="size-6" />
      </span>
      <div>
        <p class="text-adm-lg font-semibold text-secondary-900">
          Guarda tus códigos de recuperación
        </p>
        <p class="mt-1 text-adm-sm leading-relaxed text-secondary-500">
          Si pierdes el acceso a tu correo, cada código te deja entrar una vez.
        </p>
      </div>
    </div>

    <p
      class="flex items-start gap-2.5 rounded-adm-md border border-amber-line bg-amber-soft px-3.5 py-2.5 text-adm-sm font-medium text-amber-deep"
      role="note"
    >
      <HeroCore :path="mdiAlertOutline" class="mt-0.5 size-4 shrink-0" />
      Solo se muestran ahora. Después no podrás verlos otra vez.
    </p>

    <div
      class="grid grid-cols-2 min-[28rem]:grid-cols-3 gap-2"
      role="group"
      aria-label="Guardar los códigos"
    >
      <ButtonCore
        class="!w-full max-sm:min-h-11"
        size="small"
        severity="secondary"
        outlined
        :label="copied ? 'Copiado' : 'Copiar'"
        @click="copy"
      >
        <template #icon
          ><HeroCore
            :path="copied ? mdiCheck : mdiContentCopy"
            class="size-3.5 shrink-0"
        /></template>
      </ButtonCore>
      <ButtonCore
        class="!w-full max-sm:min-h-11"
        size="small"
        severity="secondary"
        outlined
        label="Descargar"
        @click="download"
      >
        <template #icon
          ><HeroCore :path="mdiDownload" class="size-3.5 shrink-0"
        /></template>
      </ButtonCore>
      <ButtonCore
        class="col-span-2 !w-full max-sm:min-h-11 min-[28rem]:col-span-1"
        size="small"
        severity="secondary"
        outlined
        label="Imprimir"
        @click="print"
      >
        <template #icon
          ><HeroCore :path="mdiPrinterOutline" class="size-3.5 shrink-0"
        /></template>
      </ButtonCore>
    </div>

    <div class="rounded-adm-md border border-line bg-admin-bg p-3 sm:p-4">
      <p class="mb-3 text-adm-sm text-secondary-500">
        <strong class="font-semibold text-secondary-700">
          {{ codes.length }} códigos
        </strong>
        · cada uno sirve una sola vez
      </p>

      <ol
        class="grid grid-cols-1 gap-2 min-[28rem]:grid-cols-2"
        aria-label="Códigos de recuperación"
      >
        <li
          v-for="(item, index) in codes"
          :key="item"
          class="flex items-center gap-3 rounded-adm-md border border-line-soft bg-surface-paper px-3 py-2"
        >
          <span
            class="w-5 text-right font-mono text-adm-xs tabular-nums text-secondary-400"
            aria-hidden="true"
          >
            {{ index + 1 }}
          </span>
          <span
            class="font-mono text-adm-md font-semibold tracking-wide text-secondary-900 tabular-nums"
          >
            {{ item }}
          </span>
        </li>
      </ol>
    </div>

    <label
      class="flex cursor-pointer items-center gap-3 rounded-adm-md border px-4 py-3 text-adm-sm transition-colors max-sm:min-h-11"
      :class="
        saved
          ? 'border-success-line bg-success-soft text-success-deep'
          : 'border-line text-secondary-700'
      "
    >
      <CheckboxCore v-model="saved" aria-label="Ya guardé mis códigos" />
      Ya guardé mis códigos en un lugar seguro
    </label>

    <div class="flex justify-end">
      <ButtonCore
        class="!w-auto max-sm:min-h-11 max-sm:!w-full"
        size="small"
        :label="actionLabel ?? 'Continuar'"
        :disabled="!saved"
        @click="emit('saved')"
      />
    </div>
  </div>
</template>
