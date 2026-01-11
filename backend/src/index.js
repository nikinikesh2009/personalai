require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const passport = require('passport');
const { initDatabase } = require('./db/init');
const { initAuthTables } = require('./db/auth');
const { configurePassport } = require('./config/passport');
const chatRoutes = require('./routes/chat');
const memoryRoutes = require('./routes/memory');
const widgetRoutes = require('./routes/widgets');
const companionRoutes = require('./routes/companions');
const taskRoutes = require('./routes/tasks');
const notificationRoutes = require('./routes/notifications');
const notesRoutes = require('./routes/notes');
const { router: authRoutes } = require('./routes/auth');
const { proactiveScheduler } = require('./services/proactiveScheduler');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3001',
  credentials: true
}));
app.use(express.json());
app.use(passport.initialize());

// Configure OAuth strategies
configurePassport();

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/memory', memoryRoutes);
app.use('/api/widgets', widgetRoutes);
app.use('/api/companions', companionRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/notes', notesRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'Multi-Companion AI OS is running',
    version: '2.0.0',
    companions: ['life_study', 'social_media', 'gym', 'success']
  });
});

// Serve static frontend files in production
const frontendPath = path.join(__dirname, '../../frontend/dist');
app.use(express.static(frontendPath));

// Handle client-side routing - serve index.html for all non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// Initialize database and start server
async function start() {
  try {
    await initDatabase();
    await initAuthTables();
    
    // Start proactive check-in scheduler
    proactiveScheduler.start();
    
    app.listen(PORT, () => {
      console.log(`✨ Lumana running on http://localhost:${PORT}`);
      console.log(`   Frontend: http://localhost:${PORT}`);
      console.log(`   API: http://localhost:${PORT}/api`);
      console.log(`   🔔 Proactive check-ins enabled`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();
