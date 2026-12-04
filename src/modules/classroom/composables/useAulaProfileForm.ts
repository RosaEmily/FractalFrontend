import { computed, reactive, ref, watch } from "vue";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import profileService from "@/modules/admin/modules/profile/services/profile.service";
import type { Profile } from "@/modules/admin/modules/profile/models/profile.model";
import type { AulaProfileUpdateBodyDTO } from "@/modules/admin/modules/profile/dto/profile.dto";
import { formatDate } from "../utils/format";

export function useAulaProfileForm(
  getProfile: () => Profile | null,
  onUpdated: (profile: Profile) => void,
) {
const toastStore = useToastStore();

const editing = ref(false);
const saving = ref(false);

const kind = computed(() => getProfile()?.profile?.kind ?? null);
const isTeacher = computed(() => kind.value === "teacher");

/** Copia editable. Se rehace al entrar en edición para que Cancelar descarte. */
const form = reactive<AulaProfileUpdateBodyDTO>({});

const resetForm = () => {
  const p = getProfile();
  if (!p) return;

  Object.assign(form, {
    first_name: p.first_name,
    last_name: p.last_name,
    gender: p.gender,
  });

  const detail = p.profile;
  if (!detail) return;

  if (detail.kind === "student") {
    Object.assign(form, {
      birth_date: detail.birth_date,
      phone: detail.phone,
      address: detail.address,
      education_level: detail.education_level,
      career: detail.career,
      other_career: detail.other_career,
    });

    return;
  }

  Object.assign(form, {
    phone: detail.phone,
    academic_degree: detail.academic_degree,
    other_academic_degree: detail.other_academic_degree,
    specialty: detail.specialty,
    experience_years: detail.experience_years,
    description: detail.description,
  });
};

watch(() => getProfile(), resetForm, { immediate: true });

/**
 * Filas en modo lectura. Salen de los `*_name` que ya resuelve el Resource, no
 * de mapear la clave acá: el catálogo vive en la API.
 */
const rows = computed<[string, string][]>(() => {
  const p = getProfile();
  if (!p) return [];

  const base: [string, string][] = [
    ["Nombres", p.first_name],
    ["Apellidos", p.last_name],
  ];

  const detail = p.profile;

  if (detail?.kind === "student") {
    return [
      ...base,
      ["Fecha de nacimiento", formatDate(detail.birth_date, true) || "—"],
      ["Género", p.gender_name],
      ["Teléfono", detail.phone ?? "—"],
      ["Dirección", detail.address ?? "—"],
      ["Nivel educativo", detail.education_level_name ?? "—"],
      ["Carrera", detail.career_name ?? "—"],
    ];
  }

  if (detail?.kind === "teacher") {
    return [
      ...base,
      ["Género", p.gender_name],
      ["Teléfono", detail.phone ?? "—"],
      ["Grado académico", detail.academic_degree_name ?? "—"],
      ["Especialidad", detail.specialty ?? "—"],
      ["Años de experiencia", String(detail.experience_years ?? "—")],
      ["Biografía", detail.description ?? "—"],
    ];
  }

  return [...base, ["Género", p.gender_name]];
});

const save = async () => {
  saving.value = true;
  const { data, error } = await safeRequest(() => profileService.update(form));
  saving.value = false;

  if (error || !data) return;

  onUpdated(data);
  editing.value = false;
  toastStore.showToastSuccess({ detail: "Perfil actualizado" });
};

const cancel = () => {
  resetForm();
  editing.value = false;
};

  return { editing, saving, isTeacher, form, rows, save, cancel };
}
