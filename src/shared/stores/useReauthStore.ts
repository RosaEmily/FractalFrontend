import { defineStore } from "pinia";
import { ref } from "vue";
import type { ReauthContext } from "@/shared/helpers/axios/reauth";

/**
 * Estado del diálogo global de reconfirmación. Solo guarda si está abierto y
 * quién espera el resultado: la contraseña y el código viven únicamente en el
 * diálogo y se borran al cerrarlo.
 *
 * Las peticiones que piden reconfirmar se atienden de una en una: el token es de
 * un solo uso, así que dos acciones a la vez no pueden compartir el mismo. Si la
 * persona cancela, las que seguían en la cola se cancelan con ella.
 */
export const useReauthStore = defineStore("reauth-store", () => {
  const visible = ref(false);
  const mfa = ref(false);
  /** Cambia en cada apertura: permite reiniciar el diálogo aunque se reabra en el mismo instante. */
  const openings = ref(0);

  let resolver: ((token: string | null) => void) | null = null;
  let queue: Promise<unknown> = Promise.resolve();
  let cancellations = 0;

  const ask = (context: ReauthContext) =>
    new Promise<string | null>((resolve) => {
      mfa.value = context.mfa;
      resolver = resolve;
      openings.value += 1;
      visible.value = true;
    });

  /** Abre el diálogo y espera el token (o `null` si se cancela). */
  const request = (context: ReauthContext): Promise<string | null> => {
    const seen = cancellations;
    const result = queue.then(() =>
      seen === cancellations ? ask(context) : null,
    );
    queue = result.catch(() => null);
    return result;
  };

  /** El diálogo termina: con token (éxito) o sin él (cancelado). */
  const settle = (token: string | null) => {
    if (!resolver) return;
    if (!token) cancellations += 1;
    visible.value = false;
    const done = resolver;
    resolver = null;
    done(token);
  };

  return { visible, mfa, openings, request, settle };
});
