import { useCallback, useEffect, useRef, useState } from 'react'
import { BrowserMultiFormatReader } from '@zxing/browser'
import { AlertCircle, Barcode, Camera, Check, Keyboard, LoaderCircle, Plus, ScanLine, Square, Zap } from 'lucide-react'
import type { DisplayDrink } from '../lib/drinks'
import { fetchOpenFoodFacts, type ExternalDrinkCandidate } from '../lib/openFoodFacts'

interface ScannerViewProps {
  findBarcode: (barcode: string) => DisplayDrink | undefined
  onFound: (drink: DisplayDrink) => void
  onCreate: (barcode: string, candidate?: ExternalDrinkCandidate) => void
}

type ScannerStatus = 'idle' | 'starting' | 'scanning' | 'looking-up' | 'error'

export function ScannerView({ findBarcode, onFound, onCreate }: ScannerViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const controlsRef = useRef<{ stop: () => void } | null>(null)
  const handledRef = useRef(false)
  const [status, setStatus] = useState<ScannerStatus>('idle')
  const [manualCode, setManualCode] = useState('')
  const [activeCode, setActiveCode] = useState('')
  const [candidate, setCandidate] = useState<ExternalDrinkCandidate | null>(null)
  const [errorMessage, setErrorMessage] = useState('')

  const stop = useCallback(() => {
    controlsRef.current?.stop()
    controlsRef.current = null
    if (videoRef.current?.srcObject) {
      for (const track of (videoRef.current.srcObject as MediaStream).getTracks()) track.stop()
      videoRef.current.srcObject = null
    }
    setStatus((current) => current === 'scanning' || current === 'starting' ? 'idle' : current)
  }, [])

  useEffect(() => stop, [stop])

  const resolveBarcode = useCallback(async (rawCode: string) => {
    const code = rawCode.trim()
    if (!code || handledRef.current) return
    handledRef.current = true
    setActiveCode(code)
    controlsRef.current?.stop()
    const local = findBarcode(code)
    if (local) {
      onFound(local)
      handledRef.current = false
      return
    }
    setStatus('looking-up')
    try {
      const external = await fetchOpenFoodFacts(code)
      setCandidate(external)
      setStatus('idle')
    } catch {
      setCandidate(null)
      setErrorMessage('外部商品库暂时没有响应，可以直接手动建档。')
      setStatus('error')
    } finally {
      handledRef.current = false
    }
  }, [findBarcode, onFound])

  const start = async () => {
    setCandidate(null)
    setErrorMessage('')
    handledRef.current = false
    if (!window.isSecureContext && window.location.hostname !== 'localhost') {
      setErrorMessage('相机扫码需要 HTTPS。当前仍可使用下方的条码输入。')
      setStatus('error')
      return
    }
    if (!navigator.mediaDevices?.getUserMedia || !videoRef.current) {
      setErrorMessage('这个浏览器暂不支持相机扫码，请输入包装条码。')
      setStatus('error')
      return
    }
    setStatus('starting')
    try {
      const reader = new BrowserMultiFormatReader()
      const controls = await reader.decodeFromConstraints(
        { video: { facingMode: { ideal: 'environment' } }, audio: false },
        videoRef.current,
        (result) => {
          if (result) void resolveBarcode(result.getText())
        },
      )
      controlsRef.current = controls
      setStatus('scanning')
    } catch (error) {
      const name = error instanceof DOMException ? error.name : ''
      setErrorMessage(
        name === 'NotAllowedError'
          ? '没有获得相机权限。请在浏览器设置中允许，或输入条码。'
          : '无法启动相机。请确认没有其他应用正在使用它。',
      )
      setStatus('error')
    }
  }

  const submitManual = () => {
    if (manualCode.length >= 8) void resolveBarcode(manualCode)
  }

  return (
    <div className="page scanner-page">
      <header className="page-header scanner-header">
        <div><span className="eyebrow">SCAN &amp; MATCH</span><h1>扫码添加</h1></div>
        <div className="camera-status"><span className={status === 'scanning' ? 'is-live' : ''} />{status === 'scanning' ? '识别中' : '相机待机'}</div>
      </header>

      <section className="scanner-stage">
        <video ref={videoRef} muted playsInline aria-label="条码扫描相机画面" />
        <div className="scanner-stage__overlay" aria-hidden="true">
          <span className="scan-corner scan-corner--tl" /><span className="scan-corner scan-corner--tr" />
          <span className="scan-corner scan-corner--bl" /><span className="scan-corner scan-corner--br" />
          {status === 'scanning' ? <span className="scan-line" /> : null}
          <ScanLine size={50} />
        </div>
        <div className="scanner-stage__content">
          {status === 'starting' || status === 'looking-up' ? (
            <><LoaderCircle className="spin" size={28} /><strong>{status === 'starting' ? '正在打开相机' : '正在查询商品库'}</strong></>
          ) : status === 'scanning' ? (
            <><strong>对准包装上的条形码</strong><small>识别后会自动停止</small></>
          ) : (
            <><strong>扫一下，饮料就归档</strong><small>只有点击后才会申请相机权限</small></>
          )}
        </div>
        {status === 'scanning' ? (
          <button className="scanner-main-button is-stop" onClick={stop}><Square size={18} fill="currentColor" /> 停止</button>
        ) : (
          <button className="scanner-main-button" onClick={() => void start()}><Camera size={20} /> 打开相机</button>
        )}
      </section>

      {errorMessage ? <div className="inline-alert"><AlertCircle size={17} /><span>{errorMessage}</span></div> : null}

      {candidate ? (
        <section className="scan-result">
          {candidate.imageUrl ? <img src={candidate.imageUrl} alt={`${candidate.brand} ${candidate.name}`} /> : <span className="scan-result__placeholder"><Barcode size={28} /></span>}
          <div><span className="eyebrow">OPEN FOOD FACTS 命中</span><h2>{candidate.name}</h2><p>{candidate.brand} {candidate.quantity ? `· ${candidate.quantity}` : ''}</p></div>
          <button className="primary-button" onClick={() => onCreate(activeCode, candidate)}><Plus size={17} /> 存到本地</button>
        </section>
      ) : activeCode && status === 'idle' ? (
        <div className="inline-alert inline-alert--neutral"><Check size={17} /><span>条码 {activeCode} 暂未收录</span><button onClick={() => onCreate(activeCode)}>手动建档</button></div>
      ) : null}

      <section className="barcode-entry">
        <div className="section-heading section-heading--compact"><h2>输入条码</h2><Keyboard size={18} /></div>
        <div className="barcode-input">
          <Barcode size={20} />
          <input
            inputMode="numeric"
            value={manualCode}
            onChange={(event) => setManualCode(event.target.value.replace(/\D/g, '').slice(0, 14))}
            onKeyDown={(event) => event.key === 'Enter' && submitManual()}
            placeholder="8–14 位包装条码"
            aria-label="包装条码"
          />
          <button onClick={submitManual} disabled={manualCode.length < 8}>查找</button>
        </div>
        <p><Zap size={14} /> 扫码数据不会保存相机画面；未知商品可继续手动添加。</p>
      </section>
    </div>
  )
}
