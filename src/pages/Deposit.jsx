import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store'
import { verifyDeposit, userId } from '../api'

const STORE_ID = import.meta.env.VITE_PORTONE_STORE_ID || ''
const CHANNEL_KEY = import.meta.env.VITE_PORTONE_CHANNEL_KEY || ''
const CHARGE_AMOUNT = 10000

export default function Deposit() {
  const { balance, setBalance } = useStore()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleCharge = async () => {
    setLoading(true)
    setError('')

    try {
      const paymentId = `deposit-${userId}-${Date.now()}`

      // 포트원 V2 단건결제 호출
      const result = await window.PortOne.requestPayment({
        storeId: STORE_ID,
        channelKey: CHANNEL_KEY,
        paymentId,
        orderName: 'Wake or Pay 보증금 충전',
        totalAmount: CHARGE_AMOUNT,
        currency: 'KRW',
        payMethod: 'EASY_PAY',
        easyPay: { easyPayProvider: 'KAKAOPAY' },
        customer: {
          customerId: userId,
          fullName: 'Wake or Pay 사용자',
          email: 'user@wakeorpay.com',
          phoneNumber: '01000000000',
        },
      })

      if (result.code) throw new Error(result.message)

      // 서버에서 결제 검증 후 잔액 업데이트
      const data = await verifyDeposit(result.paymentId)
      if (!data.ok) throw new Error(data.error || '검증 실패')

      setBalance(data.balance)
      navigate('/')
    } catch (e) {
      setError(e.message || '충전에 실패했습니다')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page">
      <h2>잔액 충전</h2>

      {/* 현재 잔액 */}
      <div className="card" style={{ textAlign: 'center' }}>
        <p className="hint">현재 잔액</p>
        <p className="balance-amount">₩{balance.toLocaleString()}</p>
        {balance < CHARGE_AMOUNT && (
          <p className="hint" style={{ marginTop: 8, color: balance === 0 ? '#f87171' : '#facc15' }}>
            {balance === 0 ? '⚠️ 잔액이 없으면 패널티가 차감되지 않아요' : `잔액이 부족해요 (최소 ₩${CHARGE_AMOUNT.toLocaleString()} 유지 권장)`}
          </p>
        )}
      </div>

      {/* 충전 안내 */}
      <div className="card">
        <div className="charge-row">
          <span>충전 금액</span>
          <span className="charge-amount">₩{CHARGE_AMOUNT.toLocaleString()}</span>
        </div>
        <div className="charge-row" style={{ marginTop: 8 }}>
          <span>패널티 차감</span>
          <span style={{ color: '#f87171' }}>미인증 1회 → -₩1,000</span>
        </div>
        <div className="charge-row" style={{ marginTop: 8 }}>
          <span>예상 사용 횟수</span>
          <span style={{ color: '#4ade80' }}>최대 10회</span>
        </div>
        <p className="hint" style={{ marginTop: 12 }}>
          * 잔액은 앱 탈퇴 시 환불됩니다
        </p>
      </div>

      {error && <p className="error">{error}</p>}

      <button className="btn-primary" onClick={handleCharge} disabled={loading}>
        {loading ? '처리 중...' : `₩${CHARGE_AMOUNT.toLocaleString()} 충전하기`}
      </button>

      <button className="btn-secondary" onClick={() => navigate('/')}>
        취소
      </button>
    </div>
  )
}
