<template>
  <div class="page">
    <header class="sticky top-0 z-50 bg-gradient-to-r from-primary to-primary-dark text-white px-4 py-3 flex items-center justify-between shadow-lg">
      <div class="flex items-center gap-2 cursor-pointer" @click="showCityModal = true">
        <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
        </svg>
        <span class="font-medium">{{ currentCity }}</span>
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
        </svg>
      </div>
      <h1 class="text-lg font-bold flex items-center gap-1">
        <span>🌸</span> 赏花地图
      </h1>
      <button @click="$router.push('/profile')" class="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center btn-press">
        <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
        </svg>
      </button>
    </header>

    <div class="relative">
      <div id="map" class="relative"></div>
      <div class="absolute inset-0 pointer-events-none border-b-4 border-primary/20"></div>
    </div>

    <div class="px-4 py-3 bg-white flex gap-2 overflow-x-auto shadow-sm">
      <button
        v-for="filter in filters"
        :key="filter.key"
        @click="setFilter(filter.key)"
        :class="[
          'tag-btn px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all flex-shrink-0',
          currentFilter === filter.key
            ? 'active bg-gradient-to-r from-primary to-primary-dark text-white shadow-md'
            : 'bg-gray-100 text-text-main hover:bg-gray-200'
        ]"
      >
        {{ filter.label }}
      </button>
    </div>

    <div class="px-4 py-3 space-y-3 pb-24">
      <SpotCard
        v-for="spot in filteredSpots"
        :key="spot.id"
        :spot="spot"
        @click="$router.push(`/detail/${spot.id}`)"
        @navigate="handleNavigate"
        @checkin="handleCheckIn"
      />
    </div>

    <CityModal
      :show="showCityModal"
      @close="showCityModal = false"
      @select="handleCitySelect"
    />
    <Toast :show="showToast" :message="toastMessage" v-model:show="showToast" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useSpotsStore } from '@/stores'
import SpotCard from '@/components/SpotCard.vue'
import CityModal from '@/components/CityModal.vue'
import Toast from '@/components/Toast.vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const spotsStore = useSpotsStore()

const currentCity = ref('上海')
const showCityModal = ref(false)
const showToast = ref(false)
const toastMessage = ref('')

let map: L.Map | null = null
const markers: Record<string, L.Marker> = {}

const filters = [
  { key: 'all', label: '全部' },
  { key: 'sakura', label: '🌸 樱花' },
  { key: 'tulip', label: '🌷 郁金香' },
  { key: 'peach', label: '🌺 桃花' }
]

const filteredSpots = computed(() => spotsStore.filteredSpots)

function setFilter(filter: string) {
  spotsStore.setFilter(filter)
  renderMarkers()
}

function initMap() {
  map = L.map('map', {
    zoomControl: false,
    attributionControl: true
  }).setView([31.2800, 121.4737], 11)

  L.tileLayer('https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}', {
    attribution: '&copy; <a href="https://www.autonavi.com/">高德地图</a> | &copy; OpenStreetMap',
    subdomains: '1234',
    maxZoom: 18
  }).addTo(map)

  L.control.zoom({
    position: 'bottomright'
  }).addTo(map)

  L.control.attribution({
    position: 'bottomleft',
    prefix: false
  }).addTo(map)

  renderMarkers()
}

function createCustomIcon(spot: any, index: number) {
  const totalSpots = filteredSpots.value.length
  const angle = (index / Math.max(totalSpots, 1)) * 2 * Math.PI
  const radius = 15
  const offsetX = Math.cos(angle) * radius
  const offsetY = Math.sin(angle) * radius

  return L.divIcon({
    className: 'custom-marker',
    html: `
      <div class="marker-container" style="transform: translate(${offsetX}px, ${offsetY}px);">
        <div class="marker-bubble" style="background: linear-gradient(135deg, ${getGradientStart(spot.color)} 0%, ${getGradientEnd(spot.color)} 100%);">
          <span class="marker-icon">${spot.icon}</span>
        </div>
        <div class="marker-pulse" style="background-color: ${getGradientStart(spot.color)};"></div>
      </div>
    `,
    iconSize: [50, 50],
    iconAnchor: [25, 25],
    popupAnchor: [0, -25]
  })
}

function getGradientStart(color: string) {
  const colors: Record<string, string> = {
    'flower-sakura': '#FFB7C5',
    'flower-tulip': '#FFB347',
    'flower-peach': '#FF9AAD',
    'flower-default': '#90C695'
  }
  return colors[color] || '#FFB7C5'
}

function getGradientEnd(color: string) {
  const colors: Record<string, string> = {
    'flower-sakura': '#E895A8',
    'flower-tulip': '#FF9A30',
    'flower-peach': '#FF7F9A',
    'flower-default': '#70B080'
  }
  return colors[color] || '#E895A8'
}

function renderMarkers() {
  if (!map) return

  Object.values(markers).forEach(m => map!.removeLayer(m))

  const bounds = L.latLngBounds(filteredSpots.value.map(s => [s.lat, s.lng]))

  filteredSpots.value.forEach((spot, index) => {
    const icon = createCustomIcon(spot, index)
    const marker = L.marker([spot.lat, spot.lng], {
      icon,
      zIndexOffset: index * 100
    })
      .addTo(map!)
      .bindTooltip(spot.name, {
        permanent: false,
        direction: 'top',
        className: 'custom-tooltip',
        offset: [0, -10]
      })
      .on('click', () => {
        spotsStore.selectSpot(spot.id)
      })

    markers[spot.id] = marker
  })

  if (filteredSpots.value.length > 0) {
    map.fitBounds(bounds, { padding: [50, 50], maxZoom: 13 })
  }
}

function handleNavigate(spotId: string) {
  const spot = spotsStore.spots.find(s => s.id === spotId)
  if (spot) {
    toastMessage.value = `正在导航到 ${spot.name}...`
    showToast.value = true
    setTimeout(() => {
      window.location.href = `https://uri.amap.com/marker?position=${spot.lng},${spot.lat}&name=${spot.name}&src=mzbapp&callnative=1`
    }, 500)
  }
}

function handleCheckIn(spotId: string) {
  window.location.href = `/checkin/${spotId}`
}

function handleCitySelect(city: string) {
  currentCity.value = city
  toastMessage.value = `已切换到${city}`
  showToast.value = true
}

onMounted(() => {
  initMap()
})
</script>

<style scoped>
.btn-press { transition: transform 0.1s ease; }
.btn-press:active { transform: scale(0.95); }
.page { display: block; }
#map { height: 45vh; width: 100%; z-index: 1; }
</style>

<style>
.custom-marker {
  background: none !important;
  border: none !important;
}

.marker-container {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.marker-bubble {
  width: 44px;
  height: 44px;
  border-radius: 50% 50% 50% 0;
  transform: rotate(-45deg);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0,0,0,0.25), 0 0 0 3px rgba(255,255,255,0.9);
  transition: all 0.2s ease;
  cursor: pointer;
  position: relative;
  z-index: 2;
}

.marker-bubble:hover {
  transform: rotate(-45deg) scale(1.15);
  box-shadow: 0 6px 20px rgba(0,0,0,0.3), 0 0 0 4px rgba(255,255,255,1);
}

.marker-icon {
  font-size: 20px;
  transform: rotate(45deg);
  display: block;
  line-height: 1;
}

.marker-pulse {
  position: absolute;
  width: 50px;
  height: 50px;
  border-radius: 50%;
  opacity: 0;
  animation: markerPulse 2s ease-out infinite;
  z-index: 1;
}

@keyframes markerPulse {
  0% {
    transform: scale(0.5);
    opacity: 0.6;
  }
  100% {
    transform: scale(1.5);
    opacity: 0;
  }
}

.custom-tooltip {
  background: white !important;
  border: none !important;
  border-radius: 8px !important;
  padding: 6px 12px !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  color: #4A4A4A !important;
  box-shadow: 0 4px 12px rgba(0,0,0,0.15) !important;
}

.custom-tooltip::before {
  border-top-color: white !important;
}

.leaflet-control-attribution {
  background: rgba(255,255,255,0.85) !important;
  padding: 2px 6px !important;
  font-size: 10px !important;
  border-radius: 4px !important;
}

.leaflet-control-zoom a {
  background: white !important;
  color: #4A4A4A !important;
  border: none !important;
  width: 32px !important;
  height: 32px !important;
  line-height: 32px !important;
  font-size: 18px !important;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1) !important;
}

.leaflet-control-zoom a:hover {
  background: #FFF9F5 !important;
  color: #FFB7C5 !important;
}

.leaflet-control-zoom-in {
  border-radius: 8px 8px 0 0 !important;
}

.leaflet-control-zoom-out {
  border-radius: 0 0 8px 8px !important;
}
</style>
