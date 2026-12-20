<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { Tabs, TabList, Tab, TabPanels, TabPanel } from "primevue";

import { safeRequest } from "@/shared/utils/request";
import { useLoadingStore } from "@/shared/stores/useLoadingStore";
import { useSecurityConfigStore } from "@/shared/stores/useSecurityConfigStore";

import {
  mdiAccountOutline,
  mdiShieldLockOutline,
  mdiDevices,
} from "@mdi/js";
import { HeroCore } from "@/shared/components";
import BulkLoadError from "@/modules/admin/components/ui/bulk-load-error.vue";

import ProfileHeader from "../components/profile-header.vue";
import PersonalInfo from "../components/personal-info.vue";
import ChangePassword from "../components/change-password.vue";
import TwoFactorCard from "../components/two-factor-card.vue";
import AulaSessions from "@/modules/classroom/components/aula-sessions.vue";

import profileService from "../services/profile.service";
import type { Profile, Session } from "../models/profile.model";

const security = useSecurityConfigStore();
void security.ensureLoaded();
const route = useRoute();
const router = useRouter();

const TABS = ["info", "security", "sessions"] as const;

const tabFromQuery = (value: unknown): string =>
  typeof value === "string" && (TABS as readonly string[]).includes(value)
    ? value
    : "info";

// El menú de usuario del header enlaza con ?tab=security / ?tab=sessions.
const activeTab = ref<string>(tabFromQuery(route.query.tab));

watch(
  () => route.query.tab,
  (value) => {
    activeTab.value = tabFromQuery(value);
  },
);

// Mantiene la URL en sincronía para que el tab sea enlazable y sobreviva a F5.
watch(activeTab, (value) => {
  if (tabFromQuery(route.query.tab) === value) return;
  router.replace({
    query: value === "info" ? {} : { tab: value },
  });
});
const profile = ref<Profile | null>(null);
const sessionsCount = ref<number>(0);
const lastAccess = ref<string | null>(null);
const sessionsRef = ref<InstanceType<typeof AulaSessions> | null>(null);

const profileFailed = ref(false);

const loadProfile = async () => {
  const loadingStore = useLoadingStore();
  profileFailed.value = false;
  loadingStore.start();
  const { data } = await safeRequest(() => profileService.show(), {
    showAlert: false,
  });
  loadingStore.finish();
  if (data) profile.value = data;
  else profileFailed.value = true;
};

/**
 * El componente de sesiones es el único que llama a GET auth/sessions y
 * emite lo que carga. Pedirlo también desde acá disparaba dos requests
 * idénticos y ApiRequest cancelaba el primero, dejando la lista vacía.
 */
const onSessionsLoaded = (list: Session[]) => {
  sessionsCount.value = list.length;

  // El acceso más reciente es la sesión con actividad más nueva.
  const activities = list
    .map((session) => session.last_activity)
    .filter(Boolean)
    .sort();
  lastAccess.value = activities[activities.length - 1] ?? null;
};

/**
 * Cambiar la contraseña revoca las demás sesiones en el backend, así que la
 * lista queda desactualizada y hay que recargarla.
 */
const onPasswordChanged = () => {
  sessionsRef.value?.load();
};

onMounted(loadProfile);
</script>

<template>
  <div>
    <!-- Breadcrumb -->
    <div
      class="px-1 pb-4 font-mono text-adm-xs text-secondary-400 tracking-widest uppercase"
    >
      <span>Admin</span>
      <span class="mx-2">/</span>
      <span class="text-secondary-900">Mi perfil</span>
    </div>

    <ProfileHeader
      :profile="profile"
      :sessions-count="sessionsCount"
      :last-access="lastAccess"
    />

    <BulkLoadError
      v-if="profileFailed && !profile"
      message="No pudimos cargar tu perfil."
      @retry="loadProfile"
    />

    <Tabs v-else v-model:value="activeTab">
      <TabList>
        <Tab value="info">
          <span class="inline-flex items-center gap-2">
            <HeroCore :path="mdiAccountOutline" class="size-4" />
            Información personal
          </span>
        </Tab>
        <Tab value="security">
          <span class="inline-flex items-center gap-2">
            <HeroCore :path="mdiShieldLockOutline" class="size-4" />
            Seguridad
          </span>
        </Tab>
        <Tab value="sessions">
          <span class="inline-flex items-center gap-2">
            <HeroCore :path="mdiDevices" class="size-4" />
            Sesiones activas
            <span
              v-if="sessionsCount"
              class="font-mono text-adm-xs px-1.5 py-0.5 rounded-full bg-accent-soft text-primary-500 font-bold"
            >
              {{ sessionsCount }}
            </span>
          </span>
        </Tab>
      </TabList>

      <TabPanels>
        <TabPanel value="info">
          <PersonalInfo :profile="profile" @updated="profile = $event" />
        </TabPanel>

        <TabPanel value="security">
          <!-- Escritorio: contraseña a la izquierda, verificación en dos pasos a la derecha (misma altura). Móvil: una columna, contraseña primero. -->
          <div
            class="grid grid-cols-1 items-stretch gap-4"
            :class="{ 'lg:grid-cols-2': security.showMfa }"
          >
            <div class="min-w-0">
              <ChangePassword
                :last-change="profile?.password_changed_at"
                :sessions-count="sessionsCount"
                @changed="onPasswordChanged"
              />
            </div>
            <div v-if="security.showMfa" class="min-w-0">
              <TwoFactorCard />
            </div>
          </div>
        </TabPanel>

        <TabPanel value="sessions">
          <AulaSessions
            ref="sessionsRef"
            :max-sessions="profile?.max_sessions"
            @loaded="onSessionsLoaded"
          />
        </TabPanel>
      </TabPanels>
    </Tabs>
  </div>
</template>
