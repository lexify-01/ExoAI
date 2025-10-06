import { Telescope, Sparkles, Database, Brain, Heart } from 'lucide-react';

export default function Hero() {
  return (
    <div className="bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 text-white relative overflow-hidden">
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgyNTUsMjU1LDI1NSwwLjAzKSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-40"></div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 relative z-10">
        <div className="text-center">
          <div className="flex justify-center mb-6 relative">
            <div className="p-5 bg-gradient-to-br from-blue-500/30 to-cyan-500/30 rounded-full backdrop-blur-sm border-2 border-blue-400/50 shadow-2xl shadow-blue-500/50">
              <Telescope className="w-20 h-20 text-blue-100" />
            </div>
            <Sparkles className="w-8 h-8 text-amber-400 absolute -top-1 -right-1 animate-pulse" />
          </div>

          <h1 className="text-6xl font-bold mb-4 tracking-tight bg-gradient-to-r from-blue-200 via-cyan-200 to-blue-300 bg-clip-text text-transparent">
            ExoGPT
          </h1>

          <p className="text-2xl text-blue-200 mb-4 font-light">
            Your Space Data Assistant
          </p>

          <p className="text-lg text-slate-300 max-w-3xl mx-auto mb-4 leading-relaxed">
            I understand exoplanets, space missions, and the science behind the search for life beyond Earth.
            Ask me anything—I'll explain it like a scientist talking to a friend.
          </p>

          <div className="flex items-center justify-center gap-2 text-blue-300 text-sm mb-12">
            <Heart className="w-4 h-4 text-red-400" />
            <span>Trained on NASA data • Powered by curiosity • Designed for everyone</span>
          </div>

          <div className="flex flex-wrap justify-center gap-8 mt-12">
            <div className="flex items-center gap-3 bg-slate-800/50 px-5 py-3 rounded-full backdrop-blur-sm border border-slate-700/50">
              <Database className="w-5 h-5 text-cyan-400" />
              <span className="text-sm text-slate-200">Kepler • TESS • K2 Data</span>
            </div>
            <div className="flex items-center gap-3 bg-slate-800/50 px-5 py-3 rounded-full backdrop-blur-sm border border-slate-700/50">
              <Brain className="w-5 h-5 text-cyan-400" />
              <span className="text-sm text-slate-200">AI-Powered Insights</span>
            </div>
            <div className="flex items-center gap-3 bg-slate-800/50 px-5 py-3 rounded-full backdrop-blur-sm border border-slate-700/50">
              <Sparkles className="w-5 h-5 text-amber-400" />
              <span className="text-sm text-slate-200">Human-Like Conversations</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
