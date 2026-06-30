import { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Calendar as CalendarIcon, Clock, Users, ArrowRightLeft, 
  Sparkles, Check, CheckCircle, ShieldAlert, AlertCircle 
} from 'lucide-react';
import { CalendarEvent, Task } from '../types';

interface CalendarViewProps {
  events: CalendarEvent[];
  tasks: Task[];
  onSyncCalendar: () => void;
  onAddEvent: (evt: Omit<CalendarEvent, 'id'>) => void;
}

export default function CalendarView({ 
  events, 
  tasks, 
  onSyncCalendar, 
  onAddEvent 
}: CalendarViewProps) {
  const [syncing, setSyncing] = useState(false);
  const [syncSuccess, setSyncSuccess] = useState(false);
  const [showAddQuickFocus, setShowAddQuickFocus] = useState(false);
  const [focusTitle, setFocusTitle] = useState('Deep Work Session');
  const [focusDuration, setFocusDuration] = useState('2');

  const [showAddCustomEvent, setShowAddCustomEvent] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [customType, setCustomType] = useState<'meeting' | 'focus' | 'task' | 'other'>('focus');
  const [customStartTime, setCustomStartTime] = useState('09:00');
  const [customEndTime, setCustomEndTime] = useState('10:00');
  const [customDescription, setCustomDescription] = useState('');

  const handleAddCustomEventSubmit = () => {
    if (!customTitle.trim() || !selectedDate) return;

    const [startH, startM] = customStartTime.split(':').map(Number);
    const [endH, endM] = customEndTime.split(':').map(Number);

    const startObj = new Date(selectedDate);
    startObj.setHours(startH || 0, startM || 0, 0, 0);

    const endObj = new Date(selectedDate);
    endObj.setHours(endH || 0, endM || 0, 0, 0);

    onAddEvent({
      title: customTitle,
      start: startObj.toISOString(),
      end: endObj.toISOString(),
      type: customType as any,
      description: customDescription || 'Custom slot detail entered.'
    });

    setShowAddCustomEvent(false);
    setCustomTitle('');
    setCustomDescription('');
    setCustomType('focus');
    setCustomStartTime('09:00');
    setCustomEndTime('10:00');
  };

  const handleSync = () => {
    setSyncing(true);
    setTimeout(() => {
      onSyncCalendar();
      setSyncing(false);
      setSyncSuccess(true);
      setTimeout(() => setSyncSuccess(false), 4000);
    }, 1200);
  };

  const handleQuickFocusBlock = () => {
    const start = new Date();
    const end = new Date(start.getTime() + Number(focusDuration) * 60 * 60 * 1000);
    onAddEvent({
      title: `⚡ ${focusTitle}`,
      start: start.toISOString(),
      end: end.toISOString(),
      type: 'focus',
      description: 'Quick focus block registered to defeat procrastination.'
    });
    setFocusTitle('Deep Work Session');
    setShowAddQuickFocus(false);
  };

  // Generate beautiful simulated dates for this week
  const today = new Date();
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(today.getDate() + i - 1); // Yesterday to 5 days ahead
    return d;
  });

  return (
    <div className="space-y-6 font-sans">
      
      {/* Header section with Google Auth Status */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-white">Advanced Chrono-Calendar</h2>
          <p className="text-sm text-slate-400 font-medium">Synchronized scheduling mapping your tasks, meetings, and optimal focus blocks.</p>
        </div>

        <button
          onClick={handleSync}
          disabled={syncing}
          className={`px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all border flex items-center gap-2 cursor-pointer ${
            syncSuccess 
              ? 'bg-green-500/10 border-green-500/20 text-green-400 font-semibold'
              : 'bg-gradient-to-br from-cyan-400 to-purple-600 text-slate-900 border-none font-bold hover:opacity-95 shadow-lg shadow-cyan-500/15'
          }`}
        >
          <ArrowRightLeft className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
          <span>{syncing ? "SYNCING CALENDAR..." : syncSuccess ? "SYNC COMPLETE ✅" : "SYNC GOOGLE CALENDAR"}</span>
        </button>
      </div>

      {/* Main Grid: Weekly Timeline & AI Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Day-by-Day Timeline */}
        <div className="lg:col-span-2 space-y-4">
          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl">
            <h3 className="font-display font-semibold text-lg text-white mb-4 flex items-center gap-2">
              <CalendarIcon className="h-5 w-5 text-cyan-400" />
              This Week's Timeline
            </h3>

            <div className="space-y-5">
              {weekDays.map((day, idx) => {
                const dayString = day.toDateString();
                const isToday = day.toDateString() === today.toDateString();
                const dayEvents = events.filter(e => new Date(e.start).toDateString() === dayString);

                return (
                  <div key={idx} className={`p-4 rounded-xl border transition-all ${isToday ? 'bg-white/10 border-cyan-400/30 shadow-md shadow-cyan-500/5 backdrop-blur-md' : 'bg-white/5 border-white/5'}`}>
                    <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-3">
                      <span className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-wide">
                        {day.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}
                        {isToday && " (TODAY)"}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] font-mono text-slate-500">
                          {dayEvents.length} {dayEvents.length === 1 ? "Event" : "Events"}
                        </span>
                        <button
                          onClick={() => {
                            setSelectedDate(day);
                            setCustomTitle('');
                            setCustomDescription('');
                            setCustomType('focus');
                            setCustomStartTime('09:00');
                            setCustomEndTime('10:00');
                            setShowAddCustomEvent(true);
                          }}
                          className="px-2.5 py-1 rounded bg-gradient-to-br from-cyan-400 to-purple-600 text-slate-900 text-[10px] font-bold uppercase tracking-wider transition-all hover:opacity-95 shadow-sm shadow-cyan-500/10 cursor-pointer"
                        >
                          + Add Details
                        </button>
                      </div>
                    </div>

                    {dayEvents.length === 0 ? (
                      <p className="text-xs text-slate-500 py-2 italic">No meetings or focus blocks scheduled.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {dayEvents.map(evt => (
                          <div 
                            key={evt.id}
                            className={`p-3 rounded-lg border flex items-center justify-between text-xs backdrop-blur-sm ${
                              evt.type === 'meeting' ? 'bg-blue-500/10 border-blue-500/20 text-blue-300' :
                              evt.type === 'focus' ? 'bg-cyan-500/10 border-cyan-500/20 text-cyan-300' :
                              evt.type === 'task' ? 'bg-purple-500/10 border-purple-500/20 text-purple-300' :
                              'bg-slate-500/10 border border-slate-500/20 text-slate-300'
                            }`}
                          >
                            <div className="flex items-center space-x-3">
                              <div className={`h-2.5 w-2.5 rounded-full ${
                                evt.type === 'meeting' ? 'bg-blue-400' :
                                evt.type === 'focus' ? 'bg-cyan-400' :
                                evt.type === 'task' ? 'bg-purple-400' :
                                'bg-slate-400'
                              }`} />
                              <div>
                                <h4 className="font-semibold">{evt.title}</h4>
                                <span className="text-[10px] font-mono text-slate-400">
                                  {new Date(evt.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(evt.end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                            </div>
                            <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-black/20 border border-white/5">
                              {evt.type}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* AI Focus Hour Generator */}
        <div className="space-y-6">
          
          {/* Optimal time block suggestions */}
          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl">
            <h3 className="font-display font-semibold text-white flex items-center gap-2 mb-3">
              <Sparkles className="h-4.5 w-4.5 text-cyan-400 fill-cyan-400/10" />
              Gemini Focus Suggestions
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              AI analyzes your meetings and priority tasks to reserve high-energy cognitive windows.
            </p>

            <div className="space-y-3.5">
              <div className="p-3 bg-white/5 border border-white/10 rounded-xl backdrop-blur-md">
                <div className="flex items-center justify-between text-xs text-cyan-400 font-semibold mb-1">
                  <span>🚀 Peak Performance Window</span>
                  <span className="text-[10px] font-mono bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 px-2 py-0.5 rounded">HIGH ENERGY</span>
                </div>
                <p className="text-xs text-white font-medium">Today: 3:00 PM - 6:30 PM</p>
                <p className="text-[10px] text-slate-400 mt-1.5 leading-relaxed">
                  Best window to finish your <strong className="text-cyan-400">Investor Pitch Deck</strong>. No nearby conflicts detected.
                </p>
              </div>

              <div className="p-3 bg-white/5 border border-white/10 rounded-xl backdrop-blur-md">
                <div className="flex items-center justify-between text-xs text-purple-300 font-semibold mb-1">
                  <span>🧠 Prep study sprint</span>
                  <span className="text-[10px] font-mono bg-purple-500/10 border border-purple-500/20 text-purple-300 px-2 py-0.5 rounded">MID ENERGY</span>
                </div>
                <p className="text-xs text-white font-medium">Tomorrow: 9:00 AM - 11:30 AM</p>
                <p className="text-[10px] text-slate-400 mt-1.5 leading-relaxed">
                  Start chapters review early to avoid cramming. Highly recommended before client standups.
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowAddQuickFocus(true)}
              className="w-full mt-4 py-3 rounded-xl bg-gradient-to-br from-cyan-400 to-purple-600 text-slate-900 font-bold text-xs uppercase tracking-wider transition-all cursor-pointer hover:opacity-95 shadow-lg shadow-cyan-500/20"
            >
              Block Quick Focus Now
            </button>
          </div>

          {/* Procrastination detector warnings */}
          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl">
            <h3 className="font-display font-semibold text-white flex items-center gap-2 mb-2">
              <ShieldAlert className="h-4.5 w-4.5 text-red-400" />
              Conflict Warn System
            </h3>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">Real-time alerts triggered by stacked tasks and impending deadlines.</p>

            <div className="space-y-2.5">
              <div className="flex items-start space-x-2 text-xs text-slate-300 p-3 bg-red-500/5 border border-red-500/20 rounded-xl">
                <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5 animate-pulse" />
                <p className="leading-normal">
                  You have <strong className="text-red-400">CS-101 Study Sheet</strong> due tomorrow, but also client sync meeting scheduled simultaneously. Reschedule recommended.
                </p>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* Quick Focus Block Modal */}
      {showAddQuickFocus && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-slate-900/95 border border-white/15 rounded-3xl p-6 shadow-2xl backdrop-blur-2xl">
            <h3 className="font-display font-bold text-lg text-white mb-4">Inject Focus Block</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-mono text-slate-300 uppercase tracking-widest mb-1 font-semibold">Block Title</label>
                <input
                  type="text"
                  value={focusTitle}
                  onChange={(e) => setFocusTitle(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-cyan-400/50 backdrop-blur-md transition-all"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-300 uppercase tracking-widest mb-1 font-semibold">Block Duration (Hours)</label>
                <select
                  value={focusDuration}
                  onChange={(e) => setFocusDuration(e.target.value)}
                  className="w-full bg-[#1c1830] border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-cyan-400/50 backdrop-blur-md transition-all cursor-pointer"
                >
                  <option value="1">1 Hour Block</option>
                  <option value="2">2 Hours Block</option>
                  <option value="3">3 Hours Block</option>
                  <option value="4">4 Hours Block (Expert focus)</option>
                </select>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  onClick={() => setShowAddQuickFocus(false)}
                  className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:text-white transition-all text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleQuickFocusBlock}
                  className="px-4 py-2 rounded-lg bg-gradient-to-br from-cyan-400 to-purple-600 text-slate-900 font-bold text-xs hover:opacity-95 transition-all cursor-pointer"
                >
                  Confirm Injection
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom Event Slot Modal */}
      {showAddCustomEvent && selectedDate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900/95 border border-white/15 rounded-3xl p-6 shadow-2xl backdrop-blur-2xl">
            <h3 className="font-display font-bold text-lg text-white mb-2">Schedule Custom Details</h3>
            <p className="text-xs text-slate-400 mb-4">
              Enter your agenda and focus specs for <strong className="text-cyan-400">{selectedDate.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}</strong>.
            </p>
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-mono text-slate-300 uppercase tracking-widest mb-1.5 font-semibold">Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Brainstorming, Code Review, Deep Study"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-cyan-400/50 backdrop-blur-md transition-all"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-300 uppercase tracking-widest mb-1.5 font-semibold">Type</label>
                  <select
                    value={customType}
                    onChange={(e) => setCustomType(e.target.value as any)}
                    className="w-full bg-[#1c1830] border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-cyan-400/50 backdrop-blur-md transition-all cursor-pointer"
                  >
                    <option value="focus">⚡ Focus</option>
                    <option value="meeting">👥 Meeting</option>
                    <option value="task">📝 Task</option>
                    <option value="other">📅 Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-300 uppercase tracking-widest mb-1.5 font-semibold">Start Time</label>
                  <input
                    type="time"
                    value={customStartTime}
                    onChange={(e) => setCustomStartTime(e.target.value)}
                    className="w-full bg-[#1c1830] border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-cyan-400/50 backdrop-blur-md transition-all cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-300 uppercase tracking-widest mb-1.5 font-semibold">End Time</label>
                  <input
                    type="time"
                    value={customEndTime}
                    onChange={(e) => setCustomEndTime(e.target.value)}
                    className="w-full bg-[#1c1830] border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-cyan-400/50 backdrop-blur-md transition-all cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-300 uppercase tracking-widest mb-1.5 font-semibold">Description</label>
                <textarea
                  rows={2}
                  placeholder="Optional details, objectives or links..."
                  value={customDescription}
                  onChange={(e) => setCustomDescription(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-cyan-400/50 backdrop-blur-md transition-all resize-none"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-white/5">
                <button
                  onClick={() => setShowAddCustomEvent(false)}
                  className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:text-white transition-all text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddCustomEventSubmit}
                  disabled={!customTitle.trim()}
                  className="px-4 py-2 rounded-lg bg-gradient-to-br from-cyan-400 to-purple-600 text-slate-900 font-bold text-xs hover:opacity-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Save Details
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
