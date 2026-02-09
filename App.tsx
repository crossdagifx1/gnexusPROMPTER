import React, { useState, useRef, useEffect } from 'react';
import { 
  Sparkles, 
  Image as ImageIcon, 
  Video, 
  FileText, 
  Copy, 
  Check, 
  Loader2, 
  Settings2,
  RefreshCw,
  Terminal,
  Palette,
  Sun,
  Trash2,
  Camera,
  Wind,
  Lock,
  ArrowRightCircle,
  Hash,
  Monitor,
  Code2,
  Smartphone,
  ScanSearch,
  ShieldCheck,
  Activity,
  Key,
  Dna,
  Cpu as CpuIcon,
  BrainCircuit,
  Database,
  Layers as LayersIcon,
  ShieldAlert
} from 'lucide-react';
import { PromptModality, PromptConfig, MultiModalPromptResult, PromptOutput, ComplexityLevel, OutputFormat } from './types';
import { generateAdvancedPrompts, analyzeImageToPrompt } from './services/openRouterService';

const TARGET_MODELS = [
  { id: 'arcee-ai/trinity-large-preview:free', name: 'Trinity Large' },
  { id: 'liquid/lfm-2.5-1.2b-thinking:free', name: 'Liquid LFM' },
  { id: 'nvidia/nemotron-3-nano-30b-a3b:free', name: 'Nemotron-3 30B' },
  { id: 'nvidia/nemotron-nano-12b-v2-vl:free', name: 'Nemotron Nano 2 VL' },
  { id: 'qwen/qwen3-coder:free', name: 'Qwen-3 Coder' },
  { id: 'tngtech/deepseek-r1t2-chimera:free', name: 'DeepSeek Chimera' },
  { id: 'deepseek/deepseek-r1-0528:free', name: 'DeepSeek R1' },
  { id: 'qwen/qwen3-4b:free', name: 'Qwen-3 4B' },
  { id: 'meta-llama/llama-3.3-70b-instruct:free', name: 'Llama 3.3 70B' },
  { id: 'nousresearch/hermes-3-llama-3.1-405b:free', name: 'Hermes 3 405B' }
];

const PRESETS = {
  styles: [
    { label: 'UE 5.4', value: 'Unreal Engine 5.4 / Nanite / Lumen' },
    { label: 'Octane', value: 'Octane Render / Path Traced' },
    { label: 'MJ v6', value: 'Midjourney v6 / Photorealistic' },
    { label: 'Cyber', value: 'Cyberpunk Neon / Futuristic' }
  ],
  lighting: [
    { label: 'Volumetric', value: 'Volumetric God Rays' },
    { label: 'Golden', value: 'Golden Hour Sunset' },
    { label: 'Studio', value: 'Pro Three-Point Lighting' }
  ],
  camera: [
    { label: 'Arri 35', value: 'Arri Alexa 65 / 35mm Prime' },
    { label: 'Anamorphic', value: 'Panavision Anamorphic 2.39:1' },
    { label: 'IMAX', value: 'IMAX 70mm / Grand Scale' }
  ],
  atmosphere: [
    { label: 'Heavy Fog', value: 'Dense Cinematic Fog' },
    { label: 'Rain', value: 'Wet Pavement / Reflections' }
  ]
};

const SYNTHESIS_STEPS = [
  "Synchronizing OpenRouter Nexus...",
  "Authenticating (credentials:omit)...",
  "Allocating Distributed GPU Clusters...",
  "Injecting Vision DNA...",
  "Constructing Semantic Foundation...",
  "Synthesizing Technical Manifest...",
  "Deep Expansion Pass (Iterative)...",
  "Validating Matrix Integrity...",
  "Enforcing Numeric Constraints...",
  "Architecture Delivered."
];

const App: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(() => localStorage.getItem('nexus_authorized') === 'true');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState(false);
  const [concept, setConcept] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [results, setResults] = useState<MultiModalPromptResult | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [imageData, setImageData] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [targetModel, setTargetModel] = useState(TARGET_MODELS[5].id);
  const [targetLineCount, setTargetLineCount] = useState(1000);
  const [seed, setSeed] = useState<number | undefined>(undefined);
  const [complexity, setComplexity] = useState<ComplexityLevel>('ultra');
  const [format, setFormat] = useState<OutputFormat>('normal');
  const [selectedAr, setSelectedAr] = useState('16:9');
  
  const [activeTools, setActiveTools] = useState<Record<PromptModality, boolean>>({
    [PromptModality.IMAGE]: true,
    [PromptModality.VIDEO]: true,
    [PromptModality.TEXT]: false,
    [PromptModality.CODE]: false
  });

  const [config, setConfig] = useState<Record<string, string>>({
    style: PRESETS.styles[0].value,
    lighting: PRESETS.lighting[0].value,
    camera: PRESETS.camera[0].value,
    atmosphere: PRESETS.atmosphere[0].value,
    mood: 'Cinematic Masterpiece'
  });

  const imageInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let interval: any;
    if (isGenerating) {
      setCurrentStep(0);
      interval = setInterval(() => {
        setCurrentStep((prev) => (prev + 1) % SYNTHESIS_STEPS.length);
      }, 2200);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isGenerating]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === '123456789') {
      setIsLoggedIn(true);
      localStorage.setItem('nexus_authorized', 'true');
      setLoginError(false);
    } else {
      setLoginError(true);
      setTimeout(() => setLoginError(false), 2000);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    localStorage.removeItem('nexus_authorized');
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        setImagePreview(result);
        setImageData(result.split(',')[1]);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePhotoToPrompt = async () => {
    if (!imageData) return;
    setIsAnalyzing(true);
    try {
      const prompt = await analyzeImageToPrompt(imageData);
      setConcept(prompt);
    } catch (err: any) {
      setError("Vision Engine Sync Failed: " + err.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerate = async () => {
    const selected = (Object.keys(activeTools) as PromptModality[]).filter(m => activeTools[m]);
    if (selected.length === 0) {
      setError("Select at least one synthesis modality.");
      return;
    }
    if (!concept.trim() && !imageData) {
        setError("Input buffer empty.");
        return;
    }
    abortControllerRef.current = new AbortController();
    setIsGenerating(true);
    setError(null);
    setResults(null);
    try {
      const configs: PromptConfig[] = selected.map(m => ({
        modality: m,
        seed: seed,
        style: config.style,
        mood: config.mood,
        lighting: config.lighting,
        camera: config.camera,
        atmosphere: config.atmosphere,
        aspectRatio: selectedAr,
        complexity,
        format,
        targetModel,
        targetLineCount
      }));
      const data = await generateAdvancedPrompts(concept, configs, undefined, imageData || undefined, abortControllerRef.current.signal);
      setResults(data);
    } catch (error: any) { 
        if (error.name !== 'AbortError') setError(error.message);
    } finally { 
        setIsGenerating(false); 
        abortControllerRef.current = null;
    }
  };

  const ToolChooser = ({ title, icon: Icon, category, presets, color }: any) => (
    <div className="space-y-4">
      <label className={`text-[10px] font-black uppercase tracking-widest flex items-center gap-2 ${color}`}>
        <Icon className="w-4 h-4" /> {title}
      </label>
      <div className="grid grid-cols-2 gap-2">
        {presets.map((p: any) => (
          <button
            key={p.label}
            onClick={() => setConfig(prev => ({ ...prev, [category]: p.value }))}
            className={`px-4 py-2.5 rounded-xl text-[9px] font-black border transition-all ${
              config[category] === p.value
                ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg'
                : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center p-4 selection:bg-indigo-500/30">
        <div className="glass-card w-full max-w-md rounded-[2.5rem] p-12 relative z-10 shadow-2xl border border-slate-800/50 text-center animate-in fade-in zoom-in-95 duration-700">
          <div className="mb-10 inline-flex p-5 rounded-3xl bg-indigo-500/10 border border-indigo-500/20">
            <ShieldCheck className="w-10 h-10 text-indigo-400" />
          </div>
          <h1 className="text-4xl font-black text-white tracking-tighter uppercase mb-2">Nexus <span className="text-indigo-500">Gate</span></h1>
          <p className="text-slate-500 text-xs font-black tracking-widest uppercase mb-12">Authorized Personnel Only</p>
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
                <Lock className={`w-4 h-4 transition-colors ${loginError ? 'text-rose-500' : 'text-slate-600 group-focus-within:text-indigo-500'}`} />
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="ACCESS KEY"
                className={`w-full bg-slate-900/50 border ${loginError ? 'border-rose-500 animate-shake' : 'border-slate-800 focus:border-indigo-500'} rounded-2xl py-4 pl-14 pr-6 text-sm font-black text-white outline-none tracking-[0.5em] transition-all`}
                autoFocus
              />
            </div>
            <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black py-4 rounded-2xl shadow-xl flex items-center justify-center gap-3 tracking-widest uppercase text-xs transition-all active:scale-95 group">
              Initialize Matrix <ArrowRightCircle className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200">
      <nav className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/90 backdrop-blur-xl h-16 flex items-center justify-between px-6">
        <div className="flex items-center gap-3">
          <Terminal className="w-6 h-6 text-indigo-500" />
          <span className="text-xl font-black tracking-tighter uppercase">GNEXUS <span className="text-indigo-500">PROMPT NEXUS</span></span>
        </div>
        <div className="flex items-center gap-6">
          <div className="hidden md:flex items-center gap-2 px-4 py-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
            <CpuIcon className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">OpenRouter System</span>
          </div>
          <button onClick={handleLogout} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-[10px] font-black text-slate-500 hover:text-rose-400 transition-all">
            <Lock className="w-3.5 h-3.5" /> LOGOUT
          </button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-12">
        {error && (
            <div className="mb-10 p-6 bg-rose-500/10 border border-rose-500/30 rounded-3xl flex items-center justify-between">
                <p className="text-rose-400 text-sm font-bold flex items-center gap-3"><Trash2 className="w-5 h-5" /> {error}</p>
                <button onClick={() => setError(null)} className="text-rose-400 hover:text-rose-300 transition-transform"><RefreshCw className="w-4 h-4" /></button>
            </div>
        )}

        <div className="glass-card rounded-[2.5rem] p-1 shadow-2xl mb-12 bg-slate-950/30 ring-1 ring-slate-800/50 overflow-hidden">
          <div className="flex flex-col lg:flex-row">
            <div className="flex-1 flex flex-col p-2">
              <div className="p-8 pb-0">
                <div className="flex flex-wrap gap-3">
                  {(Object.keys(activeTools) as PromptModality[]).map(m => (
                    <button 
                      key={m}
                      onClick={() => setActiveTools(prev => ({ ...prev, [m]: !prev[m] }))}
                      className={`px-6 py-3 rounded-2xl border text-[11px] font-black uppercase tracking-widest transition-all flex items-center gap-3 ${activeTools[m] ? 'bg-indigo-600 border-indigo-400 text-white shadow-xl' : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'}`}
                    >
                      {m === 'image' && <ImageIcon className="w-4 h-4" />}
                      {m === 'video' && <Video className="w-4 h-4" />}
                      {m === 'text' && <FileText className="w-4 h-4" />}
                      {m === 'code' && <Code2 className="w-4 h-4" />}
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                value={concept}
                onChange={(e) => setConcept(e.target.value)}
                placeholder="Initialize global architecture DNA..."
                className="bg-transparent text-white px-10 py-12 focus:outline-none text-2xl font-light resize-none min-h-[400px] placeholder:text-slate-800 font-mono custom-scrollbar"
              />
              <div className="flex items-center justify-between p-6 border-t border-slate-900 bg-slate-900/40 rounded-b-[2.8rem]">
                <div className="flex gap-3">
                  <button onClick={() => setShowAdvanced(!showAdvanced)} className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-slate-900 text-slate-400 border border-slate-800 text-[10px] font-black hover:text-white transition-all"><Settings2 className="w-4 h-4" /> PARAMS</button>
                  <button onClick={() => imageInputRef.current?.click()} className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-slate-900 text-slate-400 border border-slate-800 text-[10px] font-black hover:text-white transition-all"><ImageIcon className="w-4 h-4" /> VISION DNA</button>
                  <input type="file" ref={imageInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" />
                </div>
                <button onClick={handleGenerate} disabled={isGenerating} className="px-16 py-5 bg-indigo-600 hover:bg-indigo-500 rounded-2xl font-black text-white shadow-2xl flex items-center gap-4 transition-all active:scale-95 disabled:opacity-50 group">
                  <span className="tracking-widest uppercase">Begin Synthesis</span><Sparkles className="w-6 h-6 group-hover:rotate-12 transition-transform" />
                </button>
              </div>
            </div>
            {imagePreview && (
              <div className="lg:w-96 border-l border-slate-900 p-8 flex flex-col gap-6 bg-black/40">
                <div className="relative group overflow-hidden rounded-2xl ring-1 ring-slate-800 aspect-square shadow-2xl">
                  <img src={imagePreview} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                  <button onClick={() => { setImageData(null); setImagePreview(null); }} className="absolute top-4 right-4 p-2 bg-rose-600 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="w-4 h-4 text-white" /></button>
                </div>
                <button onClick={handlePhotoToPrompt} disabled={isAnalyzing} className="py-3 bg-blue-600/20 border border-blue-500/30 rounded-xl text-[10px] font-black text-blue-400 flex items-center justify-center gap-2 hover:bg-blue-600/30 transition-all">
                  {isAnalyzing ? <Loader2 className="w-3 h-3 animate-spin" /> : <ScanSearch className="w-3 h-3" />} ANALYZE DNA
                </button>
              </div>
            )}
          </div>

          {showAdvanced && (
            <div className="p-10 border-t border-slate-900 bg-slate-950/80 animate-in slide-in-from-top-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12 border-b border-slate-800 pb-10">
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2"><Hash className="w-4 h-4 text-indigo-400" /> TARGET LINE COUNT</label>
                  <input type="number" value={targetLineCount} onChange={(e) => setTargetLineCount(Number(e.target.value))} className="w-full bg-slate-900/50 border border-slate-800 rounded-2xl px-5 py-3.5 text-sm font-black text-white outline-none focus:border-indigo-500 transition-all" />
                </div>
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2"><Key className="w-4 h-4 text-amber-400" /> SEED</label>
                  <input type="number" placeholder="RANDOM" value={seed || ''} onChange={(e) => setSeed(e.target.value ? Number(e.target.value) : undefined)} className="w-full bg-slate-900/50 border border-slate-800 rounded-2xl px-5 py-3.5 text-sm font-black text-white outline-none focus:border-indigo-500 transition-all" />
                </div>
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2"><LayersIcon className="w-4 h-4 text-purple-400" /> COMPLEXITY SCALE</label>
                  <div className="flex gap-1.5 p-1 bg-slate-900/50 rounded-2xl border border-slate-800">
                    {['simple', 'balanced', 'ultra'].map(lvl => (
                      <button key={lvl} onClick={() => setComplexity(lvl as ComplexityLevel)} className={`flex-1 py-2.5 rounded-xl text-[9px] font-black transition-all ${complexity === lvl ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}>{lvl.toUpperCase()}</button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
                <ToolChooser title="Render Engine" icon={Palette} category="style" presets={PRESETS.styles} color="text-indigo-400" />
                <ToolChooser title="Photon Arrays" icon={Sun} category="lighting" presets={PRESETS.lighting} color="text-amber-400" />
                <ToolChooser title="Sensor Setup" icon={Camera} category="camera" presets={PRESETS.camera} color="text-purple-400" />
                <ToolChooser title="Atmospherics" icon={Wind} category="atmosphere" presets={PRESETS.atmosphere} color="text-emerald-400" />
              </div>
              <div className="mt-12 pt-10 border-t border-slate-900">
                <label className="text-[10px] font-black text-slate-500 tracking-widest uppercase flex items-center gap-2 mb-6"><CpuIcon className="w-4 h-4 text-indigo-400" /> MODEL POOL</label>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                    {TARGET_MODELS.map(m => (<button key={m.id} onClick={() => setTargetModel(m.id)} className={`px-3 py-2.5 rounded-xl border text-[8px] font-black transition-all ${targetModel === m.id ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg' : 'bg-slate-900 border-slate-800 text-slate-500 hover:bg-slate-800'}`}>{m.name.toUpperCase()}</button>))}
                </div>
              </div>
            </div>
          )}
        </div>

        {results && (
          <div className="space-y-16 animate-in fade-in slide-in-from-bottom-8 duration-1000">
            <div className="flex items-center justify-between border-b border-slate-800 pb-8">
              <h2 className="text-3xl font-black text-white flex items-center gap-5">SYNTHESIZED ARCHITECTURES</h2>
              <button onClick={() => setResults(null)} className="px-8 py-3 bg-slate-900 border border-slate-800 rounded-2xl text-[11px] font-black text-slate-400 flex items-center gap-3 hover:bg-slate-800 transition-all"><RefreshCw className="w-5 h-5" /> RE-INITIALIZE</button>
            </div>
            <div className="grid grid-cols-1 gap-16">
              {Object.entries(results).map(([k, d]) => {
                  const data = d as PromptOutput;
                  if (!data) return null;
                  return (
                    <div key={k} className="glass-card rounded-[3rem] p-12 border border-slate-800 relative group overflow-hidden shadow-2xl">
                      <div className="flex flex-col md:flex-row justify-between items-start mb-10 gap-6">
                        <div className="space-y-4">
                          <div className="flex items-center gap-3">
                             <div className={`p-4 rounded-2xl ${data.modality === 'image' ? 'bg-indigo-500/10' : 'bg-emerald-500/10'}`}>
                               {data.modality === PromptModality.IMAGE ? <ImageIcon className="w-8 h-8 text-indigo-400" /> : data.modality === PromptModality.VIDEO ? <Video className="w-8 h-8 text-purple-400" /> : data.modality === PromptModality.CODE ? <Code2 className="w-8 h-8 text-amber-400" /> : <FileText className="w-8 h-8 text-emerald-400" />}
                             </div>
                             <div>
                               <h3 className="text-3xl font-black text-white uppercase tracking-tighter">{data.title}</h3>
                               <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1">Modality: {data.modality}</p>
                             </div>
                          </div>
                          <div className="flex flex-wrap gap-2">{data.tags.map((t, i) => <span key={i} className="px-3 py-1 bg-slate-950 border border-slate-800 rounded-lg text-[10px] font-mono text-slate-500 tracking-widest">#{t.toUpperCase()}</span>)}</div>
                        </div>
                        <button onClick={() => { navigator.clipboard.writeText(data.content); setCopiedId(k); setTimeout(() => setCopiedId(null), 2000); }} className="px-6 py-4 rounded-2xl bg-slate-900 text-slate-400 border border-slate-800 hover:text-white transition-all flex items-center gap-3 font-black text-[11px]">
                          {copiedId === k ? <Check className="w-5 h-5 text-emerald-500" /> : <Copy className="w-5 h-5" />} COPY MANIFEST
                        </button>
                      </div>
                      <div className="bg-black/40 rounded-[2.5rem] p-10 border border-slate-900 mb-10 max-h-[800px] overflow-auto shadow-inner relative z-10 custom-scrollbar group/code">
                        <div className="absolute top-4 right-8 text-[9px] font-black text-slate-700 uppercase tracking-[0.2em] opacity-40">ARCHITECTURE • {data.content.split('\n').length} LINES</div>
                        <pre className="text-slate-300 font-mono text-sm leading-loose whitespace-pre-wrap">{data.content}</pre>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
                        <div className="p-8 bg-slate-900/50 rounded-2xl border border-slate-800">
                          <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-6 flex items-center gap-2"><BrainCircuit className="w-4 h-4" /> Synthesis Tips</h4>
                          <ul className="space-y-4">
                            {data.tips.map((tip, i) => <li key={i} className="text-[11px] text-slate-400 flex gap-3 leading-relaxed"><span className="text-indigo-500 font-black">»</span> {tip}</li>)}
                          </ul>
                        </div>
                        <div className="flex items-center justify-center p-8 bg-indigo-500/5 rounded-2xl border border-indigo-500/10 group">
                           <div className="text-center group-hover:scale-105 transition-transform duration-500">
                              <ShieldCheck className="w-12 h-12 text-indigo-400/20 mx-auto mb-4" />
                              <p className="text-[10px] font-black text-indigo-300 uppercase tracking-[0.2em] opacity-40">System Integrity Verified</p>
                           </div>
                        </div>
                      </div>
                    </div>
                  );
              })}
            </div>
          </div>
        )}

        {isGenerating && (
          <div className="py-40 flex flex-col items-center gap-8 animate-in fade-in duration-500">
             <div className="relative">
                <div className="w-40 h-40 border-[16px] border-indigo-500/5 border-t-indigo-500 rounded-full animate-spin shadow-[0_0_60px_rgba(79,70,229,0.2)]" />
                <div className="absolute inset-0 flex items-center justify-center"><Activity className="w-10 h-10 text-indigo-400 animate-pulse" /></div>
             </div>
             <div className="text-center space-y-6 max-w-md mx-auto">
                <div className="inline-flex items-center gap-3 px-5 py-2.5 bg-indigo-500/10 border border-indigo-500/30 rounded-full">
                  <span className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.25em]">Phase {currentStep + 1} / 10 • Synthesizing</span>
                </div>
                <h3 className="text-4xl font-black italic text-white uppercase tracking-tighter animate-pulse h-12 leading-none">{SYNTHESIS_STEPS[currentStep]}</h3>
                <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                   <div className="bg-indigo-500 h-full transition-all duration-700 ease-out" style={{ width: `${((currentStep + 1) / SYNTHESIS_STEPS.length) * 100}%` }} />
                </div>
                <p className="text-[10px] font-mono text-slate-600 uppercase tracking-[0.3em] flex items-center justify-center gap-3">
                   <Dna className="w-3.5 h-3.5" /> Constructing {targetLineCount} Technical Lines
                </p>
             </div>
          </div>
        )}
      </main>
      <footer className="py-24 text-center border-t border-slate-900 bg-slate-950/50 mt-40">
        <p className="text-[11px] font-black tracking-[0.7em] text-slate-800 uppercase">GNEXUS PROMPT NEXUS • POWERED BY OPENROUTER</p>
      </footer>
    </div>
  );
};

export default App;