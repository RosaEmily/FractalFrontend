<script setup lang="ts">
/**
 * Página informativa o legal (privacidad, términos, becas...) cuyo contenido
 * administra el panel en Sitio web → Páginas. Diseño v7.
 */
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageShell from '../../components/v7/page/PageShell.vue'
import InfoArticle from '../../components/v7/info/InfoArticle.vue'
import InfoState from '../../components/v7/info/InfoState.vue'
import ClosingSection from '../../components/home/ClosingSection.vue'
import { isUncertainFailure, safeRequest } from '@/shared/utils/request'
import { toRichHtml } from '@/shared/utils/rich-text'
import { applyPageMeta, excerpt } from '@/shared/utils/meta'
import { useServiceReload } from '@/shared/composables/useServiceStatus'
import { useSiteContact } from '../../composables/useSiteContact'
import { useGeneralStore } from '../../stores/useGeneralStore'
import { pageService } from '../../services/page.service'
import type { PageDTO } from '../../dto/page.dto'

const route = useRoute()
const router = useRouter()
const general = useGeneralStore()
const { whatsappHref } = useSiteContact()
const page = ref<PageDTO | null>(null)
const loading = ref(true)
// Fallo de conexión: distinto de "la página no existe".
const failed = ref(false)
let loadVersion = 0

const slug = computed(() => String(route.params.slug ?? ''))

async function load(value: string) {
  const version = ++loadVersion
  loading.value = true
  failed.value = false
  page.value = null
  const { data, error } = await safeRequest(() => pageService.get(value), { showAlert: false })
  // Una respuesta tardía de otra página no debe pisar la actual.
  if (version !== loadVersion) return
  page.value = data
  failed.value = !data && !!error && isUncertainFailure(error)
  loading.value = false
}

watch(slug, load, { immediate: true })
/* También al llegar los datos del sitio: su título pisaba el de la página. */
watch([page, () => general.data], ([data]) => {
  if (!data) return
  applyPageMeta({ base: { title: data.title, description: excerpt(toRichHtml(data.content)) || general.data?.meta_description || undefined } })
}, { flush: 'post' }) // después del layout, que es hijo de esta vista
useServiceReload(() => (failed.value ? load(slug.value) : undefined))

/*
 * toRichHtml sanea el HTML (lista blanca) y convierte el Markdown de antes del editor.
 * Los enlaces internos (`/contact`) se escriben sin la base del router: un
 * `<a href="/contact">` suelto daría 404, así que se resuelven contra el router.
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
  if (!href.startsWith(`${base}/`)) return
  event.preventDefault()
  router.push(href.slice(base.length))
}

/* En una página informativa la franja habla de esa página y lleva a WhatsApp con
   el mensaje escrito; en las legales, a Contacto. */
const closing = computed(() => {
  const title = page.value && !/privacidad|terminos|cookies|legal/.test(slug.value) ? page.value.title : null
  const chat = whatsappHref(title ? `Hola, quiero información sobre ${title}` : undefined)
  if (title && chat) {
    return {
      title: title.length > 40 ? '¿Hablamos?' : `${title}: hablemos.`,
      text: 'Escríbenos y un asesor te cuenta lo que necesitas saber.',
      primary: { label: 'Escribir por WhatsApp', href: chat },
      secondary: { label: 'Ir a contacto', to: '/contact' },
    }
  }
  return {
    title: '¿Te quedó alguna duda?',
    text: 'Escríbenos y te ayudamos a resolverla.',
    primary: { label: 'Ir a contacto', to: '/contact' },
    secondary: chat ? { label: 'Prefiero WhatsApp', href: chat } : null,
  }
})
</script>

<template>
  <PageShell class="nf-page">
    <InfoState v-if="loading" state="loading" />
    <InfoArticle v-else-if="page" :key="page.slug" :title="page.title" :html="html" @content-click="onContentClick" />
    <InfoState v-else :state="failed ? 'error' : 'missing'" @retry="load(slug)" />
    <ClosingSection v-bind="closing" compact />
  </PageShell>
</template>
