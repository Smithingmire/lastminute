import { useState } from 'react';
import { motion } from 'motion/react';
import { 
  BarChart2, Zap, Hourglass, Flame, 
  TrendingUp, RefreshCw, Calendar, Sparkles, AlertCircle 
} from 'lucide-react';
import { Task, UserProfile } from '../types';

interface AnalyticsViewProps {
  tasks: Task[];
  profile: UserProfile;
}

export default function AnalyticsView({ tasks, profile }: AnalyticsViewProps) {
  const [recomputing, setRecomputing] = useState(false);

  // Stats derivation
  const completedTasks = tasks.filter(t => t.completed);
  const pendingTasks = tasks.filter(t => !t.completed);
  const totalTasks = tasks.length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks.length / totalTasks) * 100) : 0;

  // Group tasks by category for visual graph representation
  const categoryCounts: { [key: string]: number } = {};
  tasks.forEach(t => {
    categoryCounts[t.category] = (categoryCounts[t.category] || 0) + 1;
  });

  const categories = Object.keys(categoryCounts).map(name => ({
    name,
    count: categoryCounts[name],
    percentage: Math.round((categoryCounts[name] / (totalTasks || 1)) * 100)
  }));

  const handleRecalculate = () => {
    setRecomputing(true);
    setTimeout(() => {
      setRecomputing(false);
    }, 1000);
  };

  // Heatmap completions (simulation)
  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const heatmapData = [
    { day: 'Mon', count: 3 },
    { day: 'Tue', count: 5 },
    { day: 'Wed', count: 2 },
    { day: 'Thu', count: 6 },
    { day: 'Fri', count: 4 },
    { day: 'Sat', count: 1 },
    { day: 'Sun', count: 3 },
  ];

  return (
    <div className="space-y-6 font-sans">
      
      {/* Header section */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display font-bold text-2xl text-white">Chrono-Analytics Terminal</h2>
          <p className="text-sm text-slate-400 font-medium">Deep telemetry modeling your completion rates, cognitive load index, and fatigue margins.</p>
        </div>
        <button
          onClick={handleRecalculate}
          disabled={recomputing}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-br from-cyan-400 to-purple-600 text-slate-900 border-none font-bold hover:opacity-95 shadow-lg shadow-cyan-500/15 text-xs flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${recomputing ? 'animate-spin' : ''}`} />
          <span>{recomputing ? "RECOMPUTING METRIC MATRIX..." : "RECALCULATE TELEMETRY"}</span>
        </button>
      </div>

      {/* Main Stats Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        
        <div className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl text-center shadow-lg">
          <span className="text-[10px] font-mono text-slate-400 uppercase font-semibold">Task Completion</span>
          <h3 className="text-4xl font-display font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 mt-2">
            {completionRate}%
          </h3>
          <p className="text-[10px] text-cyan-300 mt-1 font-mono font-medium">
            {completedTasks.length} / {totalTasks} finished
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl text-center shadow-lg">
          <span className="text-[10px] font-mono text-slate-400 uppercase font-semibold">Productivity Index</span>
          <h3 className="text-4xl font-display font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400 mt-2">
            {profile.productivityScore}
          </h3>
          <p className="text-[10px] text-cyan-300 mt-1 font-mono font-medium">
            Optimized by cognitive sprints
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl text-center shadow-lg">
          <span className="text-[10px] font-mono text-slate-400 uppercase font-semibold">Focus Score</span>
          <h3 className="text-4xl font-display font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-purple-300 mt-2">
            {profile.focusScore}
          </h3>
          <p className="text-[10px] text-cyan-300 mt-1 font-mono font-medium">
            Steady state focus hours
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl text-center shadow-lg">
          <span className="text-[10px] font-mono text-slate-400 uppercase font-semibold">Burnout Coefficient</span>
          <h3 className={`text-4xl font-display font-black mt-2 uppercase text-transparent bg-clip-text bg-gradient-to-br ${
            profile.burnoutRisk === 'high' ? 'from-red-400 to-orange-500' :
            profile.burnoutRisk === 'moderate' ? 'from-yellow-400 to-amber-500' :
            'from-green-400 to-emerald-500'
          }`}>
            {profile.burnoutRisk}
          </h3>
          <p className="text-[10px] text-slate-400 mt-1 font-mono font-medium">
            Fatigue Threshold Assessment
          </p>
        </div>

      </div>

      {/* Graphical section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* SVG Category Bar Chart */}
        <div className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl shadow-lg">
          <h3 className="font-display font-semibold text-white mb-6 flex items-center gap-2">
            <BarChart2 className="h-5 w-5 text-cyan-400" />
            Category Allocation
          </h3>

          <div className="space-y-4">
            {categories.map((c, i) => (
              <div key={i} className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-200 font-medium">{c.name} Sector</span>
                  <span className="text-cyan-300 font-semibold">{c.count} {c.count === 1 ? 'task' : 'tasks'} ({c.percentage}%)</span>
                </div>
                <div className="w-full bg-white/5 rounded-full h-3 overflow-hidden border border-white/5">
                  <div 
                    className="bg-gradient-to-r from-cyan-400 to-purple-600 h-3 rounded-full transition-all duration-1000"
                    style={{ width: `${c.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Heatmap Completions Grid */}
        <div className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl shadow-lg">
          <h3 className="font-display font-semibold text-white mb-4 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-cyan-400" />
            Productivity Heatmap (Weekly Completions)
          </h3>
          <p className="text-xs text-slate-400 mb-6 font-medium">Aggregated tracking visualizing completed focus activities over the last 7 days.</p>

          <div className="flex items-end justify-between gap-2 h-36 border-b border-white/5 pb-2">
            {heatmapData.map((h, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2">
                <div className="w-full bg-white/5 rounded-t-lg relative flex items-end overflow-hidden h-24 border border-white/5 backdrop-blur-sm">
                  <div 
                    className="w-full bg-gradient-to-t from-cyan-500 to-purple-500 transition-all duration-1000 rounded-t-md animate-pulse"
                    style={{ height: `${(h.count / 8) * 100}%` }}
                  />
                  <span className="absolute inset-0 flex items-center justify-center text-[10px] font-mono font-bold text-white shadow-sm">
                    {h.count}
                  </span>
                </div>
                <span className="text-[10px] font-mono text-slate-400 font-medium">{h.day}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* AI Predictive Fatigue Report */}
      <div className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl shadow-lg">
        <div className="flex items-center space-x-2.5 mb-2">
          <Sparkles className="h-5 w-5 text-cyan-400 fill-cyan-400/10" />
          <h3 className="font-display font-bold text-white">AI Predictive Burnout Report</h3>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed font-medium">
          Based on the current volume of <strong className="text-cyan-400">{pendingTasks.filter(t => t.priority === 'urgent-important').length} urgent commitments</strong>, we project a spike in cognitive fatigue by Wednesday evening. 
          To protect executive performance, we have automatically configured a 25-minute Pomodoro buffer between meetings.
        </p>
      </div>

    </div>
  );
}
