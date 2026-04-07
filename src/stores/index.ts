import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Spot, CheckIn } from '@/types'
import { spotsData } from '@/data/spots'

export const useSpotsStore = defineStore('spots', () => {
  const spots = ref<Spot[]>(spotsData)
  const currentFilter = ref<string>('all')
  const selectedSpotId = ref<string | null>(null)

  const filteredSpots = computed(() => {
    if (currentFilter.value === 'all') return spots.value
    return spots.value.filter(s => s.flowers.includes(currentFilter.value))
  })

  const selectedSpot = computed(() => {
    if (!selectedSpotId.value) return null
    return spots.value.find(s => s.id === selectedSpotId.value) || null
  })

  function setFilter(filter: string) {
    currentFilter.value = filter
  }

  function selectSpot(id: string) {
    selectedSpotId.value = id
  }

  return {
    spots,
    currentFilter,
    selectedSpotId,
    filteredSpots,
    selectedSpot,
    setFilter,
    selectSpot
  }
})

export const useCheckInsStore = defineStore('checkIns', () => {
  const checkIns = ref<CheckIn[]>([])
  const selectedSpotForCheckIn = ref<Spot | null>(null)

  const checkInCount = computed(() => checkIns.value.length)
  const photoCount = computed(() => checkIns.value.length * 2 + 4)
  const totalPoints = computed(() => checkIns.value.length * 260)

  const badges = computed(() => {
    const result: string[] = []
    if (checkIns.value.some(c => c.flower === '樱花')) result.push('樱花初绽')
    if (checkIns.value.filter(c => c.blooming === 'peak').length >= 3) result.push('盛放时刻')
    if (checkIns.value.length >= 10) result.push('赏花达人')
    return result
  })

  function loadFromStorage() {
    const saved = localStorage.getItem('userCheckIns')
    if (saved) {
      checkIns.value = JSON.parse(saved)
    }
  }

  function addCheckIn(checkIn: Omit<CheckIn, 'id' | 'date'>) {
    const newCheckIn: CheckIn = {
      ...checkIn,
      id: Date.now().toString(),
      date: new Date().toLocaleDateString('zh-CN')
    }
    checkIns.value.push(newCheckIn)
    localStorage.setItem('userCheckIns', JSON.stringify(checkIns.value))
    return newCheckIn
  }

  function setSelectedSpotForCheckIn(spot: Spot | null) {
    selectedSpotForCheckIn.value = spot
  }

  return {
    checkIns,
    selectedSpotForCheckIn,
    checkInCount,
    photoCount,
    totalPoints,
    badges,
    loadFromStorage,
    addCheckIn,
    setSelectedSpotForCheckIn
  }
})
