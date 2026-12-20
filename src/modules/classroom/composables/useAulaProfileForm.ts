import { computed, nextTick, reactive, ref, watch } from "vue";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import profileService from "@/modules/admin/modules/profile/services/profile.service";
import type { Profile } from "@/modules/admin/modules/profile/models/profile.model";
import type { AulaProfileUpdateBodyDTO } from "@/modules/admin/modules/profile/dto/profile.dto";
import { formatDate } from "../utils/format";
import { aulaProfileSchema } from "../schemas/profile.schema";

/** Sección del perfil: título y filas de solo lectura `[etiqueta, valor]`. */
export interface ProfileSection {
  key: "personal" | "contact" | "studies" | "professional";
  title: string;
  rows: [string, string][];
}

export function useAulaProfileForm(
  getProfile: () => Profile | null,
  onUpdated: (profile: Profile) => void,
) {
  const toastStore = useToastStore();

  const editing = ref(false);
  const saving = ref(false);

  const kind = computed(() => getProfile()?.profile?.kind ?? null);
  const isTeacher = computed(() => kind.value === "teacher");
  const isStudent = computed(() => kind.value === "student");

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
        // La API manda fecha y hora ISO; el selector espera solo `YYYY-MM-DD`.
        birth_date: detail.birth_date?.slice(0, 10) ?? null,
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
   * Secciones en modo lectura. Salen de los `*_name` que ya resuelve el Resource,
   * no de mapear la clave acá: el catálogo vive en la API.
   */
  const sections = computed<ProfileSection[]>(() => {
    const p = getProfile();
    if (!p) return [];

    const detail = p.profile;
    const dash = (value: string | number | null | undefined) =>
      value === null || value === undefined || value === ""
        ? "—"
        : String(value);

    if (detail?.kind === "student") {
      return [
        {
          key: "personal",
          title: "Personal",
          rows: [
            ["Nombres", p.first_name],
            ["Apellidos", p.last_name],
            ["Fecha de nacimiento", formatDate(detail.birth_date, true) || "—"],
            ["Género", dash(p.gender_name)],
          ],
        },
        {
          key: "contact",
          title: "Contacto",
          rows: [
            ["Teléfono", dash(detail.phone)],
            ["Dirección", dash(detail.address)],
          ],
        },
        {
          key: "studies",
          title: "Formación",
          rows: [
            ["Nivel educativo", dash(detail.education_level_name)],
            ["Carrera", dash(detail.career_name)],
          ],
        },
      ];
    }

    if (detail?.kind === "teacher") {
      return [
        {
          key: "personal",
          title: "Personal",
          rows: [
            ["Nombres", p.first_name],
            ["Apellidos", p.last_name],
            ["Género", dash(p.gender_name)],
          ],
        },
        {
          key: "contact",
          title: "Contacto",
          rows: [["Teléfono", dash(detail.phone)]],
        },
        {
          key: "professional",
          title: "Perfil profesional",
          rows: [
            ["Grado académico", dash(detail.academic_degree_name)],
            ["Especialidad", dash(detail.specialty)],
            ["Años de experiencia", dash(detail.experience_years)],
            ["Biografía", dash(detail.description)],
          ],
        },
      ];
    }

    return [
      {
        key: "personal",
        title: "Personal",
        rows: [
          ["Nombres", p.first_name],
          ["Apellidos", p.last_name],
          ["Género", dash(p.gender_name)],
        ],
      },
    ];
  });

  /** Avance de la ficha: campos con dato sobre el total (sin contar el nombre). */
  const completion = computed(() => {
    const rows = sections.value
      .flatMap((section) => section.rows)
      .filter(([label]) => label !== "Nombres" && label !== "Apellidos");
    const missing = rows
      .filter(([, value]) => value === "—")
      .map(([label]) => label);
    const total = rows.length;

    return {
      percent: total
        ? Math.round(((total - missing.length) / total) * 100)
        : 100,
      missing,
    };
  });

  /** Foto de los valores al abrir el formulario, para saber si hay algo que guardar. */
  const initial = ref("");
  const dirty = computed(() => JSON.stringify(form) !== initial.value);

  const startEditing = async () => {
    showErrors.value = false;
    resetForm();
    editing.value = true;
    // Los campos (teléfono, fecha) normalizan su valor al montarse: la foto se
    // toma DESPUÉS, o el formulario nacería como "con cambios".
    await nextTick();
    await nextTick();
    initial.value = JSON.stringify(form);
  };

  /**
   * Errores por campo. Se muestran tras el primer intento de guardar (o al salir
   * de un campo ya tocado): validar mientras alguien escribe el primer carácter
   * es hostil.
   */
  const showErrors = ref(false);
  const errors = computed<Record<string, string>>(() => {
    if (!showErrors.value) return {};

    const result = aulaProfileSchema.safeParse(form);
    if (result.success) return {};

    const map: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !map[key]) map[key] = issue.message;
    }

    return map;
  });

  const save = async () => {
    showErrors.value = true;
    const parsed = aulaProfileSchema.safeParse(form);
    if (!parsed.success) {
      toastStore.showToastError({
        detail: "Revisa los campos marcados en rojo.",
      });

      return;
    }

    saving.value = true;
    const { data, error } = await safeRequest(() =>
      profileService.update(form),
    );
    saving.value = false;

    if (error || !data) return;

    onUpdated(data);
    editing.value = false;
    toastStore.showToastSuccess({ detail: "Perfil actualizado" });
  };

  const cancel = () => {
    showErrors.value = false;
    resetForm();
    editing.value = false;
  };

  return {
    editing,
    saving,
    isTeacher,
    isStudent,
    form,
    errors,
    sections,
    completion,
    dirty,
    startEditing,
    save,
    cancel,
  };
}
