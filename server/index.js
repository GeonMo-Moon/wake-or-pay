require('dotenv').config()
const express = require('express')
const cors = require('cors')
const cron = require('node-cron')
const { verifyPayment } = require('./portone')
const { getUser, setUser, getAllUsers } = require('./db')

const app = express()

const allowedOrigins = [
  'http://localhost:5173',
  process.env.FRONTEND_URL,
].filter(Boolean)

app.use(cors({ origin: allowedOrigins }))
app.use(express.json())

const PENALTY = 1000
const CHARGE_AMOUNT = 10000

// 사용자 상태 조회
app.get('/api/user/:userId', async (req, res) => {
  const user = await getUser(req.params.userId)
  res.json(user || { balance: 0 })
})

// 잔액 조회
app.get('/api/balance/:userId', async (req, res) => {
  const user = await getUser(req.params.userId)
  res.json({ balance: user?.balance || 0 })
})

// 충전 검증
app.post('/api/deposit/verify', async (req, res) => {
  const { userId, paymentId } = req.body
  if (!userId || !paymentId) return res.status(400).json({ error: 'userId, paymentId 필요' })

  try {
    let paid = CHARGE_AMOUNT
    if (process.env.PORTONE_API_KEY) {
      const payment = await verifyPayment(paymentId)
      if (payment.status !== 'PAID') return res.status(400).json({ error: '결제 미완료' })
      if (payment.amount.total !== CHARGE_AMOUNT) return res.status(400).json({ error: '금액 불일치' })
      paid = payment.amount.total
    }

    const user = await getUser(userId) || {}
    const newBalance = (user.balance || 0) + paid
    await setUser(userId, { balance: newBalance })
    res.json({ ok: true, balance: newBalance })
  } catch (e) {
    console.error('[deposit verify]', e.message)
    res.status(500).json({ error: e.message })
  }
})

// 기상 인증
app.post('/api/checkin', async (req, res) => {
  const { userId } = req.body
  if (!userId) return res.status(400).json({ error: 'userId 필요' })
  const today = new Date().toDateString()
  await setUser(userId, { checkedDate: today })
  res.json({ ok: true })
})

// 알람 설정 저장
app.post('/api/alarm', async (req, res) => {
  const { userId, alarmTime, graceMinutes } = req.body
  if (!userId) return res.status(400).json({ error: 'userId 필요' })
  await setUser(userId, { alarmTime, graceMinutes, alarmActive: true })
  res.json({ ok: true })
})

// 헬스체크
app.get('/health', (_, res) => res.json({ ok: true }))

// 매분 — 패널티 자동 차감
cron.schedule('* * * * *', async () => {
  const now = new Date()
  const today = now.toDateString()

  try {
    const users = await getAllUsers()
    for (const user of users) {
      if (!user.alarmActive || !user.alarmTime) continue
      if (user.checkedDate === today) continue
      if (user.penaltyDate === today) continue

      const [h, m] = user.alarmTime.split(':').map(Number)
      const deadline = new Date()
      deadline.setHours(h, m + (user.graceMinutes || 10), 0, 0)
      if (now <= deadline) continue

      const balance = user.balance || 0
      const newBalance = Math.max(0, balance - PENALTY)
      await setUser(user.id, { balance: newBalance, penaltyDate: today })
      console.log(`[패널티] userId=${user.id} ${balance} → ${newBalance}`)
    }
  } catch (e) {
    console.error('[cron error]', e.message)
  }
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`서버 실행: http://localhost:${PORT}`))
