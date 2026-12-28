<template>
  <!-- 409: dos grúas quieren poner su pieza en el mismo sitio. -->
  <g>
    <path class="ln" d="M14 306H466"/>
    <path class="thick" d="M36 306V30h170M36 60l40-30M444 306V30H274M444 60l-40-30"/>
    <rect class="hole" x="178" y="250" width="124" height="56" rx="2"/>
    <g class="a-left">
    <path class="ln" d="M150 30v120"/>
    <rect class="o" x="108" y="150" width="100" height="58" rx="6"/>
    <path class="white" d="M122 166h56M122 188h34"/>
    </g>
    <g class="a-right">
    <path class="ln" d="M330 30v146"/>
    <rect class="t" x="272" y="176" width="100" height="58" rx="6"/>
    <path class="white" d="M288 192h34M288 214h66"/>
    </g>
    <g class="a-hit">
    <path class="bad" d="M240 112v-30M208 124l-18-24M272 124l18-24M226 240l-10 18M258 244l12 16"/>
    </g>
  </g>
</template>
