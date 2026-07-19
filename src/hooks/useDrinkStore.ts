import { useEffect, useState } from 'react'
import {
  createInitialState,
  loadUserState,
  newCall,
  newLocalDrink,
  newLog,
  parseUserState,
  requestPersistentStorage,
  saveUserState,
  serializeUserState,
  type DrinkLog,
  type LocalDrink,
  type UserState,
} from '../lib/localStore'

const DAILY_CALL_LIMIT = 3

export function useDrinkStore() {
  const [state, setState] = useState<UserState>(createInitialState)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let active = true
    loadUserState()
      .then((loaded) => {
        if (active) setState(loaded)
      })
      .finally(() => {
        if (active) setReady(true)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (ready) void saveUserState(state)
  }, [ready, state])

  const addLog = (input: Omit<DrinkLog, 'id' | 'createdAt'>) => {
    const log = newLog(input)
    setState((current) => ({ ...current, logs: [log, ...current.logs] }))
    return log
  }

  const deleteLog = (id: string) => {
    setState((current) => ({ ...current, logs: current.logs.filter((log) => log.id !== id) }))
  }

  const addCustomDrink = (input: Omit<LocalDrink, 'id' | 'isCustom' | 'createdAt'>) => {
    const drink = newLocalDrink(input)
    setState((current) => ({ ...current, customDrinks: [drink, ...current.customDrinks] }))
    return drink
  }

  const callsToday = state.calls.filter((call) => call.date === new Date().toISOString().slice(0, 10))
  const callsRemaining = Math.max(0, DAILY_CALL_LIMIT - callsToday.length)

  const castCall = (drinkId: string) => {
    if (callsRemaining <= 0 || callsToday.some((call) => call.drinkId === drinkId)) return null
    const call = newCall(drinkId)
    setState((current) => ({ ...current, calls: [call, ...current.calls] }))
    return call
  }

  const completeOnboarding = async (nickname: string) => {
    setState((current) => ({
      ...current,
      profile: { ...current.profile, onboarded: true, nickname: nickname.trim() },
    }))
    return requestPersistentStorage()
  }

  const updateNickname = (nickname: string) => {
    setState((current) => ({
      ...current,
      profile: { ...current.profile, nickname: nickname.trim() },
    }))
  }

  const exportData = () => serializeUserState(state)

  const importData = (raw: string) => {
    const imported = parseUserState(raw)
    setState(imported)
  }

  return {
    state,
    ready,
    callsRemaining,
    addLog,
    deleteLog,
    addCustomDrink,
    castCall,
    completeOnboarding,
    updateNickname,
    exportData,
    importData,
  }
}
