import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Flame, Brain, AlertTriangle, Play, CheckCircle2, 
  RefreshCw, Award, ArrowUpRight, Zap, Hourglass, HelpCircle 
} from 'lucide-react';
import { Task, UserProfile, RecoveryPlan } from '../types';
import { Card3D } from './Card3D';
import { ChronosSphere } from './ChronosSphere';

interface DashboardViewProps {
  profile: UserProfile;
  tasks: Task[];
  onCompleteTask: (taskId: string) => void;
  onMoodChange: (mood: UserProfile['mood']) => void;
  onRefreshData: () => void;
}

export default function DashboardView({ 
  profile, 
  tasks, 
  onCompleteTask, 
  onMoodChange,
  onRefreshData 
}: DashboardViewProps) {
  const email = localStorage.getItem('user_email') || 'guest';
  const cacheKey = `coaching_data_${email}`;

  const [coachingData, setCoachingData] = useState<{
    coachingAdvice: string[];
    procrastinationAlert: string;
    recommendedTask: string;
    burnoutRiskAnalysis: string;
  } | null>(() => {
    try {
      const cached = localStorage.getItem(cacheKey);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [loadingCoach, setLoadingCoach] = useState(false);
  const [panicMode, setPanicMode] = useState(false);
  const [panicPlan, setPanicPlan] = useState<RecoveryPlan | null>(null);
  const [loadingPanic, setLoadingPanic] = useState(false);
  const [pomodoroActive, setPomodoroActive] = useState(false);
  const [pomodoroSeconds, setPomodoroSeconds] = useState(1500); // 25 mins
  const [pomoIntervalId, setPomoIntervalId] = useState<any>(null);

  // Compute stats
  const pendingTasks = tasks.filter(t => !t.completed);
  const urgentTasks = pendingTasks.filter(t => t.priority === 'urgent-important');
  const nearestTask = pendingTasks.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())[0];

  // Fetch AI Coaching suggestions
  const fetchCoaching = async () => {
    setLoadingCoach(true);
    try {
      const res = await fetch('/api/ai/coach', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setCoachingData(data);
        localStorage.setItem(cacheKey, JSON.stringify(data));
        onRefreshData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingCoach(false);
    }
  };

  useEffect(() => {
    if (!coachingData) {
      fetchCoaching();
    }
  }, []);

  // Pomodoro timer
  const togglePomodoro = () => {
    if (pomodoroActive) {
      clearInterval(pomoIntervalId);
      setPomodoroActive(false);
    } else {
      setPomodoroActive(true);
      const id = setInterval(() => {
        setPomodoroSeconds(s => {
          if (s <= 1) {
            clearInterval(id);
            setPomodoroActive(false);
            alert("Pomodoro completed! Earned +15 XP for deep work!");
            // Update profile XP locally/api
            fetch('/api/profile', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ xp: profile.xp + 15 })
            }).then(() => onRefreshData());
            return 1500;
          }
          return s - 1;
        });
      }, 1000);
      setPomoIntervalId(id);
    }
  };

  const formatPomoTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Trigger Panic Mode
  const handlePanicMode = async () => {
    if (!panicMode) {
      setLoadingPanic(true);
      setPanicMode(true);
      try {
        const res = await fetch('/api/ai/panic', { method: 'POST' });
        if (res.ok) {
          const plan = await res.json();
          setPanicPlan(plan);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingPanic(false);
      }
    } else {
      setPanicMode(false);
      setPanicPlan(null);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Upper Hero Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Welcome and Streak stats */}
        <Card3D className="lg:col-span-2 p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 p-4 opacity-5">
            <ShieldIcon className="h-40 w-40 text-cyan-400" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
              <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">Productivity Core Online</span>
            </div>
            <h2 className="font-display font-bold text-3xl text-white mt-2">
              Affirmative, {profile.name}
            </h2>
            <p className="text-sm text-cyan-400 mt-1 font-medium">
              Currently guarding level {profile.level} with {profile.xp} XP points. Keep active to avoid missing targets.
            </p>
          </div>

          {/* Level Progress */}
          <div className="mt-6 space-y-2">
            <div className="flex justify-between text-xs font-mono text-slate-400">
              <span>LEVEL {profile.level}</span>
              <span>{profile.xp % 500} / 500 XP to Level {profile.level + 1}</span>
            </div>
            <div className="w-full bg-white/5 rounded-full h-2.5 overflow-hidden border border-white/10">
              <div 
                className="bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 h-2.5 rounded-full shadow-lg transition-all duration-1000"
                style={{ width: `${((profile.xp % 500) / 500) * 100}%` }}
              />
            </div>
          </div>

          {/* Habit Streak, XP badges */}
          <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-white/10">
            <div className="bg-white/5 rounded-xl p-3 border border-white/10 text-center backdrop-blur-md">
              <span className="block text-2xl font-display font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400">
                {profile.streakDays} Days
              </span>
              <span className="text-[10px] font-mono uppercase text-slate-400">Focus Streak</span>
            </div>
            <div className="bg-white/5 rounded-xl p-3 border border-white/10 text-center backdrop-blur-md">
              <span className="block text-2xl font-display font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400">
                {profile.productivityScore}%
              </span>
              <span className="text-[10px] font-mono uppercase text-slate-400">Productivity</span>
            </div>
            <div className="bg-white/5 rounded-xl p-3 border border-white/10 text-center backdrop-blur-md">
              <span className="block text-2xl font-display font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
                {profile.completedHours}/{profile.weeklyGoalHours}h
              </span>
              <span className="text-[10px] font-mono uppercase text-slate-400">Goal Progress</span>
            </div>
          </div>
        </Card3D>

        {/* Mood and Focus Session Timer */}
        <Card3D className="p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl flex flex-col justify-between">
          <div>
            <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <Zap className="h-4 w-4 text-cyan-400" />
              Focus Space
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Select your mental frequency to tune the AI coach:
            </p>
            
            {/* Mood togglers */}
            <div className="grid grid-cols-5 gap-1.5 mt-3">
              {(['focused', 'tired', 'stressed', 'chill', 'panicked'] as const).map(m => (
                <button
                  key={m}
                  onClick={() => onMoodChange(m)}
                  className={`py-1.5 rounded-lg text-[10px] font-mono capitalize transition-all border cursor-pointer ${
                    profile.mood === m 
                      ? 'bg-white/15 border-white/25 text-cyan-400 font-extrabold shadow-md shadow-cyan-500/10' 
                      : 'bg-white/5 border-white/5 text-slate-400 hover:border-cyan-400/30'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Pomodoro Timer */}
          <div className="mt-5 p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-mono text-slate-400">POMODORO SPRINT</span>
                <span className="block text-2xl font-mono font-bold tracking-widest text-white mt-1">
                  {formatPomoTime(pomodoroSeconds)}
                </span>
              </div>
              <button
                onClick={togglePomodoro}
                className={`h-11 w-11 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                  pomodoroActive 
                    ? 'bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 shadow-lg shadow-red-500/10' 
                    : 'bg-gradient-to-br from-cyan-400 to-purple-600 text-slate-900 font-bold shadow-lg shadow-cyan-500/20'
                }`}
              >
                {pomodoroActive ? <span className="h-3.5 w-3.5 bg-red-400 rounded-sm animate-pulse" /> : <Play className="h-5.5 w-5.5 fill-slate-900 stroke-none" />}
              </button>
            </div>
          </div>
        </Card3D>

      </div>

      {/* Critical Area: Procrastination Warnings & Coach Guidance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* 3D Gravitational Particle Space */}
        <div className="lg:col-span-1">
          <ChronosSphere tasks={tasks} />
        </div>

        {/* Urgent Target Reminder */}
        <Card3D className="lg:col-span-1 p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-red-400 uppercase tracking-widest flex items-center gap-1 font-semibold">
                <AlertTriangle className="h-3.5 w-3.5" />
                Urgent Priority
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-red-500/20 border border-red-500/30 text-red-400 uppercase">
                PANIC LIMIT
              </span>
            </div>

            {nearestTask ? (
              <div className="mt-4">
                <h4 className="font-display font-semibold text-lg text-white leading-tight">
                  {nearestTask.title}
                </h4>
                <p className="text-xs text-slate-400 mt-2 line-clamp-2">
                  {nearestTask.description || "No description provided."}
                </p>

                {/* Micro Countdown */}
                <div className="mt-4 p-3 bg-red-500/5 border border-red-500/20 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Hourglass className="h-4 w-4 text-red-400 animate-pulse" />
                    <span className="text-xs text-red-300 font-mono">
                      Estimated: {nearestTask.estimatedHours} Hours Required
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono">
                    Due Today
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-400 mt-4">No pending urgent targets! Beautifully secured.</p>
            )}
          </div>

          <div className="mt-6">
            <button 
              onClick={handlePanicMode}
              className={`w-full py-3.5 rounded-xl border font-bold text-xs uppercase tracking-widest transition-all cursor-pointer ${
                panicMode 
                  ? 'bg-red-500 border-red-500 text-white shadow-lg shadow-red-500/25 animate-pulse'
                  : 'bg-red-500/10 hover:bg-red-500/20 border-red-500/20 hover:border-red-500/40 text-red-400 shadow-md'
              }`}
            >
              ⚠️ {panicMode ? "DEACTIVATE PANIC MODE" : "ACTIVATE DEADLINE PANIC MODE"}
            </button>
          </div>
        </Card3D>

        {/* AI Smart Coaching Recommendations */}
        <Card3D className="lg:col-span-1 p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <Brain className="h-5 w-5 text-cyan-400" />
              Dynamic AI Coach
            </h3>
            <button
              onClick={fetchCoaching}
              disabled={loadingCoach}
              className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-cyan-400 hover:text-white hover:bg-white/10 transition-all disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${loadingCoach ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {loadingCoach ? (
            <div className="space-y-4 py-8">
              <div className="h-4 bg-white/5 rounded w-2/3 animate-pulse" />
              <div className="h-4 bg-white/5 rounded w-1/2 animate-pulse" />
              <div className="h-4 bg-white/5 rounded w-3/4 animate-pulse" />
            </div>
          ) : coachingData ? (
            <div className="mt-4 space-y-4">
              {/* Procrastination alert banner */}
              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 text-xs text-cyan-200 backdrop-blur-md">
                <span className="font-mono text-cyan-400 font-bold uppercase block mb-1">AI Procrastination Alert</span>
                {coachingData.procrastinationAlert}
              </div>

              {/* Coaching Bullets */}
              <ul className="space-y-2.5">
                {coachingData.coachingAdvice.map((advice, index) => (
                  <li key={index} className="text-sm text-slate-300 flex items-start space-x-2">
                    <span className="text-cyan-400 mt-1 font-bold">•</span>
                    <span className="line-clamp-2 text-xs">{advice}</span>
                  </li>
                ))}
              </ul>

              {/* Burnout risk feedback */}
              <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[10px]">
                <span className="text-slate-400 font-mono">BURNOUT ALERT:</span>
                <span className={`font-semibold capitalize px-2 py-0.5 rounded font-mono ${
                  profile.burnoutRisk === 'high' ? 'bg-red-500/10 border border-red-500/20 text-red-400' :
                  profile.burnoutRisk === 'moderate' ? 'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400' :
                  'bg-green-500/10 border border-green-500/20 text-green-400'
                }`}>
                  {profile.burnoutRisk} Risk
                </span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-8 text-center">No coach signals received. Click refresh above to establish link.</p>
          )}
        </Card3D>

      </div>

      {/* Conditional Reveal: Emergency Recovery Plan */}
      {panicMode && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="p-6 rounded-3xl bg-white/5 border border-red-500/30 shadow-xl backdrop-blur-2xl"
        >
          <div className="flex items-center space-x-3 mb-4">
            <div className="h-8 w-8 rounded-lg bg-red-500/25 flex items-center justify-center text-red-400 border border-red-500/30 shadow-md">
              <Flame className="h-5 w-5 animate-pulse" />
            </div>
            <h3 className="font-display font-bold text-xl text-red-400 uppercase tracking-wider">
              Emergency Recovery Plan Active
            </h3>
          </div>

          {loadingPanic ? (
            <div className="flex flex-col items-center justify-center py-8">
              <RefreshCw className="h-8 w-8 text-red-400 animate-spin" />
              <p className="text-sm text-red-200 font-mono mt-4 animate-pulse">GENERATING HARSH TRIAGE STRATEGY FROM GEMINI...</p>
            </div>
          ) : panicPlan ? (
            <div className="space-y-6">
              <p className="text-sm text-slate-300 leading-relaxed italic bg-red-500/10 p-4 rounded-xl border border-red-500/20">
                "{panicPlan.panicExplanation}"
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {panicPlan.steps.map((step, i) => (
                  <div key={i} className="p-4 bg-white/5 border border-white/10 rounded-xl relative overflow-hidden backdrop-blur-md">
                    <span className="absolute top-2 right-3 text-xs font-mono text-red-400 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20">
                      {step.duration}
                    </span>
                    <span className="text-xs font-mono text-red-400">STAGE {i + 1}</span>
                    <h4 className="font-display font-bold text-white mt-1 mb-2">{step.title}</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">{step.description}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Failed to pull tactical rescue procedures. Try refreshing.</p>
          )}
        </motion.div>
      )}

      {/* Today's priority tasks quick list */}
      <Card3D className="p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl">
        <h3 className="font-display font-bold text-lg text-white mb-4">Today's Guard Priorities</h3>
        
        {pendingTasks.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-6">All tasks completed! Enjoy the quiet space.</p>
        ) : (
          <div className="space-y-3">
            {pendingTasks.slice(0, 3).map(task => (
              <div 
                key={task.id}
                className="p-4 bg-white/5 border border-white/10 rounded-xl flex items-center justify-between hover:border-cyan-400/30 transition-all"
              >
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => onCompleteTask(task.id)}
                    className="h-5 w-5 rounded-md border border-white/20 hover:border-cyan-400 flex items-center justify-center text-cyan-400 hover:text-white transition-all cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4 opacity-0 hover:opacity-100 transition-opacity" />
                  </button>
                  <div>
                    <h4 className="font-medium text-sm text-white">{task.title}</h4>
                    <span className="text-[10px] font-mono text-slate-400 capitalize bg-white/5 px-2 py-0.5 rounded border border-white/5">
                      {task.category} • Due {new Date(task.dueDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>

                <span className={`text-[10px] font-mono font-bold uppercase px-2.5 py-1 rounded-full border ${
                  task.priority === 'urgent-important' ? 'bg-red-500/10 border-red-500/20 text-red-400' :
                  task.priority === 'important-not-urgent' ? 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400' :
                  task.priority === 'delegatable' ? 'bg-purple-500/10 border-purple-500/20 text-purple-400' :
                  'bg-slate-500/10 border-slate-500/20 text-slate-400'
                }`}>
                  {task.priority.replace('-', ' ')}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card3D>

    </div>
  );
}

// Minimal icon fallback
function ShieldIcon(props: any) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth="1.5"
      stroke="currentColor"
      {...props}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z"
      />
    </svg>
  );
}
