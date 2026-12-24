import { watch } from "vue";
import { useRoute, type LocationQuery } from "vue-router";

/**
 * Las pantallas del aula no se vuelven a montar si solo cambia el query (un
 * resultado del buscador apunta a la pantalla ya abierta): hay que escucharlo.
 */
export function useRouteQueryChange(apply: (query: LocationQuery) => void) {
  const route = useRoute();
  const page = route.name;

  watch(
    () => route.query,
    (query) => {
      // Al salir de la pantalla el query ya es el de la siguiente.
      if (route.name === page) apply(query);
    },
  );
}
