import { computed, type Ref } from "vue";

import type { NotificationDTO } from "../dto/classroom.dto";

const FALLBACK_CATEGORY = "Otros";

/**
 * Avisos agrupados por tipo (la categoría legible la manda el backend). Los
 * grupos salen en el orden del aviso más reciente; dentro de cada uno se
 * conserva el orden de la API.
 */
export const useNotificationGroups = (items: Ref<NotificationDTO[]>) =>
  computed(() => {
    const byCategory = new Map<string, NotificationDTO[]>();

    items.value.forEach((notification) => {
      const key = notification.category || FALLBACK_CATEGORY;
      byCategory.set(key, [...(byCategory.get(key) ?? []), notification]);
    });

    return [...byCategory.entries()].map(([label, list]) => ({
      label,
      items: list,
      unread: list.filter((notification) => !notification.read).length,
    }));
  });
