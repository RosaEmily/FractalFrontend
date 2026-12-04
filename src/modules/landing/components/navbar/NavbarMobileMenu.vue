<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import Drawer from "primevue/drawer";
import LandingButton from "../ui/LandingButton.vue";
import { useSiteContact } from "../../composables/useSiteContact";

defineProps<{
  navItems: { key: string; label: string; to: string }[];
  isActive: (to: string) => boolean;
  isLoggedIn: boolean;
  classroomHomeRoute: string;
  initials: string;
  firstName: string;
}>();

const open = defineModel<boolean>({ required: true });
const { phone, email, mailHref, whatsappHref } = useSiteContact();

/** "Contacto rápido" del menú móvil: WhatsApp y correo, si el panel los tiene. */
const quickContacts = computed(() => {
  const wa = whatsappHref();
  return [
    wa && phone.value ? { icon: "whatsapp", label: "WhatsApp", value: phone.value, href: wa, external: true } : null,
    email.value && mailHref.value ? { icon: "mail", label: "Email", value: email.value, href: mailHref.value, external: false } : null,
  ].filter((c): c is NonNullable<typeof c> => c !== null);
});
</script>

<template>
  <!-- Menú móvil a pantalla completa (diseño v4 `V3MobMenu`). -->
  <Drawer v-model:visible="open" position="full" :block-scroll="true">
    <template #container="{ closeCallback }">
      <div class="flex h-full flex-col overflow-y-auto bg-surface-page text-secondary-900">
        <div class="flex items-center justify-between border-b border-line px-[1.125rem] py-3.5">
          <img src="@/assets/fractal.png" alt="Fractal Studio" class="h-9 w-auto" />
          <button
            type="button"
            class="grid size-10 place-items-center rounded-full bg-secondary-900 text-white"
            aria-label="Cerrar menú"
            @click="closeCallback"
          >
            <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
            </svg>
          </button>
        </div>

        <nav class="flex flex-col px-5 py-6">
          <RouterLink
            v-for="item in navItems"
            :key="item.key"
            :to="item.to"
            @click="open = false"
            :class="[
              'flex items-center justify-between border-b border-line py-5 font-display text-[1.75rem] font-bold tracking-[-0.02em]',
              isActive(item.to) ? 'text-primary-500' : 'text-secondary-900',
            ]"
          >
            {{ item.label }}
            <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M3 8H13M9 4L13 8L9 12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </RouterLink>
        </nav>

        <div class="flex flex-col gap-2 border-t-4 border-surface-cream px-5 py-6">
          <template v-if="isLoggedIn">
            <RouterLink :to="{ name: classroomHomeRoute }" @click="open = false">
              <LandingButton size="lg" class="w-full justify-between!">Mi aula</LandingButton>
            </RouterLink>
            <!-- Atajo al perfil, igual que el chip del desktop. -->
            <RouterLink
              :to="{ name: 'classroom-account' }"
              class="flex items-center justify-center gap-2.5 py-2.5 font-body text-[0.9375rem] font-medium"
              @click="open = false"
            >
              <span class="grid size-7 shrink-0 place-items-center rounded-full bg-primary-500 font-display text-[0.8125rem] font-bold text-white">
                {{ initials }}
              </span>
              {{ firstName }}
            </RouterLink>
          </template>
          <template v-else>
            <RouterLink to="/programs" @click="open = false">
              <LandingButton size="lg" class="w-full justify-between!">Postular ahora</LandingButton>
            </RouterLink>
            <RouterLink :to="{ name: 'classroom-login' }" @click="open = false">
              <LandingButton variant="ghost" size="md" :arrow="false" class="w-full justify-center">
                Iniciar sesión
              </LandingButton>
            </RouterLink>
          </template>
        </div>

        <!-- Solo los canales que cargó el panel; sin ninguno, no hay bloque. -->
        <div v-if="quickContacts.length" class="border-t border-line px-5 py-6">
          <p class="mb-3.5 font-mono text-[0.688rem] tracking-[0.08em] text-secondary-400 uppercase">Contacto rápido</p>
          <div class="flex flex-col gap-2.5">
            <a
              v-for="c in quickContacts"
              :key="c.label"
              :href="c.href"
              :target="c.external ? '_blank' : undefined"
              :rel="c.external ? 'noopener' : undefined"
              class="flex items-center gap-3 rounded-adm-md border border-line bg-surface-paper px-4 py-3.5"
            >
              <span class="grid size-9 shrink-0 place-items-center rounded-adm-sm bg-accent-soft text-primary-500">
                <svg v-if="c.icon === 'whatsapp'" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M3 21L4.5 16.5C2 12 4 6 9 4S20 6 20 12C20 17 14 21 9 18.5L3 21Z" />
                </svg>
                <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="2" y="4" width="20" height="16" rx="2" /><path d="M2 7L12 13L22 7" />
                </svg>
              </span>
              <span class="min-w-0">
                <span class="block text-[0.813rem] text-secondary-500">{{ c.label }}</span>
                <span class="mt-0.5 block truncate font-display text-[0.938rem] font-bold">{{ c.value }}</span>
              </span>
            </a>
          </div>
        </div>
      </div>
    </template>
  </Drawer>
</template>
