import { get, set } from 'idb-keyval'

export const STORAGE_KEY = 'yin-jian:user-state:v1'

export type DrinkTemperature = 'ice' | 'cold' | 'room' | 'hot'

export interface DrinkLog {
  id: string
  drinkId: string
  drinkName: string
  brand: string
  volumeMl: number
  rating: number
  note: string
  temperature: DrinkTemperature
  createdAt: string
}

export interface LocalDrink {
  id: string
  brand: string
  name: string
  series: string
  category: string
  aliases: string[]
  tags: string[]
  defaultVolumeMl: number
  caffeineMgPer100ml: number | null
  sugarGPer100ml: number | null
  caloriesKcalPer100ml: number | null
  color: string
  packageType: 'bottle' | 'can' | 'carton' | 'cup'
  gtins: string[]
  isCustom: true
  createdAt: string
}

export interface CallVote {
  id: string
  drinkId: string
  date: string
  createdAt: string
}

export interface UserProfile {
  nickname: string
  onboarded: boolean
  reducedMotion: boolean
}

export interface UserState {
  version: 1
  deviceId: string
  logs: DrinkLog[]
  customDrinks: LocalDrink[]
  calls: CallVote[]
  profile: UserProfile
}

function createId(prefix: string): string {
  const random = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)
  return `${prefix}_${random}`
}

export function createInitialState(): UserState {
  return {
    version: 1,
    deviceId: createId('device'),
    logs: [],
    customDrinks: [],
    calls: [],
    profile: {
      nickname: '',
      onboarded: false,
      reducedMotion: false,
    },
  }
}

function isUserState(value: unknown): value is UserState {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<UserState>
  return candidate.version === 1 && Array.isArray(candidate.logs) && Array.isArray(candidate.calls)
}

export async function loadUserState(): Promise<UserState> {
  const value = await get<unknown>(STORAGE_KEY)
  if (!isUserState(value)) return createInitialState()
  return {
    ...createInitialState(),
    ...value,
    customDrinks: Array.isArray(value.customDrinks) ? value.customDrinks : [],
  }
}

export async function saveUserState(state: UserState): Promise<void> {
  await set(STORAGE_KEY, state)
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false
  return navigator.storage.persist()
}

export function serializeUserState(state: UserState): string {
  return JSON.stringify(
    {
      format: 'yin-jian-backup',
      exportedAt: new Date().toISOString(),
      data: state,
    },
    null,
    2,
  )
}

export function parseUserState(raw: string): UserState {
  const parsed = JSON.parse(raw) as { format?: string; data?: unknown }
  if (parsed.format !== 'yin-jian-backup' || !isUserState(parsed.data)) {
    throw new Error('这不是有效的饮见备份文件')
  }
  return parsed.data
}

export function newLog(input: Omit<DrinkLog, 'id' | 'createdAt'>): DrinkLog {
  return { ...input, id: createId('log'), createdAt: new Date().toISOString() }
}

export function newLocalDrink(input: Omit<LocalDrink, 'id' | 'isCustom' | 'createdAt'>): LocalDrink {
  return {
    ...input,
    id: createId('local'),
    isCustom: true,
    createdAt: new Date().toISOString(),
  }
}

export function newCall(drinkId: string): CallVote {
  return {
    id: createId('call'),
    drinkId,
    date: new Date().toISOString().slice(0, 10),
    createdAt: new Date().toISOString(),
  }
}
