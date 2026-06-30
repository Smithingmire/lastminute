export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  dueDate: string; // ISO String
  estimatedHours: number;
  priority: 'urgent-important' | 'important-not-urgent' | 'low-priority' | 'delegatable';
  completed: boolean;
  subtasks: Subtask[];
  category: string;
  procrastinationRisk: 'low' | 'medium' | 'high';
  suggestedTimeSlot?: string;
}

export interface Habit {
  id: string;
  name: string;
  frequency: 'daily' | 'weekly';
  streak: number;
  lastCompleted?: string; // YYYY-MM-DD
  history: string[]; // YYYY-MM-DD
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string; // Lucide icon name
  unlockedAt: string;
}

export interface UserProfile {
  name: string;
  email: string;
  avatar: string;
  xp: number;
  level: number;
  badges: Badge[];
  weeklyGoalHours: number;
  completedHours: number;
  mood: 'focused' | 'tired' | 'stressed' | 'chill' | 'panicked';
  streakDays: number;
  productivityScore: number;
  focusScore: number;
  burnoutRisk: 'low' | 'moderate' | 'high';
}

export interface CalendarEvent {
  id: string;
  title: string;
  start: string; // ISO String
  end: string; // ISO String
  type: 'task' | 'meeting' | 'personal' | 'focus';
  description?: string;
}

export interface AICoachMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface RecoveryPlanStep {
  title: string;
  description: string;
  duration: string;
}

export interface RecoveryPlan {
  title: string;
  panicExplanation: string;
  steps: RecoveryPlanStep[];
}
