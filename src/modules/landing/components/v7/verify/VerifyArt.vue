<template>
  <div class="vf-art" aria-hidden="true">
    <!-- Documento que se escanea y recibe el sello según el estado. -->
    <svg viewBox="0 0 440 340">
    <g class="sheet">
    <rect class="back" x="62" y="40" width="340" height="250" rx="12"/>
    <rect class="paper" x="40" y="24" width="340" height="250" rx="12"/>
    <rect class="frame" x="54" y="38" width="312" height="222" rx="6"/>
    <g class="ink">
    <path class="d" style="--i:0" pathLength="1" d="M130 78h160"/>
    <path class="d" style="--i:1" pathLength="1" d="M165 98h90"/>
    <path class="d big" style="--i:2" pathLength="1" d="M108 134h204"/>
    <path class="d" style="--i:3" pathLength="1" d="M130 162h160"/>
    <path class="d" style="--i:4" pathLength="1" d="M168 182h84"/>
    <path class="d" style="--i:5" pathLength="1" d="M82 232c14-22 18 8 30-6s14-10 20 4 18-8 30-2"/>
    </g>
    <g class="qr">
    <path d="M292 190h22v22h-22zM326 190h22v22h-22zM292 224h22v22h-22z"/>
    <path class="bit" d="M300 198h6v6h-6zM334 198h6v6h-6zM300 232h6v6h-6zM320 218h8v8h-8zM332 224h6v6h-6zM340 236h8v8h-8zM322 238h8v8h-8zM342 216h6v6h-6z"/>
    </g>
    <rect class="beam" x="46" y="34" width="328" height="7" rx="3.5"/>
    </g>
    <g class="stamp s-valid" transform="translate(312 92)">
    <g class="hit">
    <circle r="62"/>
    <circle class="thin" r="50"/>
    <path class="mark" pathLength="1" d="M-26 -6l18 18 36-38"/>
    <text y="34">AUTÉNTICO</text>
    </g>
    </g>
    <g class="stamp s-void" transform="translate(212 150) rotate(-12)">
    <g class="hit">
    <rect x="-128" y="-36" width="256" height="72" rx="10"/>
    <text y="14">ANULADO</text>
    </g>
    </g>
    <g class="stamp s-none" transform="translate(212 150)">
    <g class="lens">
    <circle r="56"/>
    <path d="M40 40l48 48"/>
    <text y="22">?</text>
    </g>
    </g>
    <g class="stamp s-fail" transform="translate(212 150)">
    <g class="plug">
    <circle r="66"/>
    <path class="a" d="M-56 0h26v-18h20v36h-20V0"/>
    <path class="b" d="M56 0H30v-18H16v36h14V0M16 -9h-12M16 9h-12"/>
    </g>
    </g>
    </svg>
  </div>
</template>
