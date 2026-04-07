<template>
  <div id="app" class="max-w-md mx-auto bg-bg min-h-screen relative">
    <router-view />
    <Toast />
    <CityModal />
  </div>
</template>

<script setup lang="ts">
import Toast from '@/components/Toast.vue'
import CityModal from '@/components/CityModal.vue'
</script>
