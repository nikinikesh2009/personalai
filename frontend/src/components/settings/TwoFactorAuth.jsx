import { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  ArrowLeft, 
  Key, 
  Smartphone,
  Shield,
  Check,
  Copy,
  RefreshCw,
  AlertTriangle
} from 'lucide-react'
import './SettingsSubpage.css'

function TwoFactorAuth({ onBack }) {
  const [isEnabled, setIsEnabled] = useState(false)
  const [step, setStep] = useState(1) // 1: intro, 2: setup, 3: verify, 4: backup
  const [verificationCode, setVerificationCode] = useState('')
  const [backupCodes, setBackupCodes] = useState([
    'ABCD-EFGH-1234',
    'IJKL-MNOP-5678',
    'QRST-UVWX-9012',
    'YZAB-CDEF-3456',
    'GHIJ-KLMN-7890',
  ])
  const [copied, setCopied] = useState(false)

  const handleEnable2FA = () => {
    setStep(2)
  }

  const handleVerify = () => {
    if (verificationCode.length === 6) {
      setStep(4)
      setIsEnabled(true)
    }
  }

  const handleCopyBackupCodes = () => {
    navigator.clipboard.writeText(backupCodes.join('\n'))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDisable2FA = () => {
    setIsEnabled(false)
    setStep(1)
    setVerificationCode('')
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
          <h1>Two-Factor Authentication</h1>
          <p>Add an extra layer of security to your account</p>
        </div>
      </div>

      <div className="subpage-content">
        {/* Status Card */}
        <div className={`settings-card status-card ${isEnabled ? 'enabled' : ''}`}>
          <div className="status-icon">
            <Shield size={32} />
          </div>
          <div className="status-info">
            <h3>Two-Factor Authentication is {isEnabled ? 'Enabled' : 'Disabled'}</h3>
            <p>
              {isEnabled 
                ? 'Your account is protected with an additional security layer.'
                : 'Enable 2FA to add an extra layer of security to your account.'
              }
            </p>
          </div>
          <div className={`status-badge ${isEnabled ? 'enabled' : 'disabled'}`}>
            {isEnabled ? 'Protected' : 'Not Protected'}
          </div>
        </div>

        {/* Step 1: Introduction */}
        {!isEnabled && step === 1 && (
          <div className="settings-card">
            <div className="card-header">
              <Key size={20} />
              <h3>How it works</h3>
            </div>
            <div className="twofa-intro">
              <div className="intro-step">
                <div className="step-number">1</div>
                <div className="step-content">
                  <h4>Download an authenticator app</h4>
                  <p>Use Google Authenticator, Authy, or any TOTP-compatible app</p>
                </div>
              </div>
              <div className="intro-step">
                <div className="step-number">2</div>
                <div className="step-content">
                  <h4>Scan the QR code</h4>
                  <p>Link your account to the authenticator app</p>
                </div>
              </div>
              <div className="intro-step">
                <div className="step-number">3</div>
                <div className="step-content">
                  <h4>Enter verification code</h4>
                  <p>Confirm setup with a code from your app</p>
                </div>
              </div>
            </div>
            <button className="primary-btn" onClick={handleEnable2FA}>
              <Shield size={18} />
              Enable Two-Factor Authentication
            </button>
          </div>
        )}

        {/* Step 2: QR Code Setup */}
        {!isEnabled && step === 2 && (
          <div className="settings-card">
            <div className="card-header">
              <Smartphone size={20} />
              <h3>Scan QR Code</h3>
            </div>
            <p className="card-description">
              Scan this QR code with your authenticator app
            </p>
            
            <div className="qr-container">
              <div className="qr-placeholder">
                <div className="qr-code">
                  {/* Simulated QR code pattern */}
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="qr-row">
                      {[...Array(8)].map((_, j) => (
                        <div 
                          key={j} 
                          className={`qr-cell ${Math.random() > 0.5 ? 'filled' : ''}`}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
              <p className="manual-code">
                Or enter this code manually: <code>LMNA-XXXX-XXXX-XXXX</code>
              </p>
            </div>
            
            <button className="primary-btn" onClick={() => setStep(3)}>
              Continue
            </button>
          </div>
        )}

        {/* Step 3: Verify */}
        {!isEnabled && step === 3 && (
          <div className="settings-card">
            <div className="card-header">
              <Check size={20} />
              <h3>Verify Setup</h3>
            </div>
            <p className="card-description">
              Enter the 6-digit code from your authenticator app
            </p>
            
            <div className="verification-input">
              <input
                type="text"
                maxLength={6}
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className="code-input"
              />
            </div>
            
            <button 
              className="primary-btn" 
              onClick={handleVerify}
              disabled={verificationCode.length !== 6}
            >
              Verify and Enable
            </button>
          </div>
        )}

        {/* Step 4: Backup Codes (shown after enabling) */}
        {isEnabled && (
          <>
            <div className="settings-card">
              <div className="card-header">
                <Key size={20} />
                <h3>Backup Codes</h3>
              </div>
              <p className="card-description">
                Save these codes in a safe place. You can use them to access your account if you lose your authenticator device.
              </p>
              
              <div className="backup-codes">
                {backupCodes.map((code, i) => (
                  <div key={i} className="backup-code">
                    <code>{code}</code>
                  </div>
                ))}
              </div>
              
              <div className="backup-actions">
                <button className="secondary-btn" onClick={handleCopyBackupCodes}>
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? 'Copied!' : 'Copy Codes'}
                </button>
                <button className="secondary-btn">
                  <RefreshCw size={16} />
                  Generate New Codes
                </button>
              </div>
            </div>

            <div className="settings-card danger-card">
              <div className="card-header">
                <AlertTriangle size={20} />
                <h3>Disable 2FA</h3>
              </div>
              <p className="card-description">
                Disabling two-factor authentication will make your account less secure.
              </p>
              <button className="action-btn danger" onClick={handleDisable2FA}>
                Disable Two-Factor Authentication
              </button>
            </div>
          </>
        )}
      </div>
    </motion.div>
  )
}

export default TwoFactorAuth
