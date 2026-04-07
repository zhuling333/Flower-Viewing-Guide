<template>
  <div
    v-if="show"
    class="fixed inset-0 bg-black/50 z-50 flex items-end justify-center"
    @click.self="close"
  >
    <div class="bg-white w-full max-w-md rounded-t-3xl p-6 animate-slide-up">
      <div class="flex items-center justify-between mb-4">
        <h3 class="font-semibold text-lg">选择城市</h3>
        <button @click="close" class="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>
      </div>
      <div class="space-y-2">
        <button
          v-for="city in cities"
          :key="city.name"
          @click="selectCity(city.name)"
          class="w-full p-3 text-left rounded-xl hover:bg-primary/10 flex items-center justify-between"
        >
          <span>{{ city.name }}</span>
          <span :class="city.name === currentCity ? 'text-primary' : 'text-text-light'">
            {{ city.name === currentCity ? '✓' : '›' }}
          </span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

defineProps<{
  show: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'select', city: string): void
}>()

const currentCity = ref('上海')
const cities = [
  { name: '上海' },
  { name: '北京' },
  { name: '杭州' },
  { name: '成都' }
]

function close() {
  emit('close')
}

function selectCity(name: string) {
  currentCity.value = name
  emit('select', name)
  emit('close')
}
</script>
