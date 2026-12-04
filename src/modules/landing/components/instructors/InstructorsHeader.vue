<script setup lang="ts">
defineProps<{
  stats: { teachers: number | string; specialties: number | string; avgYears: number | string }
}>()
</script>

<template>
  <section class="bg-surface-page border-b border-line px-6 md:px-16 py-16 relative overflow-hidden">
    <!-- Decorative circle -->
    <div class="absolute -right-30 -top-30 w-95 h-95 rounded-full bg-accent-soft opacity-50 pointer-events-none" />

    <div class="relative flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8 flex-wrap">
      <div>
        <p class="font-mono text-[0.6875rem] tracking-widest uppercase text-secondary-400 mb-3">CLAUSTRO · DOCENTES {{ new Date().getFullYear() }}</p>
        <h1 class="font-display font-bold text-[clamp(48px,6vw,72px)] leading-[0.98] tracking-tight text-secondary-900">
          Instructores<span class="text-primary-500">.</span>
        </h1>
        <p class="font-body text-[1rem] text-secondary-500 leading-relaxed mt-3 max-w-xl text-pretty">
          Profesionales con experiencia coordinando obras reales en Perú y el extranjero. Cada uno certificado por Autodesk en sus especialidades.
        </p>
      </div>

      <!-- Stats pills -->
      <div class="flex gap-4 flex-wrap">
        <div
          v-for="stat in [
            { label: 'DOCENTES',      value: stats.teachers,    icon: 'graduate' },
            { label: 'ESPECIALIDADES', value: stats.specialties, icon: 'sparkle'  },
            { label: 'AÑOS PROMEDIO',  value: stats.avgYears,    icon: 'clock'    },
          ]"
          :key="stat.label"
          class="bg-surface-paper border border-line rounded-lg px-4 py-3.5 flex items-center gap-3 min-w-35 shadow-sm"
        >
          <div class="w-9 h-9 rounded-lg bg-accent-soft flex items-center justify-center text-primary-500 shrink-0">
            <!-- Graduate icon -->
            <svg v-if="stat.icon === 'graduate'" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>
            </svg>
            <!-- Sparkle icon -->
            <svg v-else-if="stat.icon === 'sparkle'" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
            </svg>
            <!-- Clock icon -->
            <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="9"/><path d="M12 7V12L15.5 14"/>
            </svg>
          </div>
          <div>
            <div class="font-display font-bold text-[1.375rem] leading-none text-secondary-900">{{ stat.value }}{{ typeof stat.value === 'number' ? '+' : '' }}</div>
            <div class="font-mono text-[0.594rem] tracking-widest uppercase text-secondary-400 mt-1">{{ stat.label }}</div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
