/**
 * Notification Service
 * Browser push notifications, in-app notifications, and sound alerts
 */

// Check if notifications are supported
export const isNotificationSupported = () => {
  return 'Notification' in window && 'serviceWorker' in navigator
}

// Request notification permission
export const requestNotificationPermission = async () => {
  if (!isNotificationSupported()) {
    console.warn('Notifications not supported')
    return false
  }

  try {
    const permission = await Notification.requestPermission()
    return permission === 'granted'
  } catch (error) {
    console.error('Failed to request notification permission:', error)
    return false
  }
}

// Get current permission status
export const getNotificationPermission = () => {
  if (!isNotificationSupported()) return 'not-supported'
  return Notification.permission
}

// Show a browser notification
export const showNotification = async (title, options = {}) => {
  if (Notification.permission !== 'granted') {
    console.warn('Notification permission not granted')
    return null
  }

  const defaultOptions = {
    icon: '/icons/icon-192x192.png',
    badge: '/icons/badge-72x72.png',
    vibrate: [100, 50, 100],
    tag: 'lumana-notification',
    requireInteraction: false,
    ...options
  }

  try {
    // Try using service worker for better reliability
    const registration = await navigator.serviceWorker.ready
    await registration.showNotification(title, defaultOptions)
    return true
  } catch (error) {
    // Fallback to regular notification
    try {
      new Notification(title, defaultOptions)
      return true
    } catch (e) {
      console.error('Failed to show notification:', e)
      return false
    }
  }
}

// Schedule a notification (requires service worker)
export const scheduleNotification = async (title, options = {}, delayMs) => {
  // For now, use setTimeout - could be enhanced with Background Sync API
  setTimeout(() => {
    showNotification(title, options)
  }, delayMs)
}

// Play a sound
export const playSound = (type = 'notification') => {
  const sounds = {
    notification: () => playTone([523.25], 0.2, 0.3),
    timerComplete: () => playChord([523.25, 659.25, 783.99], 0.5, 0.3),
    success: () => playTone([880], 0.15, 0.25),
    warning: () => playTone([440, 440], 0.2, 0.25, 0.1),
    gentle: () => playTone([392], 0.3, 0.15),
    alarm: () => playAlarm()
  }

  const soundFn = sounds[type] || sounds.notification
  soundFn()
}

// Generate a tone using Web Audio API
const playTone = (frequencies, duration, volume, gap = 0) => {
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)()
    
    frequencies.forEach((freq, i) => {
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)
      
      oscillator.frequency.setValueAtTime(freq, audioContext.currentTime)
      oscillator.type = 'sine'
      
      const startTime = audioContext.currentTime + (i * (duration + gap))
      gainNode.gain.setValueAtTime(volume, startTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + duration)
      
      oscillator.start(startTime)
      oscillator.stop(startTime + duration)
    })
  } catch (error) {
    console.error('Failed to play sound:', error)
  }
}

// Play a chord
const playChord = (frequencies, duration, volume) => {
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)()
    
    frequencies.forEach((freq, i) => {
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)
      
      oscillator.frequency.setValueAtTime(freq, audioContext.currentTime)
      oscillator.type = 'sine'
      
      const delay = i * 0.08
      gainNode.gain.setValueAtTime(0, audioContext.currentTime)
      gainNode.gain.linearRampToValueAtTime(volume, audioContext.currentTime + delay + 0.05)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration)
      
      oscillator.start(audioContext.currentTime + delay)
      oscillator.stop(audioContext.currentTime + duration)
    })
  } catch (error) {
    console.error('Failed to play chord:', error)
  }
}

// Play alarm sound (repeating)
const playAlarm = () => {
  let count = 0
  const maxCount = 5
  
  const interval = setInterval(() => {
    playTone([880, 988], 0.2, 0.4, 0.1)
    count++
    if (count >= maxCount) {
      clearInterval(interval)
    }
  }, 600)
  
  return () => clearInterval(interval)
}

// Register service worker
export const registerServiceWorker = async () => {
  if (!('serviceWorker' in navigator)) {
    console.warn('Service Worker not supported')
    return null
  }

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/'
    })
    console.log('Service Worker registered:', registration.scope)
    return registration
  } catch (error) {
    console.error('Service Worker registration failed:', error)
    return null
  }
}

// Subscribe to push notifications
export const subscribeToPush = async () => {
  try {
    const registration = await navigator.serviceWorker.ready
    
    // Get VAPID public key from server
    const response = await fetch('/api/notifications/vapid-public-key')
    const { publicKey } = await response.json()
    
    if (!publicKey) {
      console.warn('No VAPID public key available')
      return null
    }
    
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey)
    })
    
    // Send subscription to server
    await fetch('/api/notifications/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(subscription)
    })
    
    return subscription
  } catch (error) {
    console.error('Failed to subscribe to push:', error)
    return null
  }
}

// Helper function to convert VAPID key
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4)
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/')

  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

// Check online/offline status
export const isOnline = () => navigator.onLine

// Add offline action to sync later
export const addOfflineAction = async (action) => {
  const db = await openOfflineDB()
  await db.add('pending-actions', {
    ...action,
    timestamp: Date.now()
  })
  
  // Request background sync if available
  if ('sync' in navigator.serviceWorker) {
    const registration = await navigator.serviceWorker.ready
    await registration.sync.register('sync-offline-actions')
  }
}

// Open IndexedDB for offline storage
const openOfflineDB = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('lumana-offline', 1)
    
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      resolve({
        add: (store, data) => new Promise((res, rej) => {
          const tx = db.transaction(store, 'readwrite')
          const req = tx.objectStore(store).add(data)
          req.onsuccess = () => res(req.result)
          req.onerror = () => rej(req.error)
        }),
        getAll: (store) => new Promise((res, rej) => {
          const tx = db.transaction(store, 'readonly')
          const req = tx.objectStore(store).getAll()
          req.onsuccess = () => res(req.result)
          req.onerror = () => rej(req.error)
        })
      })
    }
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result
      if (!db.objectStoreNames.contains('pending-actions')) {
        db.createObjectStore('pending-actions', { keyPath: 'id', autoIncrement: true })
      }
    }
  })
}

export default {
  isNotificationSupported,
  requestNotificationPermission,
  getNotificationPermission,
  showNotification,
  scheduleNotification,
  playSound,
  registerServiceWorker,
  subscribeToPush,
  isOnline,
  addOfflineAction
}
