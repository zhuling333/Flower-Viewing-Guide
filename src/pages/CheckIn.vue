<template>
  <div class="page">
    <header class="sticky top-0 z-50 bg-white px-4 py-3 flex items-center justify-between border-b shadow-sm">
      <button @click="$router.back()" class="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center btn-press">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
        </svg>
      </button>
      <span class="font-semibold">打卡{{ spot?.name }}</span>
      <div class="w-10"></div>
    </header>

    <div class="px-4 py-4 pb-24">
      <div class="bg-white rounded-2xl p-6 shadow-sm">
        <div class="border-2 border-dashed border-primary/30 rounded-xl p-8 text-center cursor-pointer hover:border-primary transition-colors" @click="triggerUpload">
          <div v-if="!photoPreview" class="w-16 h-16 mx-auto mb-3 bg-primary/10 rounded-full flex items-center justify-center">
            <svg class="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/>
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/>
            </svg>
          </div>
          <img v-else :src="photoPreview" class="max-h-48 mx-auto rounded-lg mb-3" alt="预览">
          <p class="text-text-light text-sm mb-3">{{ photoPreview ? '点击更换照片' : '拍照或从相册选择' }}</p>
          <div class="flex gap-3 justify-center">
            <button type="button" @click.stop="takePhoto" class="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium btn-press">📷 拍照</button>
            <button type="button" @click.stop="triggerUpload" class="px-4 py-2 bg-gray-100 text-text-main rounded-xl text-sm font-medium btn-press">📁 相册</button>
          </div>
          <input type="file" ref="fileInput" accept="image/*" class="hidden" @change="handlePhotoSelect">
        </div>
      </div>

      <div class="mt-4">
        <p class="text-sm font-medium mb-3">请选择当前花况</p>
        <div class="grid grid-cols-4 gap-2">
          <button v-for="item in bloomingOptions" :key="item.key" @click="selectBlooming(item.key)" :class="['p-3 bg-white rounded-xl text-center btn-press border-2 transition-all', blooming === item.key ? 'border-primary bg-peak/10' : 'border-transparent']">
            <div class="text-2xl mb-1">{{ item.icon }}</div>
            <p :class="['text-xs', blooming === item.key ? 'text-primary font-medium' : '']">{{ item.label }}</p>
          </button>
        </div>
      </div>

      <div class="mt-4">
        <p class="text-sm font-medium mb-3">评分</p>
        <div class="flex gap-1">
          <button v-for="i in 5" :key="i" @click="setRating(i)" :class="['text-2xl btn-press', i <= rating ? 'text-yellow-400' : 'text-gray-300']">⭐</button>
        </div>
      </div>

      <div class="mt-4">
        <p class="text-sm font-medium mb-3">说点什么...（选填）</p>
        <textarea v-model="comment" class="w-full h-24 bg-white rounded-xl p-4 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 border border-gray-100" placeholder="分享你的赏花体验..."></textarea>
      </div>

      <button @click="submitCheckIn" class="w-full mt-6 py-4 bg-gradient-to-r from-primary to-primary-dark text-white rounded-2xl text-base font-semibold shadow-lg btn-press">
        提交打卡
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSpotsStore, useCheckInsStore } from '@/stores'

const route = useRoute()
const router = useRouter()
const spotsStore = useSpotsStore()
const checkInsStore = useCheckInsStore()

const spot = computed(() => {
  const id = route.params.id as string
  return spotsStore.spots.find(s => s.id === id)
})

const photoPreview = ref<string | null>(null)
const blooming = ref('peak')
const rating = ref(5)
const comment = ref('')
const fileInput = ref<HTMLInputElement | null>(null)

const bloomingOptions = [
  { key: 'budding', label: '含苞', icon: '🌰' },
  { key: 'early', label: '初开', icon: '🌸' },
  { key: 'peak', label: '盛放', icon: '🌸' },
  { key: 'fading', label: '凋谢', icon: '🍂' }
]

function triggerUpload() {
  fileInput.value?.click()
}

function takePhoto() {
  if (fileInput.value) {
    fileInput.value.setAttribute('capture', 'camera')
    fileInput.value.click()
  }
}

function handlePhotoSelect(event: Event) {
  const target = event.target as HTMLInputElement
  if (target.files && target.files[0]) {
    const reader = new FileReader()
    reader.onload = (e) => {
      photoPreview.value = e.target?.result as string
    }
    reader.readAsDataURL(target.files[0])
  }
}

function selectBlooming(status: string) {
  blooming.value = status
}

function setRating(r: number) {
  rating.value = r
}

function submitCheckIn() {
  if (!spot.value) return

  checkInsStore.addCheckIn({
    spotId: spot.value.id,
    spotName: spot.value.name,
    flower: spot.value.flowerName,
    icon: spot.value.icon,
    bgColor: spot.value.bgColor,
    rating: rating.value,
    blooming: blooming.value,
    comment: comment.value
  })

  checkInsStore.setSelectedSpotForCheckIn(spot.value)
  router.push('/share')
}
</script>

<style scoped>
.btn-press { transition: transform 0.1s ease; }
.btn-press:active { transform: scale(0.95); }
.page { display: block; }
</style>
