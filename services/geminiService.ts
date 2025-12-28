
import { GoogleGenAI } from "@google/genai";
import { ScheduleItem, TeacherSchedule } from "../types";

// Helper to get API Key safely
const getApiKey = (): string => {
  try {
    if (typeof process !== 'undefined' && process.env && process.env.API_KEY) {
      return process.env.API_KEY;
    }
  } catch (e) {
    console.warn("Error accessing process.env:", e);
  }
  return "";
};

/**
 * PURE LOCAL ALGORITHM (The "Fair Balancer")
 * Uses a Weighted Best-Fit approach.
 * Instead of taking the first empty slot, it scores all available slots based on:
 * 1. Daily Load (Keep days even)
 * 2. Period Spread (Balance early vs late periods)
 * 3. Repetition (Avoid having the same period index every day)
 */
export const generateScheduleLocal = (
  teacherName: string,
  subject: string,
  assignments: { className: string; count: number }[],
  periodsPerDay: number,
  daysCount: number,
  unavailableDays: number[],
  existingSchedules: TeacherSchedule[] = []
): ScheduleItem[] => {
  const items: ScheduleItem[] = [];

  // 1. Expand Tasks (e.g., "1/A: 3" becomes ["1/A", "1/A", "1/A"])
  let tasks: { className: string; id: string }[] = [];
  assignments.forEach(a => {
    for(let i = 0; i < a.count; i++) {
      tasks.push({ className: a.className, id: `${a.className}-${i}` });
    }
  });

  // Sort tasks to distribute difficult classes (those appearing often) first? 
  // Actually, shuffling often gives better natural distribution than rigid sorting.
  tasks.sort(() => 0.5 - Math.random());

  // Helper: Check if a specific class (Student Group) is busy at a specific time
  const isClassBusy = (dayIdx: number, periodId: string, className: string): boolean => {
    return existingSchedules.some(sched => 
      sched.items.some(item => 
        item.dayIndex === dayIdx && 
        item.periodId === periodId && 
        item.className === className
      )
    );
  };

  // Helper: Count how many classes the teacher has on a specific day
  const getDailyLoad = (d: number) => items.filter(i => i.dayIndex === d).length;

  // Helper: Count how many classes are "Early" vs "Late" to balance the day
  const getTimingBalance = () => {
    const split = Math.floor(periodsPerDay / 2);
    let early = 0;
    let late = 0;
    items.forEach(i => {
      const pIdx = parseInt(i.periodId.replace('p', '')) - 1;
      if (pIdx < split) early++;
      else late++;
    });
    return { early, late };
  };

  // 2. Main Allocation Loop
  for (const task of tasks) {
    let bestSlot: { day: number, periodIdx: number, score: number } | null = null;
    let minScore = Infinity;

    // Iterate all possible slots in the week
    for (let d = 0; d < daysCount; d++) {
      // Skip unavailable days
      if (unavailableDays.includes(d)) continue;

      // Check if this class is already taught by this teacher on this day (Subject Spreading)
      // We generally want to avoid 2 math classes in one day unless necessary.
      // We add a massive penalty, but don't strictly forbid it if it's the only option.
      const hasSubjectToday = items.some(i => i.dayIndex === d && i.className === task.className);

      for (let p = 0; p < periodsPerDay; p++) {
        const pId = `p${p + 1}`;

        // Hard Constraint 1: Teacher busy
        if (items.some(i => i.dayIndex === d && i.periodId === pId)) continue;

        // Hard Constraint 2: Class busy (with another teacher)
        if (isClassBusy(d, pId, task.className)) continue;

        // --- SCORING SYSTEM (Lower is Better) ---
        let currentScore = 0;

        // Factor 1: Daily Load Balancing (Heaviest Weight)
        // We want to fill days evenly.
        // Cost = (Current Classes on Day)^2 * 1000. 
        // Exponential cost makes adding a 5th class to a day much harder than adding a 1st class to an empty day.
        const dailyLoad = getDailyLoad(d);
        currentScore += Math.pow(dailyLoad, 2) * 1000;

        // Factor 2: Subject Spreading (Avoid same class same day)
        if (hasSubjectToday) {
           currentScore += 5000; 
        }

        // Factor 3: Time Balancing (Early vs Late)
        const { early, late } = getTimingBalance();
        const isEarlySlot = p < (periodsPerDay / 2);
        
        // If we have more early classes, penalize early slots.
        if (isEarlySlot && early > late) currentScore += 500;
        // If we have more late classes, penalize late slots.
        if (!isEarlySlot && late > early) currentScore += 500;

        // Factor 4: Period Variety (Avoid getting stuck with "1st Period" every day)
        // Check how many times we already have this specific period index across the week
        const samePeriodCount = items.filter(i => i.periodId === pId).length;
        currentScore += samePeriodCount * 100;

        // Factor 5: Random Noise (To prevent robotic patterns)
        currentScore += Math.random() * 50;

        // Check if this is the best slot so far
        if (currentScore < minScore) {
          minScore = currentScore;
          bestSlot = { day: d, periodIdx: p, score: currentScore };
        }
      }
    }

    // Place the item if a slot was found
    if (bestSlot) {
      items.push({
        dayIndex: bestSlot.day,
        periodId: `p${bestSlot.periodIdx + 1}`,
        subject: subject,
        className: task.className,
        periodSpan: 1
      });
    } else {
      console.warn(`Could not find a slot for ${teacherName} - ${task.className}`);
      // In a real "Bulldozer" mode, we might try to force it by ignoring Class Conflicts 
      // as a last resort, but for now we skip to keep data integrity.
    }
  }

  return items;
};

/**
 * AI ALGORITHM (Gemini)
 * Tries to use the LLM for smarter distribution.
 */
export const generateScheduleAI = async (
  teacherName: string,
  subject: string,
  assignments: { className: string; count: number }[],
  periodsPerDay: number,
  daysCount: number,
  unavailableDays: number[]
): Promise<ScheduleItem[]> => {
  
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("API Key Missing");
  }

  const tasksStr = assignments.map(a => `${a.count} sessions for class "${a.className}"`).join(", ");
  
  const prompt = `
    Create a weekly school schedule for teacher "${teacherName}" (${subject}).
    Constraints:
    1. Week has ${daysCount} days (indices 0 to ${daysCount - 1}).
    2. Day has ${periodsPerDay} periods (ids "p1" to "p${periodsPerDay}").
    3. Unavailable Days: ${JSON.stringify(unavailableDays)}. DO NOT schedule anything on these day indices.
    4. Requirements: Assign exactly ${tasksStr}.
    5. Spread classes evenly. Avoid same class twice in one day if possible.
    6. Balance between early and late periods.
    
    Return valid JSON only:
    { "items": [{ "dayIndex": number, "periodId": "p1", "subject": "${subject}", "className": "string", "periodSpan": 1 }] }
  `;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });

    const text = response.text;
    if (text) {
      // Clean potential markdown
      const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
      const data = JSON.parse(cleanText);
      if (data.items && Array.isArray(data.items)) {
         return data.items;
      }
    }
    throw new Error("Invalid AI Response format");
  } catch (error) {
    console.error("AI Generation Error:", error);
    throw error;
  }
};
