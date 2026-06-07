import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useStore = create(
  persist(
    (set, get) => ({
      // 알람 설정
      alarmTime: '07:00',
      graceMinutes: 10, // 알람 후 인증 유예 시간
      isAlarmActive: false,

      // 잔액 (서버 기준, 여기선 캐시)
      balance: 0,

      // 오늘 인증 상태
      todayChecked: false,
      todayDate: null,
      streak: 0,
      totalPenalty: 0,

      // 페널티 이력
      history: [],

      setAlarmTime: (time) => set({ alarmTime: time }),
      setGraceMinutes: (min) => set({ graceMinutes: min }),
      toggleAlarm: () => set((s) => ({ isAlarmActive: !s.isAlarmActive })),

      setBalance: (amount) => set({ balance: amount }),

      checkIn: () => {
        const today = new Date().toDateString()
        const prev = get().todayDate
        const streak = prev === new Date(Date.now() - 86400000).toDateString()
          ? get().streak + 1
          : 1
        set({ todayChecked: true, todayDate: today, streak })
      },

      addPenalty: (amount) => {
        const today = new Date().toDateString()
        set((s) => ({
          totalPenalty: s.totalPenalty + amount,
          balance: Math.max(0, s.balance - amount),
          streak: 0,
          todayChecked: false,
          todayDate: today,
          history: [
            { date: today, amount, type: 'penalty' },
            ...s.history,
          ],
        }))
      },

      resetDay: () => {
        const today = new Date().toDateString()
        if (get().todayDate !== today) {
          set({ todayChecked: false, todayDate: today })
        }
      },
    }),
    { name: 'wake-or-pay' }
  )
)
