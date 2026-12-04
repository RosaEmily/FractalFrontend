import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";

import { getDocumentRule } from "@/modules/admin/constants/documents";
import { useToastStore } from "@/shared/stores/useToastStore";
import userService from "@/modules/admin/modules/security/modules/users/services/user.service";
import type { UserBodyDTO } from "@/modules/admin/modules/security/modules/users/dto/user.dto";
import roleService from "@/modules/admin/modules/security/modules/roles/services/role.service";
import { teacherCreateSchema } from "./teacher-create-schema";

/** Estado, esquema y envío del alta de instructores. */
export function useTeacherCreate() {
  const router = useRouter();
  const toast = useToastStore();

  /** Id del rol TEACHER, necesario para el alta. Se resuelve al montar. */
  const roleId = ref<number | null>(null);
  const photo = ref<File | null>(null);

  /*
   * El tipo de documento elegido. Se sigue aparte de `CrudForm` porque de él
   * dependen la longitud válida, la máscara y el texto de ayuda del número.
   */
  const documentType = ref<string | null>(null);
  const documentRule = computed(() => getDocumentRule(documentType.value));

  const initialValues = ref<UserBodyDTO>({
    first_name: null,
    last_name: null,
    // El rol lo fija el submit con el id resuelto al montar.
    roles: [],
    email: null,
    password: null,
    gender: null,
    // El alta de docente no lo expone; la API aplica el default de la columna.
    max_sessions: 1,
    document_type: null,
    document_number: null,
    phone: null,
    specialty: null,
    experience_years: null,
    description: null,
    academic_degree: null,
    other_academic_degree: null,
    // Campos de la ficha de alumno: este formulario no los pide.
    education_level: null,
    career: null,
    other_career: null,
    birth_date: null,
    address: null,
  });

  const initials = computed(() => {
    const first = initialValues.value.first_name ?? "";
    const last = initialValues.value.last_name ?? "";
    return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
  });

  onMounted(async () => {
    const roles = await roleService.all();
    roleId.value = roles.find((role) => role.name === "TEACHER")?.id ?? null;

    // Sin el rol no se puede crear el perfil: la API lo exige para validar sus
    // campos. Es preferible avisar acá que fallar al enviar.
    if (!roleId.value) {
      toast.showToastError({
        detail: 'No encontramos el rol TEACHER. Créalo en Seguridad → Roles.',
      });
      router.replace({ name: "teachers.list" });
    }
  });

  const formSchema = computed(() => teacherCreateSchema(documentType.value));

  /** Manda el rol y la foto junto al resto: `BaseRepository` arma el multipart. */
  const onSubmit = (body: Record<string, unknown>) =>
    userService.create({
      ...body,
      roles: [roleId.value],
      ...(photo.value ? { photo_url: photo.value } : {}),
    } as never);

  return { photo, documentType, documentRule, initialValues, initials, formSchema, onSubmit };
}
