<template>
  <div class="page">
    <header class="bg-gradient-to-r from-primary to-primary-dark text-white px-4 pt-8 pb-16">
      <div class="flex items-center justify-between mb-4">
        <button @click="$router.push('/')" class="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center btn-press">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
          </svg>
        </button>
        <span class="font-semibold">个人中心</span>
        <button class="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center btn-press">
          <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M19.14 12.94c.04-.31.06-.63.06-.94 0-.31-.02-.63-.06-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.488.488 0 00-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 00-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.489.489 0 00-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.49.49 0 00-.12-.61l-2.01-1.58z"/>
          </svg>
        </button>
      </div>
      <div class="text-center">
        <div class="w-20 h-20 mx-auto mb-3 rounded-full bg-white/20 flex items-center justify-center text-3xl">
          🌸
        </div>
        <h2 class="text-xl font-bold">赏花达人</h2>
        <p class="text-white/80 text-sm mt-1">🌸 已打卡 {{ checkInsStore.checkInCount }} 地 ⭐ {{ checkInsStore.totalPoints }}积分</p>
      </div>
    </header>

    <div class="px-4 -mt-8">
      <div class="bg-white rounded-2xl p-4 shadow-lg grid grid-cols-3 gap-4">
        <div class="text-center">
          <p class="text-2xl font-bold text-primary">{{ checkInsStore.checkInCount }}</p>
          <p class="text-xs text-text-light">打卡</p>
        </div>
        <div class="text-center border-x border-gray-100">
          <p class="text-2xl font-bold text-secondary">{{ checkInsStore.photoCount }}</p>
          <p class="text-xs text-text-light">照片</p>
        </div>
        <div class="text-center">
          <p class="text-2xl font-bold text-accent">{{ checkInsStore.badges.length }}</p>
          <p class="text-xs text-text-light">徽章</p>
        </div>
      </div>
    </div>

    <div class="px-4 py-4 pb-24 space-y-4">
      <div class="bg-white rounded-2xl p-4 shadow-sm">
        <h3 class="font-semibold mb-3">🏆 我的成就</h3>
        <div class="space-y-2">
          <div v-for="badge in checkInsStore.badges" :key="badge" class="flex items-center gap-3 p-2 bg-yellow-50 rounded-xl">
            <span class="text-xl">🏆</span>
            <div>
              <p class="text-sm font-medium">{{ badge }}</p>
            </div>
          </div>
          <div v-if="checkInsStore.badges.length === 0" class="text-center text-text-light text-sm py-4">
            还没有成就，继续打卡吧！
          </div>
        </div>
      </div>

      <div class="bg-white rounded-2xl p-4 shadow-sm">
        <h3 class="font-semibold mb-3">📍 我的打卡</h3>
        <div class="space-y-3">
          <div v-for="checkIn in checkInsStore.checkIns" :key="checkIn.id" class="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-xl cursor-pointer" @click="$router.push(`/detail/${checkIn.spotId}`)">
            <div :class="['w-12 h-12 bg-gradient-to-br rounded-lg flex items-center justify-center text-xl', checkIn.bgColor]">
              {{ checkIn.icon }}
            </div>
            <div class="flex-1">
              <p class="text-sm font-medium">{{ checkIn.spotName }}</p>
              <p class="text-xs text-text-light">{{ checkIn.icon }} {{ checkIn.flower }} · {{ checkIn.date }}</p>
            </div>
            <svg class="w-4 h-4 text-text-light" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
            </svg>
          </div>
          <div v-if="checkInsStore.checkIns.length === 0" class="text-center text-text-light text-sm py-4">
            还没有打卡记录
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useCheckInsStore } from '@/stores'

const checkInsStore = useCheckInsStore()

onMounted(() => {
  checkInsStore.loadFromStorage()
})
</script>

<style scoped>
.btn-press { transition: transform 0.1s ease; }
.btn-press:active { transform: scale(0.95); }
.page { display: block; }
</style>
