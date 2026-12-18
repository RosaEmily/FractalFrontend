<script setup lang="ts">
import { SkeletonCore } from "@/shared/components";
/**
 * Página informativa o legal (privacidad, términos, becas...) cuyo contenido
 * administra el panel en Sitio web → Páginas.
 */
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import LandingLayout from '../layouts/LandingLayout.vue'
import InfoArticle from '../components/blocks/InfoArticle.vue'
import { isUncertainFailure, safeRequest } from '@/shared/utils/request'
import { toRichHtml } from '@/shared/utils/rich-text'
import { pageService } from '../services/page.service'
import type { PageDTO } from '../dto/page.dto'

const route = useRoute()
const router = useRouter()
const page = ref<PageDTO | null>(null)
const loading = ref(true)
// Fallo de conexión: distinto de "la página no existe".
const failed = ref(false)
let loadVersion = 0

async function load(slug: string) {
  const version = ++loadVersion
  loading.value = true
  failed.value = false
  page.value = null
  const { data, error } = await safeRequest(() => pageService.get(slug), { showAlert: false })
  // Una respuesta tardía de otra página no debe pisar la actual.
  if (version !== loadVersion) return
  page.value = data
  failed.value = !data && !!error && isUncertainFailure(error)
  loading.value = false
  if (data) document.title = `${data.title} | Fractal Studio`
}

watch(() => route.params.slug, (slug) => load(String(slug)), { immediate: true })

/*
 * toRichHtml sanea el HTML (lista blanca) y convierte el Markdown de antes del editor:
 * es seguro para v-html.
 *
 * Los enlaces internos del contenido (`/contact`, `/info/...`) se escriben sin la
 * base `/FractalFrontend/` del router; un `<a href="/contact">` suelto daría 404,
 * así que se resuelven contra el router.
 */
const html = computed(() =>
  toRichHtml(page.value?.content).replace(
    /href="(\/[^"]*)"/g,
    (_, path: string) => `href="${router.resolve(path).href}"`,
  ),
)

/** Navega sin recargar cuando el clic es sobre un enlace interno del contenido. */
function onContentClick(event: MouseEvent) {
  const link = (event.target as HTMLElement).closest('a')
  const href = link?.getAttribute('href')
  const base = router.options.history.base
  if (!link || !href || link.target === '_blank' || event.metaKey || event.ctrlKey) return
  // `base` es `/FractalFrontend` (sin barra final): lo que sigue es la ruta del router.
  if (!href.startsWith(`${base}/`)) return
  event.preventDefault()
  router.push(href.slice(base.length))
}
</script>

<template>
  <LandingLayout>
    <section class="bg-surface-page px-6 md:px-16 py-16 md:py-24 min-h-[60vh]">
      <div class="max-w-3xl mx-auto">
        <div v-if="loading" class="space-y-4" aria-busy="true">
          <SkeletonCore class="bg-surface-sand!" border-radius="0.375rem" width="66.666667%" height="2.5rem" />
          <SkeletonCore class="bg-surface-sand!" border-radius="0.375rem" height="1rem" />
          <SkeletonCore class="bg-surface-sand!" border-radius="0.375rem" width="83.333333%" height="1rem" />
          <SkeletonCore class="bg-surface-sand!" border-radius="0.375rem" width="66.666667%" height="1rem" />
        </div>

        <InfoArticle v-else-if="page" :title="page.title" :html="html" @content-click="onContentClick" />

        <div v-else-if="failed" class="text-center py-16">
          <h1 class="font-display font-bold text-[2rem] text-secondary-900 mb-3">
            No pudimos cargar la página
          </h1>
          <p class="font-body text-secondary-500 mb-6">Revisa tu conexión e inténtalo de nuevo.</p>
          <button
            type="button"
            class="font-body font-semibold text-primary-500 hover:underline"
            @click="load(String(route.params.slug))"
          >
            Reintentar
          </button>
        </div>

        <div v-else class="text-center py-16">
          <p class="font-mono text-[0.6875rem] tracking-widest uppercase text-secondary-400 mb-3">404</p>
          <h1 class="font-display font-bold text-[2rem] text-secondary-900 mb-3">
            Esta página no está disponible
          </h1>
          <p class="font-body text-secondary-500 mb-6">
            Puede que se haya movido o que todavía no esté publicada.
          </p>
          <RouterLink to="/" class="font-body font-semibold text-primary-500 hover:underline">
            Volver al inicio
          </RouterLink>
        </div>
      </div>
    </section>
  </LandingLayout>
</template>
