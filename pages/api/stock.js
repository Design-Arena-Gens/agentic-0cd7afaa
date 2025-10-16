export default async function handler(req, res) {
  const { symbol } = req.query

  if (!symbol) {
    return res.status(400).json({ error: 'Symbol is required' })
  }

  try {
    // Using Alpha Vantage free API (demo key for testing)
    const apiKey = 'demo'
    const url = `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${symbol}&apikey=${apiKey}`

    const response = await fetch(url)
    const data = await response.json()

    if (data['Global Quote'] && data['Global Quote']['05. price']) {
      const price = parseFloat(data['Global Quote']['05. price'])
      return res.status(200).json({ price })
    }

    // Fallback: return mock data if API fails or rate limited
    // In production, you'd want to use a paid API key or different service
    const mockPrices = {
      'AAPL': 178.25,
      'GOOGL': 142.50,
      'MSFT': 415.30,
      'TSLA': 242.80,
      'AMZN': 178.35,
      'NVDA': 495.20,
      'META': 485.60,
      'NFLX': 485.90
    }

    const mockPrice = mockPrices[symbol.toUpperCase()] || 100 + Math.random() * 400

    return res.status(200).json({
      price: mockPrice,
      mock: true
    })

  } catch (error) {
    console.error('Error fetching stock price:', error)
    return res.status(500).json({ error: 'Failed to fetch stock price' })
  }
}
