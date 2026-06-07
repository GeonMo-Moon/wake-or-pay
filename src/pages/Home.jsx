import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store'
import { requestNotificationPermission, scheduleAlarmNotification } from '../notify'
import { fetchBalance, serverCheckIn } from '../api'

export default function Home() {
  const {
    alarmTime, graceMinutes, isAlarmActive, toggleAlarm,
    todayChecked, streak, totalPenalty, balance, setBalance,
    history, resetDay, addPenalty,
  } = useStore()
  const navigate = useNavigate()

  useEffect(() => {
    resetDay()
    // 서버에서 최신 잔액 동기화
    fetchBalance().then((d) => { if (d.balance !== undefined) setBalance(d.balance) }).catch(() => {})
  }, [])

  // 알람 ON 시 알림 권한 요청 + 스케줄
  useEffect(() => {
    if (isAlarmActive) {
      requestNotificationPermission().then((granted) => {
        if (granted) scheduleAlarmNotification(alarmTime, graceMinutes)
      })
    }
  }, [isAlarmActive, alarmTime, graceMinutes])

  // 패널티 알림 (실제 차감은 서버 cron이 처리)
  useEffect(() => {
    if (!isAlarmActive || todayChecked) return
    const id = setInterval(() => {
      const now = new Date()
      const [h, m] = alarmTime.split(':').map(Number)
      const deadline = new Date()
      deadline.setHours(h, m + graceMinutes, 0, 0)
      if (now > deadline) {
        addPenalty(1000)
        // 잔액 재동기화
        fetchBalance().then((d) => { if (d.balance !== undefined) setBalance(d.balance) }).catch(() => {})
        clearInterval(id)
      }
    }, 10000)
    return () => clearInterval(id)
  }, [isAlarmActive, alarmTime, graceMinutes, todayChecked])

  const deadline = (() => {
    const [h, m] = alarmTime.split(':').map(Number)
    const d = new Date()
    d.setHours(h, m + graceMinutes, 0, 0)
    return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`
  })()

  const balanceLow = balance < 5000
  const balanceEmpty = balance === 0

  return (
    <div className="page">
      <div className="header-row">
        <h1>Wake or Pay</h1>
        <div className={`status-dot ${isAlarmActive ? 'active' : 'off'}`} />
      </div>

      {/* 오늘 상태 */}
      <div className={`card status-card ${todayChecked ? 'success' : isAlarmActive ? 'warning' : ''}`}>
        {todayChecked ? (
          <>
            <div className="big-emoji">✅</div>
            <p>오늘 기상 인증 완료!</p>
            <p className="streak">🔥 {streak}일 연속 성공</p>
          </>
        ) : (
          <>
            <div className="big-emoji">{isAlarmActive ? '⏰' : '😴'}</div>
            <p className="alarm-time">{alarmTime}</p>
            <p className="hint">인증 마감: {deadline}</p>
            {isAlarmActive && !todayChecked && (
              <button className="btn-checkin" onClick={() => navigate('/checkin')}>
                기상 인증하기
              </button>
            )}
          </>
        )}
      </div>

      {/* 통계 */}
      <div className="stats-row">
        <div className="stat">
          <span className="stat-value">🔥 {streak}</span>
          <span className="stat-label">연속 성공</span>
        </div>
        <div className="stat">
          <span className="stat-value">💸 {totalPenalty.toLocaleString()}원</span>
          <span className="stat-label">누적 패널티</span>
        </div>
      </div>

      {/* 잔액 카드 */}
      <div className={`card clickable ${balanceLow ? 'warning' : ''}`} onClick={() => navigate('/deposit')}>
        <div className="row space-between">
          <div>
            <p className="label">💰 보증금 잔액</p>
            <p className="hint" style={{ color: balanceEmpty ? '#f87171' : balanceLow ? '#facc15' : '#4ade80' }}>
              {balanceEmpty ? '⚠️ 잔액 없음 — 충전 필요' : `₩${balance.toLocaleString()}`}
            </p>
          </div>
          <span className="arrow">›</span>
        </div>
      </div>

      {/* 알람 토글 */}
      <div className="card">
        <div className="row space-between">
          <div>
            <p className="label">알람 활성화</p>
            <p className="hint">{alarmTime} · {graceMinutes}분 유예</p>
          </div>
          <button
            className={`toggle ${isAlarmActive ? 'on' : 'off'}`}
            onClick={toggleAlarm}
          >
            {isAlarmActive ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* 이력 */}
      {history.length > 0 && (
        <div className="card">
          <p className="label">최근 이력</p>
          {history.slice(0, 5).map((h, i) => (
            <div key={i} className="history-row">
              <span>{h.date}</span>
              <span className="penalty-amount">-{h.amount.toLocaleString()}원</span>
            </div>
          ))}
        </div>
      )}

      <button className="btn-secondary" onClick={() => navigate('/setup')}>
        알람 설정 변경
      </button>
    </div>
  )
}
