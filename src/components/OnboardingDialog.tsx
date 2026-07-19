import { useState } from 'react'
import { ArrowRight, Database, LockKeyhole, Sparkles } from 'lucide-react'

interface OnboardingDialogProps {
  onComplete: (nickname: string) => void
}

export function OnboardingDialog({ onComplete }: OnboardingDialogProps) {
  const [nickname, setNickname] = useState('')
  return (
    <div className="modal-backdrop modal-backdrop--solid">
      <section className="onboarding" role="dialog" aria-modal="true" aria-labelledby="onboarding-title">
        <div className="onboarding__brand"><span>饮</span><strong>饮见</strong></div>
        <span className="eyebrow">喝过，才算数</span>
        <h1 id="onboarding-title">把每一口，<br />变成你的口味地图。</h1>
        <div className="onboarding__points">
          <div><Database size={20} /><span><strong>只在本机保存</strong><small>饮用记录默认留在浏览器，不用注册。</small></span></div>
          <div><LockKeyhole size={20} /><span><strong>匿名贡献热度</strong><small>打 Call 只发送饮料 ID 与匿名设备标识。</small></span></div>
          <div><Sparkles size={20} /><span><strong>越喝越懂你</strong><small>记录越多，个人榜和口味画像越准确。</small></span></div>
        </div>
        <label className="nickname-field"><span>怎么称呼你（可跳过）</span><input value={nickname} onChange={(event) => setNickname(event.target.value)} placeholder="一位认真喝饮料的人" maxLength={16} /></label>
        <button className="primary-button primary-button--full" onClick={() => onComplete(nickname)}>开始记录 <ArrowRight size={19} /></button>
        <button className="skip-button" onClick={() => onComplete('')}>直接开始</button>
      </section>
    </div>
  )
}
