<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import dayjs from 'dayjs'
import 'dayjs/locale/es'
import { shortTime } from '@/shared/utils/format'
import HomePicture from '../../home/HomePicture.vue'
import LineasArt from '../../home/LineasArt.vue'
import type { TeacherDetailCourse, TeacherDetailSchedule } from '../../../models/teacher.model'

const props = defineProps<{ course: TeacherDetailCourse; index: number }>()

/** "2027-01-09" → "9 ene 2027", sin correr el día por la zona horaria. */
const day = (value: string) => dayjs(value.slice(0, 10)).locale('es').format('D MMM YYYY')

/** Posición del horario en una barra de 7:00 a 23:00. */
function span(schedule: TeacherDetailSchedule) {
  const at = (time: string) => {
    const [h = 0, m = 0] = String(time).split(':').map(Number)
    return Math.min(1, Math.max(0, (h + m / 60 - 7) / 16))
  }
  const start = at(schedule.start_time)
  const width = at(schedule.end_time) - start
  return width > 0 ? { '--a': start, '--w': width } : null
}

const times = computed(() => (props.course.schedules ?? []).map((s) => ({ ...s, bar: span(s) })))

const card = ref<HTMLElement | null>(null)
const entered = ref(false)
let io: IntersectionObserver | null = null
onMounted(() => {
  io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return
    entered.value = true
    io?.disconnect()
  }, { threshold: 0.08 })
  io.observe(card.value!)
})
onBeforeUnmount(() => io?.disconnect())
</script>

<template>
  <article ref="card" class="dc-card" :class="[`dt-c${index % 3}`, { 'rv-in': entered }]" :style="{ '--col': index % 3 }" data-live>
    <div class="dt-media">
      <LineasArt :i="index" />
      <HomePicture :src="course.image_url" :alt="course.name" />
    </div>
    <div class="dc-body">
      <p v-if="course.program_name" class="dc-program">
        <template v-if="course.program_prefix">{{ course.program_prefix }} · </template>{{ course.program_name }}
      </p>
      <h3 :title="course.name">{{ course.name }}</h3>
      <ul v-if="course.tags?.length" class="dt-tags">
        <li v-for="tag in course.tags" :key="tag">{{ tag }}</li>
      </ul>
      <ul v-if="times.length" class="dc-times">
        <li v-for="(s, i) in times" :key="i">
          <span>{{ s.day }}</span>
          <b>{{ shortTime(s.start_time) }} – {{ shortTime(s.end_time) }}</b>
          <i v-if="s.bar" class="dt-span" aria-hidden="true"><i :style="s.bar" /></i>
        </li>
      </ul>
      <p v-else class="dc-none">Horario por confirmar</p>
      <div class="dc-foot">
        <p v-if="course.start_date">
          {{ day(course.start_date) }}<template v-if="course.end_date"> al {{ day(course.end_date) }}</template>
        </p>
        <RouterLink
          v-if="course.offer_id" class="btn white" :to="{ name: 'program-detail', params: { id: course.offer_id } }"
          :aria-label="course.program_name ? `Ver programa ${course.program_name}` : undefined"
        >Ver programa</RouterLink>
      </div>
    </div>
  </article>
</template>
