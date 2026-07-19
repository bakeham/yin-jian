import { useMemo, useRef, useState } from 'react'
import { Cloud, Database, Download, Edit3, FileJson, LockKeyhole, Upload } from 'lucide-react'
import { categoryLabel, caffeineFor, type DisplayDrink } from '../lib/drinks'
import type { DrinkLog } from '../lib/localStore'

interface ProfileViewProps {
  nickname: string
  logs: DrinkLog[]
  drinks: DisplayDrink[]
  customDrinkCount: number
  communityLive: boolean
  onNicknameChange: (nickname: string) => void
  onExport: () => string
  onImport: (raw: string) => void
  onNotify: (message: string) => void
}

export function ProfileView({
  nickname,
  logs,
  drinks,
  customDrinkCount,
  communityLive,
  onNicknameChange,
  onExport,
  onImport,
  onNotify,
}: ProfileViewProps) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [editing, setEditing] = useState(false)
  const [draftNickname, setDraftNickname] = useState(nickname)

  const categoryStats = useMemo(() => {
    const counts = new Map<string, number>()
    for (const log of logs) {
      const drink = drinks.find((item) => item.id === log.drinkId)
      if (drink) counts.set(drink.category, (counts.get(drink.category) ?? 0) + 1)
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4)
  }, [drinks, logs])

  const caffeineTotal = logs.reduce((sum, log) => {
    const drink = drinks.find((item) => item.id === log.drinkId)
    return sum + (drink ? caffeineFor(drink, log.volumeMl) ?? 0 : 0)
  }, 0)
  const averageRating = logs.length ? logs.reduce((sum, log) => sum + log.rating, 0) / logs.length : 0
  const maxCategory = Math.max(1, ...categoryStats.map(([, count]) => count))

  const exportBackup = () => {
    const blob = new Blob([onExport()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `yin-jian-backup-${new Date().toISOString().slice(0, 10)}.json`
    anchor.click()
    URL.revokeObjectURL(url)
    onNotify('备份已导出')
  }

  const importBackup = async (file?: File) => {
    if (!file) return
    try {
      onImport(await file.text())
      onNotify('备份已恢复')
    } catch (error) {
      onNotify(error instanceof Error ? error.message : '导入失败')
    } finally {
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  const saveNickname = () => {
    onNicknameChange(draftNickname)
    setEditing(false)
    onNotify('称呼已更新')
  }

  return (
    <div className="page profile-page">
      <header className="profile-hero">
        <div className="profile-avatar"><span>{(nickname || '饮').slice(0, 1)}</span><i /></div>
        <div className="profile-hero__copy">
          <span className="eyebrow">LOCAL TASTER NO. {String(logs.length + 1).padStart(4, '0')}</span>
          {editing ? (
            <div className="nickname-edit"><input value={draftNickname} onChange={(event) => setDraftNickname(event.target.value)} maxLength={16} autoFocus /><button onClick={saveNickname}>保存</button></div>
          ) : (
            <h1>{nickname || '认真喝饮料的人'} <button onClick={() => setEditing(true)} title="修改称呼" aria-label="修改称呼"><Edit3 size={17} /></button></h1>
          )}
          <p>你的数据保存在当前浏览器 · {communityLive ? '匿名榜已连接' : '匿名榜预览模式'}</p>
        </div>
      </header>

      <section className="profile-stats">
        <div><small>我的均分</small><strong>{averageRating ? averageRating.toFixed(1) : '--'}</strong><span>/ 5.0</span></div>
        <div><small>估算咖啡因</small><strong>{caffeineTotal >= 1000 ? (caffeineTotal / 1000).toFixed(1) : caffeineTotal}</strong><span>{caffeineTotal >= 1000 ? 'g' : 'mg'}</span></div>
        <div><small>自建饮料</small><strong>{customDrinkCount}</strong><span>款</span></div>
      </section>

      <section className="taste-profile">
        <div className="section-heading"><div><span className="eyebrow">TASTE DNA</span><h2>我的口味画像</h2></div><span>{logs.length ? '持续更新' : '等待数据'}</span></div>
        {categoryStats.length ? (
          <div className="taste-bars">
            {categoryStats.map(([category, count]) => (
              <div key={category}>
                <span><strong>{categoryLabel(category)}</strong><small>{Math.round(count / logs.length * 100)}%</small></span>
                <i><i style={{ width: `${count / maxCategory * 100}%` }} /></i>
              </div>
            ))}
          </div>
        ) : <p className="muted-copy">记录几款饮料后，这里会呈现你偏爱的品类。</p>}
      </section>

      <section className="data-section">
        <div className="section-heading"><div><span className="eyebrow">YOUR DATA</span><h2>数据与隐私</h2></div><Database size={19} /></div>
        <div className="privacy-row"><LockKeyhole size={20} /><span><strong>个人记录不离开设备</strong><small>清理浏览器数据可能丢失，建议定期备份。</small></span></div>
        <div className="privacy-row"><Cloud size={20} /><span><strong>公开榜只收匿名 Call</strong><small>不发送昵称、备注、饮用时间和个人评分。</small></span></div>
        <div className="data-actions">
          <button className="secondary-button" onClick={exportBackup}><Download size={18} /><span><strong>导出备份</strong><small>JSON 文件</small></span></button>
          <button className="secondary-button" onClick={() => fileInput.current?.click()}><Upload size={18} /><span><strong>恢复备份</strong><small>合并到本机</small></span></button>
          <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={(event) => void importBackup(event.target.files?.[0])} />
        </div>
        <div className="backup-format"><FileJson size={15} /> 饮见备份格式 v1 · 可跨浏览器迁移</div>
      </section>
    </div>
  )
}
