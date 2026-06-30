import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Plus, CheckSquare, Trash2, HelpCircle, 
  ChevronRight, Calendar, Sparkles, AlertCircle, Clock, CheckCircle2 
} from 'lucide-react';
import { Task, Subtask } from '../types';

interface TaskPlannerViewProps {
  tasks: Task[];
  onAddTask: (task: Omit<Task, 'id' | 'completed' | 'subtasks' | 'procrastinationRisk'>) => void;
  onUpdateTask: (taskId: string, updates: Partial<Task>) => void;
  onDeleteTask: (taskId: string) => void;
  onCompleteTask: (taskId: string) => void;
}

export default function TaskPlannerView({ 
  tasks, 
  onAddTask, 
  onUpdateTask, 
  onDeleteTask,
  onCompleteTask 
}: TaskPlannerViewProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [loadingBreakdown, setLoadingBreakdown] = useState<string | null>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [estimatedHours, setEstimatedHours] = useState('2');
  const [priority, setPriority] = useState<Task['priority']>('important-not-urgent');
  const [category, setCategory] = useState('Work');

  const handleCreateTask = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onAddTask({
      title,
      description,
      dueDate: dueDate ? new Date(dueDate).toISOString() : new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      estimatedHours: Number(estimatedHours) || 2,
      priority,
      category,
    });
    // Reset form
    setTitle('');
    setDescription('');
    setDueDate('');
    setEstimatedHours('2');
    setPriority('important-not-urgent');
    setCategory('Work');
    setShowAddModal(false);
  };

  // Divide tasks into matrix quadrants
  const quadrants: {
    key: Task['priority'];
    title: string;
    sub: string;
    color: string;
    border: string;
    bg: string;
  }[] = [
    {
      key: 'urgent-important',
      title: 'Urgent & Important',
      sub: 'Do immediately. Deadlines on the horizon.',
      color: 'text-red-400',
      border: 'border-red-500/20',
      bg: 'bg-red-500/5'
    },
    {
      key: 'important-not-urgent',
      title: 'Important but Not Urgent',
      sub: 'Plan & schedule deep focus blocks.',
      color: 'text-cyan-400',
      border: 'border-cyan-500/20',
      bg: 'bg-cyan-500/5'
    },
    {
      key: 'delegatable',
      title: 'Delegatable',
      sub: 'Busywork, minor, or route to team members.',
      color: 'text-yellow-400',
      border: 'border-yellow-500/20',
      bg: 'bg-yellow-500/5'
    },
    {
      key: 'low-priority',
      title: 'Low Priority / Backlog',
      sub: 'Backburner. Drop, postpone or do later.',
      color: 'text-slate-400',
      border: 'border-white/10',
      bg: 'bg-white/5'
    }
  ];

  // Request Gemini AI breakdown of a task into micro subtasks
  const handleAIBreakdown = async (task: Task) => {
    setLoadingBreakdown(task.id);
    try {
      const res = await fetch('/api/ai/breakdown', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskId: task.id,
          title: task.title,
          description: task.description
        })
      });
      if (res.ok) {
        const data = await res.json();
        // Update task with the new subtasks from server
        onUpdateTask(task.id, { subtasks: data.subtasks });
        // Update selection if active
        if (selectedTask?.id === task.id) {
          setSelectedTask({ ...task, subtasks: data.subtasks });
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingBreakdown(null);
    }
  };

  const toggleSubtask = (task: Task, subtaskId: string) => {
    const updatedSubtasks = task.subtasks.map(s => 
      s.id === subtaskId ? { ...s, completed: !s.completed } : s
    );
    onUpdateTask(task.id, { subtasks: updatedSubtasks });
    if (selectedTask?.id === task.id) {
      setSelectedTask({ ...task, subtasks: updatedSubtasks });
    }
  };

  return (
    <div className="space-y-6 font-sans">
      
      {/* Header with quick creation action */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display font-bold text-2xl text-white">Intelligent Priority Matrix</h2>
          <p className="text-sm text-slate-400">AI automatically clusters your deadlines into four tactical blocks.</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-br from-cyan-400 to-purple-600 text-slate-900 font-bold text-sm flex items-center gap-2 hover:opacity-90 shadow-lg shadow-cyan-500/20 transition-all cursor-pointer"
        >
          <Plus className="h-4.5 w-4.5 stroke-[3]" />
          <span>ADD TARGET TASK</span>
        </button>
      </div>

      {/* The 2x2 Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {quadrants.map(q => {
          const quadrantTasks = tasks.filter(t => t.priority === q.key);
          return (
            <div 
              key={q.key}
              className={`p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl flex flex-col justify-between min-h-[300px]`}
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <h3 className={`font-display font-bold text-lg ${q.color}`}>{q.title}</h3>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-slate-400 uppercase px-2 py-0.5 rounded bg-white/5 border border-white/5 font-semibold">
                      {quadrantTasks.length} {quadrantTasks.length === 1 ? 'Task' : 'Tasks'}
                    </span>
                    <button
                      onClick={() => {
                        setPriority(q.key);
                        setTitle('');
                        setDescription('');
                        setDueDate('');
                        setEstimatedHours('2');
                        setCategory('Work');
                        setShowAddModal(true);
                      }}
                      className="px-2.5 py-1 rounded bg-gradient-to-br from-cyan-400 to-purple-600 text-slate-900 text-[10px] font-bold uppercase tracking-wider transition-all hover:opacity-95 shadow-sm shadow-cyan-500/10 cursor-pointer"
                    >
                      + Add Details
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-400 mb-4">{q.sub}</p>

                {/* Task items list inside Quadrant */}
                <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                  {quadrantTasks.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-600 font-mono">
                      No active targets in this sector.
                    </div>
                  ) : (
                    quadrantTasks.map(task => (
                      <div 
                        key={task.id}
                        onClick={() => setSelectedTask(task)}
                        className={`p-3 rounded-xl bg-white/5 border border-white/10 ${task.completed ? 'opacity-50' : ''} hover:border-cyan-400/30 transition-all cursor-pointer flex items-center justify-between group`}
                      >
                        <div className="flex items-center space-x-3 truncate">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onCompleteTask(task.id);
                            }}
                            className="h-4.5 w-4.5 rounded border border-white/20 hover:border-cyan-400 flex items-center justify-center text-cyan-400 hover:text-white transition-all shrink-0"
                          >
                            {task.completed && <CheckCircle2 className="h-3.5 w-3.5 fill-cyan-400 text-black stroke-none" />}
                          </button>
                          <span className={`text-sm truncate ${task.completed ? 'line-through text-slate-500' : 'text-slate-200 font-medium'}`}>
                            {task.title}
                          </span>
                        </div>

                        <div className="flex items-center space-x-2 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity">
                          {task.subtasks.length > 0 && (
                            <span className="text-[10px] font-mono bg-white/5 border border-white/5 px-1.5 py-0.5 rounded text-cyan-400">
                              {task.subtasks.filter(s => s.completed).length}/{task.subtasks.length} subtasks
                            </span>
                          )}
                          <ChevronRight className="h-4 w-4 text-slate-500 group-hover:text-cyan-400 transition-colors" />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Task Details Modal / Drawer */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-xl bg-slate-900/95 border border-white/15 rounded-3xl p-6 shadow-2xl backdrop-blur-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
              <span className="px-2.5 py-1 rounded text-xs font-mono bg-white/5 border border-white/10 text-cyan-400 capitalize font-medium">
                {selectedTask.category} Sector
              </span>
              <button
                onClick={() => setSelectedTask(null)}
                className="text-slate-400 hover:text-white transition-colors font-mono text-xs px-2.5 py-1 rounded bg-white/5 border border-white/10 cursor-pointer"
              >
                Close ESC
              </button>
            </div>

            <h3 className="font-display font-bold text-xl text-white mb-2">{selectedTask.title}</h3>
            <p className="text-sm text-slate-400 mb-6 leading-relaxed">{selectedTask.description || "No description provided."}</p>

            {/* Metrics */}
            <div className="grid grid-cols-3 gap-3 p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-md mb-6">
              <div>
                <span className="block text-[10px] font-mono text-slate-500 uppercase">Est. Duration</span>
                <span className="text-sm font-medium text-white flex items-center gap-1.5 mt-0.5">
                  <Clock className="h-4 w-4 text-cyan-400" />
                  {selectedTask.estimatedHours} Hours
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-mono text-slate-500 uppercase">Deadline</span>
                <span className="text-sm font-medium text-white flex items-center gap-1.5 mt-0.5">
                  <Calendar className="h-4 w-4 text-cyan-400" />
                  {new Date(selectedTask.dueDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-mono text-slate-500 uppercase">Procrastination Alert</span>
                <span className={`text-xs font-semibold uppercase px-2 py-0.5 rounded inline-block mt-0.5 ${
                  selectedTask.procrastinationRisk === 'high' ? 'bg-red-500/10 border border-red-500/20 text-red-400' :
                  selectedTask.procrastinationRisk === 'medium' ? 'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400' :
                  'bg-green-500/10 border border-green-500/20 text-green-400'
                }`}>
                  {selectedTask.procrastinationRisk} Risk
                </span>
              </div>
            </div>

            {/* Subtask / Study Plan section with Gemini Option */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-display font-bold text-white flex items-center gap-2">
                  <CheckSquare className="h-4.5 w-4.5 text-cyan-400" />
                  Active Breakdown & Checklist
                </h4>

                <button
                  onClick={() => handleAIBreakdown(selectedTask)}
                  disabled={loadingBreakdown === selectedTask.id}
                  className="px-3 py-1.5 rounded-lg bg-gradient-to-br from-cyan-400 to-purple-600 hover:opacity-90 text-slate-900 font-bold text-xs flex items-center gap-1.5 shadow-md shadow-cyan-500/15 disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 fill-slate-900 stroke-none" />
                  <span>{loadingBreakdown === selectedTask.id ? "BREAKING DOWN..." : "BREAK DOWN WITH GEMINI"}</span>
                </button>
              </div>

              {selectedTask.subtasks.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 bg-white/5 text-center rounded-xl border border-white/10 font-mono">
                  No structured micro steps yet. Let Gemini AI generate an optimized study / execution plan.
                </p>
              ) : (
                <div className="space-y-2 max-h-[200px] overflow-y-auto">
                  {selectedTask.subtasks.map(sub => (
                    <div 
                      key={sub.id}
                      onClick={() => toggleSubtask(selectedTask, sub.id)}
                      className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center space-x-3 cursor-pointer hover:border-cyan-400/30 transition-all"
                    >
                      <button className="h-4 w-4 rounded border border-white/20 flex items-center justify-center text-cyan-400 shrink-0">
                        {sub.completed && <div className="h-2 w-2 bg-cyan-400 rounded-sm" />}
                      </button>
                      <span className={`text-xs ${sub.completed ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                        {sub.title}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="border-t border-white/10 pt-4 mt-6 flex items-center justify-between">
              <button
                onClick={() => {
                  onDeleteTask(selectedTask.id);
                  setSelectedTask(null);
                }}
                className="px-3.5 py-2.5 rounded-xl border border-red-500/20 bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:text-white transition-all text-xs flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                <span>TERMINATE TARGET</span>
              </button>
              <button
                onClick={() => {
                  onCompleteTask(selectedTask.id);
                  setSelectedTask(null);
                }}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-br from-cyan-400 to-purple-600 text-slate-900 font-bold text-xs flex items-center gap-1 cursor-pointer hover:opacity-90"
              >
                <CheckSquare className="h-4 w-4" />
                <span>MARK COMPLETED</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Task Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900/95 border border-white/15 rounded-3xl p-6 shadow-2xl backdrop-blur-2xl">
            <h3 className="font-display font-bold text-lg text-white mb-4">Launch New Target Task</h3>
            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label className="block text-[10px] font-mono text-slate-300 uppercase tracking-widest mb-1 font-semibold">Task Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-cyan-400/50 backdrop-blur-md transition-all"
                  placeholder="e.g. Prep Final Lab Slides"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-300 uppercase tracking-widest mb-1 font-semibold">Description / Target Brief</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white h-20 focus:outline-none focus:border-cyan-400/50 backdrop-blur-md transition-all"
                  placeholder="State requirements and constraints..."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-300 uppercase tracking-widest mb-1 font-semibold">Due Date</label>
                  <input
                    type="datetime-local"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-[10px] text-white focus:outline-none focus:border-cyan-400/50 backdrop-blur-md transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-300 uppercase tracking-widest mb-1 font-semibold">Est. Duration (hrs)</label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    required
                    value={estimatedHours}
                    onChange={(e) => setEstimatedHours(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-cyan-400/50 backdrop-blur-md transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-300 uppercase tracking-widest mb-1 font-semibold">Priority Sector</label>
                  <select
                    value={priority}
                    onChange={(e: any) => setPriority(e.target.value)}
                    className="w-full bg-[#1c1830] border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-cyan-400/50 backdrop-blur-md transition-all cursor-pointer"
                  >
                    <option value="urgent-important">Urgent & Important</option>
                    <option value="important-not-urgent">Important & Not Urgent</option>
                    <option value="delegatable">Delegatable / Urgent</option>
                    <option value="low-priority">Low Priority</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-300 uppercase tracking-widest mb-1 font-semibold">Category / Tags</label>
                  <input
                    type="text"
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-cyan-400/50 backdrop-blur-md transition-all"
                    placeholder="e.g. Work, School, Personal"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:text-white transition-all text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-gradient-to-br from-cyan-400 to-purple-600 text-slate-900 font-bold text-xs hover:opacity-95 transition-all cursor-pointer"
                >
                  Authorize Launch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
