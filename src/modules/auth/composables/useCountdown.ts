import { onBeforeUnmount, ref } from "vue";

/**
 * Cuenta regresiva en segundos que se calcula contra una hora límite, no
 * restando de a uno: con la pestaña en segundo plano el navegador frena los
 * `setInterval` y una resta acumulada se queda atrasada. El temporizador se
 * detiene solo al llegar a 0 y al desmontar el componente.
 */
export const useCountdown = () => {
  const secondsLeft = ref(0);
  let timer: ReturnType<typeof setInterval> | null = null;

  const stop = () => {
    if (timer) clearInterval(timer);
    timer = null;
  };

  const start = (seconds: number) => {
    stop();
    secondsLeft.value = Math.max(0, Math.ceil(seconds));
    if (secondsLeft.value <= 0) return;
    const deadline = Date.now() + secondsLeft.value * 1000;
    timer = setInterval(() => {
      secondsLeft.value = Math.max(
        0,
        Math.ceil((deadline - Date.now()) / 1000),
      );
      if (secondsLeft.value <= 0) stop();
    }, 1000);
  };

  const reset = () => {
    stop();
    secondsLeft.value = 0;
  };

  onBeforeUnmount(stop);

  return { secondsLeft, start, stop, reset };
};
