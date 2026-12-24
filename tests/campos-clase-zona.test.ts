// Los formularios muestran la hora del navegador y devuelven a los modelos la hora de Lima.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, reactive } from "vue";
import { mount } from "./auditoria3-helpers";
import SessionSlotFields from "@/modules/admin/components/ui/session-slot-fields.vue";
import ScheduleRow from "@/modules/admin/modules/catalog/modules/offers/components/ScheduleRow.vue";

type Picker = { value: unknown; set: (value: unknown) => void };
const pickers: Picker[] = [];

vi.mock("@/shared/components", async () => {
  const { defineComponent, h } = await import("vue");
  const Stub = defineComponent({ setup: () => () => h("i") });
  return {
    SelectCore: Stub,
    InputNumberCore: Stub,
    HeroCore: Stub,
    DatePicketCore: defineComponent({
      props: ["modelValue"],
      emits: ["update:modelValue"],
      setup(props, { emit }) {
        pickers.push({
          get value() {
            return props.modelValue;
          },
          set: (value) => emit("update:modelValue", value),
        });
        return () => h("i");
      },
    }),
  };
});

const originalTz = process.env.TZ;
beforeAll(() => {
  process.env.TZ = "Europe/Madrid";
});
afterAll(() => {
  process.env.TZ = originalTz;
});

describe("campos vistos desde Madrid", () => {
  it("clase: muestra el día y las horas de Madrid y guarda las de Lima", async () => {
    pickers.length = 0;
    const lima = reactive({ date: "2030-01-07", start: "19:00:00", end: "21:00:00" });
    mount(
      defineComponent({
        setup: () => () =>
          h(SessionSlotFields, {
            ...lima,
            errors: {},
            "onUpdate:date": (value: string | null) => (lima.date = value!),
            "onUpdate:start": (value: string | null) => (lima.start = value!),
            "onUpdate:end": (value: string | null) => (lima.end = value!),
          }),
      }),
    );
    const [date, start, end] = pickers as [Picker, Picker, Picker];
    expect([date.value, start.value, end.value]).toEqual(["2030-01-08", "01:00:00", "03:00:00"]);

    start.set("02:00:00");
    await nextTick();
    expect(lima).toEqual({ date: "2030-01-07", start: "20:00:00", end: "21:00:00" });

    date.set("2030-01-15");
    await nextTick();
    expect(lima).toEqual({ date: "2030-01-14", start: "20:00:00", end: "21:00:00" });
    expect([date.value, start.value]).toEqual(["2030-01-15", "02:00:00"]);
  });

  it("horario semanal: entrega HH:mm:ss al selector y conserva el día de Lima", () => {
    pickers.length = 0;
    const schedule = { dayOfWeek: "monday", startTime: "19:00:00", endTime: "21:00:00", durationMin: null };
    mount(ScheduleRow, { schedule, removable: false });

    expect(pickers.map((p) => p.value)).toEqual(["01:00:00", "03:00:00"]);
    expect(schedule.dayOfWeek).toBe("monday");
  });
});
