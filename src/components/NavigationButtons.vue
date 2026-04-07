<template>
  <div class="mt-4 grid grid-cols-3 gap-2">
    <button @click="$emit('navigate', 'walk')" class="py-3 bg-primary text-white rounded-xl text-sm font-medium btn-press flex flex-col items-center gap-1">
      <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
      <span>步行</span>
    </button>
    <button @click="$emit('navigate', 'drive')" class="py-3 bg-white border-2 border-primary text-primary rounded-xl text-sm font-medium btn-press flex flex-col items-center gap-1">
      <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"/></svg>
      <span>驾车</span>
    </button>
    <button @click="$emit('navigate', 'transit')" class="py-3 bg-white border-2 border-gray-200 text-text-main rounded-xl text-sm font-medium btn-press flex flex-col items-center gap-1">
      <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
      <span>公交</span>
    </button>
  </div>
</template>

<script setup lang="ts">
defineEmits<{
  (e: 'navigate', type: string): void
}>()
</script>

<style scoped>
.btn-press { transition: transform 0.1s ease; }
.btn-press:active { transform: scale(0.95); }
</style>
