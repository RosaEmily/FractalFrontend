<script setup lang="ts">
import { ref } from "vue";
import { ButtonCore, ModalCore, SkeletonCore } from "@/shared/components";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import bannerService from "../services/banner.service";
import type { Banner } from "../models/banner.model";

const emit = defineEmits<{ saved: [] }>();

const visible = ref(false);
const loading = ref(false);
const saving = ref(false);
const items = ref<Banner[]>([]);

const plainTitle = (title: string | null) =>
  (title ?? "").replace(/\*\*/g, "") || "Sin título";

const open = async () => {
  visible.value = true;
  loading.value = true;
  const { data } = await safeRequest(() => bannerService.all(), {
    showAlert: false,
  });
  items.value = [...(data ?? [])].sort(
    (a, b) => (a.order ?? 9999) - (b.order ?? 9999),
  );
  loading.value = false;
};

const move = (index: number, delta: -1 | 1) => {
  const target = index + delta;
  if (target < 0 || target >= items.value.length) return;
  const list = [...items.value];
  const current = list[index]!;
  list[index] = list[target]!;
  list[target] = current;
  items.value = list;
};

const save = async () => {
  saving.value = true;
  const { status, error } = await safeRequest(
    () => bannerService.reorder(items.value.map((b) => b.id)),
    { showAlert: false },
  );
  saving.value = false;
  const toast = useToastStore();
  if (status && !error) {
    toast.showToastSuccess({ detail: "Orden actualizado correctamente" });
    visible.value = false;
    emit("saved");
  } else {
    toast.showToastError({ detail: error?.message ?? "No se pudo guardar" });
  }
};
</script>
<template>
  <ButtonCore
    class="!w-auto"
    label="Reordenar"
    severity="contrast"
    outlined
    @click="open"
  />
  <ModalCore
    v-model="visible"
    header="Orden de los banners"
    modal
    :draggable="false"
    :style="{ width: '34rem', maxWidth: '95vw' }"
  >
    <p class="mb-3 text-adm-sm text-secondary-500">
      El primero de la lista es el primero que se ve en la web.
    </p>
    <div v-if="loading" class="space-y-2" aria-hidden="true">
      <SkeletonCore v-for="n in 4" :key="n" height="3rem" />
    </div>
    <ol v-else class="flex max-h-[60vh] flex-col gap-2 overflow-y-auto">
      <li
        v-for="(banner, i) in items"
        :key="banner.id"
        class="flex items-center gap-3 rounded-lg border border-secondary-200 bg-white p-2"
      >
        <span class="w-6 text-center font-mono text-adm-sm text-secondary-500">{{
          i + 1
        }}</span>
        <img
          v-if="banner.desktop"
          :src="banner.desktop"
          alt=""
          class="h-10 w-20 rounded object-contain bg-secondary-50"
        />
        <span class="min-w-0 flex-1 truncate text-adm-sm text-secondary-900">{{
          plainTitle(banner.title)
        }}</span>
        <button
          type="button"
          class="px-2 py-1 disabled:opacity-30"
          :disabled="i === 0"
          aria-label="Subir"
          @click="move(i, -1)"
        >
          ↑
        </button>
        <button
          type="button"
          class="px-2 py-1 disabled:opacity-30"
          :disabled="i === items.length - 1"
          aria-label="Bajar"
          @click="move(i, 1)"
        >
          ↓
        </button>
      </li>
    </ol>
    <template #footer>
      <ButtonCore
        class="!w-auto"
        label="Cancelar"
        severity="secondary"
        text
        @click="visible = false"
      />
      <ButtonCore
        class="!w-auto"
        label="Guardar orden"
        :loading="saving"
        :disabled="loading || !items.length"
        @click="save"
      />
    </template>
  </ModalCore>
</template>
