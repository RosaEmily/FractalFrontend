<script setup lang="ts">
/** Dibujos de la cabecera: completar, recibir la constancia y la respuesta. */
const LINES = [95, 125, 155, 185]
const DAYS = Array.from({ length: 10 }, (_, i) => ({ x: 76 + (i % 5) * 36, y: 116 + Math.floor(i / 5) * 40 }))
</script>

<template>
  <div class="pg-art">
    <figure style="--n: 0">
      <svg viewBox="0 0 320 240" aria-hidden="true">
        <path class="d" style="--i: 0" pathLength="1" d="M75 25h135l35 35v155H75z" />
        <path class="d thin" style="--i: 1" pathLength="1" d="M210 25v35h35" />
        <path v-for="(y, i) in LINES" :key="y" class="line" :class="`l${i}`" pathLength="1" :d="`M105 ${y}h${i === 3 ? 60 : 105}`" />
        <g class="pencil"><g class="hand"><path class="wood" d="M0 0l5-19 36-62 17 10-36 62z" /><path d="M5-19l17 10M34-69l17 10" /><path class="tip" d="M0 0l2-8 6 4z" /></g></g>
      </svg>
      <figcaption><b>Completa la hoja</b><span>Cuéntanos qué pasó y qué solución esperas.</span></figcaption>
    </figure>
    <figure style="--n: 1">
      <svg viewBox="0 0 320 240" aria-hidden="true">
        <g class="mail">
          <g class="sheet"><path d="M110 40h100v100H110z" /><path class="thin" d="M128 90h64" /><text x="160" y="74">código</text></g>
          <path class="d" style="--i: 0" pathLength="1" d="M60 105h200v110H60z" />
          <path class="d" style="--i: 1" pathLength="1" d="M60 105l100 70 100-70" />
        </g>
        <path class="wind" d="M20 130h24M12 158h32M24 186h20" />
      </svg>
      <figcaption><b>Recibe tu constancia</b><span>Te enviamos un código y una copia a tu correo.</span></figcaption>
    </figure>
    <figure style="--n: 2">
      <svg viewBox="0 0 320 240" aria-hidden="true">
        <path class="d" style="--i: 0" pathLength="1" d="M55 55h210v160H55zM55 95h210" />
        <path class="d" style="--i: 1" pathLength="1" d="M100 35v36M220 35v36" />
        <rect v-for="(day, i) in DAYS" :key="i" class="day" :style="{ animationDelay: `${i * 0.22}s` }" :x="day.x" :y="day.y" width="24" height="24" rx="5" />
        <path class="ok" pathLength="1" d="M213 175l13 13 28-32" />
      </svg>
      <figcaption><b>Te respondemos</b><span>Dentro de 15 días hábiles, por el mismo correo.</span></figcaption>
    </figure>
  </div>
</template>
