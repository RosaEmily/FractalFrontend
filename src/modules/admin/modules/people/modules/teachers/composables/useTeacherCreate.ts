import { useToastStore } from "@/shared/stores/useToastStore";
import { computed, ref } from "vue";

import { getDocumentRule } from "@/modules/admin/constants/documents";
import userService from "@/modules/admin/modules/security/modules/users/services/user.service";
import type { UserBodyDTO } from "@/modules/admin/modules/security/modules/users/dto/user.dto";
import { useCreateRole } from "@/modules/admin/modules/people/shared/form/useCreateRole";
import { teacherCreateSchema } from "./teacher-create-schema";

/** Estado, esquema y envío del alta de instructores. */
export function useTeacherCreate() {
  /** Id del rol TEACHER, necesario para el alta. Se resuelve al montar. */
  const { roleId } = useCreateRole("TEACHER", { name: "teachers.list" });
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

  const formSchema = computed(() => teacherCreateSchema(documentType.value));

  /** Manda el rol y la foto junto al resto: `BaseRepository` arma el multipart. */
  const onSubmit = (body: Record<string, unknown>) => {
    // El rol llega por una petición aparte: sin él se enviaría `roles: [null]`.
    if (!roleId.value) {
      useToastStore().showToastError({ detail: "Aún se está cargando el rol. Inténtalo de nuevo en un momento." });
      // Rechazar (no resolver null): CrudForm lo tomaría como éxito y redirigiría sin crear nada.
      return Promise.reject(new Error("Rol no cargado"));
    }
    return userService.create({
      ...body,
      roles: [roleId.value],
      ...(photo.value ? { photo_url: photo.value } : {}),
    } as never);
  };

  return {
    photo,
    documentType,
    documentRule,
    initialValues,
    formSchema,
    onSubmit,
  };
}
