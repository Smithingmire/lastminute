import { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { 
  Mic, MicOff, Send, Sparkles, Brain, 
  Terminal, Volume2, VolumeX, MessageSquareCode 
} from 'lucide-react';
import { AICoachMessage, Task, UserProfile } from '../types';

interface AIAssistantViewProps {
  tasks: Task[];
  profile: UserProfile;
  onRefreshData: () => void;
}

export default function AIAssistantView({ tasks, profile, onRefreshData }: AIAssistantViewProps) {
  const [messages, setMessages] = useState<AICoachMessage[]>([
    {
      id: 'm1',
      role: 'assistant',
      content: `Greetings Agent ${profile.name}. I am Chronos AI, your tactical voice supervisor. State your query, or trigger one of my command modules below to synchronize your daily goals.`,
      timestamp: new Date().toISOString()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [loadingAI, setLoadingAI] = useState(false);
  const [speechEnabled, setSpeechEnabled] = useState(true);
  
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loadingAI]);

  // Read text out loud using HTML5 Speech Synthesis
  const speakText = (text: string) => {
    if (!speechEnabled || !('speechSynthesis' in window)) return;
    // Cancel prior speech
    window.speechSynthesis.cancel();
    
    // Clean markdown characters from spoken text
    const cleanText = text.replace(/[*#`_\-]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.05;
    utterance.pitch = 0.95; // More futuristic low tone
    
    // Choose voice (preferably a professional english voice)
    const voices = window.speechSynthesis.getVoices();
    const optimalVoice = voices.find(v => v.lang.startsWith('en') && v.name.includes('Google')) ||
                         voices.find(v => v.lang.startsWith('en') && v.name.includes('Natural')) ||
                         voices.find(v => v.lang.startsWith('en'));
    if (optimalVoice) {
      utterance.voice = optimalVoice;
    }
    
    window.speechSynthesis.speak(utterance);
  };

  // Pre-made quick speech commands
  const quickCommands = [
    "Plan my day.",
    "What should I do next?",
    "Reschedule my tasks.",
    "How close am I to my goals?"
  ];

  // Send input to backend Gemini AI voice responder
  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;

    // Add user message
    const userMsg: AICoachMessage = {
      id: 'user_' + Date.now(),
      role: 'user',
      content: text,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, userMsg]);
    setInputMessage('');
    setLoadingAI(true);

    try {
      const res = await fetch('/api/ai/voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: text, mood: profile.mood })
      });

      if (res.ok) {
        const data = await res.json();
        
        const assistantMsg: AICoachMessage = {
          id: 'ai_' + Date.now(),
          role: 'assistant',
          content: data.vocalResponse,
          timestamp: new Date().toISOString()
        };
        
        setMessages(prev => [...prev, assistantMsg]);
        speakText(data.vocalResponse);
        
        // Expose action types trigger side-effects
        if (data.actionType === 'recommend_task') {
          // Speak specific recommendation details
          console.log("Triggered task recommendation action: ", data.targetId);
        }
      }
    } catch (err) {
      console.error(err);
      const errMessage = "Apologies, Agent. Connection to Gemini voice core is unstable. Check your network uplink.";
      setMessages(prev => [...prev, {
        id: 'ai_err_' + Date.now(),
        role: 'assistant',
        content: errMessage,
        timestamp: new Date().toISOString()
      }]);
      speakText(errMessage);
    } finally {
      setLoadingAI(false);
    }
  };

  // Simulated vocal speech recognition
  const handleToggleRecord = () => {
    if (isRecording) {
      setIsRecording(false);
      // Trigger random spoken prompt
      const prompts = [
        "Plan my day.",
        "How close am I to my goals?",
        "What should I do next?",
        "Help me avoid burnout."
      ];
      const randomPrompt = prompts[Math.floor(Math.random() * prompts.length)];
      handleSendMessage(randomPrompt);
    } else {
      setIsRecording(true);
      speakText("Vocal interface active. State your command.");
    }
  };

  return (
    <div className="space-y-6 font-sans flex flex-col h-[calc(100vh-140px)] min-h-[500px]">
      
      {/* Title */}
      <div>
        <h2 className="font-display font-bold text-2xl text-white">Tac-Vocal AI Supervisor</h2>
        <p className="text-sm text-slate-400 font-medium">Interact with your personal productivity supervisor using verbal commands or tactile controls.</p>
      </div>

      {/* Grid: Chat & Waveform Visualizer */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1 min-h-0">
        
        {/* Immersive Waveform Visualization */}
        <div className="lg:col-span-1 p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl flex flex-col justify-between items-center text-center">
          <div className="w-full">
            <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest block mb-2 font-semibold">Sup-Vocal link</span>
            <div className="h-28 w-28 rounded-full bg-gradient-to-tr from-cyan-400 to-purple-600 p-0.5 shadow-lg shadow-cyan-500/20 flex items-center justify-center relative overflow-hidden group">
              <div className="absolute inset-2 bg-slate-900/95 rounded-full flex items-center justify-center">
                {isRecording ? (
                  <Mic className="h-10 w-10 text-red-400 animate-pulse" />
                ) : (
                  <Brain className="h-10 w-10 text-cyan-400 group-hover:scale-110 transition-transform" />
                )}
              </div>
              
              {/* Spinning border on active speaking */}
              {isRecording && (
                <div className="absolute inset-0 rounded-full border-2 border-red-500/50 animate-ping pointer-events-none" />
              )}
            </div>
            
            <h4 className="font-display font-bold text-white text-base mt-4">
              {isRecording ? "Listening to Vocal..." : "Vocal core active"}
            </h4>
            <p className="text-[10px] text-slate-400 leading-relaxed mt-1">
              {isRecording ? "Speak now. Click microphone to complete transmission." : "Chronos supervisor is awaiting instruction."}
            </p>
          </div>

          {/* Sound settings toggler */}
          <div className="w-full border-t border-white/10 pt-4 mt-4 flex items-center justify-between">
            <span className="text-xs font-mono text-slate-500">AUDIO OUT (TTS)</span>
            <button
              onClick={() => setSpeechEnabled(!speechEnabled)}
              className={`p-2 rounded-xl border flex items-center gap-1.5 transition-all text-xs cursor-pointer ${
                speechEnabled 
                  ? 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400 font-semibold' 
                  : 'bg-white/5 border-white/10 text-slate-500'
              }`}
            >
              {speechEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              <span className="font-mono uppercase text-[10px]">{speechEnabled ? "Online" : "Muted"}</span>
            </button>
          </div>
        </div>

        {/* Converse Chat Console */}
        <div className="lg:col-span-3 p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl flex flex-col justify-between h-full min-h-0">
          
          {/* Chat Messages Log */}
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4 min-h-0">
            {messages.map(msg => (
              <div 
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div 
                  className={`p-4 rounded-2xl max-w-lg text-sm leading-relaxed ${
                    msg.role === 'user' 
                      ? 'bg-gradient-to-br from-cyan-400 to-purple-600 text-slate-900 font-bold rounded-tr-xs shadow-lg shadow-cyan-500/15' 
                      : 'bg-white/5 border border-white/10 text-slate-200 rounded-tl-xs backdrop-blur-md'
                  }`}
                >
                  <div className={`flex items-center justify-between mb-1 opacity-70 ${msg.role === 'user' ? 'text-slate-900' : 'text-slate-400'}`}>
                    <span className="text-[9px] font-mono uppercase font-bold">
                      {msg.role === 'user' ? "AGENT TARGET" : "SUPERVISOR COACH"}
                    </span>
                    <span className="text-[9px] font-mono">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p>{msg.content}</p>
                </div>
              </div>
            ))}

            {loadingAI && (
              <div className="flex justify-start">
                <div className="p-4 bg-white/5 border border-white/10 rounded-2xl rounded-tl-xs max-w-xs backdrop-blur-md">
                  <span className="text-[9px] font-mono uppercase font-bold text-cyan-400 block mb-1 font-semibold animate-pulse">Synthesizing command...</span>
                  <div className="flex space-x-1 py-1.5">
                    <span className="h-2 w-2 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="h-2 w-2 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="h-2 w-2 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Bottom input controls */}
          <div className="space-y-3.5 border-t border-white/10 pt-4">
            
            {/* Quick commands rail */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-mono text-slate-500 mr-2 uppercase font-semibold">Command Modules:</span>
              {quickCommands.map(cmd => (
                <button
                  key={cmd}
                  onClick={() => handleSendMessage(cmd)}
                  className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-cyan-400 hover:border-cyan-400/30 hover:text-white transition-all cursor-pointer font-medium"
                >
                  {cmd}
                </button>
              ))}
            </div>

            {/* Main Input Text Field and Mic */}
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage(inputMessage);
              }}
              className="flex items-center space-x-2"
            >
              <button
                type="button"
                onClick={handleToggleRecord}
                className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 border transition-all cursor-pointer ${
                  isRecording 
                    ? 'bg-red-500/20 border-red-500/30 text-red-400 shadow-lg shadow-red-500/10 animate-pulse' 
                    : 'bg-white/5 border border-white/10 hover:border-cyan-400/30 text-cyan-400'
                }`}
              >
                {isRecording ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>

              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="State query or request productivity reports..."
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 h-11 text-xs text-white focus:outline-none focus:border-cyan-400/50 backdrop-blur-md transition-all"
              />

              <button
                type="submit"
                className="h-11 px-5 rounded-xl bg-gradient-to-br from-cyan-400 to-purple-600 text-slate-900 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer hover:opacity-95 shadow-md shadow-cyan-500/15"
              >
                <span>TRANSMIT</span>
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>

        </div>

      </div>

    </div>
  );
}
