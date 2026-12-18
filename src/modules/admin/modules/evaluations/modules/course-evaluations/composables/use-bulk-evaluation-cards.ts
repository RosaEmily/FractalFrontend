import { ref } from "vue";
import { safeRequest } from "@/shared/utils/request";
import { useLatestRequest } from "@/shared/composables/useLatestRequest";
import { splitEvenly } from "@/shared/utils/catalog-ux";
import { useToastStore } from "@/shared/stores/useToastStore";
import offerService from "@/modules/admin/modules/catalog/modules/offers/services/offer.service";
import evaluationTypeService from "../../evaluation-types/services/evaluation-type.service";

/**
 * Alta MASIVA del cuadro de evaluación: un programa, una tarjeta por curso y
 * dentro una fila fija por cada tipo de evaluación configurado.
 *
 * El tipo es una etiqueta fija (no un select): el cuadro se arma sobre los
 * tipos que ya existen, y elegirlos por fila permitiría repetir el mismo tipo.
 */
export interface TypeRow {
  evaluationTypeId: number;
  typeName: string;
  name: string;
  weight: number | null;
  include: boolean;
}

export interface CourseCard {
  offerCourseId: number;
  courseName: string;
  rows: TypeRow[];
}

/** Puntaje máximo del negocio; el diseño lo fija en 20 para todas. */
export const MAX_SCORE = 20;
/** Los pesos de un curso deben sumar esto. La API lo impone. */
export const TARGET_WEIGHT = 100;

/** Carga de cursos del programa y utilidades del cuadro de evaluación masivo. */
export function useBulkEvaluationCards() {
  const toastStore = useToastStore();
  const offerId = ref<number | null>(null);
  const cards = ref<CourseCard[]>([]);
  const loading = ref(false);
  const loadError = ref(false);
  const latest = useLatestRequest();

  const onOfferChange = async () => {
    const isCurrent = latest.begin();
    cards.value = [];
    loadError.value = false;
    loading.value = false;
    if (!offerId.value) return;

    loading.value = true;
    // Los cursos del programa y los tipos de evaluación son independientes: se
    // piden a la vez en vez de encadenarlos.
    const [offerRes, typesRes] = await Promise.all([
      safeRequest(() => offerService.edit(offerId.value as number), {
        showAlert: false,
      }),
      safeRequest(() => evaluationTypeService.all({ status: 1 }), {
        showAlert: false,
      }),
    ]);
    if (!isCurrent()) return;
    loading.value = false;

    if (!offerRes.status || !typesRes.status) {
      loadError.value = true;
      return;
    }

    const types = typesRes.data ?? [];

    cards.value = (offerRes.data?.courseItems ?? [])
      .filter((item) => !!item.id)
      .map((item) => ({
        offerCourseId: item.id as number,
        courseName: item.name,
        rows: types.map((type) => ({
          evaluationTypeId: type.id,
          typeName: type.name,
          name: "",
          weight: null,
          include: true,
        })),
      }));
  };

  const sumOf = (card: CourseCard): number =>
    card.rows
      .filter((r) => r.include)
      .reduce((acc, r) => acc + (Number(r.weight) || 0), 0);

  /** Tono de la suma: gris por debajo, rojo por encima, verde en 100. */
  const sumToneOf = (card: CourseCard): string => {
    const sum = sumOf(card);
    if (sum === TARGET_WEIGHT) return "text-success-DEFAULT";
    if (sum > TARGET_WEIGHT) return "text-danger-DEFAULT";
    return "text-secondary-400";
  };

  /*
   * Una fila cuenta si tiene nombre o peso: una fila en blanco no es una
   * evaluación. Sin nombre escrito se usa el del tipo ("Examen", "Tarea"…).
   */
  const filledRows = (card: CourseCard) =>
    card.rows.filter(
      (r) => r.include && (r.name.trim() || (Number(r.weight) || 0) > 0),
    );

  const nameOf = (row: TypeRow): string => row.name.trim() || row.typeName;

  /** Reparte 100 % en partes iguales entre las filas incluidas de la tarjeta. */
  const splitCard = (card: CourseCard) => {
    const included = card.rows.filter((r) => r.include);
    const parts = splitEvenly(included.length);
    included.forEach((row, index) => (row.weight = parts[index] ?? null));
  };

  /** Copia nombres, pesos e inclusión de esta tarjeta a las demás (por tipo). */
  const copyToOthers = (source: CourseCard) => {
    for (const card of cards.value) {
      if (card === source) continue;
      for (const row of card.rows) {
        const from = source.rows.find(
          (r) => r.evaluationTypeId === row.evaluationTypeId,
        );
        if (!from) continue;
        row.include = from.include;
        row.name = from.name;
        row.weight = from.weight;
      }
    }
    toastStore.showToastSuccess({
      summary: "Copiado",
      detail: `Se aplicó el cuadro de ${source.courseName} a los demás cursos.`,
    });
  };

  return {
    offerId,
    cards,
    loading,
    loadError,
    onOfferChange,
    sumOf,
    sumToneOf,
    filledRows,
    nameOf,
    splitCard,
    copyToOthers,
  };
}
