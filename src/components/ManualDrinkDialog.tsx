import { useEffect, useState } from 'react'
import { Barcode, Plus, X } from 'lucide-react'
import type { LocalDrink } from '../lib/localStore'

export interface DrinkDraft {
  barcode?: string
  brand?: string
  name?: string
}

interface ManualDrinkDialogProps {
  initial?: DrinkDraft
  onClose: () => void
  onSave: (drink: Omit<LocalDrink, 'id' | 'isCustom' | 'createdAt'>) => void
}

const CATEGORY_OPTIONS = [
  ['tea', '茶饮'], ['water', '饮用水'], ['soda', '汽水'], ['juice', '果汁'],
  ['dairy', '乳饮'], ['plant-protein', '植物蛋白'], ['sports-energy', '运动/能量'],
  ['coffee', '咖啡'], ['local-soda', '地方汽水'], ['other', '其他'],
] as const

export function ManualDrinkDialog({ initial, onClose, onSave }: ManualDrinkDialogProps) {
  const [brand, setBrand] = useState(initial?.brand ?? '')
  const [name, setName] = useState(initial?.name ?? '')
  const [category, setCategory] = useState('other')
  const [volume, setVolume] = useState(500)
  const [barcode, setBarcode] = useState(initial?.barcode ?? '')

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  const submit = () => {
    if (!brand.trim() || !name.trim()) return
    onSave({
      brand: brand.trim(),
      name: name.trim(),
      series: '',
      category,
      aliases: [],
      tags: ['我的收录'],
      defaultVolumeMl: volume,
      caffeineMgPer100ml: null,
      sugarGPer100ml: null,
      caloriesKcalPer100ml: null,
      color: '#ff8f70',
      packageType: 'bottle',
      gtins: barcode.trim() ? [barcode.trim()] : [],
    })
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="dialog manual-dialog" role="dialog" aria-modal="true" aria-labelledby="manual-title">
        <header className="dialog__header">
          <div><span className="eyebrow">LOCAL COLLECTION</span><h2 id="manual-title">添加一款饮料</h2></div>
          <button className="icon-button" onClick={onClose} title="关闭" aria-label="关闭添加窗口"><X size={20} /></button>
        </header>
        <p className="dialog-intro">先存到这台设备。补全信息后，它会和内置饮料一样参与你的个人榜。</p>
        <div className="form-grid">
          <label><span>品牌</span><input value={brand} onChange={(event) => setBrand(event.target.value)} placeholder="例如：农夫山泉" autoFocus /></label>
          <label><span>饮料名 / 口味</span><input value={name} onChange={(event) => setName(event.target.value)} placeholder="例如：桂花乌龙" /></label>
          <label><span>品类</span><select value={category} onChange={(event) => setCategory(event.target.value)}>{CATEGORY_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label><span>常用容量（ml）</span><input type="number" min="10" max="3000" value={volume} onChange={(event) => setVolume(Number(event.target.value))} /></label>
          <label className="form-grid__wide"><span>包装条码（可选）</span><div className="input-with-icon"><Barcode size={18} /><input inputMode="numeric" value={barcode} onChange={(event) => setBarcode(event.target.value.replace(/\D/g, ''))} placeholder="下次扫码可直接命中" /></div></label>
        </div>
        <button className="primary-button primary-button--full" onClick={submit} disabled={!brand.trim() || !name.trim()}><Plus size={18} /> 添加到我的饮料库</button>
      </section>
    </div>
  )
}
