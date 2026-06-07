export async function requestNotificationPermission() {
  if (!('Notification' in window)) return false
  if (Notification.permission === 'granted') return true
  const perm = await Notification.requestPermission()
  return perm === 'granted'
}

export function scheduleAlarmNotification(alarmTime, graceMinutes) {
  if (!('serviceWorker' in navigator)) return

  const [h, m] = alarmTime.split(':').map(Number)
  const now = new Date()

  // 오늘 알람 시간 계산
  const alarmDate = new Date()
  alarmDate.setHours(h, m, 0, 0)

  // 이미 지났으면 내일로
  if (alarmDate <= now) alarmDate.setDate(alarmDate.getDate() + 1)

  const msUntilAlarm = alarmDate - now
  const msUntilDeadline = msUntilAlarm + graceMinutes * 60 * 1000

  // 알람 시간에 알림
  setTimeout(() => {
    new Notification('⏰ Wake or Pay', {
      body: `지금 일어나세요! ${graceMinutes}분 안에 인증하지 않으면 1,000원이 결제됩니다.`,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: 'alarm',
      requireInteraction: true,
    })
  }, msUntilAlarm)

  // 마감 5분 전 경고
  const warnMs = msUntilDeadline - 5 * 60 * 1000
  if (warnMs > 0) {
    setTimeout(() => {
      new Notification('🚨 마감 5분 전!', {
        body: '아직 기상 인증을 하지 않았어요. 지금 바로 인증하세요!',
        icon: '/icon-192.png',
        tag: 'alarm-warn',
        requireInteraction: true,
      })
    }, warnMs)
  }
}
