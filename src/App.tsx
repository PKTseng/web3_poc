import { useState, useEffect } from 'react'
import { ethers } from 'ethers'
import './App.css'

const App = () => {
  // --- State Management ---
  const [currentAccount, setCurrentAccount] = useState<string | null>(null)
  const [balance, setBalance] = useState<string>('0')
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  // Transaction State
  const [recipient, setRecipient] = useState<string>('')
  const [amount, setAmount] = useState<string>('')
  const [txHash, setTxHash] = useState<string | null>(null)

  // --- 1. Wallet Connection Logic ---
  const connectWallet = async () => {
    setIsLoading(true)
    setError(null)

    try {
      // 檢查瀏覽器是否有 MetaMask
      if (!window.ethereum) {
        throw new Error('請安裝 MetaMask 錢包！')
      }

      // 初始化 Provider (ethers v6)
      const provider = new ethers.BrowserProvider(window.ethereum)

      // 請求用戶授權連接 (這會彈出 MetaMask 視窗)
      const accounts = await provider.send('eth_requestAccounts', [])

      if (accounts.length > 0) {
        const account = accounts[0]
        setCurrentAccount(account)
        await fetchBalance(account, provider)
      }
    } catch (err: unknown) {
      // 1. 改為 unknown
      console.error(err)
      // 2. 使用 instanceof 檢查
      if (err instanceof Error) {
        setError(err.message)
      } else {
        setError('連接失敗：發生未知錯誤')
      }
    } finally {
      setIsLoading(false)
    }
  }

  // 讀取餘額
  const fetchBalance = async (address: string, provider: ethers.BrowserProvider) => {
    try {
      const balanceBigInt = await provider.getBalance(address)
      // ethers.formatEther 會將 Wei (最小單位) 轉換為 ETH
      const balanceInEth = ethers.formatEther(balanceBigInt)
      // 取小數點後 4 位顯示
      setBalance(parseFloat(balanceInEth).toFixed(4))
    } catch (err) {
      console.error('無法獲取餘額', err)
    }
  }

  // --- 2. Transaction Simulation Logic ---
  const sendTransaction = async () => {
    if (!currentAccount) return
    setIsLoading(true)
    setError(null)
    setTxHash(null)

    try {
      // 驗證輸入
      if (!ethers.isAddress(recipient)) {
        throw new Error('接收方地址格式錯誤')
      }
      if (!amount || parseFloat(amount) <= 0) {
        throw new Error('請輸入有效金額')
      }

      if (!window.ethereum) {
        throw new Error('請先安裝 MetaMask')
      }

      // 準備 Provider 和 Signer
      const provider = new ethers.BrowserProvider(window.ethereum)
      const signer = await provider.getSigner()

      // 解析金額：將 ETH 字串轉為 Wei (BigInt)
      const value = ethers.parseEther(amount)

      // 發送交易
      const tx = await signer.sendTransaction({
        to: recipient,
        value: value
      })

      console.log('Transaction sent:', tx)
      setTxHash(tx.hash)

      // (選擇性) 等待交易被區塊鏈確認
      // await tx.wait();
      // alert("交易已確認！");
    } catch (err: unknown) {
      // 1. 改為 unknown
      console.error(err)

      // 2. 定義一個介面來描述我們預期的錯誤結構
      interface MetaMaskError extends Error {
        code?: string | number
      }

      // 3. 斷言 (Assertion) 或 檢查
      const error = err as MetaMaskError

      // 4001 是 MetaMask 使用者拒絕簽署的標準代碼
      if (error.code === 4001 || error.code === 'ACTION_REJECTED') {
        setError('使用者取消了交易')
      } else if (error instanceof Error) {
        setError(error.message || '交易發送失敗')
      } else {
        setError('發生未預期的錯誤')
      }
    } finally {
      setIsLoading(false)
    }
  }

  // 監聽帳戶切換 (Optional, 好的 UX 需要這個)
  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', (accounts: string[]) => {
        if (accounts.length > 0) {
          setCurrentAccount(accounts[0])
          // 重新抓取餘額需要 Provider，這裡簡化處理，實際專案可封裝 logic
          const provider = new ethers.BrowserProvider(window.ethereum)
          fetchBalance(accounts[0], provider)
        } else {
          setCurrentAccount(null)
          setBalance('0')
        }
      })
    }
  }, [])

  return (
    <div className="container">
      <h1>Web3 DApp Prototype</h1>

      {/* 顯示錯誤訊息 */}
      {error && <div className="error-box">{error}</div>}

      <div className="card">
        {/* --- Wallet Status --- */}
        {!currentAccount ? (
          <button onClick={connectWallet} disabled={isLoading}>
            {isLoading ? '連接中...' : '連接 MetaMask'}
          </button>
        ) : (
          <div className="wallet-info">
            <p>
              <strong>Address:</strong> <span className="address">{currentAccount}</span>
            </p>
            <p>
              <strong>Balance:</strong> {balance} ETH
            </p>
          </div>
        )}

        <hr />

        {/* --- Transaction Form --- */}
        <h3>發送 Sepolia ETH</h3>
        <div className="form-group">
          <input
            type="text"
            placeholder="接收方地址 (0x...)"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            disabled={!currentAccount || isLoading}
          />
          <input
            type="number"
            placeholder="金額 (ETH)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            disabled={!currentAccount || isLoading}
          />
          <button onClick={sendTransaction} disabled={!currentAccount || isLoading} className="send-btn">
            {isLoading ? '處理中...' : '發送交易'}
          </button>
        </div>

        {/* --- Transaction Hash Display --- */}
        {txHash && (
          <div className="success-box">
            <p>交易已發送！</p>
            <a href={`https://sepolia.etherscan.io/tx/${txHash}`} target="_blank" rel="noreferrer">
              在 Etherscan 上查看: {txHash.slice(0, 10)}...
            </a>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
