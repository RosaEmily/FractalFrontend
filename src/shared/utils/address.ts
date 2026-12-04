/** Dirección con sentido: mínimo 10 caracteres, al menos dos palabras y alguna letra. Igual que la API (`FullAddress`). */
export const isFullAddress = (value: string): boolean => {
  const text = value.trim();
  return (
    text.length >= 10 && /\p{L}/u.test(text) && text.split(/\s+/).length >= 2
  );
};

export const FULL_ADDRESS_MESSAGE =
  "Escribe la dirección completa: calle o avenida, número y distrito. Ej.: Av. Arequipa 1234, Lince, Lima.";
