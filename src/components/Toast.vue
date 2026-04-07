<template>
  <div
    id="toast"
    class="fixed top-20 left-1/2 -translate-x-1/2 px-6 py-3 bg-text-main text-white rounded-full text-sm opacity-0 transition-all duration-300 pointer-events-none z-50"
    :class="{ 'opacity-100': show }"
  >
    {{ message }}
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{
  message: string
  show: boolean
}>()

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
}>()

watch(() => props.show, (newVal) => {
  if (newVal) {
    setTimeout(() => {
      emit('update:show', false)
    }, 2000)
  }
})
</script>
