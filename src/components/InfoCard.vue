<template>
  <div :class="['bg-white rounded-xl p-4 shadow-sm', clickable ? 'cursor-pointer hover:bg-gray-50 transition-colors' : '']">
    <div class="flex items-start gap-3">
      <div class="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
        <span class="text-lg">{{ icon }}</span>
      </div>
      <div class="flex-1">
        <p class="text-sm font-medium">{{ title }}</p>
        <p v-if="subtitle" class="text-xs text-text-light mt-1">{{ subtitle }}</p>
      </div>
      <svg v-if="clickable" class="w-5 h-5 text-text-light" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
      </svg>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  icon: string
  title: string
  subtitle?: string
  clickable?: boolean
}>()
</script>
