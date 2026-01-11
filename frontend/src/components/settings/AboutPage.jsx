import { motion } from 'framer-motion'
import { 
  ArrowLeft, 
  Info,
  Heart,
  Shield,
  Sparkles,
  Github,
  Twitter,
  Globe,
  Coffee
} from 'lucide-react'
import './SettingsSubpage.css'

function AboutPage({ onBack }) {
  const features = [
    { icon: Sparkles, title: 'AI-Powered', desc: 'Smart assistant that learns and grows with you' },
    { icon: Shield, title: 'Privacy First', desc: 'Your data stays private and secure' },
    { icon: Heart, title: 'Made with Love', desc: 'Built for your personal growth journey' },
  ]

  const links = [
    { icon: Globe, label: 'Website', url: '#' },
    { icon: Github, label: 'GitHub', url: '#' },
    { icon: Twitter, label: 'Twitter', url: '#' },
  ]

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
          <h1>About Lumana</h1>
          <p>Your personal AI companion</p>
        </div>
      </div>

      <div className="subpage-content">
        {/* Logo & Version */}
        <div className="settings-card about-hero">
          <div className="about-logo">
            <span className="logo-icon">✨</span>
            <h2>Lumana</h2>
          </div>
          <p className="about-tagline">Your AI-powered personal growth companion</p>
          <div className="version-info">
            <span className="version">Version 1.0.0</span>
            <span className="build">Build 2024.01</span>
          </div>
        </div>

        {/* Features */}
        <div className="settings-card">
          <div className="card-header">
            <Sparkles size={20} />
            <h3>Features</h3>
          </div>
          
          <div className="features-grid">
            {features.map((feature, i) => (
              <motion.div 
                key={i}
                className="feature-item"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <div className="feature-icon">
                  <feature.icon size={24} />
                </div>
                <h4>{feature.title}</h4>
                <p>{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Links */}
        <div className="settings-card">
          <div className="card-header">
            <Globe size={20} />
            <h3>Connect With Us</h3>
          </div>
          
          <div className="social-links">
            {links.map((link, i) => (
              <a 
                key={i}
                href={link.url}
                className="social-link"
                target="_blank"
                rel="noopener noreferrer"
              >
                <link.icon size={20} />
                <span>{link.label}</span>
              </a>
            ))}
          </div>
        </div>

        {/* Credits */}
        <div className="settings-card">
          <div className="card-header">
            <Heart size={20} />
            <h3>Credits</h3>
          </div>
          
          <div className="credits-content">
            <p>
              Lumana is built with love using modern technologies:
            </p>
            <div className="tech-stack">
              <span className="tech-badge">React</span>
              <span className="tech-badge">Node.js</span>
              <span className="tech-badge">PostgreSQL</span>
              <span className="tech-badge">Framer Motion</span>
              <span className="tech-badge">OpenAI</span>
            </div>
          </div>
        </div>

        {/* Support */}
        <div className="settings-card">
          <div className="card-header">
            <Coffee size={20} />
            <h3>Support Development</h3>
          </div>
          <p className="card-description">
            If you enjoy using Lumana, consider supporting its development!
          </p>
          <button className="primary-btn support-btn">
            <Coffee size={18} />
            Buy Me a Coffee
          </button>
        </div>

        {/* Legal */}
        <div className="settings-card">
          <div className="card-header">
            <Info size={20} />
            <h3>Legal</h3>
          </div>
          
          <div className="legal-links">
            <a href="#" className="legal-link">Terms of Service</a>
            <a href="#" className="legal-link">Privacy Policy</a>
            <a href="#" className="legal-link">Cookie Policy</a>
            <a href="#" className="legal-link">Licenses</a>
          </div>
          
          <p className="copyright">
            © 2024 Lumana. All rights reserved.
          </p>
        </div>
      </div>
    </motion.div>
  )
}

export default AboutPage
