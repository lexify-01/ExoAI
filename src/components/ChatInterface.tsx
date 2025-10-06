import { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, Loader2, Download, RefreshCw, Rocket, CheckCircle, Orbit } from 'lucide-react';
import type { ChatMessageType, ExoplanetData } from '../types';
import { handleSpaceQuery } from '../services/spaceOnlyAgent';
import { conversationTracker } from '../services/conversationContext';
import { getDatabaseState, saveDatabaseState, verifyDatabaseLoaded } from '../services/databaseState';
import ChatMessage from './ChatMessage';
import ResultsTable from './ResultsTable';

const SAMPLE_PROMPTS = [
  "How many Earth-sized planets are there?",
  "Show habitable zone candidates",
  "List all confirmed exoplanets",
  "What is the transit method?"
];

export default function ChatInterface() {
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [lastResults, setLastResults] = useState<ExoplanetData[]>([]);
  const [databaseLoaded, setDatabaseLoaded] = useState(false);
  const [databaseCount, setDatabaseCount] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const initializeApp = async () => {
      const dbState = getDatabaseState();
      if (dbState.isLoaded) {
        setDatabaseLoaded(true);
        setDatabaseCount(dbState.totalCount);

        const verifiedState = await verifyDatabaseLoaded();
        setDatabaseLoaded(verifiedState.isLoaded);
        setDatabaseCount(verifiedState.totalCount);
      }
    };

    initializeApp();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const resolvedInput = conversationTracker.resolvePronouns(input);

    const userMessage: ChatMessageType = {
      id: crypto.randomUUID(),
      role: 'user',
      content: input,
      timestamp: new Date()
    };

    conversationTracker.addMessage(userMessage);
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    setTimeout(() => {
      chatContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);

    try {
      const response = await handleSpaceQuery(resolvedInput);

      const assistantMessage: ChatMessageType = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: response,
        timestamp: new Date()
      };

      conversationTracker.addMessage(assistantMessage);
      setMessages(prev => [...prev, assistantMessage]);

    } catch (error) {
      const errorMessage: ChatMessageType = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: 'Sorry, I encountered an error processing your request. Please try again.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSamplePrompt = (prompt: string) => {
    setInput(prompt);
  };

  const handleLoadData = async () => {
    setIsLoadingData(true);
    const startMessage: ChatMessageType = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: 'Loading data from **<span style="color: #ef4444; font-weight: 600;">NASA</span>** Exoplanet Archive...\n\n- cumulative_2025.10.04_10.49.29.csv (Kepler)\n- TOI_2025.10.04_10.50.26.csv (TESS)\n- k2pandc_2025.10.04_10.50.51.csv (K2)',
      timestamp: new Date()
    };
    setMessages(prev => [...prev, startMessage]);

    setTimeout(() => {
      chatContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);

    try {
      const { importAllData } = await import('../services/dataImporter');
      const result = await importAllData();

      if (result.success) {
        const total = result.keplerCount + result.tessCount + result.k2Count;

        saveDatabaseState({
          keplerCount: result.keplerCount,
          tessCount: result.tessCount,
          k2Count: result.k2Count,
          totalCount: total
        });

        setDatabaseLoaded(true);
        setDatabaseCount(total);

        const databases = [];
        if (result.keplerCount > 0) databases.push('Kepler Mission Catalog');
        if (result.tessCount > 0) databases.push('TESS Objects of Interest');
        if (result.k2Count > 0) databases.push('K2 Mission Catalog');

        let content = `**Successfully loaded ${total.toLocaleString()} exoplanets from <span style="color: #ef4444; font-weight: 600;">NASA</span> Exoplanet Archive!**\n\n`;
        content += `**Total: ${total.toLocaleString()} planets**\n\n`;
        content += `**Databases loaded:**\n`;
        if (result.keplerCount > 0) {
          content += `- ✓ Kepler Mission Catalog: ${result.keplerCount.toLocaleString()} objects\n`;
        }
        if (result.tessCount > 0) {
          content += `- ✓ TESS Objects of Interest: ${result.tessCount.toLocaleString()} objects\n`;
        }
        if (result.k2Count > 0) {
          content += `- ✓ K2 Mission Catalog: ${result.k2Count.toLocaleString()} objects\n`;
        }
        content += `\n**Source:** <span style="color: #ef4444; font-weight: 600;">NASA</span> Exoplanet Archive (${databases.join(', ')})\n`;
        content += `\n**Ready to explore!** Ask me anything about these exoplanets.`;

        const message: ChatMessageType = {
          id: crypto.randomUUID(),
          role: 'assistant',
          content,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, message]);
      } else {
        throw new Error('Failed to import any data');
      }
    } catch (error) {
      const errorMessage: ChatMessageType = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: `Failed to load data: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoadingData(false);
    }
  };

  const showWelcome = messages.length === 0;

  return (
    <div className="relative min-h-screen flex flex-col">
      {showWelcome ? (
        <div className="flex-1 flex flex-col items-center justify-center px-4 py-20">
          <div className="text-center mb-12 space-y-6">
            <div className="inline-flex items-center justify-center mb-6 relative">
              <div className="absolute inset-0 bg-blue-500/20 blur-3xl rounded-full animate-pulse" />
              <Orbit className="w-24 h-24 text-cyan-400 relative z-10 drop-shadow-[0_0_20px_rgba(34,211,238,0.8)]" />
              <Sparkles className="w-10 h-10 text-yellow-300 absolute -top-2 -right-2 animate-pulse drop-shadow-[0_0_10px_rgba(253,224,71,0.8)]" />
            </div>

            <h1 className="text-7xl font-bold mb-4 bg-gradient-to-r from-cyan-300 via-blue-300 to-purple-300 bg-clip-text text-transparent drop-shadow-lg">
              ExoGPT
            </h1>

            <p className="text-2xl text-cyan-100 font-light mb-2 drop-shadow-lg">
              Your Cosmic Data Companion
            </p>

            <div className="mb-4 px-6 py-3 bg-gradient-to-r from-blue-600/30 to-purple-600/30 backdrop-blur-sm border border-blue-400/40 rounded-lg max-w-2xl mx-auto">
              <p className="text-sm text-blue-200 font-semibold">Built for</p>
              <p className="text-lg text-white font-bold"><span className="text-red-500">NASA</span> Space Apps Challenge</p>
              <p className="text-sm text-cyan-100 italic">A World Away: Hunting for Exoplanets with AI</p>
            </div>

            <p className="text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed drop-shadow-md">
              Explore thousands of exoplanets from <span className="text-red-500 font-semibold">NASA</span>'s space missions. Ask questions, discover worlds, and unlock the mysteries of the universe.
            </p>

            <div className="mt-6 px-6 py-4 bg-slate-800/60 backdrop-blur-sm border border-cyan-500/30 rounded-xl max-w-2xl mx-auto">
              <p className="text-sm text-cyan-200 font-semibold mb-2">📡 Data Sources</p>
              <p className="text-sm text-slate-300 leading-relaxed">
                All responses come exclusively from <span className="text-red-500 font-semibold">NASA</span> Exoplanet Archive databases:
                <span className="block mt-2 text-cyan-100">• Kepler Mission Catalog</span>
                <span className="block text-cyan-100">• TESS Objects of Interest (TOI)</span>
                <span className="block text-cyan-100">• K2 Mission Catalog</span>
              </p>
              <p className="text-xs text-slate-400 mt-3 italic">
                No external data sources are used. All information is sourced directly from official <span className="text-red-500 font-semibold">NASA</span> databases.
              </p>
            </div>
          </div>

          <div className="w-full max-w-3xl mb-12">
            <form onSubmit={handleSubmit} className="relative">
              <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500 rounded-2xl blur-lg opacity-75 animate-pulse" />
              <div className="relative bg-white rounded-2xl shadow-2xl">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask me anything about exoplanets, missions, or space science..."
                  className="w-full px-8 py-6 pr-32 rounded-2xl text-lg text-slate-800 placeholder-slate-400 focus:outline-none"
                  disabled={isLoading}
                  autoFocus
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex gap-2">
                  {!databaseLoaded && (
                    <button
                      type="button"
                      onClick={handleLoadData}
                      disabled={isLoadingData}
                      className="p-4 bg-gradient-to-r from-emerald-600 to-green-600 text-white rounded-xl hover:from-emerald-700 hover:to-green-700 disabled:from-slate-300 disabled:to-slate-300 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl"
                      title="Load NASA Databases"
                    >
                      {isLoadingData ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : (
                        <Download className="w-6 h-6" />
                      )}
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={isLoading || !input.trim()}
                    className="p-4 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl hover:from-blue-700 hover:to-cyan-700 disabled:from-slate-300 disabled:to-slate-300 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl"
                  >
                    <Send className="w-6 h-6" />
                  </button>
                </div>
              </div>
            </form>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-3xl mb-12">
            {SAMPLE_PROMPTS.map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => handleSamplePrompt(prompt)}
                className="group relative text-left p-5 rounded-xl bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 hover:border-cyan-500/50 hover:bg-slate-800/70 transition-all text-slate-200 shadow-lg hover:shadow-cyan-500/20"
              >
                <div className="flex items-center gap-3">
                  <Sparkles className="w-5 h-5 text-cyan-400 group-hover:text-yellow-300 transition-colors" />
                  <span>{prompt}</span>
                </div>
              </button>
            ))}
          </div>

          {!databaseLoaded && (
            <div className="flex flex-col items-center gap-3">
              <p className="text-sm text-slate-300 text-center max-w-md">
                Click the <Download className="w-4 h-4 inline text-emerald-400" /> button next to the search bar to load <span className="text-red-500 font-semibold">NASA</span> databases
              </p>
            </div>
          )}

          {databaseLoaded && (
            <div className="flex flex-col items-center gap-3">
              <div className="flex items-center gap-3 bg-emerald-500/20 backdrop-blur-sm border border-emerald-500/50 text-emerald-100 px-6 py-3 rounded-xl shadow-lg">
                <CheckCircle className="w-5 h-5" />
                <span className="font-semibold">{databaseCount.toLocaleString()} exoplanets from <span className="text-red-500">NASA</span> databases loaded!</span>
              </div>
              <p className="text-xs text-slate-400 text-center">
                Ready to explore official <span className="text-red-500 font-semibold">NASA</span> Exoplanet Archive data
              </p>
            </div>
          )}
        </div>
      ) : (
        <div ref={chatContainerRef} className="flex-1 w-full max-w-6xl mx-auto px-4 py-8">
          <div className="mb-4 flex justify-between items-center">
            <button
              onClick={() => setMessages([])}
              className="px-4 py-2 bg-slate-800/50 backdrop-blur-sm text-cyan-300 rounded-lg hover:bg-slate-800/70 transition-all border border-slate-700/50 text-sm flex items-center gap-2"
            >
              <Rocket className="w-4 h-4" />
              New Search
            </button>
            {databaseLoaded && (
              <div className="flex items-center gap-2 bg-emerald-500/20 backdrop-blur-sm text-emerald-100 px-4 py-2 rounded-lg border border-emerald-500/30" title="NASA Exoplanet Archive: Kepler, TESS, K2">
                <CheckCircle className="w-4 h-4" />
                <span className="text-sm font-medium">{databaseCount.toLocaleString()} <span className="text-red-400">NASA</span> planets</span>
              </div>
            )}
            <button
              onClick={handleLoadData}
              disabled={isLoadingData}
              className="px-4 py-2 bg-blue-600/80 backdrop-blur-sm text-white rounded-lg hover:bg-blue-700/80 disabled:bg-slate-600/50 disabled:cursor-not-allowed transition-all text-sm flex items-center gap-2"
            >
              {isLoadingData ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Loading...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  Reload
                </>
              )}
            </button>
          </div>

          <div className="bg-slate-900/50 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-700/50 overflow-hidden">
            <div className="max-h-[600px] overflow-y-auto p-6 space-y-6">
              {messages.map((message) => (
                <div key={message.id}>
                  <ChatMessage message={message} />
                  {message.metadata?.dataCount && lastResults.length > 0 && (
                    <div className="mt-3 mb-3">
                      <ResultsTable data={lastResults} />
                    </div>
                  )}
                </div>
              ))}
              {isLoading && (
                <div className="flex items-center gap-3 text-cyan-300 bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-cyan-500/30">
                  <div className="relative">
                    <Rocket className="w-8 h-8 animate-bounce text-cyan-400" />
                    <div className="absolute inset-0 bg-cyan-400/20 blur-xl rounded-full" />
                  </div>
                  <div className="flex-1">
                    <div className="text-lg font-semibold mb-1">Travelling through space...</div>
                    <div className="text-sm text-slate-400">Analyzing cosmic data across the galaxy</div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSubmit} className="p-4 border-t border-slate-700/50 bg-slate-900/30 backdrop-blur-sm">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Continue your cosmic journey..."
                  className="flex-1 px-6 py-4 rounded-xl bg-slate-800/50 backdrop-blur-sm border border-slate-700 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all"
                  disabled={isLoading}
                />
                <button
                  type="submit"
                  disabled={isLoading || !input.trim()}
                  className="px-6 py-4 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl hover:from-blue-700 hover:to-cyan-700 disabled:from-slate-600 disabled:to-slate-600 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-cyan-500/30 flex items-center gap-2"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </form>
          </div>

          <div className="mt-4 text-center">
            <div className="inline-block bg-slate-800/40 backdrop-blur-sm border border-slate-700/50 rounded-lg px-4 py-2">
              <p className="text-xs text-slate-400">
                <span className="text-cyan-300 font-semibold">Data Source:</span> All responses are generated exclusively from <span className="text-red-500 font-semibold">NASA</span> Exoplanet Archive databases (Kepler, TESS, K2)
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
