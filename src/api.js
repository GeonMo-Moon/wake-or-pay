const BASE = 'http://localhost:3001'

function getUserId() {
  let id = localStorage.getItem('wop-user-id')
  if (!id) {
    id = 'user-' + Math.random().toString(36).slice(2, 10)
    localStorage.setItem('wop-user-id', id)
  }
  return id
}

export const userId = getUserId()

// 충전 검증 (결제 완료 후 서버에 알림)
export async function verifyDeposit(paymentId) {
  const res = await fetch(`${BASE}/api/deposit/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, paymentId }),
  })
  return res.json()
}

// 잔액 조회
export async function fetchBalance() {
  const res = await fetch(`${BASE}/api/balance/${userId}`)
  return res.json()
}

export async function serverCheckIn() {
  const res = await fetch(`${BASE}/api/checkin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId }),
  })
  return res.json()
}

export async function saveAlarm(alarmTime, graceMinutes) {
  const res = await fetch(`${BASE}/api/alarm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, alarmTime, graceMinutes }),
  })
  return res.json()
}
