import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store'
import { serverCheckIn } from '../api'

function makeQuestion() {
  const a = Math.floor(Math.random() * 20) + 10
  const b = Math.floor(Math.random() * 20) + 10
  const ops = ['+', '-', '*']
  const op = ops[Math.floor(Math.random() * ops.length)]
  const answer = op === '+' ? a + b : op === '-' ? a - b : a * b
  return { q: `${a} ${op} ${b} = ?`, answer }
}

export default function CheckIn() {
  const { checkIn, alarmTime, graceMinutes } = useStore()
  const navigate = useNavigate()
  const [{ q, answer }, setQ] = useState(makeQuestion)
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [timeLeft, setTimeLeft] = useState('')

  useEffect(() => {
    const tick = () => {
      const now = new Date()
      const [h, m] = alarmTime.split(':').map(Number)
      const deadline = new Date()
      deadline.setHours(h, m + graceMinutes, 0, 0)
      const diff = deadline - now
      if (diff <= 0) {
        setTimeLeft('시간 초과')
      } else {
        const mm = Math.floor(diff / 60000)
        const ss = Math.floor((diff % 60000) / 1000)
        setTimeLeft(`${mm}분 ${ss}초 남음`)
      }
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [alarmTime, graceMinutes])

  const handleSubmit = () => {
    if (Number(input) === answer) {
      checkIn()
      serverCheckIn().catch(() => {}) // 서버에도 기록
      setSuccess(true)
      setTimeout(() => navigate('/'), 1500)
    } else {
      setError('틀렸어요! 다시 풀어보세요')
      setInput('')
      setQ(makeQuestion())
    }
  }

  if (success) {
    return (
      <div className="page center">
        <div className="success-icon">✅</div>
        <h2>기상 인증 완료!</h2>
        <p>오늘도 잘 일어났어요!</p>
      </div>
    )
  }

  return (
    <div className="page">
      <h2>기상 인증</h2>
      <p className="timer">{timeLeft}</p>

      <div className="card quiz-card">
        <p className="hint">졸음 깨우기 — 문제를 풀어야 인증됩니다</p>
        <div className="question">{q}</div>
        <input
          type="number"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          placeholder="답 입력"
          className="answer-input"
          autoFocus
        />
        {error && <p className="error">{error}</p>}
      </div>

      <button className="btn-primary" onClick={handleSubmit}>
        인증하기
      </button>
    </div>
  )
}
