import React, { useState } from 'react';
import { 
  User, Shield, Key, Bell, Check, 
  Settings as SettingsIcon, Mail, Trophy, Sparkles 
} from 'lucide-react';
import { UserProfile } from '../types';

interface SettingsViewProps {
  profile: UserProfile;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
}

export default function SettingsView({ profile, onUpdateProfile }: SettingsViewProps) {
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [weeklyGoal, setWeeklyGoal] = useState(String(profile.weeklyGoalHours));
  const [burnoutLimit, setBurnoutLimit] = useState('moderate');
  const [procrastinationAlerts, setProcrastinationAlerts] = useState(true);
  const [pomoLength, setPomoLength] = useState('25');
  
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSave = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      onUpdateProfile({
        name,
        email,
        weeklyGoalHours: Number(weeklyGoal) || 20,
      });
      setSaving(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    }, 800);
  };

  return (
    <div className="space-y-6 font-sans">
      
      {/* Title */}
      <div>
        <h2 className="font-display font-bold text-2xl text-white">System Configuration</h2>
        <p className="text-sm text-slate-400 font-medium">Configure your guard thresholds, personal targets, and secure credentials.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Profile Edit Form */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl shadow-lg">
          <h3 className="font-display font-semibold text-white mb-6 flex items-center gap-2">
            <User className="h-5 w-5 text-cyan-400" />
            Core Personal Telemetry
          </h3>

          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-mono text-slate-300 uppercase tracking-widest mb-1.5 font-semibold">Agent Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-cyan-400/50 backdrop-blur-md transition-all"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-300 uppercase tracking-widest mb-1.5 font-semibold">Secure Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-cyan-400/50 backdrop-blur-md transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-mono text-slate-300 uppercase tracking-widest mb-1.5 font-semibold">Weekly Target Hours</label>
                <input
                  type="number"
                  required
                  value={weeklyGoal}
                  onChange={(e) => setWeeklyGoal(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-cyan-400/50 backdrop-blur-md transition-all"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-300 uppercase tracking-widest mb-1.5 font-semibold">Burnout Tolerance Level</label>
                <select
                  value={burnoutLimit}
                  onChange={(e) => setBurnoutLimit(e.target.value)}
                  className="w-full bg-[#1c1830] border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-cyan-400/50 backdrop-blur-md transition-all cursor-pointer"
                >
                  <option value="low">Low (Conservative fatigue limit)</option>
                  <option value="moderate">Moderate (Standard active pace)</option>
                  <option value="high">High (Maximum tactical output)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/5 pt-4 mt-6">
              <span className="text-xs text-slate-500 font-mono font-medium">Changes survive browser refreshes</span>
              <button
                type="submit"
                disabled={saving}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all border flex items-center gap-1.5 cursor-pointer ${
                  saveSuccess 
                    ? 'bg-green-500/10 border-green-500/20 text-green-400 font-semibold'
                    : 'bg-gradient-to-br from-cyan-400 to-purple-600 text-slate-900 border-none font-bold hover:opacity-95 shadow-lg shadow-cyan-500/15'
                }`}
              >
                {saveSuccess ? <Check className="h-4 w-4" /> : null}
                <span>{saving ? "SAVING TELEMETRY..." : saveSuccess ? "TELEMETRY SYNCHRONIZED" : "SAVE SYSTEM CONFIG"}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right Side: Security, Credentials & API Diagnostics */}
        <div className="space-y-6">
          
          {/* Diagnostic Stats */}
          <div className="p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl shadow-lg">
            <h3 className="font-display font-semibold text-white mb-4 flex items-center gap-2">
              <Shield className="h-5 w-5 text-cyan-400" />
              API Diagnostics & Security
            </h3>

            <div className="space-y-4">
              <div className="p-3 bg-white/5 border border-white/10 backdrop-blur-md rounded-xl flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono text-[10px] text-slate-500 block font-semibold">GOOGLE GEMINI CORE</span>
                  <span className="text-white font-medium">Model: gemini-3.5-flash</span>
                </div>
                <span className="h-2.5 w-2.5 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.5)]" />
              </div>

              <div className="p-3 bg-white/5 border border-white/10 backdrop-blur-md rounded-xl flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono text-[10px] text-slate-500 block font-semibold">GOOGLE CALENDAR API</span>
                  <span className="text-white font-medium">Link Status: Authenticated</span>
                </div>
                <span className="h-2.5 w-2.5 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.5)]" />
              </div>

              <div className="p-3 bg-white/5 border border-white/10 backdrop-blur-md rounded-xl flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono text-[10px] text-slate-500 block font-semibold">SANDBOX PERSISTENCE</span>
                  <span className="text-white font-medium">File DB: src/data/db.json</span>
                </div>
                <span className="h-2.5 w-2.5 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.5)]" />
              </div>
            </div>
          </div>

          {/* Gamification Badge Unlocked list */}
          <div className="p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl shadow-lg">
            <h3 className="font-display font-semibold text-white mb-4 flex items-center gap-2">
              <Trophy className="h-5 w-5 text-cyan-400" />
              Unlocked Badges
            </h3>

            <div className="space-y-3">
              {profile.badges.map((b, idx) => (
                <div key={b.id} className="p-3 bg-white/5 border border-white/10 rounded-xl backdrop-blur-md flex items-center gap-3">
                  <div className="h-9 w-9 bg-gradient-to-br from-cyan-400 to-purple-600 rounded-lg flex items-center justify-center text-slate-900 shrink-0 shadow-lg shadow-cyan-500/15">
                    <Sparkles className="h-5 w-5 fill-slate-900 text-slate-900" />
                  </div>
                  <div>
                    <h4 className="font-display font-bold text-white text-xs">{b.name}</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5 font-medium">{b.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
