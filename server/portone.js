const axios = require('axios')

const BASE = 'https://api.portone.io'

let cachedToken = null
let tokenExpiry = 0

async function getAccessToken() {
  if (cachedToken && Date.now() < tokenExpiry) return cachedToken
  const res = await axios.post(`${BASE}/users/login`, {
    apiKey: process.env.PORTONE_API_KEY,
    apiSecret: process.env.PORTONE_API_SECRET,
  })
  cachedToken = res.data.response.access_token
  tokenExpiry = Date.now() + 25 * 60 * 1000
  return cachedToken
}

// 결제 완료 검증 (프론트에서 받은 paymentId 서버에서 재확인)
async function verifyPayment(paymentId) {
  const token = await getAccessToken()
  const res = await axios.get(`${BASE}/payments/${paymentId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return res.data
}

module.exports = { verifyPayment }
