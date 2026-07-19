import { useEffect, useMemo, useState } from 'react'
import { Coffee, Minus, Plus, Scale, Star, X } from 'lucide-react'
import { caffeineFor, sugarFor, type DisplayDrink } from '../lib/drinks'
import type { DrinkLog, DrinkTemperature } from '../lib/localStore'
import { DrinkVisual } from './DrinkVisual'

interface RecordDrinkDialogProps {
  drink: DisplayDrink
  onClose: () => void
  onSave: (log: Omit<DrinkLog, 'id' | 'createdAt'>) => void
}

type MeasureMode = 'volume' | 'weight' | 'cup'

const TEMPERATURES: Array<{ id: DrinkTemperature; label: string }> = [
  { id: 'ice', label: '加冰' },
  { id: 'cold', label: '冰镇' },
  { id: 'room', label: '常温' },
  { id: 'hot', label: '热饮' },
]

const CUP_SIZES = [
  { label: '小杯', value: 250 },
  { label: '中杯', value: 350 },
  { label: '大杯', value: 500 },
] as const

export function RecordDrinkDialog({ drink, onClose, onSave }: RecordDrinkDialogProps) {
  const [mode, setMode] = useState<MeasureMode>('volume')
  const [amount, setAmount] = useState(drink.defaultVolumeMl)
  const [rating, setRating] = useState(4)
  const [temperature, setTemperature] = useState<DrinkTemperature>('cold')
  const [note, setNote] = useState('')

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  const volumeMl = mode === 'weight' ? amount : amount
  const caffeine = useMemo(() => caffeineFor(drink, volumeMl), [drink, volumeMl])
  const sugar = useMemo(() => sugarFor(drink, volumeMl), [drink, volumeMl])

  const submit = () => {
    onSave({
      drinkId: drink.id,
      drinkName: drink.name,
      brand: drink.brand,
      volumeMl,
      rating,
      note: note.trim(),
      temperature,
    })
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="dialog record-dialog" role="dialog" aria-modal="true" aria-labelledby="record-title">
        <header className="dialog__header">
          <div>
            <span className="eyebrow">记下这一口</span>
            <h2 id="record-title">喝了多少？</h2>
          </div>
          <button className="icon-button" onClick={onClose} title="关闭" aria-label="关闭记录窗口"><X size={20} /></button>
        </header>

        <div className="record-product">
          <DrinkVisual drink={drink} size="medium" />
          <div><small>{drink.brand}</small><strong>{drink.name}</strong></div>
        </div>

        <div className="segmented segmented--wide" aria-label="计量方式">
          <button className={mode === 'volume' ? 'is-active' : ''} onClick={() => { setMode('volume'); setAmount(drink.defaultVolumeMl) }}>毫升</button>
          <button className={mode === 'weight' ? 'is-active' : ''} onClick={() => { setMode('weight'); setAmount(drink.defaultVolumeMl) }}>重量</button>
          <button className={mode === 'cup' ? 'is-active' : ''} onClick={() => { setMode('cup'); setAmount(350) }}>杯型</button>
        </div>

        {mode === 'cup' ? (
          <div className="cup-options">
            {CUP_SIZES.map((cup) => (
              <button key={cup.value} className={amount === cup.value ? 'is-active' : ''} onClick={() => setAmount(cup.value)}>
                <Coffee size={cup.value === 250 ? 21 : cup.value === 350 ? 25 : 29} />
                <strong>{cup.label}</strong><small>约 {cup.value}ml</small>
              </button>
            ))}
          </div>
        ) : (
          <div className="amount-stepper">
            <button onClick={() => setAmount((value) => Math.max(10, value - 50))} title="减少 50" aria-label="减少 50"><Minus size={21} /></button>
            <label>
              <input
                type="number"
                min="10"
                max="3000"
                value={amount}
                onChange={(event) => setAmount(Math.max(10, Number(event.target.value)))}
              />
              <span>{mode === 'weight' ? 'g' : 'ml'}</span>
            </label>
            <button onClick={() => setAmount((value) => Math.min(3000, value + 50))} title="增加 50" aria-label="增加 50"><Plus size={21} /></button>
          </div>
        )}

        {mode === 'weight' ? <p className="estimate-note"><Scale size={14} /> 水状饮料按 1g≈1ml 估算，请先去掉杯重。</p> : null}

        <div className="estimate-strip">
          <span><small>咖啡因</small><strong>{caffeine == null ? '待补充' : `约 ${caffeine}mg`}</strong></span>
          <span><small>糖</small><strong>{sugar == null ? '待补充' : `约 ${sugar}g`}</strong></span>
        </div>

        <fieldset className="rating-field">
          <legend>这一口值几分</legend>
          <div>
            {[1, 2, 3, 4, 5].map((value) => (
              <button key={value} onClick={() => setRating(value)} aria-label={`${value} 星`}>
                <Star size={25} fill={value <= rating ? 'currentColor' : 'none'} />
              </button>
            ))}
            <strong>{rating}.0</strong>
          </div>
        </fieldset>

        <div className="temperature-row" aria-label="饮用温度">
          {TEMPERATURES.map((item) => (
            <button key={item.id} className={temperature === item.id ? 'is-active' : ''} onClick={() => setTemperature(item.id)}>{item.label}</button>
          ))}
        </div>

        <textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="记一句口感（可选）" maxLength={120} aria-label="口感备注" />
        <button className="primary-button primary-button--full" onClick={submit}>保存这次记录</button>
      </section>
    </div>
  )
}
