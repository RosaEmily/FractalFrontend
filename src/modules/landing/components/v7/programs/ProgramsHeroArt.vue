<template>
  <!-- Los tres dibujos de la cabecera, tal como en la maqueta aprobada. -->
  <div class="pg-art">
    <figure style="--n:0">
      <svg viewBox="0 0 320 230" aria-hidden="true">
        <path class="d" style="--i:0" pathLength="1" d="M50 45H270V185H50Z"/>
        <path class="d thin" style="--i:1" pathLength="1" d="M58 53H262V177H58Z"/>
        <path class="d" style="--i:2" pathLength="1" d="M150 53V100M150 130V177M58 118H96M122 118H150M150 108H205M231 108H262"/>
        <path class="d thin" style="--i:3" pathLength="1" d="M96 118a26 26 0 0 1 26 26V118M150 130a30 30 0 0 0 30-30H150M205 108a26 26 0 0 0 26 26V108"/>
        <path class="d thin" style="--i:4" pathLength="1" d="M50 25H270M50 19V31M150 19V31M270 19V31M295 45V185M289 45H301M289 185H301"/>
        <g class="cursor">
          <path d="M-14 0H14M0-14V14"/>
          <rect x="-4" y="-4" width="8" height="8"/>
        </g>
      </svg>
      <figcaption>
        <b>Diseña el espacio</b>
        <span>Arquitectura e instalaciones</span>
      </figcaption>
    </figure>
    <figure style="--n:1">
      <svg viewBox="0 0 320 230" aria-hidden="true">
        <g transform="translate(36 52.8) scale(.76)">
          <path class="thin d" style="--i:0" pathLength="1" d="M150 217L52 168M150 217l98-49"/>
          <g class="floor" style="--i:0">
            <path class="l" d="M70 150L150 190V220L70 180Z"/>
            <path class="r" d="M230 150L150 190V220L230 180Z"/>
            <path class="t" d="M150 110L230 150L150 190L70 150Z"/>
            <path class="w" d="M82 165.0v13l14 7v-13z"/>
            <path class="w" d="M104 176.0v13l14 7v-13z"/>
            <path class="w" d="M126 187.0v13l14 7v-13z"/>
            <path class="w" d="M164 185.0v13l14-7v-13z"/>
            <path class="w" d="M186 174.0v13l14-7v-13z"/>
            <path class="w" d="M208 163.0v13l14-7v-13z"/>
          </g>
          <g class="floor" style="--i:1">
            <path class="l" d="M70 120L150 160V190L70 150Z"/>
            <path class="r" d="M230 120L150 160V190L230 150Z"/>
            <path class="t" d="M150 80L230 120L150 160L70 120Z"/>
            <path class="w" d="M82 135.0v13l14 7v-13z"/>
            <path class="w" d="M104 146.0v13l14 7v-13z"/>
            <path class="w" d="M126 157.0v13l14 7v-13z"/>
            <path class="w" d="M164 155.0v13l14-7v-13z"/>
            <path class="w" d="M186 144.0v13l14-7v-13z"/>
            <path class="w" d="M208 133.0v13l14-7v-13z"/>
          </g>
          <g class="floor" style="--i:2">
            <path class="l" d="M70 90L150 130V160L70 120Z"/>
            <path class="r" d="M230 90L150 130V160L230 120Z"/>
            <path class="t" d="M150 50L230 90L150 130L70 90Z"/>
            <path class="w" d="M82 105.0v13l14 7v-13z"/>
            <path class="w" d="M104 116.0v13l14 7v-13z"/>
            <path class="w" d="M126 127.0v13l14 7v-13z"/>
            <path class="w" d="M164 125.0v13l14-7v-13z"/>
            <path class="w" d="M186 114.0v13l14-7v-13z"/>
            <path class="w" d="M208 103.0v13l14-7v-13z"/>
          </g>
          <g class="floor" style="--i:3">
            <path class="l" d="M70 60L150 100V130L70 90Z"/>
            <path class="r" d="M230 60L150 100V130L230 90Z"/>
            <path class="t roof" d="M150 20L230 60L150 100L70 60Z"/>
            <path class="w" d="M82 75.0v13l14 7v-13z"/>
            <path class="w" d="M104 86.0v13l14 7v-13z"/>
            <path class="w" d="M126 97.0v13l14 7v-13z"/>
            <path class="w" d="M164 95.0v13l14-7v-13z"/>
            <path class="w" d="M186 84.0v13l14-7v-13z"/>
            <path class="w" d="M208 73.0v13l14-7v-13z"/>
          </g>
        </g>
        <g class="crane">
          <path d="M272 196V22M260 196h24M272 22L150 22M272 8L196 22M272 8V22M272 8l26 14h-26"/>
          <path class="thin" d="M272 40l-9 12 9 12-9 12 9 12-9 12 9 12-9 12 9 12-9 12 9 12"/>
          <path d="M150 22v8"  class="cable"/>
          <g class="load">
            <path class="sling" d="M150 30L108 58M150 30L192 58M150 30V37"/>
            <path class="s1" d="M108 58l42 21v9l-42-21z"/>
            <path class="s2" d="M192 58l-42 21v9l42-21z"/>
            <path class="s0" d="M150 37l42 21-42 21-42-21z"/>
          </g>
        </g>
      </svg>
      <figcaption>
        <b>Calcula la estructura</b>
        <span>Estructuras</span>
      </figcaption>
    </figure>
    <figure style="--n:2">
      <svg viewBox="0 0 320 230" aria-hidden="true">
        <path class="d" style="--i:0" pathLength="1" d="M40 36H280V200H40Z"/>
        <path class="d thin" style="--i:1" pathLength="1" d="M40 66H280M100 66V200M160 36V200M220 36V200"/>
        <g class="pt" style="--i:0">
          <rect x="56" y="82" width="86" height="16" rx="4"/>
        </g>
        <g class="pt" style="--i:1">
          <rect x="112" y="112" width="78" height="16" rx="4"/>
        </g>
        <g class="pt" style="--i:2">
          <rect x="168" y="142" width="64" height="16" rx="4"/>
        </g>
        <g class="pt" style="--i:3">
          <rect x="206" y="172" width="56" height="16" rx="4"/>
        </g>
        <path class="d" style="--i:3" pathLength="1" d="M52 56C100 54 120 50 160 46S230 22 268 16"/>
        <path class="road" d="M196 24V212" style="stroke-width:3"/>
        <path class="lane" d="M196 24V212" style="stroke-width:3"/>
      </svg>
      <figcaption>
        <b>Gestiona la obra</b>
        <span>Costos, plazos y datos</span>
      </figcaption>
    </figure>
  </div>
</template>
