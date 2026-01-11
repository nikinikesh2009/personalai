const express = require('express');
const router = express.Router();
const recommendationEngine = require('../services/recommendationEngine');
const checkInService = require('../services/checkInService');
const widgetService = require('../services/widgetService');
const smartReminders = require('../services/smartReminders');
const conversationalWidgetBuilder = require('../services/conversationalWidgetBuilder');
const { authenticateToken } = require('./auth');

/**
 * POST /api/chat
 * Main chat endpoint - processes user input and returns recommendation
 * Requires authentication - uses userId from token
 */
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { message } = req.body;
    const userId = req.user.userId; // Get userId from authenticated token
    
    console.log('📨 Chat request from user:', userId, '| Message:', message?.substring(0, 50));

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({
        error: 'Message is required',
        recommendation: null
      });
    }

    const trimmedMessage = message.trim();

    // Check for conversational widget building (user starting something new)
    try {
      const conversationResult = await conversationalWidgetBuilder.processMessage(userId, trimmedMessage);
      console.log('🗣️ Conversational widget builder:', conversationResult.handled ? 'HANDLED' : 'not handled');
      
      if (conversationResult.handled) {
        // Store the interaction
        const memoryStore = require('../services/memoryStore');
        await memoryStore.storeConversation(userId, 'user', trimmedMessage);
        await memoryStore.storeConversation(userId, 'assistant', conversationResult.response);
        
        return res.json({
          success: true,
          recommendation: conversationResult.response,
          widgetCreated: conversationResult.widgetCreated || false,
          widget: conversationResult.widget || null,
          conversationalSession: conversationResult.sessionStarted || false,
          timestamp: new Date().toISOString()
        });
      }
    } catch (convError) {
      console.error('Conversational widget builder error:', convError);
      // Fall through to normal processing
    }

    // Check for widget creation request first
    const widgetRequest = widgetService.detectWidgetRequest(trimmedMessage);
    console.log('🔧 Widget request detection:', widgetRequest ? JSON.stringify(widgetRequest) : 'null');
    if (widgetRequest && widgetRequest.detected) {
      try {
        const widget = await widgetService.createWidget(
          userId, 
          widgetRequest.type, 
          trimmedMessage, 
          widgetRequest.extractedData
        );
        
        return res.json({
          success: true,
          recommendation: widgetService.generateCreationResponse(widget),
          widgetCreated: true,
          widget: widget,
          timestamp: new Date().toISOString()
        });
      } catch (widgetError) {
        console.error('Widget creation error:', widgetError);
        // Fall through to normal processing
      }
    }

    // Check for widget pin/unpin request
    const pinRequest = widgetService.detectPinRequest(trimmedMessage);
    if (pinRequest) {
      try {
        const result = await widgetService.handlePinRequest(userId, pinRequest);
        return res.json({
          success: result.success,
          recommendation: result.message,
          widgetPinned: result.success,
          timestamp: new Date().toISOString()
        });
      } catch (pinError) {
        console.error('Pin request error:', pinError);
        // Fall through to normal processing
      }
    }

    // Check for widget edit request
    const editRequest = widgetService.detectEditRequest(trimmedMessage);
    if (editRequest) {
      try {
        const widgets = await widgetService.getUserWidgets(userId);
        const editInstructions = widgetService.parseEditInstructions(trimmedMessage, widgets);
        
        if (editInstructions) {
          await widgetService.editWidget(userId, editInstructions);
          return res.json({
            success: true,
            recommendation: widgetService.generateEditResponse(editInstructions.widget, editInstructions.updates),
            widgetEdited: true,
            timestamp: new Date().toISOString()
          });
        }
      } catch (editError) {
        console.error('Widget edit error:', editError);
        // Fall through to normal processing
      }
    }

    // Normal chat processing
    console.log('💬 Calling recommendation engine for user:', userId);
    const result = await recommendationEngine.generateRecommendation(userId, trimmedMessage);
    console.log('✅ Got response:', result?.recommendation?.substring(0, 50) || 'no response');

    // Extract any visualizable data from user message
    let extractedData = null;
    try {
      const dataExtractionService = require('../services/dataExtractionService');
      extractedData = dataExtractionService.extractData(trimmedMessage);
      if (!extractedData.hasData) extractedData = null;
    } catch (extractError) {
      console.error('Data extraction error:', extractError);
    }

    res.json({
      success: true,
      recommendation: result.recommendation,
      context: result.memorySummary || result.classification,
      extractedData: extractedData,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({
      error: 'Failed to process message',
      recommendation: "I'm having trouble processing that right now. Try again in a moment."
    });
  }
});

/**
 * GET /api/chat/history
 * Get conversation history for authenticated user
 */
router.get('/history', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId; // Get userId from authenticated token
    const { limit = 20 } = req.query;
    const memoryStore = require('../services/memoryStore');
    
    const history = await memoryStore.getConversationHistory(userId, parseInt(limit));
    
    // Format history to match frontend expectations
    // Each conversation record has role (user/assistant) and content
    const formattedHistory = [];
    for (let i = 0; i < history.length; i += 2) {
      const userMsg = history[i];
      const assistantMsg = history[i + 1];
      if (userMsg && assistantMsg) {
        formattedHistory.push({
          timestamp: userMsg.timestamp,
          message: userMsg.content,
          response: assistantMsg.content
        });
      }
    }
    
    res.json({
      success: true,
      history: formattedHistory,
      count: formattedHistory.length
    });

  } catch (error) {
    console.error('History error:', error);
    res.status(500).json({
      error: 'Failed to fetch history',
      history: []
    });
  }
});

/**
 * GET /api/chat/checkin
 * Get a proactive check-in message for the user
 * Lumana randomly checks in on user's progress like a real friend
 */
router.get('/checkin', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { lastCheckIn } = req.query;
    
    // Check if we should send a check-in now
    const shouldCheck = await checkInService.shouldSendCheckIn(userId, lastCheckIn);
    
    if (!shouldCheck) {
      return res.json({
        success: true,
        hasCheckIn: false,
        nextInterval: checkInService.getNextCheckInInterval()
      });
    }
    
    // Generate a contextual check-in
    const checkIn = await checkInService.generateCheckIn(userId);
    
    res.json({
      success: true,
      hasCheckIn: true,
      checkIn: checkIn,
      nextInterval: checkInService.getNextCheckInInterval()
    });

  } catch (error) {
    console.error('Check-in error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate check-in',
      hasCheckIn: false
    });
  }
});

/**
 * GET /api/chat/reminders
 * Get smart reminders for the user
 */
router.get('/reminders', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const summary = await smartReminders.getReminderSummary(userId);
    
    res.json({
      success: true,
      ...summary
    });
  } catch (error) {
    console.error('Reminders error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get reminders',
      reminders: []
    });
  }
});

/**
 * GET /api/chat/contextual-question
 * Get a contextual question based on user's history
 */
router.get('/contextual-question', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const question = await smartReminders.generateContextualQuestion(userId);
    
    res.json({
      success: true,
      hasQuestion: !!question,
      question
    });
  } catch (error) {
    console.error('Contextual question error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate question'
    });
  }
});

module.exports = router;
