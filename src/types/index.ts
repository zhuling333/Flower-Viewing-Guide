export interface Spot {
  id: string
  name: string
  district: string
  flowers: string[]
  flowerName: string
  icon: string
  color: string
  bgColor: string
  rating: number
  reviews: string
  lat: number
  lng: number
  period: string
  peak: string
  status: 'budding' | 'early' | 'peak' | 'fading'
  statusText: string
  progress: number
  address: string
  transport: string
  ticket: string
  ticketNote: string
  distance: string
}

export interface CheckIn {
  id: string
  spotId: string
  spotName: string
  flower: string
  icon: string
  bgColor: string
  rating: number
  blooming: string
  comment: string
  date: string
}
