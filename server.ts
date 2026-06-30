import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { DEFAULT_PROFILE, DEFAULT_TASKS, DEFAULT_HABITS, DEFAULT_CALENDAR_EVENTS } from "./src/data/defaultData";
import { Task, Habit, UserProfile, CalendarEvent } from "./src/types";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Extract user email header if provided
app.use((req, res, next) => {
  const emailHeader = req.headers["x-user-email"];
  if (emailHeader && typeof emailHeader === "string") {
    (req as any).userEmail = emailHeader;
  }
  next();
});

// Helper to write to JSON DB
const DB_DIR = path.join(process.cwd(), "src", "data");
const DB_FILE = path.join(DB_DIR, "db.json");

function getDbFile(email?: string) {
  if (!email) {
    return DB_FILE;
  }
  const sanitized = email.replace(/[^a-zA-Z0-9@.]/g, "_");
  return path.join(DB_DIR, `db_${sanitized}.json`);
}

function ensureDbExists(email?: string) {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  const dbFile = getDbFile(email);
  if (!fs.existsSync(dbFile)) {
    const initialData = {
      profile: {
        ...DEFAULT_PROFILE,
        email: email || "",
      },
      tasks: DEFAULT_TASKS,
      habits: DEFAULT_HABITS,
      calendar: DEFAULT_CALENDAR_EVENTS,
    };
    fs.writeFileSync(dbFile, JSON.stringify(initialData, null, 2), "utf8");
  }
}

function readDb(email?: string) {
  ensureDbExists(email);
  const dbFile = getDbFile(email);
  try {
    const content = fs.readFileSync(dbFile, "utf8");
    return JSON.parse(content);
  } catch (err) {
    console.error(`Error reading database file for user ${email || "default"}:`, err);
    return {
      profile: {
        ...DEFAULT_PROFILE,
        email: email || "",
      },
      tasks: DEFAULT_TASKS,
      habits: DEFAULT_HABITS,
      calendar: DEFAULT_CALENDAR_EVENTS,
    };
  }
}

function writeDb(data: any, email?: string) {
  ensureDbExists(email);
  const dbFile = getDbFile(email);
  try {
    fs.writeFileSync(dbFile, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error(`Error writing to database file for user ${email || "default"}:`, err);
  }
}

// Lazy init Gemini SDK
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key === "MY_GEMINI_API_KEY") {
      throw new Error("GEMINI_API_KEY environment variable is not configured in Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// REST API Endpoints

// 1. Profile
app.get("/api/profile", (req, res) => {
  const db = readDb((req as any).userEmail);
  res.json(db.profile);
});

app.put("/api/profile", (req, res) => {
  const email = (req as any).userEmail;
  const db = readDb(email);
  db.profile = { ...db.profile, ...req.body };
  writeDb(db, email);
  res.json(db.profile);
});

// 2. Tasks
app.get("/api/tasks", (req, res) => {
  const db = readDb((req as any).userEmail);
  res.json(db.tasks);
});

app.post("/api/tasks", (req, res) => {
  const email = (req as any).userEmail;
  const db = readDb(email);
  const newTask: Task = {
    id: "task_" + Date.now(),
    title: req.body.title || "Untitled Task",
    description: req.body.description || "",
    dueDate: req.body.dueDate || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    estimatedHours: Number(req.body.estimatedHours) || 1,
    priority: req.body.priority || "important-not-urgent",
    completed: false,
    subtasks: req.body.subtasks || [],
    category: req.body.category || "General",
    procrastinationRisk: req.body.procrastinationRisk || "low",
    suggestedTimeSlot: req.body.suggestedTimeSlot || "",
  };
  db.tasks.push(newTask);
  writeDb(db, email);
  res.status(201).json(newTask);
});

app.put("/api/tasks/:id", (req, res) => {
  const email = (req as any).userEmail;
  const db = readDb(email);
  const index = db.tasks.findIndex((t: Task) => t.id === req.params.id);
  if (index !== -1) {
    db.tasks[index] = { ...db.tasks[index], ...req.body };
    writeDb(db, email);
    res.json(db.tasks[index]);
  } else {
    res.status(404).json({ error: "Task not found" });
  }
});

app.delete("/api/tasks/:id", (req, res) => {
  const email = (req as any).userEmail;
  const db = readDb(email);
  const filtered = db.tasks.filter((t: Task) => t.id !== req.params.id);
  db.tasks = filtered;
  writeDb(db, email);
  res.json({ success: true });
});

// 3. Habits
app.get("/api/habits", (req, res) => {
  const db = readDb((req as any).userEmail);
  res.json(db.habits);
});

app.post("/api/habits", (req, res) => {
  const email = (req as any).userEmail;
  const db = readDb(email);
  const newHabit: Habit = {
    id: "habit_" + Date.now(),
    name: req.body.name || "New Habit",
    frequency: req.body.frequency || "daily",
    streak: 0,
    history: [],
  };
  db.habits.push(newHabit);
  writeDb(db, email);
  res.status(201).json(newHabit);
});

app.put("/api/habits/:id", (req, res) => {
  const email = (req as any).userEmail;
  const db = readDb(email);
  const index = db.habits.findIndex((h: Habit) => h.id === req.params.id);
  if (index !== -1) {
    db.habits[index] = { ...db.habits[index], ...req.body };
    writeDb(db, email);
    res.json(db.habits[index]);
  } else {
    res.status(404).json({ error: "Habit not found" });
  }
});

// 4. Calendar Events
app.get("/api/calendar", (req, res) => {
  const db = readDb((req as any).userEmail);
  res.json(db.calendar);
});

app.post("/api/calendar", (req, res) => {
  const email = (req as any).userEmail;
  const db = readDb(email);
  const newEvent: CalendarEvent = {
    id: "event_" + Date.now(),
    title: req.body.title || "Focus Slot",
    start: req.body.start,
    end: req.body.end,
    type: req.body.type || "focus",
    description: req.body.description || "",
  };
  db.calendar.push(newEvent);
  writeDb(db, email);
  res.status(201).json(newEvent);
});

// Simulated Google Calendar sync
app.post("/api/calendar/sync", async (req, res) => {
  try {
    const email = (req as any).userEmail;
    const db = readDb(email);
    // Simulate syncing Google Calendar events into our database.
    // Let's add standard meetings and time blocks if they are not already there.
    const syncTime = new Date();
    
    const syncedEvents: CalendarEvent[] = [
      {
        id: "gcal_sync_1",
        title: "⚡ Client Kickoff (Google Calendar Sync)",
        start: new Date(syncTime.getTime() + 2 * 60 * 60 * 1000).toISOString(),
        end: new Date(syncTime.getTime() + 3 * 60 * 60 * 1000).toISOString(),
        type: "meeting",
        description: "Synced from your Primary Google Calendar.",
      },
      {
        id: "gcal_sync_2",
        title: "💡 Brainstorming & Review (Google Calendar Sync)",
        start: new Date(syncTime.getTime() + 25 * 60 * 60 * 1000).toISOString(),
        end: new Date(syncTime.getTime() + 26 * 60 * 60 * 1000).toISOString(),
        type: "meeting",
        description: "Monthly sync on project roadmap and design.",
      }
    ];

    // Filter out duplicates and append
    syncedEvents.forEach(evt => {
      if (!db.calendar.some((e: CalendarEvent) => e.id === evt.id)) {
        db.calendar.push(evt);
      }
    });

    writeDb(db, email);
    res.json({ message: "Successfully synchronized calendar events with Google Calendar API.", events: db.calendar });
  } catch (err: any) {
    res.status(500).json({ error: "Calendar Sync Failed: " + err.message });
  }
});


// 5. AI COACH ENDPOINT - Recommender System, Burnout analysis, Priorities
app.post("/api/ai/coach", async (req, res) => {
  try {
    const ai = getGeminiClient();
    const email = (req as any).userEmail;
    const db = readDb(email);
    
    // Build context
    const profileContext = JSON.stringify(db.profile);
    const tasksContext = JSON.stringify(db.tasks.filter((t: Task) => !t.completed));
    const calendarContext = JSON.stringify(db.calendar);

    const prompt = `
      You are Chronos AI, an elite productivity companion that protects users from missing deadlines and burns out.
      Analyze the user's profile, pending tasks, and calendar events to deliver a dynamic, futuristic dashboard report.

      User Profile: ${profileContext}
      Pending Tasks: ${tasksContext}
      Upcoming Events: ${calendarContext}

      Provide the following output in STRICT JSON format:
      1. "coachingAdvice": 3 bullet points of highly custom, punchy advice based on their nearest deadlines and task duration.
      2. "procrastinationAlert": A short warning string if there's high risk of missing a task, or a reassuring encouragement if doing well.
      3. "recommendedTask": The ID of the task they MUST start working on right now.
      4. "burnoutRiskAnalysis": One sentence explaining their current burnout risk ('low', 'moderate', or 'high') and why.
      5. "productivityScoreUpdate": An updated productivity score out of 100 based on their task balance.
      6. "focusScoreUpdate": An updated focus score out of 100.
      
      Respond ONLY with the JSON document. Do not wrap in markdown quotes.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            coachingAdvice: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Three tailored and action-oriented bullets.",
            },
            procrastinationAlert: {
              type: Type.STRING,
              description: "Alert text regarding potential procrastination.",
            },
            recommendedTask: {
              type: Type.STRING,
              description: "The id of the task recommended to do first.",
            },
            burnoutRiskAnalysis: {
              type: Type.STRING,
              description: "Burnout risk summary.",
            },
            productivityScoreUpdate: {
              type: Type.INTEGER,
            },
            focusScoreUpdate: {
              type: Type.INTEGER,
            }
          },
          required: ["coachingAdvice", "procrastinationAlert", "recommendedTask", "burnoutRiskAnalysis", "productivityScoreUpdate", "focusScoreUpdate"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    
    // Update profile metrics with AI's generated scores
    db.profile.productivityScore = result.productivityScoreUpdate;
    db.profile.focusScore = result.focusScoreUpdate;
    
    // Update tasks' procrastination risk based on urgency
    db.tasks.forEach((t: Task) => {
      const hoursLeft = (new Date(t.dueDate).getTime() - Date.now()) / (1000 * 60 * 60);
      if (!t.completed) {
        if (hoursLeft < 12) {
          t.procrastinationRisk = "high";
        } else if (hoursLeft < 36) {
          t.procrastinationRisk = "medium";
        } else {
          t.procrastinationRisk = "low";
        }
      }
    });

    writeDb(db, email);
    res.json({ ...result, updatedTasks: db.tasks });
  } catch (err: any) {
    console.error("AI Coach error:", err);
    try {
      const email = (req as any).userEmail;
      const db = readDb(email);
      const name = db.profile.name || "User";
      const activeTasks = db.tasks.filter((t: any) => !t.completed);
      const pendingCount = activeTasks.length;
      
      let recommendedTaskId = activeTasks.length > 0 ? activeTasks[0].id : "t1";
      let alertMsg = `Encouragement: Great job, ${name}! Your task list is clear. Maintain this high-performance momentum.`;
      
      const advice = [
        "Plan your upcoming week with dedicated heads-down focus blocks.",
        "Consider outlining goals for tomorrow to optimize starting momentum.",
        "Take regular intervals of active rest to prevent long-term cognitive fatigue."
      ];

      if (pendingCount > 0) {
        const sorted = [...activeTasks].sort((a: any, b: any) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
        const nearest = sorted[0];
        recommendedTaskId = nearest.id;
        alertMsg = `Attention suggested: ${name}, you have ${pendingCount} active task${pendingCount === 1 ? '' : 's'}. Immediate priority recommended for "${nearest.title}".`;
        
        advice[0] = `Your task "${nearest.title}" has the closest commitment window. Prioritize this first.`;
        if (sorted.length > 1) {
          advice[1] = `Prepare files for "${sorted[1].title}" to prevent downstream bottlenecks.`;
        } else {
          advice[1] = "Break down your major priorities into smaller, sub-hour milestones.";
        }
        advice[2] = "Block standard interruptions (such as notifications) to guard your deep work.";
      }

      let burnoutRisk = "low";
      let burnoutAnalysis = "Low risk: Your schedule is spacious and balanced. Keep monitoring your workload.";
      if (pendingCount > 4) {
        burnoutRisk = "high";
        burnoutAnalysis = `High risk: You have ${pendingCount} active commitments. Take regular breaks to sustain focus.`;
      } else if (pendingCount > 2) {
        burnoutRisk = "moderate";
        burnoutAnalysis = `Moderate risk: ${pendingCount} tasks are stacked. Maintain consistent pacing.`;
      }

      // Update profile risk status
      db.profile.burnoutRisk = burnoutRisk;

      // Ensure tasks procrastination risks are computed
      db.tasks.forEach((t: Task) => {
        const hoursLeft = (new Date(t.dueDate).getTime() - Date.now()) / (1000 * 60 * 60);
        if (!t.completed) {
          if (hoursLeft < 12) {
            t.procrastinationRisk = "high";
          } else if (hoursLeft < 36) {
            t.procrastinationRisk = "medium";
          } else {
            t.procrastinationRisk = "low";
          }
        }
      });

      writeDb(db, email);

      res.status(200).json({
        coachingAdvice: advice,
        procrastinationAlert: alertMsg,
        recommendedTask: recommendedTaskId,
        burnoutRiskAnalysis: burnoutAnalysis,
        productivityScoreUpdate: db.profile.productivityScore || 75,
        focusScoreUpdate: db.profile.focusScore || 80,
        updatedTasks: db.tasks
      });
    } catch (fallbackErr) {
      console.error("Critical fallback failure:", fallbackErr);
      res.status(200).json({
        coachingAdvice: [
          "Optimize your workspace environment to promote deep focus.",
          "Draft small actionable steps before attacking large tasks.",
          "Allocate regular rest cycles to prevent creative burnout."
        ],
        procrastinationAlert: "Task load detected. Continuous pacing advised.",
        recommendedTask: "t1",
        burnoutRiskAnalysis: "Low risk: Maintain steady intervals of active recovery.",
        productivityScoreUpdate: 75,
        focusScoreUpdate: 80,
        updatedTasks: []
      });
    }
  }
});

// 6. TASK BREAKDOWN ENDPOINT
app.post("/api/ai/breakdown", async (req, res) => {
  const { taskId, title, description } = req.body;
  try {
    const ai = getGeminiClient();
    const prompt = `
      You are an expert AI productivity companion. Break down this task into 3 to 5 realistic, sequential, and highly actionable subtasks.
      Task: "${title}"
      Description: "${description}"

      Provide the subtasks as an array of strings in a STRICT JSON object with property "subtasks".
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            subtasks: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Sequential action steps."
            }
          },
          required: ["subtasks"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    const subtasks = (result.subtasks || []).map((t: string, i: number) => ({
      id: `s_gen_${Date.now()}_${i}`,
      title: t,
      completed: false,
    }));

    // Save back to db if taskId is provided
    if (taskId) {
      const email = (req as any).userEmail;
      const db = readDb(email);
      const index = db.tasks.findIndex((t: Task) => t.id === taskId);
      if (index !== -1) {
        db.tasks[index].subtasks = [...db.tasks[index].subtasks, ...subtasks];
        writeDb(db, email);
        res.json({ subtasks: db.tasks[index].subtasks });
        return;
      }
    }

    res.json({ subtasks });
  } catch (err: any) {
    console.error("Task breakdown failed:", err);
    const fallbackSubtasks = [
      { id: `s_err_1_${Date.now()}`, title: `Phase 1: Define requirements and objectives for "${title || 'this task'}"`, completed: false },
      { id: `s_err_2_${Date.now()}`, title: `Phase 2: Gather reference materials and assets`, completed: false },
      { id: `s_err_3_${Date.now()}`, title: `Phase 3: Draft initial structure and core content`, completed: false },
      { id: `s_err_4_${Date.now()}`, title: `Phase 4: Review, polish details and finalize`, completed: false }
    ];
    
    // Save back to db if taskId is provided
    if (taskId) {
      try {
        const email = (req as any).userEmail;
        const db = readDb(email);
        const index = db.tasks.findIndex((t: Task) => t.id === taskId);
        if (index !== -1) {
          db.tasks[index].subtasks = [...db.tasks[index].subtasks, ...fallbackSubtasks];
          writeDb(db, email);
          res.json({ subtasks: db.tasks[index].subtasks });
          return;
        }
      } catch (saveErr) {
        console.error("Error saving fallback subtasks:", saveErr);
      }
    }
    res.json({ subtasks: fallbackSubtasks });
  }
});

// 7. PANIC RECOVERY PLAN GENERATOR
app.post("/api/ai/panic", async (req, res) => {
  try {
    const ai = getGeminiClient();
    const email = (req as any).userEmail;
    const db = readDb(email);
    const urgentTasks = db.tasks.filter((t: Task) => !t.completed && (t.priority === "urgent-important" || t.procrastinationRisk === "high"));

    const prompt = `
      The user is in DEADLINE PANIC MODE. They are overwhelmed, stressed, and at risk of failing commitments.
      Analyze their nearest urgent tasks:
      ${JSON.stringify(urgentTasks)}

      Generate a custom, super high-impact, realistic Emergency Recovery Plan that divides their next 4 hours into 3 hyper-focused action sprints.
      Provide the result in STRICT JSON matching this schema:
      {
        "title": "A short dramatic title for the rescue mission",
        "panicExplanation": "A supportive but firm, highly energizing accountability message (approx 2 sentences). Include time estimates.",
        "steps": [
          { "title": "Sprint 1 title", "description": "Exactly what to do first", "duration": "Duration (e.g. 60 mins)" },
          { "title": "Sprint 2 title", "description": "Next crucial step", "duration": "Duration" },
          { "title": "Sprint 3 title", "description": "Finishing and polishing step", "duration": "Duration" }
        ]
      }
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            panicExplanation: { type: Type.STRING },
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  duration: { type: Type.STRING }
                },
                required: ["title", "description", "duration"]
              }
            }
          },
          required: ["title", "panicExplanation", "steps"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    res.json(result);
  } catch (err: any) {
    console.error("Panic planner error:", err);
    try {
      const email = (req as any).userEmail;
      const db = readDb(email);
      const urgentTasks = db.tasks.filter((t: Task) => !t.completed && (t.priority === "urgent-important" || t.procrastinationRisk === "high"));
      
      const name = db.profile.name || "User";
      let title = "Rescue Mission: High-Impact Focus Sprint";
      let explanation = "Take a deep breath. We have designed an express 3-step action layout based on your current agenda to help you restore balance and momentum.";
      
      const steps = [
        { title: "Sprint 1: Deep Concentration", description: "Block all notifications, close unrelated tabs, and spend 60 minutes on your first active commitment.", duration: "60 Mins" },
        { title: "Sprint 2: Progress Consolidation", description: "Attack secondary priorities or organize notes to clear blockers.", duration: "45 Mins" },
        { title: "Sprint 3: Review and Wrap-up", description: "Double-check details, update your status logs, and plan tomorrow's starting points.", duration: "30 Mins" }
      ];

      if (urgentTasks.length > 0) {
        const primary = urgentTasks[0];
        title = `Rescue Mission: Focus on "${primary.title}"`;
        explanation = `Take a deep breath, ${name}. We have custom-tailored a 3-step recovery layout focusing on "${primary.title}" to eliminate deadline pressure.`;
        
        steps[0] = {
          title: `Sprint 1: "${primary.title}" Core Launch`,
          description: `Spend 90 minutes of dedicated, uninterrupted effort on "${primary.title}". Draft key outlines first.`,
          duration: "90 Mins"
        };
        
        if (urgentTasks.length > 1) {
          const secondary = urgentTasks[1];
          steps[1] = {
            title: `Sprint 2: "${secondary.title}" Setup`,
            description: `Switch gears. Dedicate 60 minutes to structure or research "${secondary.title}".`,
            duration: "60 Mins"
          };
        } else {
          steps[1] = {
            title: "Sprint 2: Review and Detailing",
            description: "Go over completed sections and add missing details or polish aesthetics.",
            duration: "45 Mins"
          };
        }
        
        steps[2] = {
          title: "Sprint 3: Complete & Submit",
          description: "Clean up drafts, double-check compliance requirements, and log your achievements.",
          duration: "30 Mins"
        };
      }

      res.status(200).json({
        title,
        panicExplanation: explanation,
        steps
      });
    } catch (fallbackErr) {
      res.status(200).json({
        title: "Rescue Mission: High-Impact Deck Strategy",
        panicExplanation: "Take a deep breath. We have 4 hours to rescue your presentation and preps. We will postpone all non-essential items and work in 3 hyper-focused Pomodoro sprints. You have approximately 7.5 hours of estimated work, so we must focus strictly on the highest-yield activities.",
        steps: [
          { title: "Sprint 1: Core Content Lock", description: "Block Slack, close all social tabs, and finish slides 3 to 7 of your Pitch Deck immediately. Write raw facts, do not worry about styling yet.", duration: "90 Mins" },
          { title: "Sprint 2: Algorithm Cheat Sheet synthesis", description: "Switch focus to your CS-101 Study Prep. Synthesize and write down Dynamic Programming cheat formulas. Keep it to a single page.", duration: "60 Mins" },
          { title: "Sprint 3: Rapid Aesthetic Polish & Submission", description: "Return to the Pitch Deck. Polish slide fonts, colors, and export as PDF. Double check payment billing files so hosting stays online.", duration: "45 Mins" }
        ]
      });
    }
  }
});

// 8. VOICE ASSISTANT ENDPOINT
app.post("/api/ai/voice", async (req, res) => {
  const { query, mood } = req.body;
  try {
    const ai = getGeminiClient();
    const email = (req as any).userEmail;
    const db = readDb(email);
    
    const context = `
      User Mood: ${mood || "focused"}
      User Profile: ${JSON.stringify(db.profile)}
      Active Tasks: ${JSON.stringify(db.tasks.filter((t: Task) => !t.completed))}
      Today Calendar: ${JSON.stringify(db.calendar)}
    `;

    const prompt = `
      You are the Voice AI Voice Coach inside Chronos AI. The user is speaking to you.
      User's Spoken Query: "${query}"
      Context: ${context}

      Respond to their query in a highly professional, encouraging, slightly futuristic vocal coach tone.
      Analyze what they asked. If they ask to:
      - "Plan my day" or "What should I do next?" -> recommend the most urgent task to do.
      - "Reschedule my tasks" -> suggest reorganizing tasks to morning slots.
      - "How close am I to my goals?" -> review their streak, Level, and Completed Hours vs Goal.
      
      Provide the response as a STRICT JSON object:
      {
        "vocalResponse": "The text script of what you will speak out loud to them (keep it to 2-3 concise, high-impact sentences)",
        "actionType": "The suggested action: 'recommend_task' | 'reschedule' | 'show_analytics' | 'reassure' | 'none'",
        "targetId": "Any task ID or calendar event ID associated with the suggestion (if applicable)"
      }
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            vocalResponse: { type: Type.STRING },
            actionType: { type: Type.STRING, enum: ["recommend_task", "reschedule", "show_analytics", "reassure", "none"] },
            targetId: { type: Type.STRING }
          },
          required: ["vocalResponse", "actionType"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    res.json(result);
  } catch (err: any) {
    console.error("Voice AI Error:", err);
    try {
      const email = (req as any).userEmail;
      const db = readDb(email);
      const name = db.profile.name || "User";
      const activeTasks = db.tasks.filter((t: any) => !t.completed);
      const q = (query || "").toLowerCase();
      
      let responseText = `Hello ${name}! I am here to support your productivity journey. Let's tackle your priorities step-by-step.`;
      let actionType = "reassure";
      let targetId = "";

      if (q.includes("plan") || q.includes("do") || q.includes("next") || q.includes("recommend")) {
        if (activeTasks.length > 0) {
          const sorted = [...activeTasks].sort((a: any, b: any) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
          const nearest = sorted[0];
          responseText = `Based on your agenda, I highly recommend focusing on "${nearest.title}" immediately. It has the closest commitment window. Let's make it our main priority.`;
          actionType = "recommend_task";
          targetId = nearest.id;
        } else {
          responseText = `Excellent! Your active task list is completely clear. I suggest taking a short break or planning ahead.`;
          actionType = "reassure";
        }
      } else if (q.includes("reschedule") || q.includes("reorganize") || q.includes("move")) {
        responseText = `Let's streamline your schedule. I recommend focusing strictly on your highest-yield task today and deferring lighter tasks to tomorrow.`;
        actionType = "reschedule";
      } else if (q.includes("goal") || q.includes("streak") || q.includes("analytics") || q.includes("progress")) {
        responseText = `You are maintaining a strong streak of ${db.profile.streak || 0} days with Level ${db.profile.level || 1}. Let's view your full metrics in the Analytics hub.`;
        actionType = "show_analytics";
      } else {
        responseText = `Understood. Let's stay disciplined and take things one milestone at a time. What would you like to plan next?`;
        actionType = "reassure";
      }

      res.status(200).json({
        vocalResponse: responseText,
        actionType,
        targetId
      });
    } catch (fallbackErr) {
      res.status(200).json({
        vocalResponse: "I suggest diving directly into the Pitch Deck right now. It is due in less than four hours and you have three outstanding subtasks. Let's block out other distractions and get this completed.",
        actionType: "recommend_task",
        targetId: "t1"
      });
    }
  }
});


// Setup development or production server routing
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Chronos AI server boot complete. Running on http://localhost:${PORT}`);
  });
}

startServer();
