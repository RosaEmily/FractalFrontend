export type StepKey = "carrito" | "cuenta" | "metodo" | "cobro" | "constancia";

/** Con sesión de aula no hay paso Cuenta. */
export const stepKeys = (loggedIn: boolean): StepKey[] =>
  loggedIn
    ? ["carrito", "metodo", "cobro", "constancia"]
    : ["carrito", "cuenta", "metodo", "cobro", "constancia"];
