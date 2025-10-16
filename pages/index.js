import { useState, useEffect } from 'react'
import Head from 'next/head'

export default function Home() {
  const [holdings, setHoldings] = useState([])
  const [symbol, setSymbol] = useState('')
  const [shares, setShares] = useState('')
  const [buyPrice, setBuyPrice] = useState('')
  const [prices, setPrices] = useState({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('portfolio')
    if (saved) {
      setHoldings(JSON.parse(saved))
    }
  }, [])

  useEffect(() => {
    localStorage.setItem('portfolio', JSON.stringify(holdings))
    if (holdings.length > 0) {
      fetchPrices()
    }
  }, [holdings])

  const fetchPrices = async () => {
    setLoading(true)
    const symbols = [...new Set(holdings.map(h => h.symbol))]
    const newPrices = {}

    for (const sym of symbols) {
      try {
        const res = await fetch(`/api/stock?symbol=${sym}`)
        const data = await res.json()
        if (data.price) {
          newPrices[sym] = data.price
        }
      } catch (err) {
        console.error(`Error fetching ${sym}:`, err)
      }
    }

    setPrices(newPrices)
    setLoading(false)
  }

  const addHolding = (e) => {
    e.preventDefault()
    if (!symbol || !shares || !buyPrice) return

    const newHolding = {
      id: Date.now(),
      symbol: symbol.toUpperCase(),
      shares: parseFloat(shares),
      buyPrice: parseFloat(buyPrice)
    }

    setHoldings([...holdings, newHolding])
    setSymbol('')
    setShares('')
    setBuyPrice('')
  }

  const removeHolding = (id) => {
    setHoldings(holdings.filter(h => h.id !== id))
  }

  const calculateStats = (holding) => {
    const currentPrice = prices[holding.symbol] || holding.buyPrice
    const currentValue = holding.shares * currentPrice
    const costBasis = holding.shares * holding.buyPrice
    const gainLoss = currentValue - costBasis
    const gainLossPercent = ((gainLoss / costBasis) * 100).toFixed(2)

    return {
      currentPrice,
      currentValue,
      costBasis,
      gainLoss,
      gainLossPercent
    }
  }

  const totalValue = holdings.reduce((sum, h) => {
    const stats = calculateStats(h)
    return sum + stats.currentValue
  }, 0)

  const totalCost = holdings.reduce((sum, h) => {
    return sum + (h.shares * h.buyPrice)
  }, 0)

  const totalGainLoss = totalValue - totalCost
  const totalGainLossPercent = totalCost > 0 ? ((totalGainLoss / totalCost) * 100).toFixed(2) : 0

  return (
    <div className="container">
      <Head>
        <title>Stock Portfolio Tracker</title>
        <meta name="description" content="Track your stock portfolio" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <main>
        <h1>Stock Portfolio Tracker</h1>

        <div className="summary">
          <div className="summary-card">
            <div className="summary-label">Total Value</div>
            <div className="summary-value">${totalValue.toFixed(2)}</div>
          </div>
          <div className="summary-card">
            <div className="summary-label">Total Cost</div>
            <div className="summary-value">${totalCost.toFixed(2)}</div>
          </div>
          <div className="summary-card">
            <div className="summary-label">Total Gain/Loss</div>
            <div className={`summary-value ${totalGainLoss >= 0 ? 'positive' : 'negative'}`}>
              ${totalGainLoss.toFixed(2)} ({totalGainLossPercent}%)
            </div>
          </div>
        </div>

        <form onSubmit={addHolding} className="add-form">
          <input
            type="text"
            placeholder="Symbol (e.g., AAPL)"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            required
          />
          <input
            type="number"
            step="0.01"
            placeholder="Shares"
            value={shares}
            onChange={(e) => setShares(e.target.value)}
            required
          />
          <input
            type="number"
            step="0.01"
            placeholder="Buy Price"
            value={buyPrice}
            onChange={(e) => setBuyPrice(e.target.value)}
            required
          />
          <button type="submit">Add Holding</button>
        </form>

        {holdings.length > 0 && (
          <div className="actions">
            <button onClick={fetchPrices} disabled={loading} className="refresh-btn">
              {loading ? 'Updating...' : 'Refresh Prices'}
            </button>
          </div>
        )}

        {holdings.length === 0 ? (
          <div className="empty-state">
            <p>No holdings yet. Add your first stock above!</p>
          </div>
        ) : (
          <div className="holdings-list">
            {holdings.map(holding => {
              const stats = calculateStats(holding)
              return (
                <div key={holding.id} className="holding-card">
                  <div className="holding-header">
                    <h3>{holding.symbol}</h3>
                    <button onClick={() => removeHolding(holding.id)} className="remove-btn">×</button>
                  </div>
                  <div className="holding-details">
                    <div className="detail-row">
                      <span>Shares:</span>
                      <span>{holding.shares}</span>
                    </div>
                    <div className="detail-row">
                      <span>Buy Price:</span>
                      <span>${holding.buyPrice.toFixed(2)}</span>
                    </div>
                    <div className="detail-row">
                      <span>Current Price:</span>
                      <span>${stats.currentPrice.toFixed(2)}</span>
                    </div>
                    <div className="detail-row">
                      <span>Cost Basis:</span>
                      <span>${stats.costBasis.toFixed(2)}</span>
                    </div>
                    <div className="detail-row">
                      <span>Current Value:</span>
                      <span>${stats.currentValue.toFixed(2)}</span>
                    </div>
                    <div className="detail-row">
                      <span>Gain/Loss:</span>
                      <span className={stats.gainLoss >= 0 ? 'positive' : 'negative'}>
                        ${stats.gainLoss.toFixed(2)} ({stats.gainLossPercent}%)
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
