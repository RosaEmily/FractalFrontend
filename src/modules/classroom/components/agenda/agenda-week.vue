<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import type { Session } from "../../models/classroom.model";
import { AulaCard } from "../ui";
import { HOUR_ROW_REM } from "../../composables/useStudentAgenda";
import type { PositionedSession } from "../../utils/agenda-layout";
import { minutesOf, todayLocal } from "../../utils/format";
import { endMinutes } from "../../utils/agenda-layout";
import AgendaEvent from "./agenda-event.vue";

const props = defineProps<{
  today: string;
  weekDays: { key: string; label: string; date: string }[];
  hours: number[];
  hourFrom: number;
  positioned: Map<string, PositionedSession[]>;
  blockStyle: (item: PositionedSession) => Record<string, string>;
}>();

defineEmits<{ open: [session: Session] }>();

const scroller = ref<HTMLElement | null>(null);

/* La rejilla está en la zona del navegador: la línea roja y "hoy" también. */
const minutesNow = () => {
  const date = new Date();
  return date.getHours() * 60 + date.getMinutes();
};
const clock = ref(Date.now());
const now = ref(minutesNow());
const classDay = ref(todayLocal());
let timer: ReturnType<typeof setInterval> | undefined;

const hourRowStyle = { height: `${HOUR_ROW_REM}rem` };
const gridStyle = computed(() => ({
  height: `${props.hours.length * HOUR_ROW_REM}rem`,
}));

const nowTop = computed(() => {
  const offset = (now.value / 60 - props.hourFrom) * HOUR_ROW_REM;

  return offset >= 0 && offset <= props.hours.length * HOUR_ROW_REM
    ? `${offset}rem`
    : null;
});

/** Con instantes se compara el momento; sin ellos, el reloj del navegador. */
const isLive = ({ session }: PositionedSession, date: string) => {
  if (session.startsAt) {
    return (
      clock.value >= Date.parse(session.startsAt) &&
      clock.value < Date.parse(session.endsAt ?? session.startsAt)
    );
  }

  return (
    date === classDay.value &&
    !!session.startTime &&
    now.value >= minutesOf(session.startTime) &&
    now.value < endMinutes(session)
  );
};

/**
 * Al abrir (o cambiar de semana) la rejilla se acomoda sola: en la semana de
 * hoy, una hora antes de ahora; en otra, antes de la primera clase.
 */
const focusTarget = () => {
  if (props.weekDays.some((day) => day.date === classDay.value)) {
    return now.value - 60;
  }

  const starts = [...props.positioned.values()]
    .flat()
    .map(({ session }) => minutesOf(session.startTime));

  return starts.length ? Math.min(...starts) - 30 : props.hourFrom * 60;
};

const scrollToFocus = async () => {
  await nextTick();
  // Un cuadro más: el card entra con animación y su alto aún no está asentado.
  await new Promise((resolve) => requestAnimationFrame(resolve));
  const box = scroller.value;
  if (!box) return;

  const hour = Math.max(props.hourFrom, Math.floor(focusTarget() / 60));
  const row = box.querySelector<HTMLElement>(`[data-hour="${hour}"]`);
  box.scrollTop = row ? row.offsetTop : 0;
};

onMounted(() => {
  void scrollToFocus();
  timer = setInterval(() => {
    clock.value = Date.now();
    now.value = minutesNow();
    classDay.value = todayLocal();
  }, 60_000);
});
onBeforeUnmount(() => clearInterval(timer));
watch(() => props.weekDays[0]?.date, scrollToFocus);
</script>

<template>
  <AulaCard pad="none" class="overflow-hidden">
    <div
      ref="scroller"
      class="relative max-h-[calc(100dvh-19rem)] min-h-80 overflow-auto"
    >
      <div class="min-w-200">
        <!-- Cabecera de días: se queda arriba al bajar por las horas -->
        <div
          class="sticky top-0 z-20 grid grid-cols-[3.5rem_repeat(7,1fr)] border-b border-line bg-surface-paper"
        >
          <div />
          <div
            v-for="day in weekDays"
            :key="day.key"
            class="flex flex-col items-center gap-0.5 border-l border-line-soft py-2"
          >
            <span
              class="font-mono text-adm-xs uppercase tracking-[0.06em]"
              :class="
                day.date === today ? 'text-primary-600' : 'text-secondary-400'
              "
            >
              {{ day.label.slice(0, 3) }}
            </span>
            <span
              class="grid size-9 place-items-center rounded-full font-display text-adm-lg"
              :class="
                day.date === today
                  ? 'bg-primary-500 font-bold text-white'
                  : 'font-semibold text-secondary-900'
              "
            >
              {{ Number(day.date.slice(8)) }}
            </span>
          </div>
        </div>

        <!-- Rejilla horaria -->
        <div class="grid grid-cols-[3.5rem_repeat(7,1fr)]">
          <div>
            <div
              v-for="(hour, index) in hours"
              :key="hour"
              :data-hour="hour"
              class="relative pr-2 text-right font-mono text-adm-xs text-secondary-400"
              :style="hourRowStyle"
            >
              <span v-if="index" class="absolute right-2 -top-2">
                {{ String(hour).padStart(2, "0") }}:00
              </span>
            </div>
          </div>

          <div
            v-for="day in weekDays"
            :key="day.key"
            class="relative border-l border-line-soft"
            :class="day.date === today ? 'bg-accent-soft/40' : ''"
            :style="gridStyle"
          >
            <div
              v-for="hour in hours"
              :key="hour"
              class="border-t border-line-soft"
              :style="hourRowStyle"
            />

            <AgendaEvent
              v-for="item in positioned.get(day.date) ?? []"
              :key="item.session.id"
              :session="item.session"
              :live="isLive(item, day.date)"
              :shared="item.columns > 1"
              :style="blockStyle(item)"
              @open="$emit('open', $event)"
            />

            <!-- Línea de la hora actual, solo en la columna de hoy -->
            <div
              v-if="day.date === classDay && nowTop"
              class="pointer-events-none absolute inset-x-0 z-10 flex items-center"
              :style="{ top: nowTop }"
            >
              <span class="-ml-1 size-2.5 rounded-full bg-danger-DEFAULT" />
              <span class="h-0.5 flex-1 bg-danger-DEFAULT" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </AulaCard>
</template>
