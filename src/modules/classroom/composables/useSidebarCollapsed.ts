import { ref } from "vue";

const STORAGE_KEY = "aula.sidebar.collapsed";

const read = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
};

/** Módulo-nivel: el menú recuerda su estado entre pantallas y visitas. */
const collapsed = ref(read());

export function useSidebarCollapsed() {
  const toggle = () => {
    collapsed.value = !collapsed.value;
    try {
      localStorage.setItem(STORAGE_KEY, collapsed.value ? "1" : "0");
    } catch {
      /* sin almacenamiento: el estado vale solo para esta visita */
    }
  };

  return { collapsed, toggle };
}
