<template>
  <!-- 504: el pedido sale, el puente está incompleto y el servidor duerme. -->
  <g>
    <path class="ln" d="M14 306H466"/>
    <path class="ink" d="M14 236h150v18H14zM316 236h150v18H316z"/>
    <path class="thick" d="M40 254v52M138 254v52M342 254v52M440 254v52"/>
    <path class="ghost" d="M164 245h152"/>
    <g class="a-wait">
    <rect class="o" x="28" y="170" width="88" height="48" rx="8"/>
    <rect class="w" x="116" y="184" width="38" height="34" rx="4"/>
    <path class="white" d="M42 186h54M42 202h38"/>
    <circle class="ink" cx="56" cy="222" r="14"/>
    <circle class="w" cx="56" cy="222" r="5"/>
    <circle class="ink" cx="128" cy="222" r="14"/>
    <circle class="w" cx="128" cy="222" r="5"/>
    </g>
    <rect class="ink" x="346" y="86" width="92" height="150" rx="8"/>
    <rect class="dark" x="358" y="100" width="68" height="24" rx="4"/>
    <circle class="led" cx="370" cy="112" r="4"/>
    <path class="white" d="M386 112h30"/>
    <rect class="dark" x="358" y="133" width="68" height="24" rx="4"/>
    <circle class="led" cx="370" cy="145" r="4"/>
    <path class="white" d="M386 145h30"/>
    <rect class="dark" x="358" y="166" width="68" height="24" rx="4"/>
    <circle class="led" cx="370" cy="178" r="4"/>
    <path class="white" d="M386 178h30"/>
    <rect class="dark" x="358" y="199" width="68" height="24" rx="4"/>
    <circle class="led" cx="370" cy="211" r="4"/>
    <path class="white" d="M386 211h30"/>
    <g class="a-zzz">
    <text class="z" x="300" y="112">z</text>
    </g>
    <g class="a-zzz" style="animation-delay:.6s">
    <text class="z" x="272" y="82" style="font-size:36px">z</text>
    </g>
    <g class="a-zzz" style="animation-delay:1.2s">
    <text class="z" x="238" y="48" style="font-size:46px">Z</text>
    </g>
    <g class="a-ping" style="animation-delay:0s">
    <circle class="t" cx="180" cy="200" r="8"/>
    </g>
    <g class="a-ping" style="animation-delay:0.3s">
    <circle class="t" cx="210" cy="200" r="8"/>
    </g>
    <g class="a-ping" style="animation-delay:0.6s">
    <circle class="t" cx="240" cy="200" r="8"/>
    </g>
  </g>
</template>
