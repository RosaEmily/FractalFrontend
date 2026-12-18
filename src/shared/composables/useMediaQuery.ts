import { type Ref, onBeforeUnmount, onMounted, ref } from "vue";

/** Estado reactivo de una media query, con limpieza al desmontar. */
export function useMediaQuery(query: string, initial = false): Ref<boolean> {
  const matches = ref(
    typeof window !== "undefined" && window.matchMedia ? window.matchMedia(query).matches : initial,
  );
  let media: MediaQueryList | null = null;
  const update = (event: MediaQueryListEvent) => (matches.value = event.matches);

  onMounted(() => {
    media = window.matchMedia?.(query) ?? null;
    if (!media) return;
    matches.value = media.matches;
    media.addEventListener("change", update);
  });
  onBeforeUnmount(() => media?.removeEventListener("change", update));

  return matches;
}
