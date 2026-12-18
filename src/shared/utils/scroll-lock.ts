/**
 * Bloqueo del scroll del `<body>` con contador: varios motivos (un diálogo, la
 * pantalla de carga, el editor a pantalla completa) pueden bloquearlo a la vez,
 * y solo el último en soltar lo libera. Sin contador, cerrar uno liberaba el
 * scroll mientras otro seguía abierto.
 */
let locks = 0;

export const lockBodyScroll = (): void => {
  if (locks++ === 0) document.body.style.overflow = "hidden";
};

export const unlockBodyScroll = (): void => {
  if (locks === 0) return;
  if (--locks === 0) document.body.style.overflow = "";
};
