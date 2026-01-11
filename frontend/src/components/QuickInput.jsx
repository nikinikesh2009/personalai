import { useState } from 'react'
import { motion } from 'framer-motion'
import { Send, Mic, Sparkles } from 'lucide-react'
import './QuickInput.css'

const QUICK_PROMPTS = [
  "I just finished studying...",
  "Had a great workout today",
  "Feeling a bit tired",
  "Made progress on my project"
]

function QuickInput({ onSubmit, isLoading }) {
  const [input, setInput] = useState('')
  const [showPrompts, setShowPrompts] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (input.trim() && !isLoading) {
      onSubmit(input.trim())
      setInput('')
      setShowPrompts(false)
    }
  }

  const handlePromptClick = (prompt) => {
    setInput(prompt)
    setShowPrompts(false)
  }

  return (
    <div className="quick-input-container">
      <form className="quick-input" onSubmit={handleSubmit}>
        <Sparkles className="input-icon" size={18} />
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onFocus={() => setShowPrompts(true)}
          placeholder="Share what's happening..."
          disabled={isLoading}
        />
        <div className="input-actions">
          <button type="button" className="icon-btn" title="Voice input">
            <Mic size={18} />
          </button>
          <button 
            type="submit" 
            className="send-btn"
            disabled={!input.trim() || isLoading}
          >
            {isLoading ? (
              <motion.div
                className="loading-spinner"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              />
            ) : (
              <Send size={18} />
            )}
          </button>
        </div>
      </form>

      {showPrompts && !input && (
        <motion.div 
          className="quick-prompts"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
        >
          {QUICK_PROMPTS.map((prompt, index) => (
            <button
              key={index}
              className="prompt-chip"
              onClick={() => handlePromptClick(prompt)}
            >
              {prompt}
            </button>
          ))}
        </motion.div>
      )}
    </div>
  )
}

export default QuickInput
