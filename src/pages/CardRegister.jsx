import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store'
import { registerBilling, userId } from '../api'

const STORE_ID = import.meta.env.VITE_PORTONE_STORE_ID || ''
const CHANNEL_KEY = import.meta.env.VITE_PORTONE_CHANNEL_KEY || ''

export default function CardRegister() {
  const { cardInfo, setBilling } = useStore()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleRegister = async () => {
    setLoading(true)
    setError('')

    try {
      // 포트원 V2 빌링키 발급 UI 호출
      const result = await window.PortOne.requestIssueBillingKey({
        storeId: STORE_ID,
        channelKey: CHANNEL_KEY,
        billingKeyMethod: 'CARD',
        issueId: `issue-${userId}-${Date.now()}`,
        issueName: 'Wake or Pay 자동결제 등록',
        customer: {
          customerId: userId,
          fullName: 'Wake or Pay 사용자',
          email: 'user@wakeorpay.com',
          phoneNumber: '01000000000',
        },
      })

      if (result.code) throw new Error(result.message)

      const cardData = {
        masked: result.card?.number || '카드 등록 완료',
      }

      await registerBilling(result.billingKey, cardData)
      setBilling(result.billingKey, cardData)
      navigate('/')
    } catch (e) {
      setError(e.message || '카드 등록에 실패했습니다')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = () => {
    setBilling(null, null)
  }

  if (cardInfo) {
    return (
      <div className="page">
        <h2>카드 정보</h2>
        <div className="card">
          <div className="card-registered">
            <span>💳</span>
            <span>{cardInfo.masked}</span>
          </div>
          <p className="hint">패널티 발생 시 이 카드로 1,000원이 결제됩니다</p>
        </div>
        <button className="btn-secondary" onClick={handleDelete}>
          카드 삭제
        </button>
        <button className="btn-primary" onClick={() => navigate('/')}>
          홈으로
        </button>
      </div>
    )
  }

  return (
    <div className="page">
      <h2>카드 등록</h2>
      <p className="hint">패널티 자동결제를 위해 카드를 등록해주세요</p>

      <div className="card">
        <div className="big-emoji" style={{ textAlign: 'center', fontSize: 48 }}>💳</div>
        <p style={{ textAlign: 'center', marginTop: 12 }}>
          포트원 안전 결제창으로 카드를 등록합니다
        </p>
        <p className="hint" style={{ textAlign: 'center', marginTop: 8 }}>
          카드 정보는 PG사에서 직접 처리되며<br />서버에 저장되지 않습니다
        </p>
      </div>

      {error && <p className="error">{error}</p>}

      <button className="btn-primary" onClick={handleRegister} disabled={loading}>
        {loading ? '처리 중...' : '카드 등록하기'}
      </button>

    </div>
  )
}
