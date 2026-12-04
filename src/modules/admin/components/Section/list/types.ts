import type { GridUiColumnProps } from "@/shared/components/type";
import type { DataPaginationMeta } from "@/shared/interface/api-response";

export interface SectionListProps<T> {
  columns: GridUiColumnProps<T>[];
  title: string;
  services: {
    status?: (ids: (number | string)[], state?: 0 | 1) => Promise<null>;
    delete?: (ids: (number | string)[]) => Promise<null>;
    list: (...args: unknown[]) => Promise<DataPaginationMeta>;
  };
  module: string;
  keys?: {
    identifier?: string;
    status?: string;
  };
  /**
   * Algunos recursos no exponen todas las operaciones (los de landing, por
   * ejemplo, no tienen update-status ni destroy). Estas banderas ocultan la
   * columna y la acción correspondientes en vez de mostrar botones que fallan.
   */
  showStatus?: boolean;
  showDelete?: boolean;
  showUpdatedAt?: boolean;
  /**
   * Algunos listados son de solo lectura (las transacciones las genera la
   * pasarela, no el panel): oculta el botón Crear.
   */
  showCreate?: boolean;
  /**
   * Nombre de la ruta de importación masiva (Excel/CSV). Si viene, el menú de
   * "Crear" ofrece "Importar desde Excel/CSV".
   */
  importRoute?: string;
  /**
   * Oculta el lápiz de editar. Los listados de solo lectura (logs, sesiones,
   * transacciones, matrículas) no tienen ruta `edit`: el botón navegaba a una
   * URL inexistente.
   */
  showEdit?: boolean;
  /**
   * Agrega la acción "Duplicar": abre `create?from={id}`. La página de creación
   * debe leer `from` y precargar el formulario con ese registro.
   */
  duplicable?: boolean;
  /**
   * Filas bloqueadas (p. ej. los roles del sistema): no ofrecen editar, cambiar
   * el estado ni eliminar. La API también las rechaza; esto evita el botón inútil.
   */
  rowLocked?: (row: T) => boolean;
  /**
   * Orden inicial del listado, enviado a la API como `order=campo:dir`.
   *
   * Sin esto la API devuelve el orden que salga de la BD — inservible en los
   * listados que se leen por fecha, como la bitácora.
   */
  sortField?: string;
  /** `1` ascendente, `-1` descendente. */
  sortOrder?: 1 | -1;
}
