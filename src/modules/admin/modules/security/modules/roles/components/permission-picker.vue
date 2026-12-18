<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { ButtonCore, InputTextCore } from "@/shared/components";
import ToggleCheck from "@/modules/admin/components/ui/toggle-check.vue";
import type { Permission } from "../../permissions/models/permission.model";
import { groupPermissions, toggleGroup } from "../utils/permission-groups";

/**
 * Permisos agrupados por recurso, con "seleccionar todo" por grupo. El valor
 * sigue siendo la lista plana de ids que espera la API.
 */
const props = defineProps<{
  label: string;
  service: () => Promise<Permission[]>;
  invalid?: boolean;
  messageError?: string;
}>();

const model = defineModel<number[]>({ default: () => [] });
const permissions = ref<Permission[]>([]);
const search = ref<string | null>(null);
const loading = ref(true);
const failed = ref(false);

const load = async () => {
  loading.value = true;
  failed.value = false;
  try {
    permissions.value = await props.service();
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
};

onMounted(load);

const visibleGroups = computed(() => {
  const term = (search.value ?? "").trim().toLowerCase();
  const matches = term
    ? permissions.value.filter((permission) =>
        `${permission.name} ${permission.description}`
          .toLowerCase()
          .includes(term),
      )
    : permissions.value;
  return groupPermissions(matches);
});

const selectedIn = (ids: number[]) =>
  ids.filter((id) => model.value.includes(id)).length;

const toggleOne = (id: number, checked: boolean) => {
  model.value = checked
    ? [...model.value, id]
    : model.value.filter((value) => value !== id);
};

const toggleAll = (ids: number[]) => {
  model.value = toggleGroup(model.value, ids, selectedIn(ids) < ids.length);
};
</script>

<template>
  <div>
    <div class="mb-1.5 flex flex-wrap items-end justify-between gap-2">
      <label class="text-adm-sm font-semibold text-secondary-900">
        {{ label }}
        <span class="font-normal text-secondary-400">
          ({{ model.length }} seleccionados)
        </span>
      </label>
      <InputTextCore
        v-model="search"
        placeholder="Buscar permiso"
        class="w-60"
      />
    </div>

    <div class="space-y-3">
      <section
        v-for="group in visibleGroups"
        :key="group.key"
        class="rounded-adm-lg border border-line-soft p-3"
      >
        <header class="mb-2 flex items-center justify-between gap-2">
          <h4 class="text-adm-sm font-bold text-secondary-900">
            {{ group.label }}
            <span class="font-normal text-secondary-400">
              {{ selectedIn(group.items.map((item) => item.id)) }}/{{
                group.items.length
              }}
            </span>
          </h4>
          <ButtonCore
            class="!w-auto"
            type="button"
            severity="secondary"
            text
            :label="
              selectedIn(group.items.map((item) => item.id)) ===
              group.items.length
                ? 'Quitar todo'
                : 'Seleccionar todo'
            "
            @click="toggleAll(group.items.map((item) => item.id))"
          />
        </header>
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <ToggleCheck
            v-for="permission in group.items"
            :key="permission.id"
            :label="permission.description"
            :hint="permission.name"
            :on="model.includes(permission.id)"
            @toggle="toggleOne(permission.id, $event)"
          />
        </div>
      </section>
      <div v-if="failed" role="alert" class="flex items-center gap-3 text-adm-sm text-danger-DEFAULT">
        No se pudieron cargar los permisos.
        <ButtonCore class="!w-auto" type="button" severity="secondary" text label="Reintentar" @click="load" />
      </div>
      <p v-else-if="!loading && !visibleGroups.length" class="text-adm-sm text-secondary-400">
        No hay permisos que coincidan.
      </p>
    </div>

    <p
      v-if="invalid && messageError"
      class="mt-1.5 text-adm-xs text-danger-DEFAULT"
    >
      {{ messageError }}
    </p>
  </div>
</template>
