import React, { useState } from 'react';
import { Shield, Mail, Lock, Sparkles, ArrowRight } from 'lucide-react';

interface SignInPageProps {
  onSignIn: (name: string, email: string) => void;
  onBack: () => void;
}

export default function SignInPage({ onSignIn, onBack }: SignInPageProps) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      onSignIn(name, email);
      setIsSubmitting(false);
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100 font-sans flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Orbs for Glass Depth */}
      <div className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] bg-blue-600/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-5%] w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[150px] pointer-events-none" />
      <div className="absolute top-[20%] right-[10%] w-[300px] h-[300px] bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-md bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-2xl shadow-2xl relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex h-12 w-12 bg-gradient-to-br from-cyan-400 to-purple-600 items-center justify-center rounded-2xl shadow-lg shadow-cyan-500/20 mb-4">
            <Shield className="h-6 w-6 text-slate-900" />
          </div>
          <h2 className="font-display font-bold text-3xl tracking-tight bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
            Establish Uplink
          </h2>
          <p className="text-slate-400 text-sm mt-2">
            Synchronize your credentials with the Chronos AI security matrix
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-mono text-cyan-400 uppercase tracking-widest mb-1.5">
              Personal Identifier
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 pl-11 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400/50 focus:bg-white/10 transition-all"
                placeholder="Agent Name"
              />
              <Sparkles className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-cyan-400" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono text-cyan-400 uppercase tracking-widest mb-1.5">
              Secure Email Address
            </label>
            <div className="relative">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 pl-11 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400/50 focus:bg-white/10 transition-all"
                placeholder="email@example.com"
              />
              <Mail className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-cyan-400" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono text-cyan-400 uppercase tracking-widest mb-1.5">
              Uplink Code (Password)
            </label>
            <div className="relative">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 pl-11 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400/50 focus:bg-white/10 transition-all"
                placeholder="••••••••••••"
              />
              <Lock className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-cyan-400" />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-2 py-3.5 rounded-xl bg-gradient-to-br from-cyan-400 to-purple-600 hover:brightness-110 font-bold tracking-wider text-slate-900 transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-lg shadow-cyan-500/10"
          >
            <span>{isSubmitting ? "SYNCING MATRIX..." : "AUTHORIZE ACCESS"}</span>
            {!isSubmitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between text-xs text-slate-500 border-t border-white/10 pt-5">
          <button
            onClick={onBack}
            className="hover:text-cyan-400 transition-colors"
          >
            ← Return to Launchpad
          </button>
          <span className="text-slate-600">SSL Encrypted / Sandbox Auth</span>
        </div>
      </div>
    </div>
  );
}
