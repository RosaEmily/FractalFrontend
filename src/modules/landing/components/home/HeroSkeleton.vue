<template>
  <section class="hero is-dark sk" aria-busy="true" aria-label="Cargando el anuncio principal">
    <div class="slides" inert>
      <div class="slide slide-dark on">
        <div class="wrap">
          <div class="copy">
            <span class="tag">xxxxxxxxxxxxxxxxxx</span>
            <p class="kicker">xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx</p>
            <h1>Especialista en modelado de edificios</h1>
            <p class="sub">relleno de la bajada del anuncio que ocupa dos líneas completas en el panel</p>
            <div class="actions"><span class="btn main">xxxxxxxxxxxxxxxx</span><span class="btn ghost">xxxxxxxxxx</span></div>
            <div class="facts">
              <div v-for="i in 4" :key="i"><small>xxxxxxxx</small><b>xxxxxxxx</b></div>
            </div>
          </div>
          <figure class="shot" />
        </div>
      </div>
    </div>
    <div class="hero-bar" inert>
      <div class="film">
        <div class="steps">
          <button v-for="i in 3" :key="i" type="button" tabindex="-1"><span>xxxxxxxxxxxx xxxxxxxx</span></button>
        </div>
        <div class="controls"><span class="arrow" /><span class="arrow pause" /><span class="arrow" /><p class="timer"><small>Siguiente en</small><b>7 s</b></p></div>
      </div>
      <HeroDock />
    </div>
  </section>
</template>

<script setup lang="ts">
import HeroDock from './HeroDock.vue'
</script>
