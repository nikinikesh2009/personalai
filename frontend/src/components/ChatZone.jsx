import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Send, 
  Mic, 
  MicOff, 
  Volume2, 
  Bot, 
  User, 
  Sparkles,
  RotateCcw,
  Copy,
  Check,
  Loader2,
  Trash2,
  Share2,
  MoreVertical,
  Bell,
  X,
  LayoutGrid,
  ChevronRight,
  Zap,
  MessageCircle,
  Flame
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { ChatBarChart, ChatProgressRing, ChatTimeline, ChatTable, ChatStatsGrid } from './ChatDataViz'
import './ChatZone.css'
import './ChatDataViz.css'

// Function to parse markdown-style formatting in AI responses
const formatMessage = (text) => {
  if (!text) return text;
  
  // Split by bold markers **text**
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  
  return parts.map((part, index) => {
    // Check if this part is bold (wrapped in **)
    if (part.startsWith('**') && part.endsWith('**')) {
      const boldText = part.slice(2, -2);
      return <strong key={index}>{boldText}</strong>;
    }
    return part;
  });
};

// Render extracted data visualizations
const renderDataVisualization = (viz) => {
  if (!viz || !viz.type || !viz.data) return null;
  
  switch (viz.type) {
    case 'timeline':
      return <ChatTimeline events={viz.data.events} title={viz.data.title} />;
    case 'progress':
      return <ChatProgressRing 
        current={viz.data.current} 
        total={viz.data.total} 
        label={viz.data.label} 
      />;
    case 'stats':
      return <ChatStatsGrid stats={viz.data.stats} />;
    case 'table':
      return <ChatTable 
        headers={viz.data.headers} 
        rows={viz.data.rows} 
        title={viz.data.title} 
      />;
    case 'bar_chart':
      return <ChatBarChart 
        data={viz.data.labels?.map((l, i) => ({ label: l, value: viz.data.values?.[i] || 0 }))} 
        title={viz.data.title || 'Chart'} 
      />;
    default:
      return null;
  }
};

function ChatZone({ onNavigate }) {
  const { getAuthHeader, user } = useAuth()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [copiedId, setCopiedId] = useState(null)
  const [voiceSupported, setVoiceSupported] = useState(true)
  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0, message: null })
  const [activeSession, setActiveSession] = useState(false) // Track if in widget-building conversation
  const [lastCheckIn, setLastCheckIn] = useState(null)
  const [checkInNotification, setCheckInNotification] = useState(null)
  
  const messagesEndRef = useRef(null)
  const recognitionRef = useRef(null)
  const synthRef = useRef(null)
  const checkInTimerRef = useRef(null)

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
          .map(result => result[0])
          .map(result => result.transcript)
          .join('')
        
        setInput(transcript)
        
        if (event.results[0].isFinal) {
          setIsListening(false)
        }
      }

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error)
        setIsListening(false)
      }

      recognitionRef.current.onend = () => {
        setIsListening(false)
      }
    } else {
      setVoiceSupported(false)
    }

    synthRef.current = window.speechSynthesis

    // Load chat history
    loadChatHistory()
    
    // Start proactive check-in timer
    startCheckInTimer()

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort()
      }
      if (synthRef.current) {
        synthRef.current.cancel()
      }
      if (checkInTimerRef.current) {
        clearTimeout(checkInTimerRef.current)
      }
    }
  }, [user]) // Reload chat history when user changes

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Proactive check-in system - Lumana randomly checks on you!
  const startCheckInTimer = () => {
    const scheduleNextCheckIn = async () => {
      try {
        const response = await fetch(`/api/chat/checkin?lastCheckIn=${lastCheckIn || ''}`, {
          headers: { ...getAuthHeader() }
        })
        const data = await response.json()
        
        if (data.success && data.hasCheckIn && data.checkIn) {
          // Show the check-in as a notification
          setCheckInNotification({
            id: Date.now(),
            message: data.checkIn.message,
            type: data.checkIn.type,
            timestamp: new Date()
          })
          setLastCheckIn(new Date().toISOString())
          
          // Play a subtle notification sound or vibration
          if ('vibrate' in navigator) {
            navigator.vibrate(200)
          }
        }
        
        // Schedule next check-in
        const nextInterval = data.nextInterval || (30 * 60 * 1000) // Default 30 min
        checkInTimerRef.current = setTimeout(scheduleNextCheckIn, nextInterval)
        
      } catch (error) {
        console.error('Check-in error:', error)
        // Retry in 10 minutes on error
        checkInTimerRef.current = setTimeout(scheduleNextCheckIn, 10 * 60 * 1000)
      }
    }
    
    // Start first check-in after 2 minutes
    checkInTimerRef.current = setTimeout(scheduleNextCheckIn, 2 * 60 * 1000)
  }

  // Handle check-in notification click - add to chat
  const handleCheckInClick = () => {
    if (checkInNotification) {
      const checkInMessage = {
        id: checkInNotification.id,
        role: 'assistant',
        content: checkInNotification.message,
        isCheckIn: true,
        timestamp: checkInNotification.timestamp
      }
      setMessages(prev => [...prev, checkInMessage])
      setCheckInNotification(null)
    }
  }

  // Dismiss check-in notification
  const dismissCheckIn = (e) => {
    e.stopPropagation()
    setCheckInNotification(null)
  }

  const loadChatHistory = async () => {
    try {
      const response = await fetch('/api/chat/history?limit=50', {
        headers: {
          ...getAuthHeader()
        }
      })
      const data = await response.json()
      if (data.success && data.history) {
        const formattedHistory = data.history.flatMap(item => [
          { id: `${item.timestamp}-user`, role: 'user', content: item.message, timestamp: new Date(item.timestamp) },
          { id: `${item.timestamp}-ai`, role: 'assistant', content: item.response, timestamp: new Date(item.timestamp) }
        ]).sort((a, b) => a.timestamp - b.timestamp)
        setMessages(formattedHistory)
      }
    } catch (error) {
      console.error('Failed to load chat history:', error)
    }
  }

  const toggleListening = () => {
    if (!voiceSupported) {
      alert('Speech recognition is not supported in your browser. Try Chrome or Edge.')
      return
    }

    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
    } else {
      try {
        recognitionRef.current?.start()
        setIsListening(true)
      } catch (error) {
        console.error('Failed to start speech recognition:', error)
      }
    }
  }

  const speakMessage = (text) => {
    if (!synthRef.current) return

    if (isSpeaking) {
      synthRef.current.cancel()
      setIsSpeaking(false)
      return
    }

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 1
    utterance.pitch = 1
    utterance.volume = 1

    utterance.onstart = () => setIsSpeaking(true)
    utterance.onend = () => setIsSpeaking(false)
    utterance.onerror = () => setIsSpeaking(false)

    synthRef.current.speak(utterance)
  }

  const copyToClipboard = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 2000)
    } catch (error) {
      console.error('Failed to copy:', error)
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
      const response = await fetch('/api/chat', {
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
        content: data.recommendation || "I'm having trouble understanding. Could you try again?",
        context: data.context,
        timestamp: new Date(),
        // Widget creation metadata
        widgetCreated: data.widgetCreated || false,
        widget: data.widget || null,
        conversationalSession: data.conversationalSession || false,
        // Extracted data for visualization
        extractedData: data.extractedData || null
      }

      // Track if we're in an active conversational session
      if (data.conversationalSession) {
        setActiveSession(true)
      } else if (data.widgetCreated) {
        setActiveSession(false)
      }

      setMessages(prev => [...prev, aiMessage])
    } catch (error) {
      console.error('Chat error:', error)
      const errorMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: "I'm having trouble connecting right now. Please try again in a moment.",
        error: true,
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  // Navigate to personal space to view widget
  const goToWidget = () => {
    if (onNavigate) {
      onNavigate('personal')
    }
  }

  const clearChat = () => {
    setMessages([])
    setActiveSession(false)
  }

  // Context menu handlers
  const handleContextMenu = (e, message) => {
    e.preventDefault()
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      message
    })
  }

  const closeContextMenu = () => {
    setContextMenu({ visible: false, x: 0, y: 0, message: null })
  }

  const handleDeleteMessage = (messageId) => {
    setMessages(prev => prev.filter(m => m.id !== messageId))
    closeContextMenu()
  }

  const handleShareMessage = async (message) => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Lumana Chat',
          text: message.content
        })
      } else {
        await navigator.clipboard.writeText(message.content)
        setCopiedId(message.id)
        setTimeout(() => setCopiedId(null), 2000)
      }
    } catch (error) {
      console.error('Share failed:', error)
    }
    closeContextMenu()
  }

  // Close context menu on click outside
  useEffect(() => {
    const handleClick = () => closeContextMenu()
    if (contextMenu.visible) {
      document.addEventListener('click', handleClick)
      return () => document.removeEventListener('click', handleClick)
    }
  }, [contextMenu.visible])

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
  }

  // Time-based greeting
  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 5) return "Still up?"
    if (hour < 12) return "Good morning"
    if (hour < 17) return "What's good"
    if (hour < 21) return "Evening vibes"
    return "Late night grind"
  }

  return (
    <motion.div 
      className="chat-zone"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <div className="chat-header">
        <div className="chat-title">
          <Sparkles className="chat-icon" size={24} />
          <div>
            <h2>Lumana <Flame size={18} className="title-icon" /></h2>
            <p className="chat-subtitle">Your homie who keeps it real</p>
          </div>
        </div>
        <button className="clear-btn" onClick={clearChat} title="Clear chat">
          <RotateCcw size={18} />
          <span>Clear</span>
        </button>
      </div>

      {/* Proactive Check-in Notification */}
      <AnimatePresence>
        {checkInNotification && (
          <motion.div 
            className="checkin-notification"
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.3 }}
            onClick={handleCheckInClick}
          >
            <div className="checkin-icon">
              <Bell size={18} />
            </div>
            <div className="checkin-content">
              <span className="checkin-label">Lumana checking in</span>
              <p className="checkin-message">{checkInNotification.message}</p>
            </div>
            <button className="checkin-dismiss" onClick={dismissCheckIn}>
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="empty-chat">
            <div className="empty-icon"><MessageCircle size={48} /></div>
            <h3>{getGreeting()}, {user?.name?.split(' ')[0] || 'friend'}!</h3>
            <p>I'm Lumana, your ride-or-die. Let's talk about what's on your mind – no judgment, just real talk.</p>
            <div className="suggested-prompts">
              {[
                "Yo what's good, just checking in",
                "I got a YouTube idea I wanna run by you",
                "Bro I need some motivation rn",
                "Help me figure out what to do today",
                "I'm starting to learn something new",
                "I want to start a new habit"
              ].map((prompt, idx) => (
                <button 
                  key={idx}
                  className="suggested-prompt"
                  onClick={() => setInput(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <AnimatePresence>
            {messages.map((message) => (
              <motion.div
                key={message.id}
                className={`message ${message.role}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                onContextMenu={(e) => handleContextMenu(e, message)}
              >
                <div className="message-avatar">
                  {message.role === 'user' ? (
                    <User size={20} />
                  ) : (
                    <Bot size={20} />
                  )}
                </div>
                <div className="message-content">
                  <div className="message-bubble">
                    <p>{message.role === 'assistant' ? formatMessage(message.content) : message.content}</p>
                    {message.context && (
                      <span className="message-context">
                        Context: {typeof message.context === 'object' 
                          ? message.context.category || 'General'
                          : message.context}
                      </span>
                    )}
                    
                    {/* Widget Created Indicator */}
                    {message.widgetCreated && message.widget && (
                      <motion.div 
                        className="widget-created-indicator"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3 }}
                        onClick={goToWidget}
                      >
                        <LayoutGrid size={16} />
                        <span>Widget created: {message.widget.title}</span>
                        <ChevronRight size={14} />
                      </motion.div>
                    )}
                    
                    {/* Conversational Session Badge */}
                    {message.conversationalSession && (
                      <div className="conversation-session-badge">
                        <Zap size={12} />
                        <span>Building your tracker...</span>
                      </div>
                    )}
                    
                    {/* Extracted Data Visualizations */}
                    {message.extractedData && message.extractedData.visualizations && (
                      <div className="message-visualizations">
                        {message.extractedData.visualizations.map((viz, i) => (
                          <div key={i}>
                            {renderDataVisualization(viz)}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="message-meta">
                    <span className="message-time">{formatTime(message.timestamp)}</span>
                    <div className="message-actions">
                      <button 
                        className="action-btn"
                        onClick={() => copyToClipboard(message.content, message.id)}
                        title="Copy message"
                      >
                        {copiedId === message.id ? <Check size={14} /> : <Copy size={14} />}
                      </button>
                      {message.role === 'assistant' && (
                        <button 
                          className="action-btn"
                          onClick={() => speakMessage(message.content)}
                          title={isSpeaking ? "Stop speaking" : "Read aloud"}
                        >
                          <Volume2 size={14} />
                        </button>
                      )}
                      <button 
                        className="action-btn mobile-menu-btn"
                        onClick={(e) => handleContextMenu(e, message)}
                        title="More options"
                      >
                        <MoreVertical size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}

        {isLoading && (
          <motion.div 
            className="message assistant loading"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="message-avatar">
              <Bot size={20} />
            </div>
            <div className="message-content">
              <div className="message-bubble">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <form className="chat-input-form" onSubmit={sendMessage}>
        <div className={`chat-input-wrapper ${isListening ? 'listening' : ''}`}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isListening ? "Listening..." : "Type your message or use voice..."}
            disabled={isLoading}
          />
          <div className="chat-input-actions">
            <button
              type="button"
              className={`voice-btn ${isListening ? 'active' : ''} ${!voiceSupported ? 'disabled' : ''}`}
              onClick={toggleListening}
              disabled={isLoading}
              title={isListening ? "Stop listening" : "Start voice input"}
            >
              {isListening ? (
                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 1, repeat: Infinity }}
                >
                  <MicOff size={20} />
                </motion.div>
              ) : (
                <Mic size={20} />
              )}
            </button>
            <button
              type="submit"
              className="send-btn"
              disabled={!input.trim() || isLoading}
            >
              {isLoading ? (
                <Loader2 className="spin" size={20} />
              ) : (
                <Send size={20} />
              )}
            </button>
          </div>
        </div>
        {isListening && (
          <motion.div 
            className="voice-indicator"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
          >
            <div className="voice-wave">
              {[...Array(5)].map((_, i) => (
                <motion.span
                  key={i}
                  animate={{ scaleY: [1, 2, 1] }}
                  transition={{ 
                    duration: 0.5, 
                    repeat: Infinity, 
                    delay: i * 0.1 
                  }}
                />
              ))}
            </div>
            <span>Speak now...</span>
          </motion.div>
        )}
      </form>

      {/* Context Menu */}
      <AnimatePresence>
        {contextMenu.visible && (
          <motion.div
            className="context-menu"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            style={{ 
              left: Math.min(contextMenu.x, window.innerWidth - 160), 
              top: Math.min(contextMenu.y, window.innerHeight - 180) 
            }}
          >
            <button onClick={() => {
              copyToClipboard(contextMenu.message.content, contextMenu.message.id)
              closeContextMenu()
            }}>
              <Copy size={16} /> Copy
            </button>
            {contextMenu.message.role === 'assistant' && (
              <button onClick={() => {
                speakMessage(contextMenu.message.content)
                closeContextMenu()
              }}>
                <Volume2 size={16} /> Read Aloud
              </button>
            )}
            <button onClick={() => handleShareMessage(contextMenu.message)}>
              <Share2 size={16} /> Share
            </button>
            <button className="danger" onClick={() => handleDeleteMessage(contextMenu.message.id)}>
              <Trash2 size={16} /> Delete
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default ChatZone
