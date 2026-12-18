<script setup lang="ts">
defineProps<{ address: string; mapsHref: string | null }>()
</script>

<template>
        <!-- Map placeholder: ilustración; el enlace real es "Cómo llegar". -->
        <div v-if="address" class="bg-surface-cream border border-line rounded-lg shadow-sm overflow-hidden relative" style="height: 220px">
          <svg width="100%" height="100%" viewBox="0 0 600 220" class="absolute inset-0 text-line">
            <!-- Blocks -->
            <g class="fill-surface-paper stroke-line" stroke-width="1">
              <rect x="40" y="30" width="80" height="50" rx="3"/>
              <rect x="140" y="20" width="60" height="40" rx="3"/>
              <rect x="40" y="100" width="60" height="40" rx="3"/>
              <rect x="120" y="100" width="80" height="60" rx="3"/>
              <rect x="220" y="20" width="60" height="60" rx="3"/>
              <rect x="300" y="30" width="70" height="50" rx="3"/>
              <rect x="220" y="100" width="80" height="60" rx="3"/>
              <rect x="320" y="100" width="60" height="50" rx="3"/>
              <rect x="400" y="20" width="80" height="40" rx="3"/>
              <rect x="400" y="80" width="60" height="60" rx="3"/>
              <rect x="480" y="40" width="70" height="80" rx="3"/>
              <rect x="40" y="160" width="100" height="50" rx="3"/>
              <rect x="160" y="170" width="70" height="40" rx="3"/>
              <rect x="250" y="170" width="80" height="40" rx="3"/>
              <rect x="350" y="160" width="100" height="50" rx="3"/>
              <rect x="470" y="140" width="80" height="70" rx="3"/>
            </g>
            <!-- Streets -->
            <g class="stroke-line" stroke-width="6" stroke-opacity="0.6">
              <line x1="0" y1="90" x2="600" y2="90"/>
              <line x1="0" y1="155" x2="600" y2="155"/>
              <line x1="125" y1="0" x2="125" y2="220"/>
              <line x1="290" y1="0" x2="290" y2="220"/>
              <line x1="450" y1="0" x2="450" y2="220"/>
            </g>
          </svg>

          <!-- Pin label -->
          <div class="absolute" style="top: 38%; left: 52%; transform: translate(-50%, -100%)">
            <div class="flex flex-col items-center gap-1.5">
              <div class="bg-primary-500 text-white px-3.5 py-1.5 rounded-full font-body text-[0.781rem] font-semibold flex items-center gap-2 shadow-md">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 22S20 14 20 9A8 8 0 1 0 4 9C4 14 12 22 12 22Z"/><circle cx="12" cy="9" r="3"/>
                </svg>
                Fractal Studio
              </div>
              <div class="w-4 h-4 rounded-full bg-primary-500 border-3 border-white shadow-lg animate-pulse-dot" />
            </div>
          </div>

          <span class="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] truncate px-3 py-1.5 bg-surface-paper/90 border border-line rounded-full font-mono text-[0.6875rem] tracking-wider uppercase text-secondary-600 backdrop-blur-sm">
            {{ address }}
          </span>

          <!-- Directions button -->
          <a :href="mapsHref ?? undefined" target="_blank" rel="noopener noreferrer" class="absolute top-3 right-3 px-3.5 py-1.5 bg-surface-paper border border-line rounded-full font-body text-[0.75rem] font-medium text-secondary-700 shadow-sm hover:border-primary-500/40 hover:text-primary-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 transition-colors flex items-center gap-1.5">
            <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 8H13M9 4L13 8L9 12"/>
            </svg>
            Cómo llegar
          </a>
        </div>
</template>
