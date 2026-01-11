import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Search, 
  Book, 
  MessageCircle, 
  Mail, 
  ChevronDown, 
  ChevronUp,
  ExternalLink,
  LifeBuoy
} from 'lucide-react'
import './HelpPage.css'

const FAQS = [
  {
    question: "How do I add a new AI Companion?",
    answer: "Currently, you can choose from our pre-configured domains in the AI Companions hub. We're working on a feature to let you create custom companions soon!"
  },
  {
    question: "Is my data private?",
    answer: "Yes, your privacy is our top priority. All your conversations and data are encrypted. We don't sell your personal data to third parties."
  },
  {
    question: "How does the memory system work?",
    answer: "Lumana remembers key details from your conversations to provide more personalized assistance. You can view what has been remembered in the Insights tab."
  },
  {
    question: "Can I delete my account?",
    answer: "Yes, you can request account deletion from the Settings page under 'Privacy & Security'. This will permanently remove all your data."
  }
]

function HelpPage() {
  const [openFaq, setOpenFaq] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index)
  }

  const filteredFaqs = FAQS.filter(faq => 
    faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
    faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <motion.div 
      className="help-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <header className="help-header">
        <div className="help-hero">
          <LifeBuoy size={48} className="hero-icon" />
          <h1>How can we help you?</h1>
          <p>Search our knowledge base or get in touch</p>
          
          <div className="help-search">
            <Search size={20} className="search-icon" />
            <input 
              type="text" 
              placeholder="Search for answers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </header>

      <div className="help-content">
        <section className="faq-section">
          <h2>Frequently Asked Questions</h2>
          <div className="faq-list">
            {filteredFaqs.map((faq, index) => (
              <div key={index} className={`faq-item ${openFaq === index ? 'open' : ''}`}>
                <button className="faq-question" onClick={() => toggleFaq(index)}>
                  <span>{faq.question}</span>
                  {openFaq === index ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>
                <AnimatePresence>
                  {openFaq === index && (
                    <motion.div 
                      className="faq-answer"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                    >
                      <p>{faq.answer}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
            {filteredFaqs.length === 0 && (
              <div className="no-results">
                <p>No results found for "{searchQuery}"</p>
              </div>
            )}
          </div>
        </section>

        <section className="contact-options">
          <h2>Still need help?</h2>
          <div className="options-grid">
            <a href="#" className="option-card">
              <div className="icon-wrapper blue">
                <Book size={24} />
              </div>
              <h3>Documentation</h3>
              <p>Browse detailed guides and tutorials</p>
              <span className="link-text">Visit Docs <ExternalLink size={14} /></span>
            </a>

            <a href="#" className="option-card">
              <div className="icon-wrapper green">
                <MessageCircle size={24} />
              </div>
              <h3>Community Chat</h3>
              <p>Ask questions and share tips with other users</p>
              <span className="link-text">Join Discord <ExternalLink size={14} /></span>
            </a>

            <a href="mailto:support@lumana.ai" className="option-card">
              <div className="icon-wrapper purple">
                <Mail size={24} />
              </div>
              <h3>Email Support</h3>
              <p>Get in touch with our support team</p>
              <span className="link-text">Send Email <ExternalLink size={14} /></span>
            </a>
          </div>
        </section>
      </div>
    </motion.div>
  )
}

export default HelpPage
