import { onMounted, ref } from "vue";
import { safeRequest } from "@/shared/utils/request";
import { ErrorCode } from "@/shared/constants/error-code";
import dashboardService from "../services/dashboard.service";
import type {
  AttentionItem,
  ClassToday,
  Quota,
  Stats,
} from "../models/dashboard.model";

/**
 * Carga de los cuatro bloques del panel, cada uno con su propio estado de
 * carga y de error: uno que falle no tapa a los demás y se reintenta solo.
 */
export const useDashboard = () => {
  const stats = ref<Stats | null>(null);
  const attention = ref<AttentionItem[]>([]);
  const criticalCount = ref<number>(0);
  const classes = ref<ClassToday[]>([]);
  const quotas = ref<Quota[]>([]);

  const loading = ref({ stats: true, attention: true, classes: true, quotas: true });
  const failed = ref({ stats: false, attention: false, classes: false, quotas: false });

  type Block = keyof typeof loading.value;

  /** Pide un bloque y marca carga/error; una petición cancelada no es un fallo. */
  const run = async <T>(block: Block, request: () => Promise<T>, apply: (data: T) => void) => {
    loading.value[block] = true;
    failed.value[block] = false;
    const { data, error } = await safeRequest(request, { showAlert: false });
    if (error) failed.value[block] = error.code !== ErrorCode.REQUEST_CANCELLED;
    else apply(data as T);
    loading.value[block] = false;
  };

  const loaders: Record<Block, () => Promise<void>> = {
    stats: () => run("stats", () => dashboardService.stats(), (d) => (stats.value = d)),
    attention: () =>
      run("attention", () => dashboardService.attention(), (d) => {
        attention.value = d?.items ?? [];
        criticalCount.value = d?.criticalCount ?? 0;
      }),
    classes: () =>
      run("classes", () => dashboardService.classesToday(), (d) => (classes.value = d ?? [])),
    quotas: () => run("quotas", () => dashboardService.quotas(), (d) => (quotas.value = d ?? [])),
  };

  /** Reintenta un solo bloque. */
  const retry = (block: Block) => loaders[block]();

  // En paralelo: son independientes y en serie tardaría la suma de los cuatro.
  onMounted(() => Promise.all(Object.values(loaders).map((load) => load())));

  return { stats, attention, criticalCount, classes, quotas, loading, failed, retry };
};
