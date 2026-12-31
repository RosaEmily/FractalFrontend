<script setup lang="ts">
/** Dibujos de la cabecera de Contacto: los tres pasos. */
</script>

<template>
  <div class="pg-art" aria-hidden="true">
    <figure style="--n: 0">
      <svg viewBox="0 0 320 240">
        <g class="bubble">
          <path class="d" style="--i: 0" pathLength="1" d="M45 40h230v130H140l-50 40v-40H45z" />
          <path class="type" pathLength="1" d="M80 80h160" />
          <path class="type" style="animation-delay: .6s" pathLength="1" d="M80 108h160" />
          <path class="type" style="animation-delay: 1.2s" pathLength="1" d="M80 136h95" />
        </g>
        <g class="plane"><path d="M0 0l34-14-14 34-6-14z" /></g>
      </svg>
      <figcaption><b>Escribes</b><span>Tu duda o tu meta</span></figcaption>
    </figure>
    <figure style="--n: 1">
      <svg viewBox="0 0 320 240">
        <g class="head">
          <path class="d" style="--i: 0" pathLength="1" d="M160 30a48 48 0 1 0 .1 0z" />
          <path class="d" style="--i: 2" pathLength="1" d="M112 78a48 48 0 0 1 96 0" />
          <path class="d" style="--i: 3" pathLength="1" d="M208 78v18q0 22-34 24" />
          <path class="d thin" style="--i: 2" pathLength="1" d="M104 72h14v30h-14zM202 72h14v30h-14z" />
        </g>
        <path class="d" style="--i: 1" pathLength="1" d="M75 215c0-55 38-80 85-80s85 25 85 80" />
        <path class="wave" d="M236 62q14 24 0 48M84 62q-14 24 0 48" />
        <path class="wave w2" d="M256 48q24 38 0 76M64 48q-24 38 0 76" />
      </svg>
      <figcaption><b>Te contactamos</b><span>Un asesor te orienta</span></figcaption>
    </figure>
    <figure style="--n: 2">
      <svg viewBox="0 0 320 240">
        <path class="d" style="--i: 0" pathLength="1" d="M30 215h260" />
        <path class="d" style="--i: 1" pathLength="1" d="M60 215V95l70-45 70 45v120" />
        <path class="d" style="--i: 2" pathLength="1" d="M112 215v-55h36v55" />
        <path class="win" d="M82 115h28v24H82z" />
        <path class="win w2" d="M150 115h28v24h-28z" />
        <path class="d" style="--i: 3" pathLength="1" d="M245 215V40" />
        <path class="flag" d="M245 40l48 18-48 18z" />
      </svg>
      <figcaption><b>Empiezas</b><span>Con el programa correcto</span></figcaption>
    </figure>
  </div>
</template>
