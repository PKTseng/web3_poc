/// <reference types="vite/client" />

// 定義一個最小的 Provider 介面，避免使用 any
interface Eip1193Provider {
  isMetaMask?: boolean
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
  on: (eventName: string, listener: (...args: unknown[]) => void) => void
  removeListener: (eventName: string, listener: (...args: unknown[]) => void) => void
}

interface Window {
  ethereum?: Eip1193Provider
}
