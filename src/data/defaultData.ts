import { Task, Habit, UserProfile, CalendarEvent } from '../types';

export const DEFAULT_PROFILE: UserProfile = {
  name: '',
  email: '',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256',
  xp: 0,
  level: 1,
  badges: [],
  weeklyGoalHours: 20,
  completedHours: 0,
  mood: 'focused',
  streakDays: 0,
  productivityScore: 100,
  focusScore: 0,
  burnoutRisk: 'low'
};

export const DEFAULT_TASKS: Task[] = [];

export const DEFAULT_HABITS: Habit[] = [];

export const DEFAULT_CALENDAR_EVENTS: CalendarEvent[] = [];
