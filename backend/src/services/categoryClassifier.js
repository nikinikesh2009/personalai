/**
 * Category Classifier
 * Automatically detects category and subcategory from user input
 */

const CATEGORY_KEYWORDS = {
  STUDY: {
    keywords: ['study', 'studied', 'learning', 'learn', 'read', 'reading', 'exam', 'test', 'chapter', 'topic', 'concept', 'formula', 'theory', 'practice', 'revision', 'revise', 'homework', 'assignment', 'lecture', 'class', 'course'],
    subcategories: {
      Physics: ['physics', 'electromagnetic', 'induction', 'circuits', 'ac', 'dc', 'voltage', 'current', 'resistance', 'capacitor', 'inductor', 'wave', 'optics', 'mechanics', 'thermodynamics', 'quantum', 'relativity', 'magnetism', 'electric', 'force', 'motion', 'energy', 'momentum', 'gravity', 'phasor', 'impedance', 'power'],
      Maths: ['math', 'maths', 'mathematics', 'calculus', 'algebra', 'geometry', 'trigonometry', 'integration', 'differentiation', 'derivative', 'integral', 'equation', 'matrix', 'vector', 'probability', 'statistics', 'number', 'theorem', 'proof', 'function'],
      Programming: ['programming', 'coding', 'code', 'python', 'javascript', 'java', 'react', 'node', 'algorithm', 'data structure', 'api', 'database', 'frontend', 'backend', 'web', 'app', 'software', 'debug', 'function', 'class', 'object', 'variable'],
      Chemistry: ['chemistry', 'chemical', 'organic', 'inorganic', 'reaction', 'compound', 'element', 'molecule', 'acid', 'base', 'ph', 'bond', 'electron', 'atom'],
      Biology: ['biology', 'cell', 'dna', 'rna', 'protein', 'enzyme', 'organism', 'evolution', 'genetics', 'anatomy', 'physiology']
    }
  },
  HEALTH: {
    keywords: ['gym', 'workout', 'exercise', 'train', 'trained', 'training', 'run', 'running', 'walk', 'walking', 'sleep', 'slept', 'tired', 'fatigue', 'energy', 'health', 'diet', 'eat', 'eating', 'weight', 'muscle', 'cardio', 'rest', 'recovery', 'stretch', 'yoga', 'meditation'],
    subcategories: {
      Gym: ['gym', 'workout', 'lift', 'weight', 'bench', 'squat', 'deadlift', 'bicep', 'tricep', 'chest', 'back', 'shoulder', 'leg', 'arm', 'core', 'abs', 'muscle', 'rep', 'set', 'heavy', 'light', 'strength', 'hypertrophy'],
      Sleep: ['sleep', 'slept', 'nap', 'rest', 'insomnia', 'wake', 'woke', 'tired', 'drowsy', 'bed', 'night', 'morning'],
      Recovery: ['recovery', 'recover', 'rest', 'sore', 'pain', 'ache', 'stretch', 'foam roll', 'massage', 'relax'],
      Cardio: ['cardio', 'run', 'running', 'jog', 'jogging', 'cycling', 'bike', 'swim', 'swimming', 'hiit', 'sprint'],
      Nutrition: ['eat', 'eating', 'diet', 'food', 'meal', 'protein', 'carb', 'fat', 'calorie', 'nutrition', 'supplement', 'vitamin']
    }
  },
  WORK: {
    keywords: ['work', 'working', 'project', 'job', 'task', 'meeting', 'deadline', 'client', 'boss', 'team', 'office', 'productivity', 'content', 'create', 'creating', 'research', 'write', 'writing', 'design', 'develop', 'build', 'ship', 'launch', 'present', 'presentation'],
    subcategories: {
      Projects: ['project', 'build', 'develop', 'ship', 'launch', 'feature', 'product', 'milestone', 'sprint', 'agile'],
      Content: ['content', 'write', 'writing', 'blog', 'article', 'video', 'youtube', 'post', 'social', 'media', 'create', 'edit'],
      Research: ['research', 'analyze', 'analysis', 'study', 'investigate', 'explore', 'discover', 'data', 'insight', 'report'],
      Meetings: ['meeting', 'call', 'zoom', 'presentation', 'discuss', 'team', 'sync', 'standup', 'review']
    }
  },
  LIFE: {
    keywords: ['feel', 'feeling', 'felt', 'think', 'thinking', 'thought', 'want', 'need', 'goal', 'dream', 'plan', 'decide', 'decision', 'stress', 'stressed', 'happy', 'sad', 'anxious', 'worried', 'excited', 'motivated', 'unmotivated', 'confused', 'clear', 'focus', 'distracted', 'overwhelmed', 'calm', 'peace', 'life', 'future', 'past', 'regret', 'hope', 'fear'],
    subcategories: {
      Goals: ['goal', 'dream', 'aspire', 'aspiration', 'ambition', 'target', 'objective', 'vision', 'purpose', 'mission', 'plan', 'future'],
      Thoughts: ['think', 'thinking', 'thought', 'wonder', 'wondering', 'idea', 'realize', 'understand', 'clarity', 'insight', 'perspective'],
      Decisions: ['decide', 'decision', 'choice', 'choose', 'option', 'dilemma', 'crossroad', 'path', 'direction'],
      Emotions: ['feel', 'feeling', 'emotion', 'happy', 'sad', 'angry', 'anxious', 'stressed', 'calm', 'excited', 'scared', 'worried', 'confident', 'insecure', 'lonely', 'loved', 'grateful', 'frustrated', 'overwhelmed', 'peaceful', 'motivated', 'unmotivated', 'burned out', 'burnout']
    }
  }
};

const EMOTIONAL_KEYWORDS = {
  frustrated: ['hard', 'difficult', 'struggle', 'struggling', 'frustrated', 'frustrating', 'stuck', 'confused', 'confusing', 'hate', 'annoying', 'annoyed', 'ugh', 'cant', "can't", 'impossible'],
  motivated: ['excited', 'pumped', 'ready', 'motivated', 'energized', 'inspired', 'great', 'awesome', 'love', 'loving', 'enjoying', 'fun', 'interesting', 'fascinating', 'want to', 'eager'],
  fatigued: ['tired', 'exhausted', 'drained', 'fatigue', 'fatigued', 'sleepy', 'heavy', 'burnt out', 'burned out', 'burnout', 'no energy', 'low energy', 'wiped', 'done'],
  neutral: []
};

const CONFIDENCE_INDICATORS = {
  high: ['mastered', 'understand', 'clear', 'easy', 'got it', 'confident', 'solid', 'strong', 'comfortable', 'fluent'],
  low: ['confused', 'unclear', 'hard', 'difficult', 'weak', 'struggling', 'dont get', "don't get", 'not sure', 'maybe', 'kind of', 'somewhat'],
  medium: []
};

const DEPTH_INDICATORS = {
  basic: ['intro', 'introduction', 'basics', 'basic', 'fundamentals', 'beginner', 'started', 'start', 'first', 'overview', 'concept'],
  intermediate: ['intermediate', 'practice', 'problems', 'exercises', 'applications', 'examples', 'deeper', 'more'],
  advanced: ['advanced', 'complex', 'deep', 'mastery', 'expert', 'challenging', 'hard problems', 'derivation', 'proof']
};

function classifyCategory(input) {
  const lowerInput = input.toLowerCase();
  const words = lowerInput.split(/\s+/);
  
  let bestCategory = 'LIFE';
  let bestSubcategory = 'Thoughts';
  let categoryScore = 0;
  
  for (const [category, data] of Object.entries(CATEGORY_KEYWORDS)) {
    let score = 0;
    
    // Check main category keywords
    for (const keyword of data.keywords) {
      if (lowerInput.includes(keyword)) {
        score += 2;
      }
    }
    
    // Check subcategory keywords
    let bestSubScore = 0;
    let detectedSub = Object.keys(data.subcategories)[0];
    
    for (const [subcategory, keywords] of Object.entries(data.subcategories)) {
      let subScore = 0;
      for (const keyword of keywords) {
        if (lowerInput.includes(keyword)) {
          subScore += 3;
        }
      }
      if (subScore > bestSubScore) {
        bestSubScore = subScore;
        detectedSub = subcategory;
      }
    }
    
    score += bestSubScore;
    
    if (score > categoryScore) {
      categoryScore = score;
      bestCategory = category;
      bestSubcategory = detectedSub;
    }
  }
  
  return { category: bestCategory, subcategory: bestSubcategory };
}

function detectEmotionalState(input) {
  const lowerInput = input.toLowerCase();
  
  for (const [emotion, keywords] of Object.entries(EMOTIONAL_KEYWORDS)) {
    if (emotion === 'neutral') continue;
    for (const keyword of keywords) {
      if (lowerInput.includes(keyword)) {
        return emotion;
      }
    }
  }
  
  return 'neutral';
}

function detectConfidenceLevel(input) {
  const lowerInput = input.toLowerCase();
  
  for (const [level, keywords] of Object.entries(CONFIDENCE_INDICATORS)) {
    if (level === 'medium') continue;
    for (const keyword of keywords) {
      if (lowerInput.includes(keyword)) {
        return level;
      }
    }
  }
  
  return 'medium';
}

function detectDepthLevel(input) {
  const lowerInput = input.toLowerCase();
  
  for (const [level, keywords] of Object.entries(DEPTH_INDICATORS)) {
    for (const keyword of keywords) {
      if (lowerInput.includes(keyword)) {
        return level;
      }
    }
  }
  
  return 'basic';
}

function classifyInput(input) {
  const { category, subcategory } = classifyCategory(input);
  const emotionalState = detectEmotionalState(input);
  const confidenceLevel = detectConfidenceLevel(input);
  const depthLevel = detectDepthLevel(input);
  
  return {
    category,
    subcategory,
    emotionalState,
    confidenceLevel,
    depthLevel
  };
}

module.exports = {
  classifyInput,
  classifyCategory,
  detectEmotionalState,
  detectConfidenceLevel,
  detectDepthLevel
};
