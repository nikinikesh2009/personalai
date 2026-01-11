/**
 * Fitness Tracking Service
 * Body & Performance Optimization
 * 
 * Tracks:
 * - Workouts (muscle groups, intensity, frequency)
 * - Meals (approximate calories, protein)
 * - Fasting windows
 * - Recovery gaps
 * - Energy levels
 */

const { pool } = require('../db/init');

const MUSCLE_GROUPS = {
  chest: ['chest', 'pecs', 'bench', 'push-up', 'fly'],
  back: ['back', 'lat', 'row', 'pull-up', 'pulldown', 'deadlift'],
  shoulders: ['shoulder', 'delt', 'ohp', 'press', 'lateral raise'],
  arms: ['bicep', 'tricep', 'arm', 'curl', 'extension', 'dip'],
  legs: ['leg', 'squat', 'quad', 'hamstring', 'calf', 'lunge', 'leg press'],
  core: ['core', 'ab', 'plank', 'crunch', 'sit-up']
};

class FitnessTracking {
  /**
   * Log a workout session
   */
  async logWorkout(userId, data) {
    const { muscleGroups, intensity, durationMinutes, notes, energyLevel } = data;

    try {
      const result = await pool.query(`
        INSERT INTO fitness_logs 
        (user_id, log_type, muscle_groups, intensity, duration_minutes, energy_level, notes)
        VALUES ($1, 'workout', $2, $3, $4, $5, $6)
        RETURNING *
      `, [userId, muscleGroups, intensity, durationMinutes, energyLevel, notes]);

      return result.rows[0];
    } catch (error) {
      console.error('Log workout error:', error);
      throw error;
    }
  }

  /**
   * Log a meal
   */
  async logMeal(userId, data) {
    const { type, description, protein, calories, caloriesApproximate, notes, metadata, fastingHours } = data;

    try {
      // If it's a fasting entry, log differently
      if (type === 'fasting' && fastingHours) {
        const result = await pool.query(`
          INSERT INTO fitness_logs 
          (user_id, log_type, notes, metadata)
          VALUES ($1, 'fasting', $2, $3)
          RETURNING *
        `, [userId, `${fastingHours} hour fast`, JSON.stringify({ fastingHours })]);
        return result.rows[0];
      }

      const finalCalories = calories || caloriesApproximate;
      const finalNotes = description || notes;

      const result = await pool.query(`
        INSERT INTO fitness_logs 
        (user_id, log_type, calories_approximate, notes, metadata)
        VALUES ($1, 'meal', $2, $3, $4)
        RETURNING *
      `, [userId, finalCalories, finalNotes, JSON.stringify({ protein, ...(metadata || {}) })]);

      return result.rows[0];
    } catch (error) {
      console.error('Log meal error:', error);
      throw error;
    }
  }

  /**
   * Log fasting window
   */
  async logFasting(userId, fastingStart, fastingEnd = null) {
    try {
      const result = await pool.query(`
        INSERT INTO fitness_logs 
        (user_id, log_type, fasting_start, fasting_end)
        VALUES ($1, 'fasting', $2, $3)
        RETURNING *
      `, [userId, fastingStart, fastingEnd]);

      return result.rows[0];
    } catch (error) {
      console.error('Log fasting error:', error);
      throw error;
    }
  }

  /**
   * Log energy/recovery level
   */
  async logEnergy(userId, energyLevel, notes = null) {
    try {
      const result = await pool.query(`
        INSERT INTO fitness_logs 
        (user_id, log_type, energy_level, notes)
        VALUES ($1, 'energy', $2, $3)
        RETURNING *
      `, [userId, energyLevel, notes]);

      return result.rows[0];
    } catch (error) {
      console.error('Log energy error:', error);
      throw error;
    }
  }

  /**
   * Parse workout from natural language
   */
  parseWorkoutFromText(text) {
    const result = {
      muscleGroups: [],
      intensity: 'medium',
      durationMinutes: null
    };

    const lowerText = text.toLowerCase();

    // Detect muscle groups
    for (const [group, keywords] of Object.entries(MUSCLE_GROUPS)) {
      if (keywords.some(kw => lowerText.includes(kw))) {
        if (!result.muscleGroups.includes(group)) {
          result.muscleGroups.push(group);
        }
      }
    }

    // Common workout terms
    if (lowerText.includes('push day') || lowerText.includes('push workout')) {
      result.muscleGroups = ['chest', 'shoulders', 'arms'];
    } else if (lowerText.includes('pull day') || lowerText.includes('pull workout')) {
      result.muscleGroups = ['back', 'arms'];
    } else if (lowerText.includes('leg day') || lowerText.includes('lower')) {
      result.muscleGroups = ['legs', 'core'];
    } else if (lowerText.includes('upper')) {
      result.muscleGroups = ['chest', 'back', 'shoulders', 'arms'];
    } else if (lowerText.includes('full body')) {
      result.muscleGroups = ['chest', 'back', 'shoulders', 'arms', 'legs', 'core'];
    }

    // Intensity detection
    if (lowerText.includes('light') || lowerText.includes('easy') || lowerText.includes('recovery')) {
      result.intensity = 'light';
    } else if (lowerText.includes('heavy') || lowerText.includes('intense') || lowerText.includes('hard') || lowerText.includes('killer')) {
      result.intensity = 'heavy';
    }

    // Duration parsing
    const durationMatch = text.match(/(\d+)\s*(?:min|minutes?|hr|hours?)/i);
    if (durationMatch) {
      let duration = parseInt(durationMatch[1]);
      if (lowerText.includes('hr') || lowerText.includes('hour')) {
        duration *= 60;
      }
      result.durationMinutes = duration;
    }

    return result;
  }

  /**
   * Check for overtraining
   */
  async checkOvertraining(userId, muscleGroups) {
    try {
      // Get workouts from last 48 hours
      const result = await pool.query(`
        SELECT muscle_groups, logged_at
        FROM fitness_logs
        WHERE user_id = $1 
          AND log_type = 'workout'
          AND logged_at > NOW() - INTERVAL '48 hours'
        ORDER BY logged_at DESC
      `, [userId]);

      const warnings = [];
      const recentMuscles = new Set();

      for (const row of result.rows) {
        if (row.muscle_groups) {
          row.muscle_groups.forEach(m => recentMuscles.add(m));
        }
      }

      // Check if any of the planned muscles were trained recently
      for (const muscle of muscleGroups) {
        if (recentMuscles.has(muscle)) {
          const lastWorkout = result.rows.find(r => 
            r.muscle_groups && r.muscle_groups.includes(muscle)
          );
          if (lastWorkout) {
            const hoursSince = (Date.now() - new Date(lastWorkout.logged_at).getTime()) / (1000 * 60 * 60);
            warnings.push({
              muscle,
              hoursSince: Math.round(hoursSince),
              warning: `You trained ${muscle} ${Math.round(hoursSince)} hours ago. Recovery typically needs 48-72 hours.`
            });
          }
        }
      }

      return {
        isOvertraining: warnings.length > 0,
        warnings
      };
    } catch (error) {
      console.error('Check overtraining error:', error);
      return { isOvertraining: false, warnings: [] };
    }
  }

  /**
   * Detect muscle imbalances
   */
  async detectImbalances(userId, days = 30) {
    try {
      const result = await pool.query(`
        SELECT unnest(muscle_groups) as muscle, COUNT(*) as times_trained
        FROM fitness_logs
        WHERE user_id = $1 
          AND log_type = 'workout'
          AND logged_at > NOW() - INTERVAL '${days} days'
        GROUP BY unnest(muscle_groups)
      `, [userId]);

      if (result.rows.length === 0) {
        return { hasImbalance: false, details: [] };
      }

      const muscleFreq = {};
      for (const row of result.rows) {
        muscleFreq[row.muscle] = parseInt(row.times_trained);
      }

      // Check for imbalances (e.g., chest much more than back)
      const imbalances = [];

      // Push vs Pull balance
      const pushMuscles = (muscleFreq.chest || 0) + (muscleFreq.shoulders || 0);
      const pullMuscles = muscleFreq.back || 0;

      if (pushMuscles > pullMuscles * 1.5 && pullMuscles > 0) {
        imbalances.push({
          type: 'push_dominant',
          description: `You train push muscles ${pushMuscles} times vs pull ${pullMuscles} times. Add more back work.`
        });
      }

      // Upper vs Lower balance
      const upperMuscles = (muscleFreq.chest || 0) + (muscleFreq.back || 0) + (muscleFreq.shoulders || 0) + (muscleFreq.arms || 0);
      const lowerMuscles = muscleFreq.legs || 0;

      if (upperMuscles > lowerMuscles * 2 && lowerMuscles > 0) {
        imbalances.push({
          type: 'upper_dominant',
          description: `Upper body ${upperMuscles} times vs legs ${lowerMuscles} times. Don't skip leg day.`
        });
      }

      // Core neglect
      const coreFreq = muscleFreq.core || 0;
      const totalWorkouts = Object.values(muscleFreq).reduce((a, b) => a + b, 0);
      
      if (coreFreq < totalWorkouts * 0.1 && totalWorkouts > 5) {
        imbalances.push({
          type: 'core_neglected',
          description: 'Core is undertrained. Add more ab/core work for stability and injury prevention.'
        });
      }

      return {
        hasImbalance: imbalances.length > 0,
        muscleFrequency: muscleFreq,
        imbalances
      };
    } catch (error) {
      console.error('Detect imbalances error:', error);
      return { hasImbalance: false, details: [] };
    }
  }

  /**
   * Get daily calorie estimate
   */
  async getDailyCalories(userId, date = new Date()) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    try {
      const result = await pool.query(`
        SELECT SUM(calories_approximate) as total_calories, COUNT(*) as meal_count
        FROM fitness_logs
        WHERE user_id = $1 
          AND log_type = 'meal'
          AND logged_at BETWEEN $2 AND $3
      `, [userId, startOfDay, endOfDay]);

      return {
        totalCalories: parseInt(result.rows[0]?.total_calories) || 0,
        mealCount: parseInt(result.rows[0]?.meal_count) || 0
      };
    } catch (error) {
      console.error('Get daily calories error:', error);
      return { totalCalories: 0, mealCount: 0 };
    }
  }

  /**
   * Get workout summary for a time period
   */
  async getWorkoutSummary(userId, days = 7) {
    try {
      const result = await pool.query(`
        SELECT 
          COUNT(*) as total_workouts,
          AVG(duration_minutes) as avg_duration,
          unnest(muscle_groups) as muscle,
          COUNT(*) OVER () as workout_count
        FROM fitness_logs
        WHERE user_id = $1 
          AND log_type = 'workout'
          AND logged_at > NOW() - INTERVAL '${days} days'
        GROUP BY unnest(muscle_groups)
      `, [userId]);

      const muscleBreakdown = {};
      let totalWorkouts = 0;
      let avgDuration = 0;

      for (const row of result.rows) {
        muscleBreakdown[row.muscle] = parseInt(row.count || 1);
        totalWorkouts = parseInt(row.total_workouts) || totalWorkouts;
        avgDuration = parseFloat(row.avg_duration) || avgDuration;
      }

      return {
        totalWorkouts,
        avgDuration: Math.round(avgDuration),
        muscleBreakdown,
        daysAnalyzed: days
      };
    } catch (error) {
      console.error('Get workout summary error:', error);
      return { totalWorkouts: 0, avgDuration: 0, muscleBreakdown: {} };
    }
  }

  /**
   * Get recent workouts
   */
  async getRecentWorkouts(userId, days = 7) {
    try {
      const result = await pool.query(`
        SELECT id, muscle_groups, intensity, duration_minutes, energy_level, notes, logged_at
        FROM fitness_logs
        WHERE user_id = $1 
          AND log_type = 'workout'
          AND logged_at > NOW() - INTERVAL '${days} days'
        ORDER BY logged_at DESC
      `, [userId]);

      return result.rows;
    } catch (error) {
      console.error('Get recent workouts error:', error);
      return [];
    }
  }

  /**
   * Generate training suggestion based on history
   */
  async suggestNextWorkout(userId) {
    try {
      // Get recent workouts
      const recent = await pool.query(`
        SELECT muscle_groups, logged_at
        FROM fitness_logs
        WHERE user_id = $1 
          AND log_type = 'workout'
          AND logged_at > NOW() - INTERVAL '7 days'
        ORDER BY logged_at DESC
        LIMIT 5
      `, [userId]);

      const recentMuscles = new Map();
      
      for (const row of recent.rows) {
        if (row.muscle_groups) {
          for (const muscle of row.muscle_groups) {
            const hoursSince = (Date.now() - new Date(row.logged_at).getTime()) / (1000 * 60 * 60);
            if (!recentMuscles.has(muscle) || recentMuscles.get(muscle) > hoursSince) {
              recentMuscles.set(muscle, hoursSince);
            }
          }
        }
      }

      // Find muscles that haven't been trained recently (>48 hours)
      const ready = [];
      const allMuscles = ['chest', 'back', 'shoulders', 'arms', 'legs', 'core'];
      
      for (const muscle of allMuscles) {
        const hoursSince = recentMuscles.get(muscle);
        if (!hoursSince || hoursSince >= 48) {
          ready.push({
            muscle,
            hoursSince: hoursSince ? Math.round(hoursSince) : null,
            priority: hoursSince ? 'ready' : 'overdue'
          });
        }
      }

      // Sort by priority (overdue first, then by hours since)
      ready.sort((a, b) => {
        if (a.priority === 'overdue' && b.priority !== 'overdue') return -1;
        if (b.priority === 'overdue' && a.priority !== 'overdue') return 1;
        return (b.hoursSince || 999) - (a.hoursSince || 999);
      });

      return {
        suggested: ready.slice(0, 2).map(r => r.muscle),
        allReady: ready,
        reasoning: ready.length > 0 
          ? `${ready[0].muscle} is ${ready[0].priority === 'overdue' ? 'overdue' : 'recovered'} and ready to train`
          : 'All muscles still recovering. Consider a rest day.'
      };
    } catch (error) {
      console.error('Suggest next workout error:', error);
      return { suggested: [], reasoning: 'Unable to analyze history' };
    }
  }
}

module.exports = {
  fitnessTracking: new FitnessTracking()
};
