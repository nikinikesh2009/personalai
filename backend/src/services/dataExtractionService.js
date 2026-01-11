/**
 * Data Extraction Service
 * Extracts structured data from user messages for visualization
 * Detects tables, schedules, progress data, and stats
 */

class DataExtractionService {
  /**
   * Extract any visualizable data from a message
   */
  extractData(message) {
    const result = {
      hasData: false,
      visualizations: []
    };

    // Try different extraction methods
    const schedule = this.extractSchedule(message);
    if (schedule) {
      result.hasData = true;
      result.visualizations.push(schedule);
    }

    const progress = this.extractProgress(message);
    if (progress) {
      result.hasData = true;
      result.visualizations.push(progress);
    }

    const stats = this.extractStats(message);
    if (stats) {
      result.hasData = true;
      result.visualizations.push(stats);
    }

    const table = this.extractTable(message);
    if (table) {
      result.hasData = true;
      result.visualizations.push(table);
    }

    return result;
  }

  /**
   * Extract schedule/timeline data from message
   */
  extractSchedule(message) {
    const timePatterns = [
      /(\d{1,2}(?::\d{2})?\s*(?:am|pm|AM|PM)?)\s*[-–:]\s*(.+?)(?:\n|$|,)/g,
      /(?:at\s+)?(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s+(.+?)(?:\n|$|,)/gi
    ];

    const events = [];
    
    for (const pattern of timePatterns) {
      let match;
      const regex = new RegExp(pattern);
      while ((match = regex.exec(message)) !== null) {
        events.push({
          time: match[1].trim(),
          title: match[2].trim().replace(/^[-–:]\s*/, '')
        });
      }
    }

    // Also try to detect day-based schedules
    const dayPattern = /(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s*[-–:]?\s*(.+?)(?:\n|$|,)/gi;
    let dayMatch;
    while ((dayMatch = dayPattern.exec(message)) !== null) {
      events.push({
        time: dayMatch[1].charAt(0).toUpperCase() + dayMatch[1].slice(1).toLowerCase(),
        title: dayMatch[2].trim()
      });
    }

    if (events.length >= 2) {
      return {
        type: 'timeline',
        data: {
          title: 'Schedule',
          events: events.slice(0, 10) // Limit to 10 items
        }
      };
    }

    return null;
  }

  /**
   * Extract progress/goal data from message
   */
  extractProgress(message) {
    // Look for patterns like "5/10", "5 out of 10", "50%", "5 of 10"
    const progressPatterns = [
      /(\d+)\s*(?:\/|out of|of)\s*(\d+)/i,
      /(\d+)\s*%/,
      /completed?\s+(\d+)/i,
      /done\s+(\d+)/i
    ];

    for (const pattern of progressPatterns) {
      const match = message.match(pattern);
      if (match) {
        if (pattern.toString().includes('%')) {
          return {
            type: 'progress',
            data: {
              current: parseInt(match[1]),
              total: 100,
              label: 'Progress'
            }
          };
        } else if (match[2]) {
          return {
            type: 'progress',
            data: {
              current: parseInt(match[1]),
              total: parseInt(match[2]),
              label: this.extractContextLabel(message) || 'Progress'
            }
          };
        }
      }
    }

    return null;
  }

  /**
   * Extract stats/metrics from message
   */
  extractStats(message) {
    const stats = [];
    
    // Common metric patterns
    const metricPatterns = [
      { regex: /(\d+(?:\.\d+)?)\s*hours?/gi, label: 'Hours', icon: '⏱️' },
      { regex: /(\d+(?:\.\d+)?)\s*(?:mins?|minutes?)/gi, label: 'Minutes', icon: '⏰' },
      { regex: /(\d+)\s*days?/gi, label: 'Days', icon: '📅' },
      { regex: /(\d+)\s*(?:pages?|pg)/gi, label: 'Pages', icon: '📖' },
      { regex: /(\d+)\s*(?:chapters?|ch)/gi, label: 'Chapters', icon: '📚' },
      { regex: /(\d+)\s*(?:reps?|repetitions?)/gi, label: 'Reps', icon: '💪' },
      { regex: /(\d+)\s*sets?/gi, label: 'Sets', icon: '🏋️' },
      { regex: /(\d+)\s*(?:kgs?|kilos?)/gi, label: 'Kg', icon: '⚖️' },
      { regex: /(\d+)\s*(?:lbs?|pounds?)/gi, label: 'Lbs', icon: '⚖️' },
      { regex: /(\d+)\s*(?:miles?|mi)/gi, label: 'Miles', icon: '🏃' },
      { regex: /(\d+)\s*(?:km|kilometers?)/gi, label: 'Km', icon: '🏃' },
      { regex: /(\d+)\s*(?:calories?|cal)/gi, label: 'Calories', icon: '🔥' },
      { regex: /(\d+)\s*(?:glasses?|cups?)\s*(?:of\s*)?water/gi, label: 'Water', icon: '💧' },
      { regex: /(\d+)\s*tasks?/gi, label: 'Tasks', icon: '✅' },
      { regex: /(\d+)\s*(?:videos?|vids?)/gi, label: 'Videos', icon: '🎬' },
      { regex: /(\d+)\s*(?:books?)/gi, label: 'Books', icon: '📚' }
    ];

    for (const pattern of metricPatterns) {
      let match;
      while ((match = pattern.regex.exec(message)) !== null) {
        stats.push({
          value: match[1],
          label: pattern.label,
          icon: pattern.icon
        });
      }
      pattern.regex.lastIndex = 0; // Reset regex
    }

    // Deduplicate by label, keeping highest value
    const uniqueStats = [];
    const seenLabels = new Set();
    for (const stat of stats) {
      if (!seenLabels.has(stat.label)) {
        seenLabels.add(stat.label);
        uniqueStats.push(stat);
      }
    }

    if (uniqueStats.length >= 2) {
      return {
        type: 'stats',
        data: {
          stats: uniqueStats.slice(0, 6) // Max 6 stats
        }
      };
    }

    return null;
  }

  /**
   * Extract tabular data from message
   */
  extractTable(message) {
    // Look for patterns like "subject: value" or bullet-point lists
    const lines = message.split('\n');
    const rows = [];
    
    for (const line of lines) {
      // Check for key-value patterns
      const kvMatch = line.match(/^[\s•\-*]*(.+?):\s*(.+)$/);
      if (kvMatch) {
        rows.push([kvMatch[1].trim(), kvMatch[2].trim()]);
      }
      
      // Check for numbered list items
      const numMatch = line.match(/^\s*\d+[\.\)]\s*(.+)$/);
      if (numMatch && !kvMatch) {
        rows.push([rows.length + 1, numMatch[1].trim()]);
      }
    }

    if (rows.length >= 3) {
      // Determine if it's key-value or numbered list
      const isKeyValue = rows.every(r => isNaN(r[0]));
      
      return {
        type: 'table',
        data: {
          headers: isKeyValue ? ['Item', 'Value'] : ['#', 'Item'],
          rows: rows.slice(0, 10),
          title: 'Summary'
        }
      };
    }

    return null;
  }

  /**
   * Extract context label from message for progress
   */
  extractContextLabel(message) {
    const contextPatterns = [
      /(?:for|of|in)\s+(?:my\s+)?(.+?)(?:\s+progress|\s+goal|\s+tracker|$)/i,
      /(.+?)\s+(?:progress|completion|done)/i
    ];

    for (const pattern of contextPatterns) {
      const match = message.match(pattern);
      if (match) {
        let label = match[1].trim();
        // Clean up
        label = label.replace(/^(?:the|my|a|an)\s+/i, '');
        if (label.length > 2 && label.length < 30) {
          return label.charAt(0).toUpperCase() + label.slice(1);
        }
      }
    }

    return null;
  }

  /**
   * Generate a visualization suggestion based on what user is tracking
   */
  suggestVisualization(topic, collectedData) {
    const suggestions = [];

    // Based on topic type
    if (/fitness|workout|gym|exercise|running/i.test(topic)) {
      suggestions.push({
        type: 'bar_chart',
        suggestion: 'Track your weekly workout sessions',
        data: {
          labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          values: [0, 0, 0, 0, 0, 0, 0]
        }
      });
    }

    if (/study|learning|reading/i.test(topic)) {
      suggestions.push({
        type: 'progress_ring',
        suggestion: 'Track your study progress',
        data: {
          current: 0,
          total: collectedData.target || 100
        }
      });
    }

    if (/habit|daily|routine/i.test(topic)) {
      suggestions.push({
        type: 'streak_calendar',
        suggestion: 'Track your daily streak',
        data: {
          streak: 0,
          completedDates: []
        }
      });
    }

    return suggestions;
  }
}

module.exports = new DataExtractionService();
