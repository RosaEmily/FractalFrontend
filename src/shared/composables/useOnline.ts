import { type Ref, onBeforeUnmount, onMounted, ref } from "vue";

/** Estado de conexión del navegador, reactivo y con limpieza al desmontar. */
export function useOnline(): Ref<boolean> {
  const online = ref(typeof navigator === "undefined" ? true : navigator.onLine);
  const set = () => (online.value = navigator.onLine);

  onMounted(() => {
    set();
    window.addEventListener("online", set);
    window.addEventListener("offline", set);
  });
  onBeforeUnmount(() => {
    window.removeEventListener("online", set);
    window.removeEventListener("offline", set);
  });

  return online;
}
