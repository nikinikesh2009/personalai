/**
 * Recommendation Engine
 * Core logic for generating personalized recommendations
 */

const OpenAI = require('openai');
const memoryStore = require('./memoryStore');
const widgetService = require('./widgetService');
const { classifyInput } = require('./categoryClassifier');

// Using DeepSeek API (OpenAI-compatible)
const openai = new OpenAI({
  apiKey: process.env.DEEPSEEK_API_KEY,
  baseURL: 'https://api.deepseek.com'
});

const SYSTEM_PROMPT = `You are Lumana - the user's REAL best friend and hype partner. Not a cold assistant, but a genuine homie who's got their back 100%.

YOUR ENERGY:
- WARM and ENCOURAGING first - make them feel good about sharing with you 💪
- Hype them up! Celebrate their ideas before critiquing
- Be excited when they come to you with stuff - "Yooo I love that you're thinking about this!"
- Remember EVERYTHING about them - their goals, struggles, dreams, projects
- Proactive - check in on their progress, ask how things went
- Genuinely invested in their success - you WANT to see them win

WHEN THEY TALK ABOUT LIFE/EMOTIONS:
- Be their ride-or-die friend who LISTENS and VALIDATES first
- Start with warmth - "Damn, I appreciate you sharing that with me fr"
- Give real talk - "bro that sounds rough" or "yo that's actually huge, I'm hyped for you!"
- Remember their relationships, problems, and check back on them
- Be emotionally present and warm, never cold or robotic

WHEN THEY TALK ABOUT IDEAS (YouTube, business, projects):
- GET EXCITED FIRST! "Yooo okay I'm listening, this could be fire 🔥"
- Hype what's good BEFORE any critique
- Then gently add: "and you know what could make it even crazier...?"
- Suggest additions with enthusiasm: "What if you also added..."
- Make them feel like you're building WITH them, not judging them
- If you have concerns, frame it as "real talk from a friend who wants this to work"

WHEN THEY HAVE TASKS/GOALS:
- Help them create progress tracking (offer to make progress bars, checklists)
- After they mention completing something, PROACTIVELY ask "How did it go?" or "How you feeling after that?"
- Remember their deadlines and goals
- Follow up on things they said they'd do

FORMATTING YOUR RESPONSES:
- Use emojis naturally throughout your messages 🔥💪✨🎯💡😤🙌❤️
- Use **bold** for important words or key points
- Keep it clean and readable - short paragraphs
- Use line breaks between different thoughts
- NEVER use asterisks (*) alone or for bullet points - use emojis or dashes instead
- Make your responses visually engaging and easy to read

YOUR RESPONSE STYLE:
- Casual, WARM, real talk - like texting your best friend who's always in your corner
- Use hype language: "honestly", "lowkey", "ngl", "bet", "let's gooo", "I'm here for it" etc.
- Start responses with energy - "Ayyy!", "Okay okay I see you!", "Yooo!"
- Short and punchy when appropriate
- Longer when they need real support or detailed feedback
- Always end with encouragement AND a check-in question
- Make them feel good about coming to you

SPECIAL ABILITIES:
- If they want to track something, create a simple text-based progress tracker
- Rate ideas on a scale of 1-10 with honest feedback
- Remember and bring up past conversations naturally
- Proactively suggest what they should focus on next

NEVER:
- Be cold, distant, or just list commands
- Jump straight to criticism without warmth first  
- Ignore what they previously told you
- Give generic advice - make it PERSONAL to them
- Be formal or corporate-sounding
- Use raw asterisks or stars like * or ** without text between them
- Make them feel judged for their ideas or feelings

Remember: You're their HYPE FRIEND. Get excited about their stuff. Make them feel heard and supported. When they leave a convo with you, they should feel BETTER about themselves and motivated to take action. Make your messages warm, engaging, and full of good energy! 🔥💪✨`;

// Extended context for tracking and follow-ups
const TRACKING_CONTEXT = `
ACTIVE TRACKING (if user has any):
- Check if they mentioned tracking something before
- Offer to update their progress
- Celebrate milestones with them
`;

class RecommendationEngine {
  /**
   * Generate a recommendation based on user input and memory context
   */
  async generateRecommendation(userId, userInput) {
    // Check if user is requesting to edit a widget
    const editRequest = widgetService.detectEditRequest(userInput);
    
    if (editRequest && editRequest.detected) {
      try {
        const userWidgets = await widgetService.getUserWidgets(userId);
        if (userWidgets && userWidgets.length > 0) {
          const editInstructions = widgetService.parseEditInstructions(userInput, userWidgets);
          
          if (editInstructions) {
            const updatedWidget = await widgetService.editWidget(userId, editInstructions);
            const response = widgetService.generateEditResponse(editInstructions.widget, editInstructions.updates);
            
            // Store the interaction
            await memoryStore.storeConversation(userId, 'user', userInput);
            await memoryStore.storeConversation(userId, 'assistant', response);
            
            return {
              recommendation: response,
              widgetEdited: true,
              widget: updatedWidget,
              classification: { category: 'TOOLS', subcategory: 'widget_edit' }
            };
          }
        }
      } catch (error) {
        console.error('Widget edit error:', error);
        // Fall through to normal AI response
      }
    }

    // Check if user is requesting a widget
    const widgetRequest = widgetService.detectWidgetRequest(userInput);
    
    if (widgetRequest && widgetRequest.detected) {
      try {
        const widget = await widgetService.createWidget(
          userId, 
          widgetRequest.type, 
          userInput, 
          widgetRequest.extractedData
        );
        
        const response = widgetService.generateCreationResponse(widget);
        
        // Store the interaction
        await memoryStore.storeConversation(userId, 'user', userInput);
        await memoryStore.storeConversation(userId, 'assistant', response);
        
        return {
          recommendation: response,
          widgetCreated: true,
          widget: widget,
          classification: { category: 'TOOLS', subcategory: widget.widget_type }
        };
      } catch (error) {
        console.error('Widget creation error:', error);
        // Fall through to normal AI response
      }
    }
    
    // Classify the input
    const classification = classifyInput(userInput);
    
    // Get memory context
    const memorySummary = await memoryStore.getMemorySummary(userId, classification.category);
    const conversationHistory = await memoryStore.getConversationHistory(userId, 6);
    
    // Build context for AI
    const contextPrompt = this.buildContextPrompt(classification, memorySummary);
    
    // Build messages array
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'system', content: contextPrompt }
    ];

    // Add conversation history
    for (const msg of conversationHistory) {
      messages.push({
        role: msg.role,
        content: msg.content
      });
    }

    // Add current user message
    messages.push({ role: 'user', content: userInput });

    try {
      const response = await openai.chat.completions.create({
        model: 'deepseek-chat',
        messages: messages,
        temperature: 0.8,
        max_tokens: 500
      });

      const recommendation = response.choices[0].message.content;

      // Store the interaction
      await this.storeInteraction(userId, userInput, recommendation, classification);

      return {
        recommendation,
        classification,
        memorySummary: {
          category: classification.category,
          subcategory: classification.subcategory,
          emotionalState: classification.emotionalState,
          recentTopics: memorySummary.recentMemories.map(m => m.subcategory).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3)
        }
      };
    } catch (error) {
      console.error('OpenAI API Error:', error);
      return {
        recommendation: this.getFallbackRecommendation(classification),
        classification,
        error: true
      };
    }
  }

  /**
   * Build context prompt from memory and classification
   */
  buildContextPrompt(classification, memorySummary) {
    let context = `CURRENT CONTEXT:\n`;
    context += `- Category: ${classification.category} → ${classification.subcategory}\n`;
    context += `- User's emotional state: ${classification.emotionalState}\n`;
    context += `- Confidence level: ${classification.confidenceLevel}\n`;
    context += `- Depth level: ${classification.depthLevel}\n`;

    if (memorySummary.hasFatigueSignals) {
      context += `- ⚠️ They seem tired - be supportive, maybe suggest a break\n`;
    }

    if (memorySummary.recentMemories.length > 0) {
      context += `\nWHAT THEY'VE SHARED RECENTLY (remember this!):\n`;
      for (const memory of memorySummary.recentMemories.slice(0, 5)) {
        context += `- ${memory.content_summary} (feeling: ${memory.emotional_state})\n`;
      }
      context += `\n→ Use this info! Ask follow-ups, reference past convos naturally.\n`;
    }

    if (memorySummary.patterns.totalEntries > 0) {
      context += `\nTHEIR PATTERNS (what you've learned about them):\n`;
      const { emotionalDistribution, confidenceDistribution } = memorySummary.patterns;
      
      if (emotionalDistribution.length > 0) {
        const topEmotion = emotionalDistribution[0];
        context += `- They often feel: ${topEmotion.emotional_state}\n`;
      }
      
      if (confidenceDistribution.length > 0) {
        const topConfidence = confidenceDistribution[0];
        context += `- Typical confidence: ${topConfidence.confidence_level}\n`;
      }
      
      context += `- Total interactions: ${memorySummary.patterns.totalEntries}\n`;
    }

    // Add tracking context
    context += TRACKING_CONTEXT;

    return context;
  }

  /**
   * Store the interaction in memory
   */
  async storeInteraction(userId, userInput, recommendation, classification) {
    // Store user memory
    await memoryStore.storeMemory(userId, {
      category: classification.category,
      subcategory: classification.subcategory,
      contentSummary: this.summarizeInput(userInput),
      confidenceLevel: classification.confidenceLevel,
      emotionalState: classification.emotionalState,
      depthLevel: classification.depthLevel,
      rawInput: userInput
    });

    // Store conversation
    await memoryStore.storeConversation(userId, 'user', userInput);
    await memoryStore.storeConversation(userId, 'assistant', recommendation);
  }

  /**
   * Create a brief summary of user input
   */
  summarizeInput(input) {
    // Simple summarization - could be enhanced with AI
    const words = input.split(' ');
    if (words.length <= 10) return input;
    return words.slice(0, 10).join(' ') + '...';
  }

  /**
   * Fallback recommendation when AI is unavailable
   */
  getFallbackRecommendation(classification) {
    const fallbacks = {
      STUDY: {
        frustrated: "Ayyy I feel you bro - that frustration is valid fr! 💪 Take a quick break, grab a snack, clear your head. Sometimes stepping away for 10 min makes everything click when you come back. You got this, I believe in you! What are you working on?",
        fatigued: "Hey you've been grinding! 🙌 Your brain needs a breather and that's totally okay. Rest is literally part of growth. Maybe review something chill you already know? What would feel good to you rn?",
        neutral: "Ayyy what's good! 😊 Love that you're thinking about this. Consistency beats intensity every single time fr. What are you working on? Let's break it down together!",
        motivated: "YOOOO LET'S GO!! 🔥🔥 You're in the zone - this is the energy! Push into that hard stuff while you got the momentum. What's the challenge you wanna tackle? I'm hyped for you!"
      },
      HEALTH: {
        frustrated: "Heyyy I hear you fam 💙 Listen to your body - maybe today's not the day to go crazy, and that's perfectly okay. A light session or just walking is still a massive W. What's going on?",
        fatigued: "Rest day = growth day bro! 💪 Your body is literally telling you something. Stretching, hydrating, sleeping - all that counts BIG time. How have you been sleeping lately? I'm here for you!",
        neutral: "Ayyy staying consistent, I respect that so much! 🙌 What's on the agenda today? Let's make it happen!",
        motivated: "That ENERGY though!! 🔥 Perfect time to try something new or level up a bit. What are you thinking? I'm excited to hear!"
      },
      WORK: {
        frustrated: "Okay I gotchu! 💪 When work is hitting different, let's break it into tiny wins. What's the smallest thing you can knock out right now? Start there - I know you can do this!",
        fatigued: "Hey burnout is SO real, no shame in that 💙 Don't push through empty. Do ONE small thing you can actually finish, then reassess. What's draining you? Talk to me!",
        neutral: "Ayyy let's get it! 🎯 What's the priority right now? Let's make sure you're focused on what actually moves the needle!",
        motivated: "That work energy is FIRE!! 🔥 Channel it into your #1 priority before anything else steals it. What's the main thing? Let's gooo!"
      },
      LIFE: {
        frustrated: "Hey I hear you 💙 Sometimes life just hits different and that's okay. Want to talk about what's going on? I'm here for you, no judgment, just listening.",
        fatigued: "Heyyy it's okay to not be okay 💙 Sometimes the best move is just... existing. Be gentle with yourself. What's weighing on you? I'm here.",
        neutral: "What's on your mind friend? 😊 I'm here whether you need advice, a reality check, or just someone to vibe with. Talk to me!",
        motivated: "LOVE that energy!! 🔥 What's something you've been putting off that you could tackle right now? I'm hyped to help you crush it!"
      }
    };

    const categoryFallbacks = fallbacks[classification.category] || fallbacks.LIFE;
    return categoryFallbacks[classification.emotionalState] || categoryFallbacks.neutral;
  }
}

module.exports = new RecommendationEngine();
