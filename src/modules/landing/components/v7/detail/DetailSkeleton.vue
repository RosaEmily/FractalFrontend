<script setup lang="ts">
/** Carga con la forma del detalle: cabecera, contenido y tarjeta de inscripción. */
</script>

<template>
  <div aria-busy="true">
    <p class="dt-vh" role="status">Cargando el programa</p>
    <section class="pg-head dt-head" aria-hidden="true">
      <div class="wrap">
        <div class="dt-intro dt-skc">
          <i class="hv-sk" style="height: 1rem; width: 12rem" />
          <i class="hv-sk" style="height: 2rem; width: 14rem; border-radius: 99px" />
          <i class="hv-sk" style="height: 3.5rem; width: 92%" />
          <i class="hv-sk" style="height: 3.5rem; width: 60%" />
          <i class="hv-sk" style="height: 1rem" />
          <i class="hv-sk" style="height: 1rem; width: 80%" />
          <i class="hv-sk" style="height: 4.5rem" />
        </div>
        <div class="dt-shot"><i class="hv-sk" style="border-radius: 1.5rem" /></div>
      </div>
    </section>
    <div class="wrap dt-main" aria-hidden="true">
      <div class="dt-content dt-skc">
        <i class="hv-sk" style="height: 2.5rem; width: 55%" />
        <i class="hv-sk" style="height: 9rem; border-radius: 1.5rem" />
        <i class="hv-sk" style="height: 2.5rem; width: 40%" />
        <i class="hv-sk" style="height: 16rem; border-radius: 1.5rem" />
      </div>
      <aside class="dt-buy">
        <header><i class="hv-sk" style="height: 1.5rem; width: 45%" /></header>
        <div class="dt-buy-body dt-skc">
          <i class="hv-sk" style="height: 3.5rem; width: 70%" />
          <i class="hv-sk" style="height: 1rem" />
          <i class="hv-sk" style="height: 3rem; border-radius: 99px" />
          <i class="hv-sk" style="height: 3rem; border-radius: 99px" />
          <i class="hv-sk" style="height: 7rem" />
        </div>
      </aside>
    </div>
  </div>
</template>
