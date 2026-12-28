import * as signalR from '@microsoft/signalr'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'
const HUB_URL = import.meta.env.VITE_HUB_URL || 'http://localhost:5000/hubs/orders'

const mockListeners = new Map()
let mockChannel = null

function ensureMockChannel() {
  if (typeof window === 'undefined' || mockChannel) return
  if ('BroadcastChannel' in window) {
    mockChannel = new BroadcastChannel('roast_brew_order_hub')
    mockChannel.onmessage = (event) => {
      const { eventName, payload } = event.data || {}
      dispatchLocalMock(eventName, payload)
    }
  }
}

function dispatchLocalMock(eventName, payload) {
  mockListeners.get(eventName)?.forEach((cb) => {
    try {
      cb(payload)
    } catch {
      // ignore
    }
  })
}

export function emitMockOrderEvent(eventName, payload) {
  ensureMockChannel()
  dispatchLocalMock(eventName, payload)
  mockChannel?.postMessage({ eventName, payload })
}

export async function createOrderHubConnection(getToken) {
  if (USE_MOCK) {
    ensureMockChannel()
    return {
      isMock: true,
      on(eventName, cb) {
        if (!mockListeners.has(eventName)) mockListeners.set(eventName, new Set())
        mockListeners.get(eventName).add(cb)
      },
      off(eventName, cb) {
        mockListeners.get(eventName)?.delete(cb)
      },
      async invoke() {
        return true
      },
      async stop() {
        return true
      },
    }
  }

  const connection = new signalR.HubConnectionBuilder()
    .withUrl(HUB_URL, {
      accessTokenFactory: () => (getToken ? getToken() || '' : ''),
    })
    .withAutomaticReconnect()
    .build()

  try {
    await connection.start()
  } catch {
    // SignalR sẽ tự reconnect khi backend hoạt động
  }
  return connection
}
