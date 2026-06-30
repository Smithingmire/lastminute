import { useState, useEffect } from 'react';
import { 
  Shield, LayoutDashboard, Calendar, Brain, 
  BarChart3, Settings, LogOut, CheckSquare, 
  Menu, X, Sparkles, Zap, Award, User 
} from 'lucide-react';
import LandingPage from './components/LandingPage';
import SignInPage from './components/SignInPage';
import DashboardView from './components/DashboardView';
import TaskPlannerView from './components/TaskPlannerView';
import CalendarView from './components/CalendarView';
import AIAssistantView from './components/AIAssistantView';
import AnalyticsView from './components/AnalyticsView';
import SettingsView from './components/SettingsView';
import { Task, Habit, UserProfile, CalendarEvent } from './types';

// Intercept all fetch requests to inject X-User-Email header automatically
const originalFetch = window.fetch;
try {
  Object.defineProperty(window, 'fetch', {
    value: async function (input: RequestInfo | URL, init?: RequestInit) {
      const email = localStorage.getItem('user_email');
      if (email) {
        init = init || {};
        if (!init.headers) {
          init.headers = {};
        }
        if (init.headers instanceof Headers) {
          init.headers.set('X-User-Email', email);
        } else if (Array.isArray(init.headers)) {
          init.headers.push(['X-User-Email', email]);
        } else {
          (init.headers as any)['X-User-Email'] = email;
        }
      }
      return originalFetch.call(window, input, init);
    },
    writable: true,
    configurable: true
  });
} catch (e) {
  console.warn("Failed to redefine window.fetch with Object.defineProperty, trying fallback:", e);
  try {
    (window as any).fetch = async function (input: any, init: any) {
      const email = localStorage.getItem('user_email');
      if (email) {
        init = init || {};
        if (!init.headers) {
          init.headers = {};
        }
        if (init.headers instanceof Headers) {
          init.headers.set('X-User-Email', email);
        } else if (Array.isArray(init.headers)) {
          init.headers.push(['X-User-Email', email]);
        } else {
          (init.headers as any)['X-User-Email'] = email;
        }
      }
      return originalFetch.call(window, input, init);
    };
  } catch (err) {
    console.error("Could not intercept fetch:", err);
  }
}

type ActiveView = 'landing' | 'signin' | 'dashboard' | 'planner' | 'calendar' | 'assistant' | 'analytics' | 'settings';

export default function App() {
  const [user, setUser] = useState<{ loggedIn: boolean; name: string; email: string }>(() => {
    const email = localStorage.getItem('user_email');
    const name = localStorage.getItem('user_name');
    if (email) {
      return { loggedIn: true, name: name || '', email };
    }
    return { loggedIn: false, name: '', email: '' };
  });
  const [view, setView] = useState<ActiveView>(() => {
    const email = localStorage.getItem('user_email');
    return email ? 'dashboard' : 'landing';
  });

  // State
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Load all telemetry & stats from backend REST API
  const loadData = async () => {
    setLoading(true);
    try {
      const [profileRes, tasksRes, habitsRes, calendarRes] = await Promise.all([
        fetch('/api/profile'),
        fetch('/api/tasks'),
        fetch('/api/habits'),
        fetch('/api/calendar')
      ]);

      if (profileRes.ok && tasksRes.ok && habitsRes.ok && calendarRes.ok) {
        const profileData = await profileRes.json();
        const tasksData = await tasksRes.json();
        const habitsData = await habitsRes.json();
        const calendarData = await calendarRes.json();

        setProfile(profileData);
        setTasks(tasksData);
        setHabits(habitsData);
        setCalendarEvents(calendarData);
      }
    } catch (err) {
      console.error("Failed to load telemetry data from Express backend:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user.loggedIn) {
      loadData();
    }
  }, [user.loggedIn]);

  // Handle SignIn
  const handleSignIn = (name: string, email: string) => {
    localStorage.setItem('user_email', email);
    localStorage.setItem('user_name', name);
    setUser({ loggedIn: true, name, email });
    setView('dashboard');
    // Save info or update backend profile
    fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email })
    }).then(() => loadData());
  };

  // Add a task
  const handleAddTask = async (newTaskData: Omit<Task, 'id' | 'completed' | 'subtasks' | 'procrastinationRisk'>) => {
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTaskData)
      });
      if (res.ok) {
        loadData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Update a task (e.g., checklist subtasks, risk)
  const handleUpdateTask = async (taskId: string, updates: Partial<Task>) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      if (res.ok) {
        loadData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete a task
  const handleDeleteTask = async (taskId: string) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        loadData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Complete / Checkoff a task & earn XP + levels!
  const handleCompleteTask = async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task || !profile) return;

    const newCompletedState = !task.completed;

    try {
      // 1. Update task completed state
      await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: newCompletedState })
      });

      // 2. Compute XP reward (+50 XP for completing a task, -50 if uncompleted)
      const xpReward = newCompletedState ? 50 : -50;
      let newXP = profile.xp + xpReward;
      if (newXP < 0) newXP = 0;

      // Check level ups (every 500 XP is a level!)
      const newLevel = Math.floor(newXP / 500) + 1;
      
      const newCompletedHours = newCompletedState 
        ? profile.completedHours + task.estimatedHours 
        : profile.completedHours - task.estimatedHours;

      // Detect if user earns "Zero-Hour Savior" badge (if due date is less than 1 hour away!)
      const badges = [...profile.badges];
      const hoursLeft = (new Date(task.dueDate).getTime() - Date.now()) / (1000 * 60 * 60);
      
      if (newCompletedState && hoursLeft > 0 && hoursLeft <= 1) {
        const badgeExists = badges.some(b => b.id === 'badge_zero_hour');
        if (!badgeExists) {
          badges.push({
            id: 'badge_zero_hour',
            name: 'Zero-Hour Savior',
            description: 'Completed an urgent task within 1 hour of the deadline!',
            icon: 'Zap',
            unlockedAt: new Date().toISOString()
          });
        }
      }

      // Update profile
      await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          xp: newXP,
          level: newLevel,
          completedHours: newCompletedHours < 0 ? 0 : newCompletedHours,
          badges,
          productivityScore: Math.min(100, Math.max(0, profile.productivityScore + (newCompletedState ? 4 : -4)))
        })
      });

      // Show alert on level up!
      if (newCompletedState && newLevel > profile.level) {
        alert(`💥 UPLINK STRENGTHENED! You ranked up to Level ${newLevel}!`);
      }

      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  // Sync with simulated Google Calendar events
  const handleSyncCalendar = async () => {
    try {
      const res = await fetch('/api/calendar/sync', {
        method: 'POST'
      });
      if (res.ok) {
        loadData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Add Calendar Event
  const handleAddCalendarEvent = async (newEventData: Omit<CalendarEvent, 'id'>) => {
    try {
      const res = await fetch('/api/calendar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEventData)
      });
      if (res.ok) {
        loadData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Update profile attributes (e.g. mood, settings)
  const handleUpdateProfile = async (updates: Partial<UserProfile>) => {
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      if (res.ok) {
        loadData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Render Landing view
  if (view === 'landing') {
    return <LandingPage onStart={() => setView('signin')} />;
  }

  // Render Sign In view
  if (view === 'signin' && !user.loggedIn) {
    return <SignInPage onSignIn={handleSignIn} onBack={() => setView('landing')} />;
  }

  // Fallback loading state while bootstrapping
  if (!profile) {
    return (
      <div className="min-h-screen bg-[#020617] text-slate-100 font-sans flex items-center justify-center relative overflow-hidden">
        {/* Background Orbs for Glass Depth */}
        <div className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] bg-blue-600/20 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-5%] w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[150px]"></div>
        <div className="absolute top-[20%] right-[10%] w-[300px] h-[300px] bg-cyan-500/10 rounded-full blur-[100px]"></div>
        <div className="text-center space-y-4 z-10 p-8 bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl">
          <Shield className="h-12 w-12 text-cyan-400 animate-pulse mx-auto" />
          <p className="text-sm font-mono text-cyan-400">CONNECTING WITH LASTMUNTE ENGINE...</p>
        </div>
      </div>
    );
  }

  // Main Side navigation bar menu list
  const navItems = [
    { key: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-5 w-5" /> },
    { key: 'planner', label: 'Task Planner', icon: <CheckSquare className="h-5 w-5" /> },
    { key: 'calendar', label: 'Calendar Block', icon: <Calendar className="h-5 w-5" /> },
    { key: 'assistant', label: 'AI Voice Coach', icon: <Brain className="h-5 w-5" /> },
    { key: 'analytics', label: 'Chrono Analytics', icon: <BarChart3 className="h-5 w-5" /> },
    { key: 'settings', label: 'System Settings', icon: <Settings className="h-5 w-5" /> }
  ] as const;

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100 font-sans flex flex-col md:flex-row relative overflow-x-hidden">
      
      {/* Background Orbs for Glass Depth */}
      <div className="fixed top-[-10%] left-[-5%] w-[500px] h-[500px] bg-blue-600/20 rounded-full blur-[120px] pointer-events-none z-0" />
      <div className="fixed bottom-[-10%] right-[-5%] w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[150px] pointer-events-none z-0" />
      <div className="fixed top-[20%] right-[10%] w-[300px] h-[300px] bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none z-0" />

      {/* Header for mobile devices */}
      <header className="md:hidden w-full bg-white/5 backdrop-blur-2xl border-b border-white/10 px-5 py-4 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center space-x-2.5">
          <div className="h-8 w-8 bg-gradient-to-br from-cyan-400 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Shield className="h-4.5 w-4.5 text-slate-900" />
          </div>
          <span className="font-display font-bold text-base tracking-tight text-white">Chronos AI</span>
        </div>
        <button 
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1.5 rounded-lg border border-white/10 bg-white/5 text-cyan-400"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Sidebar Navigation (Desktop) */}
      <aside className={`fixed md:sticky top-0 left-0 bottom-0 w-64 bg-white/5 backdrop-blur-2xl border-r border-white/10 p-5 flex flex-col justify-between z-30 transition-transform duration-300 md:translate-x-0 ${mobileMenuOpen ? 'translate-x-0 h-screen' : '-translate-x-full md:h-screen md:flex'}`}>
        <div className="space-y-6">
          
          {/* Brand Logo */}
          <div className="flex items-center space-x-3 pb-5 border-b border-white/10">
            <div className="h-9 w-9 bg-gradient-to-br from-cyan-400 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Shield className="h-5 w-5 text-slate-900" />
            </div>
            <div>
              <span className="font-display font-bold text-lg tracking-tight bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
                Chronos AI
              </span>
              <span className="block text-[8px] font-mono text-slate-400 uppercase tracking-widest mt-0.5">COMPANION LINK v1.0</span>
            </div>
          </div>

          {/* User Status Profile Preview */}
          <div className="p-3.5 bg-white/5 border border-white/10 backdrop-blur-xl rounded-2xl flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-cyan-400 to-purple-600 flex items-center justify-center border border-white/20 shrink-0 font-bold text-slate-900 text-sm shadow-md shadow-cyan-500/10">
              {profile?.name ? profile.name.charAt(0).toUpperCase() : <User className="h-4 w-4 text-slate-900" />}
            </div>
            <div className="min-w-0">
              <span className="block font-medium text-xs text-white truncate">{profile.name}</span>
              <span className="text-[10px] text-cyan-400 font-mono flex items-center gap-1 mt-0.5 uppercase font-bold">
                <Zap className="h-3 w-3 fill-cyan-400" />
                Level {profile.level}
              </span>
            </div>
          </div>

          {/* Nav Items */}
          <nav className="space-y-1.5">
            {navItems.map(item => (
              <button
                key={item.key}
                onClick={() => {
                  setView(item.key);
                  setMobileMenuOpen(false);
                }}
                className={`w-full px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all flex items-center gap-3.5 cursor-pointer border ${
                  view === item.key 
                    ? 'bg-white/15 border-white/20 text-cyan-400 font-extrabold shadow-lg shadow-cyan-500/5' 
                    : 'text-slate-400 border-transparent hover:bg-white/5 hover:text-white hover:border-l-2 hover:border-cyan-400'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Logout action */}
        <div className="pt-4 border-t border-white/10">
          <button
            onClick={() => {
              localStorage.removeItem('user_email');
              localStorage.removeItem('user_name');
              setUser({ loggedIn: false, name: '', email: '' });
              setView('landing');
            }}
            className="w-full px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-red-400 flex items-center gap-3 transition-colors cursor-pointer"
          >
            <LogOut className="h-4.5 w-4.5" />
            <span>DISCONNECT LINK</span>
          </button>
        </div>
      </aside>

      {/* Main Panel Frame */}
      <main className="flex-1 p-5 md:p-8 max-w-7xl mx-auto w-full overflow-x-hidden min-h-screen">
        {loading ? (
          <div className="h-full flex items-center justify-center">
            <Shield className="h-10 w-10 text-purple-500 animate-spin" />
          </div>
        ) : (
          <>
            {view === 'dashboard' && (
              <DashboardView 
                profile={profile} 
                tasks={tasks} 
                onCompleteTask={handleCompleteTask}
                onMoodChange={(m) => handleUpdateProfile({ mood: m })}
                onRefreshData={loadData}
              />
            )}
            {view === 'planner' && (
              <TaskPlannerView 
                tasks={tasks}
                onAddTask={handleAddTask}
                onUpdateTask={handleUpdateTask}
                onDeleteTask={handleDeleteTask}
                onCompleteTask={handleCompleteTask}
              />
            )}
            {view === 'calendar' && (
              <CalendarView 
                events={calendarEvents}
                tasks={tasks}
                onSyncCalendar={handleSyncCalendar}
                onAddEvent={handleAddCalendarEvent}
              />
            )}
            {view === 'assistant' && (
              <AIAssistantView 
                tasks={tasks}
                profile={profile}
                onRefreshData={loadData}
              />
            )}
            {view === 'analytics' && (
              <AnalyticsView 
                tasks={tasks}
                profile={profile}
              />
            )}
            {view === 'settings' && (
              <SettingsView 
                profile={profile}
                onUpdateProfile={handleUpdateProfile}
              />
            )}
          </>
        )}
      </main>

    </div>
  );
}
