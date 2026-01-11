import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Send, 
  Mic, 
  MicOff, 
  Volume2, 
  Bot, 
  User, 
  Loader2,
  ArrowLeft,
  Bell,
  X,
  Sparkles,
  TrendingUp,
  Dumbbell,
  Target
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import './CompanionZone.css'

// Domain configurations
const DOMAINS = {
  life_study: {
    id: 'life_study',
    name: 'Life & Study',
    mode: 'soft',
    emoji: '🌿',
    icon: Sparkles,
    color: '#10b981',
    gradient: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
    description: 'Your calm best friend and gentle guide',
    placeholder: "What's on your mind today?",
    welcomeMessage: "Hey. I'm here whenever you need to talk. No pressure, no rushing. What's going on?"
  },
  social_media: {
    id: 'social_media',
    name: 'Growth Strategist',
    mode: 'hard',
    emoji: '📈',
    icon: TrendingUp,
    color: '#f59e0b',
    gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
    description: 'Results-focused content & growth coach',
    placeholder: "Share your metrics or ask for strategy...",
    welcomeMessage: "Let's talk growth. What are we working with? Share your recent metrics or content performance."
  },
  gym: {
    id: 'gym',
    name: 'Performance Coach',
    mode: 'hard',
    emoji: '💪',
    icon: Dumbbell,
    color: '#ef4444',
    gradient: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
    description: 'Body & performance optimization',
    placeholder: "Log a workout, meal, or ask about training...",
    welcomeMessage: "Ready to optimize. What did you train today, or what's your current goal?"
  },
  success: {
    id: 'success',
    name: 'Success Advisor',
    mode: 'executive',
    emoji: '🎯',
    icon: Target,
    color: '#8b5cf6',
    gradient: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
    description: 'Strategic advisor for your life',
    placeholder: "Let's talk strategy, direction, or decisions...",
    welcomeMessage: "I see across all your domains. What needs strategic clarity right now?"
  }
}

// Format message with bold text
const formatMessage = (text) => {
  if (!text) return text
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index}>{part.slice(2, -2)}</strong>
    }
    return part
  })
}

function CompanionZone({ domain, onBack }) {
  const { getAuthHeader, user } = useAuth()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [checkInNotification, setCheckInNotification] = useState(null)
  const [voiceSupported, setVoiceSupported] = useState(true)
  
  const messagesEndRef = useRef(null)
  const recognitionRef = useRef(null)
  const checkInTimerRef = useRef(null)
  
  const config = DOMAINS[domain] || DOMAINS.life_study
  const DomainIcon = config.icon

  // Initialize speech recognition
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      recognitionRef.current = new SpeechRecognition()
      recognitionRef.current.continuous = false
      recognitionRef.current.interimResults = true
      recognitionRef.current.lang = 'en-US'

      recognitionRef.current.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map(result => result[0].transcript)
          .join('')
        setInput(transcript)
        if (event.results[0].isFinal) setIsListening(false)
      }

      recognitionRef.current.onerror = () => setIsListening(false)
      recognitionRef.current.onend = () => setIsListening(false)
    } else {
      setVoiceSupported(false)
    }

    // Load history and start check-in timer
    loadHistory()
    startCheckInTimer()

    return () => {
      if (recognitionRef.current) recognitionRef.current.abort()
      if (checkInTimerRef.current) clearTimeout(checkInTimerRef.current)
    }
  }, [domain, user])

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const loadHistory = async () => {
    try {
      const response = await fetch(`/api/companions/${domain}/history?limit=50`, {
        headers: { ...getAuthHeader() }
      })
      const data = await response.json()
      if (data.success && data.history) {
        const formattedHistory = data.history.flatMap(item => [
          { id: `${item.timestamp}-user`, role: 'user', content: item.message, timestamp: new Date(item.timestamp) },
          { id: `${item.timestamp}-ai`, role: 'assistant', content: item.response, timestamp: new Date(item.timestamp) }
        ])
        
        // Add welcome message if no history
        if (formattedHistory.length === 0) {
          setMessages([{
            id: 'welcome',
            role: 'assistant',
            content: config.welcomeMessage,
            timestamp: new Date()
          }])
        } else {
          setMessages(formattedHistory)
        }
      } else {
        // Show welcome message
        setMessages([{
          id: 'welcome',
          role: 'assistant',
          content: config.welcomeMessage,
          timestamp: new Date()
        }])
      }
    } catch (error) {
      console.error('Failed to load history:', error)
      setMessages([{
        id: 'welcome',
        role: 'assistant',
        content: config.welcomeMessage,
        timestamp: new Date()
      }])
    }
  }

  const startCheckInTimer = () => {
    const checkForProactive = async () => {
      try {
        const response = await fetch(`/api/companions/${domain}/checkin`, {
          headers: { ...getAuthHeader() }
        })
        const data = await response.json()
        
        if (data.success && data.hasCheckIn) {
          setCheckInNotification({
            id: Date.now(),
            message: data.checkIn.message,
            reason: data.checkIn.reason
          })
          if ('vibrate' in navigator) navigator.vibrate(200)
        }
      } catch (error) {
        console.error('Check-in error:', error)
      }
      
      // Schedule next check
      checkInTimerRef.current = setTimeout(checkForProactive, 30 * 60 * 1000)
    }
    
    checkInTimerRef.current = setTimeout(checkForProactive, 2 * 60 * 1000)
  }

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop()
    } else {
      recognitionRef.current?.start()
      setIsListening(true)
    }
  }

  const sendMessage = async (e) => {
    e?.preventDefault()
    if (!input.trim() || isLoading) return

    const userMessage = {
      id: Date.now(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      const response = await fetch(`/api/companions/${domain}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader()
        },
        body: JSON.stringify({ message: userMessage.content })
      })

      const data = await response.json()

      const aiMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: data.response || "I couldn't process that. Try again?",
        timestamp: new Date(),
        taskCreated: data.taskCreated
      }

      setMessages(prev => [...prev, aiMessage])
    } catch (error) {
      console.error('Send error:', error)
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        role: 'assistant',
        content: "Something went wrong. I'll be back in a moment.",
        timestamp: new Date(),
        isError: true
      }])
    } finally {
      setIsLoading(false)
    }
  }

  const handleCheckInClick = () => {
    if (checkInNotification) {
      setMessages(prev => [...prev, {
        id: checkInNotification.id,
        role: 'assistant',
        content: checkInNotification.message,
        isCheckIn: true,
        timestamp: new Date()
      }])
      setCheckInNotification(null)
    }
  }

  return (
    <div className={`companion-zone companion-${config.mode}`} style={{ '--domain-color': config.color, '--domain-gradient': config.gradient }}>
      {/* Header */}
      <header className="companion-header">
        <button className="back-btn" onClick={onBack}>
          <ArrowLeft size={20} />
        </button>
        <div className="companion-info">
          <div className="companion-avatar" style={{ background: config.gradient }}>
            <span className="companion-emoji">{config.emoji}</span>
          </div>
          <div className="companion-meta">
            <h2>{config.name}</h2>
            <span className="companion-mode">{config.mode} mode</span>
          </div>
        </div>
        <div className="companion-indicator">
          <span className="mode-badge" data-mode={config.mode}>
            {config.mode === 'soft' && '🌊'}
            {config.mode === 'hard' && '⚡'}
            {config.mode === 'executive' && '👔'}
          </span>
        </div>
      </header>

      {/* Check-in Notification */}
      <AnimatePresence>
        {checkInNotification && (
          <motion.div
            className="checkin-notification"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            onClick={handleCheckInClick}
          >
            <Bell size={16} />
            <span>{checkInNotification.message.substring(0, 60)}...</span>
            <button onClick={(e) => { e.stopPropagation(); setCheckInNotification(null) }}>
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Messages */}
      <div className="companion-messages">
        <AnimatePresence>
          {messages.map((message, index) => (
            <motion.div
              key={message.id}
              className={`message ${message.role} ${message.isCheckIn ? 'checkin' : ''} ${message.isError ? 'error' : ''}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.02 }}
            >
              {message.role === 'assistant' && (
                <div className="message-avatar" style={{ background: config.gradient }}>
                  <span>{config.emoji}</span>
                </div>
              )}
              <div className="message-content">
                {message.role === 'assistant' ? formatMessage(message.content) : message.content}
                {message.taskCreated && (
                  <div className="task-created">
                    ✓ Task created: {message.taskCreated.title}
                  </div>
                )}
              </div>
              {message.role === 'user' && (
                <div className="message-avatar user-avatar">
                  <User size={16} />
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {isLoading && (
          <motion.div
            className="message assistant loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="message-avatar" style={{ background: config.gradient }}>
              <span>{config.emoji}</span>
            </div>
            <div className="typing-indicator">
              <span></span>
              <span></span>
              <span></span>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form className="companion-input" onSubmit={sendMessage}>
        <div className="input-wrapper">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={config.placeholder}
            disabled={isLoading}
          />
          
          {voiceSupported && (
            <button
              type="button"
              className={`voice-btn ${isListening ? 'active' : ''}`}
              onClick={toggleListening}
            >
              {isListening ? <MicOff size={18} /> : <Mic size={18} />}
            </button>
          )}
          
          <button
            type="submit"
            className="send-btn"
            disabled={!input.trim() || isLoading}
          >
            {isLoading ? <Loader2 size={18} className="spin" /> : <Send size={18} />}
          </button>
        </div>
      </form>
    </div>
  )
}

export default CompanionZone
export { DOMAINS }
