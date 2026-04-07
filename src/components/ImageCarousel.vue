<template>
  <div class="relative h-56 bg-gradient-to-br from-pink-200 to-pink-100 overflow-hidden">
    <div class="flex carousel-slide">
      <div class="w-full h-56 flex items-center justify-center text-6xl shrink-0">🌸</div>
      <div class="w-full h-56 flex items-center justify-center text-6xl shrink-0 bg-gradient-to-br from-pink-100 to-white">🌸🌸</div>
      <div class="w-full h-56 flex items-center justify-center text-6xl shrink-0 bg-gradient-to-br from-white to-pink-100">🌸🌸🌸</div>
    </div>
    <div class="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
      <div v-for="i in 3" :key="i" class="carousel-dot w-2 h-2 rounded-full cursor-pointer" :class="i - 1 === currentIndex ? 'bg-white' : 'bg-white/50'"></div>
    </div>
    <button @click="prevSlide" class="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 flex items-center justify-center btn-press shadow-md">
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg>
    </button>
    <button @click="nextSlide" class="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 flex items-center justify-center btn-press shadow-md">
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const currentIndex = ref(0)

function nextSlide() {
  currentIndex.value = (currentIndex.value + 1) % 3
}

function prevSlide() {
  currentIndex.value = (currentIndex.value - 1 + 3) % 3
}
</script>

<style scoped>
.btn-press { transition: transform 0.1s ease; }
.btn-press:active { transform: scale(0.95); }
.carousel-slide { transition: transform 0.3s ease-out; transform: translateX(0); }
</style>
