import { useState, useEffect, useRef } from "react";
import { languages, translations } from "./translations";
import { LanguageCode, GraphNode, GraphEdge, ChatMessage } from "./types";
import { MemoryGraph } from "./components/MemoryGraph";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  Zap,
  Moon,
  Sun,
  Database,
  Trash2,
  BrainCircuit,
  MessageSquare,
  RefreshCw,
  Send,
  Languages,
  Coffee,
  HelpCircle,
  Lightbulb,
  Info,
  Network,
  CheckCircle2,
  AlertTriangle
} from "lucide-react";

export default function App() {
  const [lang, setLang] = useState<LanguageCode>("en");
  const [isDark, setIsDark] = useState<boolean>(true);
  const [inputText, setInputText] = useState<string>("");
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const [chatInput, setChatInput] = useState<string>("");
  const [isChatting, setIsChatting] = useState<boolean>(false);
  const [activeSearchPath, setActiveSearchPath] = useState<string[]>([]);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  // Persistence Storage with sample defaults
  const [nodes, setNodes] = useState<GraphNode[]>([]);
  const [edges, setEdges] = useState<GraphEdge[]>([]);
  const [allFacts, setAllFacts] = useState<string[]>([]);
  const [activeContextSize, setActiveContextSize] = useState<number>(1024); // simulated context usage in tokens
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeTab, setActiveTab] = useState<"visualizer" | "history">("visualizer");
  const [activeStep, setActiveStep] = useState<number>(0); // retrieval stepper simulation

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Standard samples
  const samples = [
    {
      title: "Wedding Planner 💍",
      text: "Rohan is the groom. His wedding is planned in Goa on December 15. The theme is beach retro. Catering has premium vegan options."
    },
    {
      title: "Fintech Startup 🚀",
      text: "Sanjay is the CEO of EduTech. The company raised 2 million dollars. They launched in Bangalore. Their mission is high-quality AI tutoring."
    },
    {
      title: "Himalayan Trip 🏔️",
      text: "Aditi is traveling to Ladakh on July 10. She is staying at Hotel Karakoram. She prefers trekking and mountain biking."
    }
  ];

  // Load from local storage
  useEffect(() => {
    const savedNodes = localStorage.getItem("cognee_nodes");
    const savedEdges = localStorage.getItem("cognee_edges");
    const savedFacts = localStorage.getItem("cognee_facts");
    const savedMessages = localStorage.getItem("cognee_messages");
    const savedLang = localStorage.getItem("cognee_lang");
    const savedTheme = localStorage.getItem("cognee_theme");

    if (savedNodes) setNodes(JSON.parse(savedNodes));
    if (savedEdges) setEdges(JSON.parse(savedEdges));
    if (savedFacts) setAllFacts(JSON.parse(savedFacts));
    if (savedMessages) setMessages(JSON.parse(savedMessages));
    if (savedLang) setLang(savedLang as LanguageCode);
    if (savedTheme) setIsDark(savedTheme === "true");
  }, []);

  // Save to local storage
  useEffect(() => {
    localStorage.setItem("cognee_nodes", JSON.stringify(nodes));
    localStorage.setItem("cognee_edges", JSON.stringify(edges));
    localStorage.setItem("cognee_facts", JSON.stringify(allFacts));
    localStorage.setItem("cognee_messages", JSON.stringify(messages));
    localStorage.setItem("cognee_lang", lang);
    localStorage.setItem("cognee_theme", String(isDark));
  }, [nodes, edges, allFacts, messages, lang, isDark]);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDark]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Extract memory graph from text input
  const handleExtractMemories = async () => {
    if (!inputText.trim()) {
      showToast("Please enter a fact first", "error");
      return;
    }

    setIsExtracting(true);
    showToast("Calling Gemini to extract memory graph...", "info");

    try {
      const response = await fetch("/api/extract-memories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: inputText }),
      });

      if (!response.ok) {
        throw new Error("Failed to extract memory graph. Check your GEMINI_API_KEY.");
      }

      const data = await response.json();
      
      // Merge nodes safely preventing duplicates
      const updatedNodes = [...nodes];
      data.nodes.forEach((newNode: GraphNode) => {
        if (!updatedNodes.some(n => n.id === newNode.id)) {
          updatedNodes.push({ ...newNode, isNew: true });
        }
      });

      // Merge edges safely preventing duplicates
      const updatedEdges = [...edges];
      data.edges.forEach((newEdge: GraphEdge) => {
        if (!updatedEdges.some(e => e.source === newEdge.source && e.target === newEdge.target)) {
          updatedEdges.push(newEdge);
        }
      });

      // Merge declarative key facts
      const updatedFacts = Array.from(new Set([...allFacts, ...data.key_facts]));

      setNodes(updatedNodes);
      setEdges(updatedEdges);
      setAllFacts(updatedFacts);
      
      // Update short-term chat context size simulating new details loaded
      setActiveContextSize(prev => Math.min(prev + (data.key_facts.length * 150), 4096));

      showToast(t.successMemory, "success");
      setInputText("");
    } catch (error: any) {
      console.error(error);
      showToast(error.message || "Extraction failed. Is your server API key configured?", "error");
    } finally {
      setIsExtracting(false);
    }
  };

  // Simulates Sleep & waking up tomorrow (the reset button)
  const handleWakeUpTomorrow = () => {
    setActiveStep(0);
    setActiveSearchPath([]);
    // Clear stateless chat logs so the amnesia is apparent
    showToast(t.wakingUp, "info");
    
    // Animate context shrinking to 0 representing standard HANGOVER amnesia
    let size = activeContextSize;
    const interval = setInterval(() => {
      size = Math.floor(size * 0.4);
      if (size <= 5) {
        setActiveContextSize(0);
        clearInterval(interval);
        showToast("New Morning: Local LLM context cleared! Statless AI completely forgot everything.", "success");
      } else {
        setActiveContextSize(size);
      }
    }, 100);
  };

  // Handle Question Answering (Simulates side-by-side)
  const handleAskQuestion = async () => {
    if (!chatInput.trim()) return;

    const userQuestion = chatInput;
    setChatInput("");
    setIsChatting(true);
    setActiveStep(1); // Starting vector search step

    const timestamp = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    // Instantly append user message
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: userQuestion,
      mode: "stateless",
      timestamp,
    };
    setMessages(prev => [...prev, userMsg]);

    try {
      // 1. Trigger Stateless (Hangover AI)
      const statelessPromise = fetch("/api/chat-simulation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: userQuestion, mode: "stateless" }),
      });

      // 2. Trigger Cognee (Persistent memory graph-enriched)
      const cogneePromise = fetch("/api/chat-simulation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: userQuestion, mode: "cognee", facts: allFacts }),
      });

      // Simulate step-by-step vector + graph search visually!
      setTimeout(() => setActiveStep(2), 800); // Expanding adjacent connections
      setTimeout(() => setActiveStep(3), 1600); // Context compilation

      const [statelessRes, cogneeRes] = await Promise.all([statelessPromise, cogneePromise]);

      if (!statelessRes.ok || !cogneeRes.ok) {
        throw new Error("Failed to get response from server. Check server logs.");
      }

      const statelessData = await statelessRes.json();
      const cogneeData = await cogneeRes.json();

      // Highlight retrieved nodes in the graph based on facts
      const terms = userQuestion.toLowerCase().split(/\s+/).filter(w => w.length > 3);
      const traversedNodeIds: string[] = [];
      nodes.forEach(node => {
        const match = terms.some(term => 
          node.label.toLowerCase().includes(term) || 
          node.type.toLowerCase().includes(term) ||
          node.id.toLowerCase().includes(term)
        );
        if (match) {
          traversedNodeIds.push(node.id);
        }
      });

      // If we have traversed nodes, highlight them
      setActiveSearchPath(traversedNodeIds);

      // Add stateless message
      const statelessMsg: ChatMessage = {
        id: `ai-stateless-${Date.now()}`,
        sender: "ai",
        text: statelessData.answer,
        mode: "stateless",
        timestamp,
      };

      // Add Cognee message
      const cogneeMsg: ChatMessage = {
        id: `ai-cognee-${Date.now()}`,
        sender: "ai",
        text: cogneeData.answer,
        mode: "cognee",
        timestamp,
        retrievedFacts: cogneeData.retrievedFacts
      };

      setMessages(prev => [...prev, statelessMsg, cogneeMsg]);
      setActiveStep(4); // Synthesis successful
      
      // Re-inflate simulated context usage slightly since it compiled retrieval context
      setActiveContextSize(prev => Math.min(prev + 300, 4096));

    } catch (error: any) {
      console.error(error);
      showToast(error.message || "Failed to call AI model. Check server configuration.", "error");
    } finally {
      setIsChatting(false);
    }
  };

  const handleClearMemory = () => {
    setNodes([]);
    setEdges([]);
    setAllFacts([]);
    setMessages([]);
    setActiveSearchPath([]);
    setActiveContextSize(0);
    setActiveStep(0);
    showToast("Memory layer completely purged!", "info");
  };

  // Get localized strings
  const t = translations[lang] || translations["en"];

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 ${isDark ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900"}`}>
      
      {/* Toast notification wrapper */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-2xl backdrop-blur-md border ${
              toast.type === "success"
                ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                : toast.type === "error"
                ? "bg-rose-500/15 border-rose-500/30 text-rose-400"
                : "bg-indigo-500/15 border-indigo-500/30 text-indigo-400"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : toast.type === "error" ? (
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
            ) : (
              <Info className="w-5 h-5 text-indigo-400 shrink-0" />
            )}
            <span className="text-sm font-medium">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
        
        {/* Top Header Navigation bar */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 mb-8 border-b border-gray-200/60 dark:border-slate-800/60">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-indigo-500 to-rose-500 shadow-lg shadow-indigo-500/20 text-white">
              <BrainCircuit className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-600 via-rose-500 to-amber-500 bg-clip-text text-transparent">
                {t.title}
              </h1>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Persistent Graph-Vector Memory Engine
              </p>
            </div>
          </div>

          {/* Theme, Actions, Language Picker */}
          <div className="flex flex-wrap items-center gap-3">
            
            {/* Theme Toggle */}
            <button
              onClick={() => setIsDark(!isDark)}
              className="p-2.5 rounded-xl border border-gray-200 dark:border-slate-800 hover:bg-gray-100 dark:hover:bg-slate-900 transition-all cursor-pointer"
              title="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-500" />}
            </button>

            {/* Indian Languages Selector */}
            <div className="relative flex items-center gap-2 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50">
              <Languages className="w-4 h-4 text-indigo-500 shrink-0" />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as LanguageCode)}
                className="bg-transparent text-sm font-semibold focus:outline-none cursor-pointer pr-1"
              >
                {languages.map((l) => (
                  <option key={l.code} value={l.code} className="dark:bg-slate-950 dark:text-white">
                    {l.nativeName} ({l.name})
                  </option>
                ))}
              </select>
            </div>

            {/* Clear Storage */}
            <button
              onClick={handleClearMemory}
              className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl text-rose-500 hover:bg-rose-500/10 border border-rose-500/20 hover:border-rose-500/30 transition-all cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Purge DB</span>
            </button>
          </div>
        </header>

        {/* Hero Section */}
        <section className="mb-10 text-center max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-indigo-500/10 border border-indigo-500/20 text-indigo-500 dark:text-indigo-400 mb-4"
          >
            <Sparkles className="w-3.5 h-3.5 animate-spin-slow" />
            <span>AI Memory Curer using Cognee</span>
          </motion.div>
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-4">
            {t.tagline}
          </h2>
          
          {/* Side-by-Side Problem & Solution Cards */}
          <div className="grid md:grid-cols-2 gap-6 mt-8 text-left">
            
            {/* The Problem */}
            <div className="p-6 rounded-2xl border border-rose-500/10 bg-gradient-to-b from-rose-500/5 to-transparent dark:from-rose-950/10">
              <div className="flex items-center gap-2.5 mb-3 text-rose-500">
                <Coffee className="w-6 h-6 animate-bounce" />
                <h3 className="font-bold text-lg">{t.problemTitle}</h3>
              </div>
              <p className="text-sm leading-relaxed text-gray-600 dark:text-slate-300">
                {t.problemDesc}
              </p>
            </div>

            {/* The Solution */}
            <div className="p-6 rounded-2xl border border-emerald-500/10 bg-gradient-to-b from-emerald-500/5 to-transparent dark:from-emerald-950/10">
              <div className="flex items-center gap-2.5 mb-3 text-emerald-500">
                <Zap className="w-6 h-6 animate-pulse" />
                <h3 className="font-bold text-lg">{t.solutionTitle}</h3>
              </div>
              <p className="text-sm leading-relaxed text-gray-600 dark:text-slate-300">
                {t.solutionDesc}
              </p>
            </div>
          </div>
        </section>

        {/* Cognitive Metrics row */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          
          <div className="p-4 rounded-xl border border-gray-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900/60 flex flex-col justify-between">
            <span className="text-xs text-gray-500 dark:text-slate-400 font-semibold">{t.activeContext}</span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className={`text-2xl font-black ${activeContextSize > 0 ? "text-indigo-500" : "text-rose-500"}`}>
                {activeContextSize}
              </span>
              <span className="text-[10px] text-gray-400 font-medium">tokens</span>
            </div>
            <div className="w-full bg-gray-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mt-2">
              <div
                className="bg-indigo-500 h-full transition-all duration-500"
                style={{ width: `${Math.min((activeContextSize / 4096) * 100, 100)}%` }}
              ></div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-gray-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900/60 flex flex-col justify-between">
            <span className="text-xs text-gray-500 dark:text-slate-400 font-semibold">{t.persistentMemorySize}</span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-black text-emerald-500">{nodes.length + edges.length}</span>
              <span className="text-[10px] text-gray-400 font-medium">elements</span>
            </div>
            <span className="text-[10px] text-gray-400 mt-2">Durable graph storage</span>
          </div>

          <div className="p-4 rounded-xl border border-gray-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900/60 flex flex-col justify-between">
            <span className="text-xs text-gray-500 dark:text-slate-400 font-semibold">Memory Health Factor</span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-black text-amber-500">
                {nodes.length > 0 ? "100%" : "0%"}
              </span>
            </div>
            <span className="text-[10px] text-gray-400 mt-2">
              {nodes.length > 0 ? "Self-healing enabled" : "Awaiting facts input"}
            </span>
          </div>

          <div className="p-4 rounded-xl border border-gray-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900/60 flex flex-col justify-between">
            <span className="text-xs text-gray-500 dark:text-slate-400 font-semibold">Active Mode</span>
            <div className="mt-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 border border-indigo-500/20">
                HYBRID GRAPH-VECTOR
              </span>
            </div>
            <span className="text-[10px] text-gray-400 mt-2">No session size limits</span>
          </div>
        </section>

        {/* Dashboard grid */}
        <div className="grid lg:grid-cols-12 gap-8">
          
          {/* Left Column: Memory Injection & Visualizer (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Input Injection Section */}
            <div className="p-6 rounded-2xl border border-gray-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900/50 backdrop-blur-md">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Database className="w-5 h-5 text-indigo-500" />
                  <h3 className="font-bold text-base">
                    1. Feed Facts Into the Memory Layer
                  </h3>
                </div>
              </div>

              {/* Sample Quick Loaders */}
              <div className="mb-4">
                <span className="text-xs text-gray-500 dark:text-slate-400 font-semibold block mb-2">
                  {t.sampleMemoriesTitle}
                </span>
                <div className="flex flex-wrap gap-2">
                  {samples.map((s, idx) => (
                    <button
                      key={idx}
                      onClick={() => setInputText(s.text)}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-gray-100 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-gray-700 dark:text-slate-300 transition-all cursor-pointer border border-transparent hover:border-indigo-500/20"
                    >
                      {s.title}
                    </button>
                  ))}
                </div>
              </div>

              {/* Memory Textarea */}
              <div className="relative">
                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={t.enterMemoryPlaceholder}
                  rows={3}
                  className="w-full p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm resize-none"
                />
              </div>

              {/* Process Trigger & Sleep Trigger */}
              <div className="flex flex-col sm:flex-row gap-3 mt-4">
                <button
                  onClick={handleExtractMemories}
                  disabled={isExtracting}
                  className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-all cursor-pointer shadow-lg shadow-indigo-600/20 disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${isExtracting ? "animate-spin" : ""}`} />
                  <span>{isExtracting ? t.extracting : t.extractButton}</span>
                </button>

                <button
                  onClick={handleWakeUpTomorrow}
                  className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-rose-500/30 hover:border-rose-500/50 bg-rose-500/5 text-rose-500 font-semibold text-sm transition-all cursor-pointer"
                  title="Simulate LLM forgetting context but Cognee keeping graph memory"
                >
                  <RefreshCw className="w-4 h-4 text-rose-500" />
                  <span>{t.wakeUpButton}</span>
                </button>
              </div>
            </div>

            {/* Knowledge Graph Rendering Box */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base flex items-center gap-2">
                  <Network className="w-5 h-5 text-indigo-500" />
                  <span>{t.graphHeader}</span>
                </h3>
              </div>
              
              <MemoryGraph
                nodes={nodes}
                edges={edges}
                activeSearchPath={activeSearchPath}
                isDark={isDark}
              />

              <p className="text-xs text-gray-500 dark:text-slate-400 leading-relaxed bg-indigo-500/5 p-3 rounded-xl border border-indigo-500/10 flex gap-2">
                <Info className="w-4 h-4 text-indigo-500 shrink-0" />
                <span>{t.explainCogneeSearch}</span>
              </p>
            </div>
          </div>

          {/* Right Column: Comparative Chat Console (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* The Dual Chat Box */}
            <div className="p-6 rounded-2xl border border-gray-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900/50 backdrop-blur-md flex flex-col h-[520px]">
              
              <div className="flex items-center justify-between mb-4 border-b border-gray-100 dark:border-slate-800/60 pb-3">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-indigo-500 animate-bounce" />
                  <h3 className="font-bold text-base">
                    2. Chat Memory Duel
                  </h3>
                </div>
                <div className="px-2.5 py-1 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-full text-[10px] font-extrabold flex items-center gap-1">
                  <Coffee className="w-3 h-3" />
                  <span>POST-HANGOVER TEST</span>
                </div>
              </div>

              {/* Live Search flow Stepper */}
              {activeStep > 0 && (
                <div className="mb-4 bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-gray-200/60 dark:border-slate-800/60">
                  <span className="text-[10px] font-bold tracking-wider text-gray-400 dark:text-slate-500 uppercase block mb-2">
                    {t.howItWorksTitle}
                  </span>
                  <div className="flex items-center justify-between text-[11px]">
                    <div className={`flex items-center gap-1 ${activeStep >= 1 ? "text-indigo-500 font-bold" : "text-gray-400"}`}>
                      <span className="w-4 h-4 rounded-full bg-indigo-500/15 border border-indigo-500 flex items-center justify-center text-[10px]">1</span>
                      <span>Vector Match</span>
                    </div>
                    <div className="w-4 h-px bg-gray-300 dark:bg-slate-800"></div>
                    <div className={`flex items-center gap-1 ${activeStep >= 2 ? "text-indigo-400 font-bold" : "text-gray-400"}`}>
                      <span className="w-4 h-4 rounded-full bg-indigo-400/15 border border-indigo-400 flex items-center justify-center text-[10px]">2</span>
                      <span>Graph Traverse</span>
                    </div>
                    <div className="w-4 h-px bg-gray-300 dark:bg-slate-800"></div>
                    <div className={`flex items-center gap-1 ${activeStep >= 3 ? "text-emerald-500 font-bold" : "text-gray-400"}`}>
                      <span className="w-4 h-4 rounded-full bg-emerald-500/15 border border-emerald-500 flex items-center justify-center text-[10px]">3</span>
                      <span>Synthesize</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Chat Messages Log */}
              <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-1 scrollbar-thin scrollbar-thumb-gray-200">
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center p-6 text-gray-400">
                    <BrainCircuit className="w-10 h-10 text-indigo-500/40 mb-3" />
                    <p className="text-sm">
                      Ask a question like: <strong className="text-indigo-500">"Who is Rohan marrying?"</strong> or <strong className="text-indigo-500">"What catering details exist?"</strong> to see standard LLM forgetfulness vs Cognee persistence!
                    </p>
                  </div>
                ) : (
                  messages.map((m) => {
                    if (m.sender === "user") {
                      return (
                        <div key={m.id} className="flex justify-end">
                          <div className="bg-indigo-600 text-white text-sm px-4 py-2.5 rounded-2xl max-w-[85%] rounded-tr-none shadow-sm">
                            <p>{m.text}</p>
                            <span className="text-[9px] text-indigo-200 block text-right mt-1">{m.timestamp}</span>
                          </div>
                        </div>
                      );
                    } else {
                      // AI response (dual visual format)
                      const isCognee = m.mode === "cognee";
                      return (
                        <div
                          key={m.id}
                          className={`p-4 rounded-2xl border text-sm shadow-sm ${
                            isCognee
                              ? "bg-emerald-500/5 dark:bg-emerald-950/10 border-emerald-500/20"
                              : "bg-rose-500/5 dark:bg-rose-950/10 border-rose-500/20"
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className={`text-[10px] font-extrabold tracking-wider uppercase px-2 py-0.5 rounded ${
                              isCognee ? "bg-emerald-500/15 text-emerald-500" : "bg-rose-500/15 text-rose-500"
                            }`}>
                              {isCognee ? t.modeCognee : t.modeStateless}
                            </span>
                            <span className="text-[10px] text-gray-400">{m.timestamp}</span>
                          </div>
                          
                          <p className="leading-relaxed text-gray-700 dark:text-slate-200">
                            {m.text}
                          </p>

                          {/* Retrieved search facts tags (Cognee mode only) */}
                          {isCognee && m.retrievedFacts && m.retrievedFacts.length > 0 && (
                            <div className="mt-3 pt-2.5 border-t border-emerald-500/10">
                              <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 block mb-1">
                                RETRIEVED MEMORY PATHWAYS:
                              </span>
                              <div className="flex flex-col gap-1">
                                {m.retrievedFacts.map((fact, idx) => (
                                  <div key={idx} className="flex items-center gap-1.5 text-[10px] text-gray-500 dark:text-slate-400">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                    <span>{fact}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input form */}
              <div className="flex gap-2 border-t border-gray-100 dark:border-slate-800/60 pt-3">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAskQuestion()}
                  placeholder={t.chatPlaceholder}
                  disabled={isChatting}
                  className="flex-1 px-4 py-3 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm disabled:opacity-50"
                />
                <button
                  onClick={handleAskQuestion}
                  disabled={isChatting}
                  className="p-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition-all cursor-pointer shadow-lg shadow-indigo-600/20 disabled:opacity-50 shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
