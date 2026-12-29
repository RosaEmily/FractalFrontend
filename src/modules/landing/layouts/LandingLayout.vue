<template>
  <!-- El navbar queda quieto arriba y el scroll vive DEBAJO de él, en su propio
       contenedor: la barra de desplazamiento empieza bajo el header en vez de
       recorrer la ventana entera por detrás. -->
  <div class="flex h-dvh flex-col overflow-hidden">
    <Navbar />
    <div ref="scroller" class="min-h-0 flex-1 overflow-y-auto">
      <main>
        <slot />
      </main>
      <!-- Pie, aviso de cookies y «volver arriba»: los comparten todas las páginas. -->
      <div class="hv7">
        <HomeFooter />
        <CookieConsent />
        <BackToTop />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { onMounted, provide, ref, watch } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import Navbar from '../components/NavbarHeader.vue'
  import '../components/home/base.css'
  import HomeFooter from '../components/home/HomeFooter.vue'
  import CookieConsent from '../components/home/CookieConsent.vue'
  import BackToTop from '../components/home/BackToTop.vue'
  import { useGeneralStore } from '../stores/useGeneralStore'
  import { landingScrollerKey } from '../composables/useLandingScroller'
  import { applyPageMeta, setCanonical } from '@/shared/utils/meta'
  import type { PageMeta } from '@/shared/interface/meta'

  const route = useRoute()
  const scroller = ref<HTMLElement | null>(null)
  provide(landingScrollerKey, scroller)

  /*
   * El `scrollBehavior` del router sube la VENTANA, que ya no se desplaza. Pasar
   * de un programa a otro reutiliza esta página sin desmontarla, así que sin
   * esto el detalle nuevo se abriría a media altura.
   */
  watch(() => route.path, () => scroller.value?.scrollTo({ top: 0 }))

  /*
   * SEO del sitio público. La portada y lo que no declara datos propios usan
   * Sitio web → Configuración; las fichas (programa, docente, página de
   * información) ponen los suyos al recibirlos.
   */
  const general = useGeneralStore()
  const router = useRouter()
  const OWN_SEO = ['program-detail', 'instructor-detail', 'info-page']
  onMounted(() => general.ensure())
  watch(
    [() => route.path, () => general.data],
    ([path, d], [previous]) => {
      setCanonical(router.resolve(path).href)
      // En una ficha solo se limpia al cambiar de página: la ficha manda después.
      if (OWN_SEO.includes(String(route.name)) && path === previous) return
      const base = (route.meta.page as PageMeta | undefined)?.base
      const title = base?.title ?? (route.name === 'home' ? d?.meta_title || d?.site_name : undefined)
      applyPageMeta({ base: { ...base, description: base?.description ?? d?.meta_description ?? undefined } })
      if (title) document.title = base?.title ? `${title} | Fractal Studio` : title
    },
    { immediate: true },
  )
</script>
