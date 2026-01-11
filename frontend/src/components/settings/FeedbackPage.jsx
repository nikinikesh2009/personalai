import { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  ArrowLeft, 
  Heart,
  MessageSquare,
  Bug,
  Lightbulb,
  Star,
  Send,
  Check
} from 'lucide-react'
import './SettingsSubpage.css'

function FeedbackPage({ onBack }) {
  const [feedbackType, setFeedbackType] = useState('suggestion')
  const [message, setMessage] = useState('')
  const [rating, setRating] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const feedbackTypes = [
    { id: 'suggestion', label: 'Suggestion', icon: Lightbulb, color: '#f59e0b' },
    { id: 'bug', label: 'Bug Report', icon: Bug, color: '#ef4444' },
    { id: 'feedback', label: 'General Feedback', icon: MessageSquare, color: '#3b82f6' },
    { id: 'love', label: 'Just Love', icon: Heart, color: '#ec4899' },
  ]

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!message.trim()) return

    setIsSubmitting(true)
    
    // Simulate API call
    setTimeout(() => {
      setIsSubmitting(false)
      setSubmitted(true)
    }, 1500)
  }

  if (submitted) {
    return (
      <motion.div 
        className="settings-subpage"
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
      >
        <div className="subpage-header">
          <button className="back-btn" onClick={onBack}>
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1>Send Feedback</h1>
            <p>Help us improve Lumana</p>
          </div>
        </div>

        <div className="subpage-content">
          <motion.div 
            className="settings-card success-card"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <div className="success-icon">
              <Check size={48} />
            </div>
            <h2>Thank You! 💜</h2>
            <p>Your feedback has been submitted successfully. We appreciate you taking the time to help us improve Lumana!</p>
            <button className="primary-btn" onClick={onBack}>
              Back to Settings
            </button>
          </motion.div>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div 
      className="settings-subpage"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
    >
      <div className="subpage-header">
        <button className="back-btn" onClick={onBack}>
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1>Send Feedback</h1>
          <p>Help us improve Lumana</p>
        </div>
      </div>

      <div className="subpage-content">
        {/* Feedback Type */}
        <div className="settings-card">
          <div className="card-header">
            <MessageSquare size={20} />
            <h3>What type of feedback?</h3>
          </div>
          
          <div className="feedback-types">
            {feedbackTypes.map(type => (
              <motion.button
                key={type.id}
                className={`feedback-type-btn ${feedbackType === type.id ? 'active' : ''}`}
                onClick={() => setFeedbackType(type.id)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                style={{ '--type-color': type.color }}
              >
                <type.icon size={20} />
                <span>{type.label}</span>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Rating */}
        <div className="settings-card">
          <div className="card-header">
            <Star size={20} />
            <h3>Rate your experience</h3>
          </div>
          
          <div className="rating-stars">
            {[1, 2, 3, 4, 5].map(star => (
              <motion.button
                key={star}
                className={`star-btn ${rating >= star ? 'filled' : ''}`}
                onClick={() => setRating(star)}
                whileHover={{ scale: 1.2 }}
                whileTap={{ scale: 0.9 }}
              >
                <Star size={32} fill={rating >= star ? '#f59e0b' : 'none'} />
              </motion.button>
            ))}
          </div>
          <p className="rating-label">
            {rating === 0 && 'Click to rate'}
            {rating === 1 && 'Poor 😞'}
            {rating === 2 && 'Fair 😐'}
            {rating === 3 && 'Good 🙂'}
            {rating === 4 && 'Great 😊'}
            {rating === 5 && 'Excellent! 🤩'}
          </p>
        </div>

        {/* Message */}
        <div className="settings-card">
          <div className="card-header">
            <MessageSquare size={20} />
            <h3>Your Message</h3>
          </div>
          
          <form onSubmit={handleSubmit}>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                feedbackType === 'bug' 
                  ? 'Please describe the bug and steps to reproduce it...'
                  : feedbackType === 'suggestion'
                  ? 'What feature would you like to see?'
                  : feedbackType === 'love'
                  ? 'Tell us what you love about Lumana! 💜'
                  : 'Share your thoughts...'
              }
              rows={6}
              className="feedback-textarea"
            />
            
            <button 
              type="submit" 
              className="primary-btn"
              disabled={isSubmitting || !message.trim()}
            >
              {isSubmitting ? (
                <>Sending...</>
              ) : (
                <>
                  <Send size={18} />
                  Send Feedback
                </>
              )}
            </button>
          </form>
        </div>

        {/* Info */}
        <div className="settings-card info-card">
          <p>
            💡 Your feedback helps us make Lumana better for everyone. 
            We read every submission and appreciate your input!
          </p>
        </div>
      </div>
    </motion.div>
  )
}

export default FeedbackPage
