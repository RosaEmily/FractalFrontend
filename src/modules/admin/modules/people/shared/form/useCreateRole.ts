import { onMounted, ref } from "vue";
import { useRouter, type RouteLocationRaw } from "vue-router";

import { RequestError } from "@/shared/errors/request.error";
import { useToastStore } from "@/shared/stores/useToastStore";
import { useUserStore } from "@/modules/admin/stores/useUserStore";
import roleService from "@/modules/admin/modules/security/modules/roles/services/role.service";

/**
 * Resuelve el id del rol (STUDENT/TEACHER) que necesita el alta de personas,
 * que se hace por `security/users`.
 *
 * Distingue las causas para no culpar al rol de un problema de permisos:
 * sin `USERS_CREATE` ni se consulta, y un 403 al leer roles se explica como tal.
 * En cualquier fallo devuelve al listado.
 */
export function useCreateRole(roleName: string, listRoute: RouteLocationRaw) {
  const router = useRouter();
  const toast = useToastStore();
  const user = useUserStore();

  const roleId = ref<number | null>(null);

  const fail = (detail: string) => {
    toast.showToastError({ detail });
    router.replace(listRoute);
  };

  onMounted(async () => {
    if (!user.can("USERS_CREATE")) {
      fail("No tienes permiso para crear usuarios (USERS_CREATE).");
      return;
    }

    try {
      const roles = await roleService.all();
      roleId.value = roles.find((role) => role.name === roleName)?.id ?? null;
    } catch (error) {
      if (error instanceof RequestError && error.httpCode === 403) {
        fail("No tienes permiso para consultar los roles (ROLES_VIEW).");
      } else {
        fail("No se pudo cargar el rol necesario para el alta. Intenta de nuevo.");
      }
      return;
    }

    // Sin el rol no se puede crear el perfil: la API lo exige para validar sus
    // campos. Es preferible avisar acá que fallar al enviar.
    if (!roleId.value) {
      fail(`No encontramos el rol ${roleName}. Créalo en Seguridad → Roles.`);
    }
  });

  return { roleId };
}
