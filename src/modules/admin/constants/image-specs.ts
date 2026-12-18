import type { ImageSpec } from "@/shared/utils/image-spec";

/**
 * Medidas de imagen por tipo de contenido, para `ImageField` (`v-bind`).
 *
 * Salen de cómo las muestra el sitio: las tarjetas de curso, programa y línea
 * de carrera son 16:9 (`aspect-video`) y las de docente 4:5 (`aspect-4/5`).
 * Para cambiar una medida se edita aquí y rige en todos los formularios.
 *
 * Con `ratio` la imagen se recorta a esa proporción y queda entre `minWidth` y
 * `maxWidth`; con `width` y `height` queda exactamente de ese tamaño.
 */
export const IMAGE_SPECS = {
  /** Foto de persona (usuario, docente, estudiante): retrato 4:5. */
  photo: { ratio: 4 / 5, minWidth: 320, maxWidth: 800 },
  /** Imagen de curso, programa o línea de carrera: tarjeta 16:9. */
  cover: { ratio: 16 / 9, minWidth: 640, maxWidth: 1280 },
  /** Banner de la portada en escritorio. */
  bannerDesktop: { ratio: 16 / 9, minWidth: 840, maxWidth: 1920 },
  /** Banner de la portada en móvil. */
  bannerMobile: { ratio: 3 / 4, minWidth: 640, maxWidth: 1125 },
} satisfies Record<string, ImageSpec>;
