<template>
  <div class="page">
    <header class="sticky top-0 z-50 bg-white px-4 py-3 flex items-center justify-between border-b shadow-sm">
      <button @click="$router.back()" class="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center btn-press">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
        </svg>
      </button>
      <span class="font-semibold">{{ spot?.name }}</span>
      <button @click="shareSpot" class="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center btn-press">
        <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z"/>
        </svg>
      </button>
    </header>

    <ImageCarousel />

    <div class="px-4 py-4 pb-24">
      <div class="flex items-center gap-3">
        <h1 class="text-xl font-bold">{{ spot?.name }}</h1>
        <span :class="['px-2 py-1 text-sm rounded-full', statusClass]">{{ spot?.statusText }}</span>
      </div>
      <div class="flex items-center gap-4 mt-2 text-sm text-text-light">
        <span>⭐ {{ spot?.rating }} ({{ spot?.reviews }}评价)</span>
        <span>{{ spot?.district }}</span>
      </div>

      <BloomingCard :spot="spot" />

      <div class="mt-4 space-y-3">
        <InfoCard icon="📍" :title="spot?.address || ''" :subtitle="spot?.transport" clickable />
        <InfoCard icon="💰" :title="`门票：${spot?.ticket}`" :subtitle="spot?.ticketNote" />
      </div>

      <NavigationButtons @navigate="handleNavigate" />

      <button @click="$router.push(`/checkin/${spot?.id}`)" class="w-full mt-4 py-4 bg-gradient-to-r from-primary to-primary-dark text-white rounded-2xl text-base font-semibold shadow-lg btn-press flex items-center justify-center gap-2">
        <span>📸</span> 去打卡
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useSpotsStore } from '@/stores'
import ImageCarousel from '@/components/ImageCarousel.vue'
import BloomingCard from '@/components/BloomingCard.vue'
import InfoCard from '@/components/InfoCard.vue'
import NavigationButtons from '@/components/NavigationButtons.vue'
import Toast from '@/components/Toast.vue'

const route = useRoute()
const spotsStore = useSpotsStore()

const spot = computed(() => {
  const id = route.params.id as string
  return spotsStore.spots.find(s => s.id === id)
})

const statusClass = computed(() => {
  const status = spot.value?.status
  if (status === 'peak') return 'bg-peak/20 text-primary-dark'
  if (status === 'early') return 'bg-early/30 text-orange-700'
  if (status === 'budding') return 'bg-budding/20 text-text-main'
  return 'bg-fading/30 text-text-main'
})

function handleNavigate(type: string) {
  if (!spot.value) return
  const toast = ref(false)
  const message = `正在调起${type === 'walk' ? '步行' : type === 'drive' ? '驾车' : '公交'}导航...`
  console.log(message, spot.value)
}

function shareSpot() {
  if (!spot.value) return
  const shareData = {
    title: `${spot.value.name} - 赏花地图`,
    text: `${spot.value.icon} ${spot.value.flowerName}正在${spot.value.statusText}，快来打卡！`,
    url: window.location.href
  }
  if (navigator.share) {
    navigator.share(shareData)
  } else {
    navigator.clipboard.writeText(shareData.text + ' ' + shareData.url)
  }
}
</script>

<style scoped>
.btn-press { transition: transform 0.1s ease; }
.btn-press:active { transform: scale(0.95); }
.page { display: block; }
</style>
