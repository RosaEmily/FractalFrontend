<script setup lang="ts">
import { computed, reactive } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import logo from '@/assets/fractal.png'
import FooterIcon from '@/shared/components/footer-icon.vue'
import { useSiteContact } from '../../composables/useSiteContact'
import { buildFooterView } from '../../composables/footerView'
import { useGeneralStore } from '../../stores/useGeneralStore'
import { useCookieConsent } from '../../composables/useCookieConsent'
import FooterName from './FooterName.vue'
import './pie.css'

const route = useRoute()
const store = useGeneralStore()
const { email, phone, address, whatsappHref, socialNetworks, footer } = useSiteContact()

const loading = computed(() => !store.data && !store.error)

const view = computed(() =>
  buildFooterView({
    brandText: footer.value?.brandText,
    legalName: footer.value?.legalName,
    locationText: footer.value?.locationText,
    columns: footer.value?.columns,
    email: email.value,
    phone: phone.value,
    address: address.value,
    whatsappHref: whatsappHref(),
    socialNetworks: socialNetworks.value,
  }),
)

/* La portada v7 no promete horario de atención: el canal va solo con su nombre. */
const columns = computed(() =>
  view.value.columns
    .filter((c) => c.items.length)
    .map((c) => ({ ...c, items: c.items.map((i) => (i.icon === 'whatsapp' ? { ...i, label: 'WhatsApp' } : i)) })),
)

/* Columnas largas: se pliegan con «Ver N más». */
const open = reactive(new Set<number>())
const keep = computed(() => (columns.value.length > 6 ? 3 : 6))
const folds = (total: number) => total > keep.value + 2
const isHidden = (col: number, i: number, total: number) => folds(total) && !open.has(col) && i >= keep.value
const toggle = (col: number) => { if (!open.delete(col)) open.add(col) }

const legalName = computed(() => view.value.legalName.replace(/\.$/, ''))
const year = new Date().getFullYear()

const PIN = 'M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11zM12 8a2 2 0 1 0 .01 0'
const ICONS: Record<string, string> = { pin: PIN, whatsapp: 'M4 20l1.5-4A8 8 0 1 1 8 18.5z' }
const SOCIAL: Record<string, string> = {
  facebook: 'M15 3h-2a4 4 0 0 0-4 4v3H7v4h2v7h4v-7h3l1-4h-4V7.5c0-.6.4-1 1-1h2z',
  instagram: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 8a4 4 0 1 0 .01 0zM17.5 6.5h.01',
  linkedin: 'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8 10v7M8 7v.01M12 17v-7M12 13c0-4 5-4 5 0v4',
  youtube: 'M5 6h14a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3zM10 9l5 3-5 3z',
}
const OTHER_NETWORK = 'M10 14a4 4 0 0 0 6 .5l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5M14 10a4 4 0 0 0-6-.5l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5'

/*
 * Un enlace con ancla a la página en la que ya estás no navega (la URL es la
 * misma), así que el salto se hace acá.
 */
function onLinkClick(event: MouseEvent, href: string) {
  const [path, hash] = href.split('#')
  if (!hash || !path || !route.path.endsWith(path)) return
  const target = document.getElementById(hash)
  if (!target) return
  event.preventDefault()
  target.scrollIntoView({ behavior: 'smooth' })
}

const { summary } = useCookieConsent()
const openCookies = () => window.dispatchEvent(new CustomEvent('hv7:cookies'))
</script>

<template>
  <footer class="end">
    <div v-if="loading" class="cols" aria-busy="true" aria-label="Cargando el pie de página">
      <div class="brandcol">
        <img class="logo" :src="logo" alt="Fractal Studio">
        <span v-for="i in 3" :key="i" class="hv-sk pie-sk-line" />
      </div>
      <div v-for="c in 3" :key="c">
        <span class="hv-sk pie-sk-title" />
        <span v-for="i in 3" :key="i" class="hv-sk pie-sk-line" />
      </div>
    </div>
    <div v-else class="cols">
      <div class="brandcol">
        <img class="logo" :src="logo" alt="Fractal Studio">
        <p v-if="view.brandText">{{ view.brandText }}</p>
        <template v-if="view.socialLinks.length">
          <h4>Sigue la obra</h4>
          <div class="social">
            <a v-for="s in view.socialLinks" :key="s.name" :href="s.href" :aria-label="s.name" target="_blank" rel="noopener noreferrer">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="SOCIAL[s.name] ?? OTHER_NETWORK" /></svg>
            </a>
          </div>
        </template>
      </div>
      <div v-for="(col, c) in columns" :key="c">
        <h4>{{ col.title }}</h4>
        <ul>
          <li v-for="(item, i) in col.items" :key="i" :hidden="isHidden(c, i, col.items.length)">
            <!-- Internas con RouterLink: un <a href="/contact"> ignora la base del router. -->
            <component
              :is="item.href.startsWith('/') ? RouterLink : 'a'"
              v-bind="item.href.startsWith('/')
                ? { to: item.href }
                : { href: item.href, target: item.external ? '_blank' : undefined, rel: item.external ? 'noopener noreferrer' : undefined }"
              @click="onLinkClick($event, item.href)"
            >
              <svg v-if="item.icon && ICONS[item.icon]" viewBox="0 0 24 24" aria-hidden="true"><path :d="ICONS[item.icon]" /></svg>
              <FooterIcon v-else-if="item.icon" :name="item.icon" />
              <span>{{ item.label }}</span>
            </component>
          </li>
        </ul>
        <button v-if="folds(col.items.length)" type="button" class="cols-more" :aria-expanded="open.has(c)" @click="toggle(c)">
          {{ open.has(c) ? 'Ver menos' : `Ver ${col.items.length - keep} más` }}
        </button>
      </div>
    </div>

    <FooterName v-if="store.data?.site_name?.trim()" :name="store.data.site_name" />

    <div class="legal">
      <p v-if="!loading">© {{ year }} {{ legalName }}. Todos los derechos reservados.</p>
      <p v-else />
      <p class="legal-place">
        <template v-if="!loading && view.locationText">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="PIN" /></svg>{{ view.locationText }}
        </template>
      </p>
      <div class="legal-end">
        <button type="button" class="ck-link" @click="openCookies"><span>Cookies: <b>{{ summary }}</b></span><em>Cambiar</em></button>
      </div>
    </div>
  </footer>
</template>
