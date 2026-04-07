import { init, AV } from 'leancloud-storage'

const APP_ID = 'YOUR_LEANCLOUD_APP_ID'
const APP_KEY = 'YOUR_LEANCLOUD_APP_KEY'

let isInitialized = false

export function initLeanCloud() {
  if (isInitialized) return

  try {
    init({
      appId: APP_ID,
      appKey: APP_KEY,
      serverURL: 'https://your-app.vercel.server'
    })
    isInitialized = true
    console.log('LeanCloud initialized successfully')
  } catch (error) {
    console.warn('LeanCloud initialization failed, using localStorage fallback:', error)
  }
}

export interface CloudCheckIn {
  id?: string
  spotId: string
  spotName: string
  flower: string
  icon: string
  bgColor: string
  rating: number
  blooming: string
  comment: string
  date: string
  userId?: string
}

export async function saveCheckInToCloud(checkIn: CloudCheckIn): Promise<boolean> {
  if (!isInitialized) {
    localStorage.setItem('userCheckIns', JSON.stringify([checkIn]))
    return true
  }

  try {
    const CheckInObject = AV.Object.extend('CheckIn')
    const object = new CheckInObject()
    object.set('spotId', checkIn.spotId)
    object.set('spotName', checkIn.spotName)
    object.set('flower', checkIn.flower)
    object.set('icon', checkIn.icon)
    object.set('bgColor', checkIn.bgColor)
    object.set('rating', checkIn.rating)
    object.set('blooming', checkIn.blooming)
    object.set('comment', checkIn.comment)
    object.set('date', checkIn.date)

    await object.save()
    return true
  } catch (error) {
    console.error('Failed to save to LeanCloud, saving to localStorage:', error)
    localStorage.setItem('userCheckIns', JSON.stringify([checkIn]))
    return false
  }
}

export async function fetchCheckInsFromCloud(): Promise<CloudCheckIn[]> {
  if (!isInitialized) {
    const saved = localStorage.getItem('userCheckIns')
    return saved ? JSON.parse(saved) : []
  }

  try {
    const query = new AV.Query('CheckIn')
    query.descending('createdAt')
    query.limit(100)
    const results = await query.find()

    return results.map((item: any) => ({
      id: item.id,
      spotId: item.get('spotId'),
      spotName: item.get('spotName'),
      flower: item.get('flower'),
      icon: item.get('icon'),
      bgColor: item.get('bgColor'),
      rating: item.get('rating'),
      blooming: item.get('blooming'),
      comment: item.get('comment'),
      date: item.get('date')
    }))
  } catch (error) {
    console.error('Failed to fetch from LeanCloud, using localStorage:', error)
    const saved = localStorage.getItem('userCheckIns')
    return saved ? JSON.parse(saved) : []
  }
}

export async function syncCheckIns(checkIns: CloudCheckIn[]): Promise<boolean> {
  if (!isInitialized) return true

  try {
    const query = new AV.Query('CheckIn')
    query.limit(1000)
    const cloudCheckIns = await query.find()

    const localIds = new Set(checkIns.map(c => c.id))
    const toDelete = cloudCheckIns.filter((c: any) => !localIds.has(c.id))

    for (const item of toDelete) {
      await item.destroy()
    }

    for (const checkIn of checkIns) {
      if (!checkIn.id) {
        await saveCheckInToCloud(checkIn)
      }
    }

    return true
  } catch (error) {
    console.error('Sync failed:', error)
    return false
  }
}
