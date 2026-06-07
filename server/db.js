const { createClient } = require('@supabase/supabase-js')

// 환경변수 없으면 메모리 DB fallback
const USE_SUPABASE = !!(process.env.SUPABASE_URL && process.env.SUPABASE_KEY)

let supabase = null
if (USE_SUPABASE) {
  supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY)
  console.log('[DB] Supabase 연결됨')
} else {
  console.log('[DB] 메모리 DB 사용 중 (개발 환경)')
}

// ── 메모리 fallback ──────────────────────────────────────
const memStore = new Map()

function memGet(userId) { return memStore.get(userId) || null }
function memSet(userId, data) { memStore.set(userId, { ...(memStore.get(userId) || {}), ...data }) }
function memGetAll() { return [...memStore.entries()].map(([id, d]) => ({ id, ...d })) }

// ── Supabase 구현 ────────────────────────────────────────
async function sbGet(userId) {
  const { data } = await supabase.from('users').select('*').eq('id', userId).single()
  return data || null
}

async function sbSet(userId, patch) {
  const existing = await sbGet(userId)
  if (existing) {
    await supabase.from('users').update({ ...patch, updated_at: new Date() }).eq('id', userId)
  } else {
    await supabase.from('users').insert({ id: userId, ...patch, created_at: new Date(), updated_at: new Date() })
  }
}

async function sbGetAll() {
  const { data } = await supabase.from('users').select('*').eq('alarm_active', true)
  return (data || []).map((u) => ({ ...u, alarmActive: u.alarm_active, alarmTime: u.alarm_time, graceMinutes: u.grace_minutes, checkedDate: u.checked_date, penaltyDate: u.penalty_date }))
}

// ── 공개 API ─────────────────────────────────────────────
async function getUser(userId) {
  if (!USE_SUPABASE) return memGet(userId)
  const row = await sbGet(userId)
  if (!row) return null
  return {
    id: row.id,
    balance: row.balance || 0,
    alarmTime: row.alarm_time,
    graceMinutes: row.grace_minutes,
    alarmActive: row.alarm_active,
    checkedDate: row.checked_date,
    penaltyDate: row.penalty_date,
  }
}

async function setUser(userId, data) {
  if (!USE_SUPABASE) return memSet(userId, data)

  // camelCase → snake_case 변환
  const mapped = {}
  if (data.balance !== undefined) mapped.balance = data.balance
  if (data.alarmTime !== undefined) mapped.alarm_time = data.alarmTime
  if (data.graceMinutes !== undefined) mapped.grace_minutes = data.graceMinutes
  if (data.alarmActive !== undefined) mapped.alarm_active = data.alarmActive
  if (data.checkedDate !== undefined) mapped.checked_date = data.checkedDate
  if (data.penaltyDate !== undefined) mapped.penalty_date = data.penaltyDate

  await sbSet(userId, mapped)
}

async function getAllUsers() {
  if (!USE_SUPABASE) return memGetAll()
  return sbGetAll()
}

module.exports = { getUser, setUser, getAllUsers }
