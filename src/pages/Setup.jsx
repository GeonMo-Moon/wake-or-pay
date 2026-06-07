import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store'
import { saveAlarm } from '../api'

export default function Setup() {
  const { alarmTime, graceMinutes, isAlarmActive, setAlarmTime, setGraceMinutes, toggleAlarm } = useStore()
  const [time, setTime] = useState(alarmTime)
  const [grace, setGrace] = useState(graceMinutes)
  const navigate = useNavigate()

  const handleSave = () => {
    setAlarmTime(time)
    setGraceMinutes(Number(grace))
    saveAlarm(time, Number(grace)).catch(() => {})
    navigate('/')
  }

  return (
    <div className="page">
      <h2>알람 설정</h2>

      <div className="card">
        <label>기상 목표 시간</label>
        <input
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className="time-input"
        />
      </div>

      <div className="card">
        <label>인증 유예 시간</label>
        <div className="row">
          <input
            type="number"
            value={grace}
            min={5}
            max={60}
            onChange={(e) => setGrace(e.target.value)}
            className="number-input"
          />
          <span>분 이내 인증 필요</span>
        </div>
        <p className="hint">
          {time} 기준 → {addMinutes(time, Number(grace))} 까지 인증하면 패널티 없음
        </p>
      </div>

      <div className="card">
        <label>패널티 금액</label>
        <div className="penalty-badge">₩1,000</div>
        <p className="hint">미인증 시 자동으로 1,000원이 결제됩니다</p>
      </div>

      <button className="btn-primary" onClick={handleSave}>저장</button>
    </div>
  )
}

function addMinutes(timeStr, mins) {
  const [h, m] = timeStr.split(':').map(Number)
  const total = h * 60 + m + mins
  const nh = Math.floor(total / 60) % 24
  const nm = total % 60
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`
}
