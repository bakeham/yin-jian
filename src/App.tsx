import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import { DRINKS } from './data/catalog'
import { AppShell, type AppView } from './components/AppShell'
import { LeaderboardView } from './components/LeaderboardView'
import { DiscoverView } from './components/DiscoverView'
import { JournalView } from './components/JournalView'
import { ProfileView } from './components/ProfileView'
import { DrinkDetailSheet } from './components/DrinkDetailSheet'
import { RecordDrinkDialog } from './components/RecordDrinkDialog'
import { ManualDrinkDialog, type DrinkDraft } from './components/ManualDrinkDialog'
import { OnboardingDialog } from './components/OnboardingDialog'
import { Toast } from './components/Toast'
import { useDrinkStore } from './hooks/useDrinkStore'
import { findByBarcode, type DisplayDrink } from './lib/drinks'
import {
  castCommunityCall,
  fetchCommunityLeaderboard,
  getCommunityBackendStatus,
  type CommunityLeaderboardEntry,
} from './lib/community'
import type { ExternalDrinkCandidate } from './lib/openFoodFacts'

const ScannerView = lazy(() => import('./components/ScannerView').then((module) => ({ default: module.ScannerView })))

export function App() {
  const store = useDrinkStore()
  const [view, setView] = useState<AppView>('ranking')
  const [selectedDrink, setSelectedDrink] = useState<DisplayDrink | null>(null)
  const [recordDrink, setRecordDrink] = useState<DisplayDrink | null>(null)
  const [manualDraft, setManualDraft] = useState<DrinkDraft | null>(null)
  const [manualOpen, setManualOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [communityEntries, setCommunityEntries] = useState<CommunityLeaderboardEntry[]>([])
  const toastTimer = useRef<number | null>(null)
  const communityLive = getCommunityBackendStatus().configured

  const allDrinks = useMemo<DisplayDrink[]>(
    () => [...store.state.customDrinks, ...DRINKS],
    [store.state.customDrinks],
  )

  const notify = useCallback((message: string) => {
    setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2400)
  }, [])

  useEffect(() => () => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
  }, [])

  useEffect(() => {
    if (!communityLive) return
    let active = true
    fetchCommunityLeaderboard(200)
      .then((result) => {
        if (active && result.mode === 'supabase') setCommunityEntries(result.entries)
      })
      .catch(() => {
        if (active) notify('实时榜暂时不可用，已显示本地预览')
      })
    return () => {
      active = false
    }
  }, [communityLive, notify])

  const changeView = (nextView: AppView) => {
    setView(nextView)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCall = async (drink: DisplayDrink) => {
    const localCall = store.castCall(drink.id)
    if (!localCall) {
      notify(store.callsRemaining <= 0 ? '今天的 3 票已经投完' : '今天已经为它打过 Call')
      return
    }
    notify(`已为「${drink.name}」打 Call`)
    try {
      const result = await castCommunityCall({ drinkId: drink.id, deviceId: store.state.deviceId })
      if (result.mode === 'supabase') {
        setCommunityEntries((current) => {
          const remaining = current.filter((entry) => entry.drinkId !== result.entry.drinkId)
          return [result.entry, ...remaining]
        })
      }
    } catch {
      notify('已保存在本机，公开榜同步稍后重试')
    }
  }

  const handleManualCreate = (barcode = '', candidate?: ExternalDrinkCandidate) => {
    setManualDraft({ barcode, brand: candidate?.brand, name: candidate?.name })
    setManualOpen(true)
  }

  if (!store.ready) {
    return <div className="app-loading"><span className="brand-symbol">饮</span><LoaderCircle className="spin" /><small>正在翻开你的饮料手账</small></div>
  }

  return (
    <>
      <AppShell view={view} onViewChange={changeView}>
        {view === 'ranking' ? (
          <LeaderboardView
            drinks={allDrinks}
            logs={store.state.logs}
            calls={store.state.calls}
            callsRemaining={store.callsRemaining}
            communityLive={communityLive}
            communityEntries={communityEntries}
            onSelect={setSelectedDrink}
            onCall={(drink) => void handleCall(drink)}
            onOpenDiscover={() => changeView('discover')}
          />
        ) : null}
        {view === 'discover' ? (
          <DiscoverView
            drinks={allDrinks}
            customDrinks={store.state.customDrinks}
            onSelect={setSelectedDrink}
            onScan={() => changeView('scanner')}
            onManualAdd={() => { setManualDraft(null); setManualOpen(true) }}
          />
        ) : null}
        {view === 'scanner' ? (
          <Suspense fallback={<div className="view-loading"><LoaderCircle className="spin" /> 正在准备扫码器</div>}>
            <ScannerView
              findBarcode={(barcode) => findByBarcode(allDrinks, barcode)}
              onFound={setSelectedDrink}
              onCreate={handleManualCreate}
            />
          </Suspense>
        ) : null}
        {view === 'journal' ? (
          <JournalView
            logs={store.state.logs}
            drinks={allDrinks}
            onRepeat={setRecordDrink}
            onDelete={(id) => { store.deleteLog(id); notify('记录已删除') }}
            onDiscover={() => changeView('discover')}
          />
        ) : null}
        {view === 'profile' ? (
          <ProfileView
            nickname={store.state.profile.nickname}
            logs={store.state.logs}
            drinks={allDrinks}
            customDrinkCount={store.state.customDrinks.length}
            communityLive={communityLive}
            onNicknameChange={store.updateNickname}
            onExport={store.exportData}
            onImport={store.importData}
            onNotify={notify}
          />
        ) : null}
      </AppShell>

      {selectedDrink ? (
        <DrinkDetailSheet
          drink={selectedDrink}
          logs={store.state.logs}
          callsRemaining={store.callsRemaining}
          onClose={() => setSelectedDrink(null)}
          onRecord={() => { setRecordDrink(selectedDrink); setSelectedDrink(null) }}
          onCall={() => void handleCall(selectedDrink)}
        />
      ) : null}

      {recordDrink ? (
        <RecordDrinkDialog
          drink={recordDrink}
          onClose={() => setRecordDrink(null)}
          onSave={(log) => {
            store.addLog(log)
            setRecordDrink(null)
            notify(`已记下「${log.drinkName}」`)
          }}
        />
      ) : null}

      {manualOpen ? (
        <ManualDrinkDialog
          initial={manualDraft ?? undefined}
          onClose={() => setManualOpen(false)}
          onSave={(input) => {
            const drink = store.addCustomDrink(input)
            setManualOpen(false)
            setSelectedDrink(drink)
            notify('已加入你的本地饮料库')
          }}
        />
      ) : null}

      {!store.state.profile.onboarded ? (
        <OnboardingDialog
          onComplete={(nickname) => {
            void store.completeOnboarding(nickname).then((persisted) => {
              notify(persisted ? '已启用持久化存储' : '开始记录，建议定期导出备份')
            })
          }}
        />
      ) : null}
      <Toast message={toast} />
    </>
  )
}
