import { computed, ref } from "vue";

import { getDocumentRule } from "@/modules/admin/constants/documents";

import type { UserBodyDTO } from "../dto/user.dto";
import roleService from "../../roles/services/role.service";
import type { Role } from "../../roles/models/role.model";

/**
 * Estado compartido por los formularios de crear y actualizar usuario.
 *
 * La API valida los campos del perfil según los roles enviados: con TEACHER
 * exige los de docente y con STUDENT los de alumno, en el mismo request.
 * El formulario los muestra u oculta siguiendo esa misma regla.
 */
export function useUserFormState() {
  const roles = ref<Role[]>([]);
  const selectedRoles = ref<number[]>([]);

  const loadingRoles = ref(true);
  const rolesFailed = ref(false);

  const loadRoles = async () => {
    loadingRoles.value = true;
    rolesFailed.value = false;
    try {
      roles.value = await roleService.all();
    } catch {
      rolesFailed.value = true;
    } finally {
      loadingRoles.value = false;
    }
    return roles.value;
  };

  const roleNames = computed(() =>
    roles.value
      .filter((role) => selectedRoles.value.includes(role.id))
      .map((role) => role.name),
  );

  const isTeacher = computed(() => roleNames.value.includes("TEACHER"));
  const isStudent = computed(() => roleNames.value.includes("STUDENT"));

  /*
   * La foto va fuera del esquema de Zod: es un `File`, no un valor de formulario,
   * y `CrudForm` tipa sus campos como string. Se adjunta al body en el submit —
   * `BaseRepository` detecta el archivo y arma el multipart.
   */
  const photo = ref<File | null>(null);

  const initialValues = ref<UserBodyDTO>({
    first_name: null,
    last_name: null,
    email: null,
    password: null,
    gender: null,
    // Default de la columna (`unsignedTinyInteger default 1`).
    max_sessions: 1,
    roles: [],
    // Perfil docente
    specialty: null,
    experience_years: null,
    description: null,
    academic_degree: null,
    other_academic_degree: null,
    // Perfil alumno
    education_level: null,
    career: null,
    other_career: null,
    birth_date: null,
    address: null,
    // Comunes a ambos perfiles
    document_type: null,
    document_number: null,
    phone: null,
  });

  /** Iniciales para el hueco del avatar mientras no hay foto elegida. */
  /*
   * El tipo de documento elegido. Se sigue aparte de `CrudForm` porque de él
   * dependen la longitud válida, el tope de caracteres y el texto de ayuda.
   */
  const documentType = ref<string | null>(null);
  const documentRule = computed(() => getDocumentRule(documentType.value));

  /** Mantiene `selectedRoles` en sincronía con lo elegido en el multiselect. */
  const onRolesChange = (value: unknown) => {
    selectedRoles.value = Array.isArray(value) ? (value as number[]) : [];
  };

  return {
    roles,
    loadingRoles,
    rolesFailed,
    selectedRoles,
    loadRoles,
    isTeacher,
    isStudent,
    photo,
    initialValues,
    documentType,
    documentRule,
    onRolesChange,
  };
}
