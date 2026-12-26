<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Testimonial } from '../../models/testimonial.model'

const props = defineProps<{ review: Testimonial }>()

/* Una foto rota se cambia por la inicial. */
const failed = ref(false)
watch(() => props.review.image, () => { failed.value = false })

const stars = computed(() => Math.max(0, Math.min(5, Math.round(props.review.stars) || 0)))
const detail = computed(() =>
  props.review.program || [props.review.career, props.review.work].filter(Boolean).join(' · '),
)
</script>

<template>
  <blockquote>
    <div v-if="stars" class="stars" role="img" :aria-label="`${stars} de 5`">{{ '★'.repeat(stars) }}</div>
    <p>{{ review.opinion }}</p>
    <footer>
      <i>
        <img v-if="review.image && !failed" :src="review.image" alt="" draggable="false" loading="lazy" @error="failed = true">
        <template v-else>{{ review.name.trim()[0] ?? '?' }}</template>
      </i>
      <span><b>{{ review.name }}</b>{{ detail }}</span>
    </footer>
  </blockquote>
</template>
