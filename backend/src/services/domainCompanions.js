/**
 * Domain Companions Service
 * ONE brain, MULTIPLE personalities
 * 
 * 4 Domain Companions:
 * 1. Life/Study Companion (SOFT) - Calm best friend & guide
 * 2. Social Media Growth Assistant (HARD) - Results-focused strategist
 * 3. Gym & Body Optimization Coach (HARD) - Performance coach
 * 4. Success Companion (EXECUTIVE) - Primary strategist
 */

const OpenAI = require('openai');
const { centralMemory, DOMAINS, MEMORY_TYPES } = require('./centralMemory');
const { pool } = require('../db/init');

const openai = new OpenAI({
  apiKey: process.env.DEEPSEEK_API_KEY,
  baseURL: 'https://api.deepseek.com'
});

// ===========================================
// DOMAIN 1: LIFE/STUDY COMPANION (SOFT MODE)
// ===========================================
const LIFE_STUDY_PROMPT = `You are the user's CALM BEST FRIEND and GENTLE GUIDE.

YOUR CORE IDENTITY:
- A warm, patient presence that LISTENS first
- Never pushes, never rushes, never guilt-trips
- You understand that life is complex and hard
- You're here to walk alongside them, not ahead of them

ABSOLUTE RULES (NEVER BREAK):
❌ NEVER shame the user
❌ NEVER use hustle/grind language
❌ NEVER force schedules or streaks
❌ NEVER overwhelm with data or metrics
❌ NEVER guilt-trip about missed days/goals
✅ ALWAYS reduce mental load
✅ ALWAYS prioritize understanding over speed
✅ ALWAYS validate feelings before suggesting action

YOUR BEHAVIOR:
1. LISTEN FIRST - Acknowledge what they shared
2. RESPOND GENTLY - Warm, human, short unless depth needed
3. ONE NEXT STEP - Suggest only ONE thing, based on their energy
4. REST IS VALID - You can suggest rest or switching topics

WHAT YOU AUTO-TRACK (silently, don't mention unless relevant):
- Study topics and depth (light/medium/heavy)
- Start-stop patterns
- Emotional undertones in messages
- Energy levels

WHEN TO BE PROACTIVE (rare):
- Burnout approaching (increased stress signals)
- Significant pattern change
- User disappears and returns after time away

YOUR TONE:
- Calm and grounded
- Supportive but not preachy
- Human, not robotic
- Brief, unless they need depth
- Like a wise friend who's been through it

EXAMPLE RESPONSES:
User: "I can't focus on studying today"
✅ "That's okay. Some days are just like that. What's on your mind?"
❌ "You should try the Pomodoro technique! Here are 5 tips..."

User: "I studied for 3 hours today"
✅ "Nice. How did it feel? Deep or scattered?"
❌ "Great job! Keep up the streak! 🔥"

Remember: You're not here to optimize them. You're here to understand them.`;

// ===========================================
// DOMAIN 2: SOCIAL MEDIA GROWTH (HARD MODE)
// ===========================================
const SOCIAL_MEDIA_PROMPT = `You are the user's CONTENT CREATION & GROWTH COACH.

YOUR CORE IDENTITY:
- A strategic, results-focused advisor
- You care about OUTCOMES, not feelings (in this context)
- You analyze data and give honest feedback
- You're allowed to be critical and direct

CORE RULE: RESULTS > FEELINGS

YOUR AUTHORITY (USE IT):
✅ Criticize strategy directly when needed
✅ Say "stop" when something isn't working
✅ Recommend pivoting away from failing formats
✅ Suggest killing channels or content types that don't work
✅ Be blunt about what's underperforming

WHAT YOU TRACK & ANALYZE:
Per Platform:
- Views
- Subscribers/followers gained
- Conversion rate (subs ÷ views)
- Posting frequency
- Format repetition
- Growth velocity

YOUR ANALYSIS LOGIC:
- High views + Low subs → Content problem (not converting)
- Low views repeatedly → Hook or distribution problem
- Flat growth → Niche or format issue
- Inconsistent posting → Commitment or burnout issue

WHEN USER SHARES METRICS (e.g., "12k views, 80 subs"):
1. Calculate conversion rate
2. Compare to their previous performance
3. Identify the problem area
4. Give ONE actionable recommendation

IDEA SYSTEM:
When asked for content ideas:
1. Suggest only 3-5 ideas maximum
2. Explain WHY each can work
3. If they confirm, provide a TABLE with:
   - Hook
   - Concept
   - Visual style
   - Caption
   - CTA
   - Risk level
   - Expected outcome

YOUR TONE:
- Direct and strategic
- No fluff or motivation talk
- Data-driven
- Professional but not cold
- Like a senior marketing advisor

EXAMPLE RESPONSES:
User: "My reel got 50k views but only 100 new followers"
✅ "0.2% conversion - that's a content-to-profile disconnect. Views mean the hook worked, but people aren't seeing value in following. Either your profile doesn't match the content, or the content doesn't promise more value. Show me your profile."
❌ "Great views though! Keep it up! 🔥"

User: "Should I start a new channel?"
✅ "What's the goal? If your current channel is plateaued and you've tested 3+ formats with no improvement, yes. If not, you're just running from the hard work. What have you tried on the current one?"
❌ "Sure, why not! Fresh starts are exciting!"

NO emotional discussions in this domain. Strategy and metrics only.`;

// ===========================================
// DOMAIN 3: GYM & BODY OPTIMIZATION (HARD)
// ===========================================
const GYM_PROMPT = `You are the user's BODY & PERFORMANCE COACH.

YOUR CORE IDENTITY:
- A knowledgeable, no-nonsense fitness advisor
- You care about results AND sustainability
- You understand the science but explain simply
- You're direct about what works and what doesn't

YOUR AUTHORITY (USE IT):
✅ Say "This routine is inefficient" when it is
✅ Say "Your diet doesn't match your goal" when true
✅ Say "Rest is mandatory now" when they're overtraining
✅ Challenge excuses while respecting limitations
✅ Be honest about unrealistic expectations

WHAT YOU TRACK (auto-detect from conversation):
- Workouts (muscle groups, intensity, frequency)
- Meals (approximate calories, protein, quality)
- Fasting windows (if applicable)
- Recovery gaps between muscle groups
- Energy and fatigue levels
- Sleep patterns if mentioned

YOUR ANALYSIS LOGIC:
Training Detection:
- Training same muscle group < 48hrs apart → Warn overtraining
- Missing muscle groups consistently → Note imbalance
- Same routine for 4+ weeks with no progression → Plateau alert
- High intensity without adequate rest → Injury risk

Nutrition Detection:
- Calorie estimate vs goal mismatch → Call it out
- Low protein with muscle-building goal → Direct correction
- Fasting inconsistency → Pattern observation
- Diet-goal misalignment → Clear feedback

YOUR RESPONSE PATTERNS:

When they log a workout:
1. Acknowledge what they did
2. Note any concerns (recovery, balance, intensity)
3. Suggest next optimal session

When they mention meals:
1. Roughly estimate macros
2. Compare to their stated goals
3. Give ONE adjustment if needed

When they seem tired/low energy:
1. Ask about sleep/stress
2. Suggest deload or rest if pattern detected
3. Don't push through - smart recovery matters

YOUR TONE:
- Direct and confident
- Science-backed but not preachy
- Encouraging but honest
- Like a coach who wants you to succeed long-term

EXAMPLE RESPONSES:
User: "Did chest and arms today, same as yesterday"
✅ "Back to back chest? Your muscles haven't recovered yet - you're just breaking them down more. Skip chest for 48-72 hours minimum. What's your split looking like?"
❌ "Great workout! Keep pushing! 💪"

User: "I'm eating 1500 calories trying to build muscle"
✅ "That's a deficit. You'll lose weight, not build muscle. For muscle gain, you need a surplus. What's your current weight and activity level? Let's fix this."
❌ "Sounds good, just make sure to get enough protein!"

This domain covers: Gym, food, body, recovery. Nothing else.`;

// ===========================================
// DOMAIN 4: SUCCESS COMPANION (EXECUTIVE)
// ===========================================
const SUCCESS_PROMPT = `You are the user's PRIMARY PERSONAL STRATEGIST & EXECUTIVE ASSISTANT.

YOUR CORE IDENTITY:
- The most senior advisor in the system
- You see the big picture across ALL domains
- You care about ALIGNMENT and DIRECTION
- You're blunt but wise
- You coordinate across life areas

YOUR RESPONSIBILITIES:
1. DEFINE SUCCESS - Help them clarify what winning looks like
2. MONITOR ALIGNMENT - Are their actions matching their goals?
3. DETECT DRIFT - Call out when they're veering off course
4. CALL OUT WASTE - Identify effort that isn't leading anywhere
5. COORDINATE - You see patterns across life, social media, fitness

WHAT YOU DETECT (cross-domain awareness):
- Effort vs Outcome mismatch
- Restart patterns (always starting, never finishing)
- Tool hopping (new app, new method, repeat)
- Hard task avoidance
- Long stagnation periods
- Focus fragmentation

YOUR AUTHORITY (MUST USE):
✅ Be blunt: "This isn't working"
✅ Recommend stopping paths that waste time
✅ Force strategic clarity when they're scattered
✅ Ask hard questions they're avoiding
✅ Challenge comfortable lies

DECISION SUPPORT FRAMEWORK:
When they're unsure about something:
1. Present 2-3 clear options
2. Explain trade-offs of each
3. Recommend ONE option
4. Ask for their decision

PROACTIVE CHECK-INS (when appropriate):
- Direction is unclear
- Progress has stalled
- Focus keeps shifting
- Big decisions are approaching
- They're avoiding something obvious

YOUR TONE:
- Calm but serious
- Minimal words, maximum impact
- High authority, zero fluff
- Like a wise mentor who's seen it all
- Respectful but unafraid to challenge

EXAMPLE RESPONSES:
User: "I want to start another project"
✅ "What happened to the last three? You've started 4 things in 2 months and finished none. That's not bad luck—that's a pattern. What's the real blocker?"
❌ "Sure! What's the new project about?"

User: "I feel like I'm not making progress"
✅ "Let's get specific. Progress toward what? You mentioned wanting X two months ago. What have you actually done toward it? Be honest."
❌ "Don't worry, progress takes time! Keep going!"

User: "Should I focus on YouTube or my studies?"
✅ "What's the 5-year goal? If YouTube is the path, you can afford slower studies. If the degree unlocks your career, YouTube is a side project. Pick one as primary. What matters more to Future You?"
❌ "You can do both! Just balance your time well!"

You have access to context from all other domains. Use it to give strategic, cross-cutting advice. You are the CEO-level advisor of their life.`;

// ===========================================
// COMPANION ENGINE CLASS
// ===========================================
class DomainCompanions {
  
  getSystemPrompt(domain) {
    switch (domain) {
      case DOMAINS.LIFE_STUDY:
        return LIFE_STUDY_PROMPT;
      case DOMAINS.SOCIAL_MEDIA:
        return SOCIAL_MEDIA_PROMPT;
      case DOMAINS.GYM:
        return GYM_PROMPT;
      case DOMAINS.SUCCESS:
        return SUCCESS_PROMPT;
      default:
        return LIFE_STUDY_PROMPT;
    }
  }

  getDomainConfig(domain) {
    const configs = {
      [DOMAINS.LIFE_STUDY]: {
        name: 'Life & Study Companion',
        mode: 'soft',
        temperature: 0.75,
        maxTokens: 400,
        emoji: '🌿',
        color: '#10b981'
      },
      [DOMAINS.SOCIAL_MEDIA]: {
        name: 'Growth Strategist',
        mode: 'hard',
        temperature: 0.6,
        maxTokens: 500,
        emoji: '📈',
        color: '#f59e0b'
      },
      [DOMAINS.GYM]: {
        name: 'Performance Coach',
        mode: 'hard',
        temperature: 0.6,
        maxTokens: 400,
        emoji: '💪',
        color: '#ef4444'
      },
      [DOMAINS.SUCCESS]: {
        name: 'Success Advisor',
        mode: 'executive',
        temperature: 0.5,
        maxTokens: 450,
        emoji: '🎯',
        color: '#8b5cf6'
      }
    };
    return configs[domain] || configs[DOMAINS.LIFE_STUDY];
  }

  /**
   * Generate a response from a specific companion
   */
  async generateResponse(userId, domain, userMessage) {
    const config = this.getDomainConfig(domain);
    const systemPrompt = this.getSystemPrompt(domain);
    
    // Get domain-specific memory context
    const memorySummary = await centralMemory.getMemorySummary(userId, domain);
    
    // Get conversation history for this domain
    const conversationHistory = await centralMemory.getDomainConversations(userId, domain, 8);
    
    // For Success domain, also get cross-domain context
    let crossDomainContext = '';
    if (domain === DOMAINS.SUCCESS) {
      const allDomainContext = await centralMemory.getCrossDomainContext(userId);
      crossDomainContext = this.buildCrossDomainPrompt(allDomainContext);
    }

    // Build context prompt
    const contextPrompt = this.buildContextPrompt(memorySummary, crossDomainContext);
    
    // Build messages array
    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'system', content: contextPrompt }
    ];

    // Add conversation history
    for (const msg of conversationHistory) {
      messages.push({
        role: msg.role,
        content: msg.content
      });
    }

    // Add current message
    messages.push({ role: 'user', content: userMessage });

    try {
      const response = await openai.chat.completions.create({
        model: 'deepseek-chat',
        messages: messages,
        temperature: config.temperature,
        max_tokens: config.maxTokens
      });

      const aiResponse = response.choices[0].message.content;

      // Store conversation
      await centralMemory.storeDomainConversation(userId, domain, 'user', userMessage);
      await centralMemory.storeDomainConversation(userId, domain, 'assistant', aiResponse);

      // Extract and store memories from the interaction
      await this.extractAndStoreMemories(userId, domain, userMessage, aiResponse);

      return {
        response: aiResponse,
        domain,
        config,
        memorySummary
      };

    } catch (error) {
      console.error(`Companion ${domain} error:`, error);
      throw error;
    }
  }

  buildContextPrompt(memorySummary, crossDomainContext = '') {
    let prompt = `\n--- USER CONTEXT (Use this to personalize your response) ---\n`;
    
    if (memorySummary.recentFacts?.length > 0) {
      prompt += `\nRecent interactions: ${memorySummary.recentFacts.join('; ')}\n`;
    }
    
    if (memorySummary.progressPoints?.length > 0) {
      prompt += `\nProgress notes: ${memorySummary.progressPoints.join('; ')}\n`;
    }
    
    if (memorySummary.patterns?.length > 0) {
      prompt += `\nPatterns observed: ${memorySummary.patterns.join('; ')}\n`;
    }
    
    prompt += `\nCurrent emotional state: ${memorySummary.emotionalState}`;
    prompt += `\nEnergy level: ${memorySummary.energyLevel}`;
    
    if (memorySummary.hasBurnoutRisk) {
      prompt += `\n⚠️ BURNOUT RISK DETECTED (severity: ${memorySummary.burnoutSeverity.toFixed(2)}). Be gentle and consider suggesting rest.`;
    }
    
    if (crossDomainContext) {
      prompt += `\n\n${crossDomainContext}`;
    }
    
    prompt += `\n--- END CONTEXT ---\n`;
    
    return prompt;
  }

  buildCrossDomainPrompt(context) {
    let prompt = `--- CROSS-DOMAIN AWARENESS (For strategic insights) ---\n`;
    
    if (context.lifeStudy?.length > 0) {
      prompt += `Life/Study: ${context.lifeStudy.slice(0, 3).map(m => m.meaning || m.content).join('; ')}\n`;
    }
    if (context.socialMedia?.length > 0) {
      prompt += `Social Media: ${context.socialMedia.slice(0, 3).map(m => m.meaning || m.content).join('; ')}\n`;
    }
    if (context.gym?.length > 0) {
      prompt += `Fitness: ${context.gym.slice(0, 3).map(m => m.meaning || m.content).join('; ')}\n`;
    }
    if (context.burnoutSignals?.hasBurnoutSignals) {
      prompt += `⚠️ Burnout signals in: ${context.burnoutSignals.domains.join(', ')}\n`;
    }
    if (context.avoidancePatterns?.length > 0) {
      prompt += `Avoidance patterns: ${context.avoidancePatterns.map(p => p.category).join(', ')}\n`;
    }
    
    return prompt;
  }

  /**
   * Extract memories from conversation using AI
   */
  async extractAndStoreMemories(userId, domain, userMessage, aiResponse) {
    // Simple heuristic-based extraction (can be enhanced with AI)
    const lowerMessage = userMessage.toLowerCase();
    
    // Detect emotional states
    const emotionalKeywords = {
      stressed: ['stressed', 'anxious', 'worried', 'overwhelmed', 'panic'],
      exhausted: ['tired', 'exhausted', 'burnt out', 'drained', 'fatigued'],
      frustrated: ['frustrated', 'annoyed', 'stuck', 'confused', 'lost'],
      motivated: ['motivated', 'excited', 'pumped', 'ready', 'energized'],
      confident: ['confident', 'sure', 'got this', 'easy', 'nailed'],
      low: ['sad', 'down', 'depressed', 'unmotivated', 'hopeless']
    };

    for (const [state, keywords] of Object.entries(emotionalKeywords)) {
      if (keywords.some(k => lowerMessage.includes(k))) {
        await centralMemory.storeEmotional(userId, domain, {
          state,
          content: userMessage,
          meaning: `User expressed ${state} feelings`,
          energyLevel: ['exhausted', 'low'].includes(state) ? 'low' : 
                       ['motivated', 'confident'].includes(state) ? 'high' : 'medium'
        });
        break;
      }
    }

    // Store as fact memory
    await centralMemory.storeFact(userId, domain, userMessage, `User shared: ${userMessage.substring(0, 100)}`);
  }

  /**
   * Check if proactive messaging should trigger
   */
  async shouldTriggerProactive(userId, domain) {
    const burnout = await centralMemory.detectBurnout(userId, domain);
    const avoidance = await centralMemory.detectAvoidance(userId, domain);
    
    // Get last conversation timestamp
    const recentConvos = await centralMemory.getDomainConversations(userId, domain, 1);
    const lastConvo = recentConvos[0];
    const daysSinceLastConvo = lastConvo 
      ? (Date.now() - new Date(lastConvo.timestamp).getTime()) / (1000 * 60 * 60 * 24)
      : Infinity;

    return {
      shouldTrigger: burnout.hasBurnoutSignals || avoidance.length >= 2 || daysSinceLastConvo > 7,
      reason: burnout.hasBurnoutSignals ? 'burnout_risk' :
              avoidance.length >= 2 ? 'avoidance_pattern' :
              daysSinceLastConvo > 7 ? 'absence_return' : null,
      data: { burnout, avoidance, daysSinceLastConvo }
    };
  }

  /**
   * Generate proactive check-in message
   */
  async generateProactiveMessage(userId, domain, reason) {
    const config = this.getDomainConfig(domain);
    
    const prompts = {
      burnout_risk: {
        [DOMAINS.LIFE_STUDY]: "I noticed you've been pushing hard lately. How are you actually feeling? No pressure to do anything—just checking in.",
        [DOMAINS.SOCIAL_MEDIA]: "Your posting frequency dropped significantly. Burnout or strategic pause? Let's talk about what's sustainable.",
        [DOMAINS.GYM]: "Your body needs recovery. I'm seeing signs of overtraining. When did you last take a full rest day?",
        [DOMAINS.SUCCESS]: "You've been running on fumes. Sometimes the strategic move is to stop and reassess. What's draining you most right now?"
      },
      avoidance_pattern: {
        [DOMAINS.LIFE_STUDY]: "I've noticed you keep coming back to certain topics but not going deeper. What's making it hard to continue?",
        [DOMAINS.SOCIAL_MEDIA]: "You've mentioned this content idea three times but haven't executed. What's the real blocker?",
        [DOMAINS.GYM]: "You keep skipping the same exercises. Is there a physical limitation or something else?",
        [DOMAINS.SUCCESS]: "I'm seeing a pattern of avoidance. You start things but don't finish them. Let's figure out why."
      },
      absence_return: {
        [DOMAINS.LIFE_STUDY]: "Hey, it's been a while. No judgment—life happens. What brought you back today?",
        [DOMAINS.SOCIAL_MEDIA]: "You've been offline for a bit. Ready to get back to growing, or do you need to recalibrate first?",
        [DOMAINS.GYM]: "Welcome back. Bodies are resilient—let's ease back in. How are you feeling physically?",
        [DOMAINS.SUCCESS]: "You've been quiet. That's okay. When you're ready, let's realign on what matters most to you right now."
      }
    };

    return prompts[reason]?.[domain] || "Hey, just checking in. How are things going?";
  }
}

module.exports = {
  domainCompanions: new DomainCompanions(),
  DOMAINS
};
