<script setup lang="ts">
/**
 * Hoja de muestra: enseña dónde están el código y el QR, y recibe el sello del
 * resultado (el texto del sello solo se ve en anulado, no encontrado y sin respuesta).
 */
defineProps<{ code: string; stamp: string }>()
</script>

<template>
  <div class="vf-doc" aria-hidden="true">
    <div class="vf-sheet">
      <p class="vf-doc-brand">Fractal Studio</p>
      <p class="vf-doc-title">Certificado</p>
      <div class="vf-doc-lines"><i /><i /><i /></div>
      <div class="vf-doc-foot">
        <p class="vf-doc-code"><span>Código de verificación</span><b>{{ code }}</b></p>
        <svg class="vf-doc-qr" viewBox="0 0 64 64"><path d="M3 3h20v20H3zM41 3h20v20H41zM3 41h20v20H3z" /><path class="bit" d="M9 9h8v8H9zM47 9h8v8h-8zM9 47h8v8H9zM29 3h6v10h-6zM29 19h6v8h-6zM3 29h10v6H3zM19 29h12v6H19zM37 31h8v8h-8zM51 29h10v6H51zM29 41h6v12h-6zM41 45h8v6h-8zM53 41h8v8h-8zM37 55h12v6H37zM55 55h6v6h-6z" /></svg>
      </div>
      <p class="vf-stamp">{{ stamp }}</p>
    </div>
  </div>
</template>
