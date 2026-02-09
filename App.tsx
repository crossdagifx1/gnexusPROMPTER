
import React, { useState, useRef, useEffect } from 'react';
import { 
  Sparkles, 
  Image as ImageIcon, 
  Video, 
  FileText, 
  Copy, 
  Check, 
  Loader2, 
  Zap,
  Settings2,
  Cpu,
  RefreshCw,
  Terminal,
  Palette,
  Sun,
  Maximize,
  Upload,
  Trash2,
  Camera,
  Wind,
  Eye,
  Lock,
  Edit3,
  ArrowRightCircle,
  Hash,
  ChevronRight,
  Monitor,
  Layers,
  Code2,
  Clock,
  Film,
  Scaling,
  Smartphone,
  Youtube,
  Instagram,
  Facebook,
  Play
} from 'lucide-react';
import { PromptModality, PromptConfig, MultiModalPromptResult, PromptOutput, ComplexityLevel, OutputFormat } from './types';
import { generateAdvancedPrompts, generateImagePreview, generateVideoPreview } from './services/geminiService';

const TARGET_MODELS = [
  { id: 'arcee-ai/trinity-large-preview:free', name: 'Trinity Large' },
  { id: 'liquid/lfm-2.5-1.2b-thinking:free', name: 'Liquid LFM 2.5' },
  { id: 'nvidia/nemotron-nano-12b-v2-vl:free', name: 'Nemotron Nano 2 VL' },
  { id: 'qwen/qwen3-coder:free', name: 'Qwen-3 Coder' },
  { id: 'tngtech/deepseek-r1t2-chimera:free', name: 'DeepSeek Chimera' },
  { id: 'deepseek/deepseek-r1-0528:free', name: 'DeepSeek R1' },
  { id: 'meta-llama/llama-3.3-70b-instruct:free', name: 'Llama 3.3 70B' },
];

const PRESETS = {
  styles: [
    { label: 'UE 5.4', value: 'Unreal Engine 5.4 / Nanite / Lumen' },
    { label: 'Octane', value: 'Octane Render / Path Traced' },
    { label: 'MJ v6', value: 'Midjourney v6 / Photorealistic' },
    { label: 'Cyber', value: 'Cyberpunk Neon / Futuristic' },
  ],
  lighting: [
    { label: 'Volumetric', value: 'Volumetric God Rays' },
    { label: 'Golden', value: 'Golden Hour Sunset' },
    { label: 'Studio', value: 'Pro Three-Point Lighting' },
  ],
  camera: [
    { label: 'Arri 35', value: 'Arri Alexa 65 / 35mm Prime' },
    { label: 'Anamorphic', value: 'Panavision Anamorphic 2.39:1' },
    { label: 'IMAX', value: 'IMAX 70mm / Grand Scale' },
  ],
  atmosphere: [
    { label: 'Heavy Fog', value: 'Dense Cinematic Fog' },
    { label: 'Rain', value: 'Wet Pavement / Reflections' },
  ]
};

const ASPECT_RATIOS = [
  { label: '1:1', value: '1:1', icon: Maximize },
  { label: '16:9', value: '16:9', icon: Monitor },
  { label: '9:16', value: '9:16', icon: Smartphone },
  { label: '21:9', value: '21:9', icon: Monitor },
  { label: '3:2', value: '3:2', icon: ImageIcon },
  { label: '4:3', value: '4:3', icon: Monitor },
];

const SOCIAL_PRESETS = [
  { label: 'TikTok', value: '9:16', icon: Smartphone },
  { label: 'YouTube', value: '16:9', icon: Youtube },
  { label: 'Instagram', value: '1:1', icon: Instagram },
  { label: 'Facebook', value: '16:9', icon: Facebook },
  { label: 'Reels', value: '9:16', icon: Play },
];

const App: React.FC = () => {
  const [concept, setConcept] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState<MultiModalPromptResult | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(true);
  const [videoData, setVideoData] = useState<string | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [previews, setPreviews] = useState<Record<string, { url?: string; loading: boolean; error?: string; type?: 'static' | 'motion' }>>({});
  const [hasVeoKey, setHasVeoKey] = useState(false);
  const [customInputs, setCustomInputs] = useState<Record<string, string>>({});
  const [targetModel, setTargetModel] = useState(TARGET_MODELS[0].id);
  const [targetLineCount, setTargetLineCount] = useState(1000);
  const [complexity, setComplexity] = useState<ComplexityLevel>('expert');
  const [format, setFormat] = useState<OutputFormat>('normal');
  const [isSequenceMode, setIsSequenceMode] = useState(false);
  const [sequenceContext, setSequenceContext] = useState('');
  
  // Video specific synthesis params
  const [videoRes, setVideoRes] = useState('1080p');
  const [videoFps, setVideoFps] = useState('24fps');
  const [videoDur, setVideoDur] = useState('10s');
  
  // Aspect Ratio State
  const [selectedAr, setSelectedAr] = useState('16:9');
  const [customAr, setCustomAr] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTools, setActiveTools] = useState<Record<PromptModality, boolean>>({
    [PromptModality.IMAGE]: true,
    [PromptModality.VIDEO]: true,
    [PromptModality.TEXT]: true,
    [PromptModality.CODE]: true,
  });

  const [config, setConfig] = useState<Record<string, string>>({
    style: PRESETS.styles[0].value,
    lighting: PRESETS.lighting[0].value,
    camera: PRESETS.camera[0].value,
    atmosphere: PRESETS.atmosphere[0].value,
    mood: 'Epic & Dramatic',
  });

  useEffect(() => {
    const checkKey = async () => {
      if ((window as any).aistudio) {
        try {
          const key = await (window as any).aistudio.hasSelectedApiKey();
          setHasVeoKey(key);
        } catch (e) { console.error(e); }
      }
    };
    checkKey();
  }, []);

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setVideoData((reader.result as string).split(',')[1]);
        setVideoPreview(URL.createObjectURL(file));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async () => {
    if (!concept.trim() && !videoData) return;
    setIsGenerating(true);
    setPreviews({});
    try {
      const finalConfig = { ...config };
      Object.keys(customInputs).forEach(k => { if (customInputs[k]) finalConfig[k] = customInputs[k]; });

      const finalAr = selectedAr === 'Custom' ? customAr : selectedAr;

      const selected = (Object.keys(activeTools) as PromptModality[]).filter(m => activeTools[m]);
      const configs: PromptConfig[] = selected.map(m => ({
        modality: m,
        style: finalConfig.style,
        mood: finalConfig.mood || 'Epic',
        lighting: finalConfig.lighting,
        camera: finalConfig.camera,
        atmosphere: finalConfig.atmosphere,
        aspectRatio: finalAr || '16:9',
        complexity,
        format,
        targetModel,
        targetLineCount,
        sequenceContext: isSequenceMode ? sequenceContext : undefined,
        videoResolution: m === 'video' ? videoRes : undefined,
        videoFps: m === 'video' ? videoFps : undefined,
        videoDuration: m === 'video' ? videoDur : undefined,
      }));

      const data = await generateAdvancedPrompts(concept, configs, videoData || undefined);
      setResults(data);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Nexus failure.';
      if (msg.includes("Requested entity was not found")) setHasVeoKey(false);
      alert(msg);
    } finally { setIsGenerating(false); }
  };

  const handleVisualize = async (modality: PromptModality, prompt: string, id: string, type: 'static' | 'motion' = 'static') => {
    setPreviews(p => ({ ...p, [id]: { loading: true, type } }));
    try {
      const url = type === 'static' ? await generateImagePreview(prompt) : await generateVideoPreview(prompt);
      setPreviews(p => ({ ...p, [id]: { url, loading: false, type } }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failure";
      if (msg.includes("Requested entity was not found")) setHasVeoKey(false);
      setPreviews(p => ({ ...p, [id]: { loading: false, error: msg, type } }));
    }
  };

  const extendSceneFromPrompt = (prompt: string) => {
    setSequenceContext(prompt);
    setIsSequenceMode(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const ToolChooser = ({ title, icon: Icon, category, presets, color }: any) => (
    <div className="space-y-3">
      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
        <Icon className={`w-3.5 h-3.5 ${color}`} /> {title}
      </label>
      <div className="flex flex-wrap gap-1">
        <button
          onClick={() => { setConfig({ ...config, [category]: 'None' }); setCustomInputs({ ...customInputs, [category]: '' }); }}
          className={`px-3 py-1.5 rounded-lg border text-[9px] font-bold transition-all ${config[category] === 'None' && !customInputs[category] ? 'bg-rose-500 border-rose-400 text-white shadow-lg shadow-rose-500/20' : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-700'}`}
        >
          NONE
        </button>
        {presets.map((p: any) => (
          <button
            key={p.label}
            onClick={() => { setConfig({ ...config, [category]: p.value }); setCustomInputs({ ...customInputs, [category]: '' }); }}
            className={`px-3 py-1.5 rounded-lg border text-[9px] font-bold transition-all ${config[category] === p.value && !customInputs[category] ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/20' : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-700'}`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="relative">
        <Edit3 className="absolute left-3 top-2.5 w-3 h-3 text-slate-700" />
        <input
          type="text"
          placeholder="Inject custom detail..."
          value={customInputs[category] || ''}
          onChange={(e) => setCustomInputs({ ...customInputs, [category]: e.target.value })}
          className="w-full bg-slate-950/40 border border-slate-800 rounded-xl pl-8 pr-3 py-2 text-[10px] text-white focus:ring-1 focus:ring-indigo-500 outline-none transition-all"
        />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 selection:bg-indigo-500/30">
      <nav className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/90 backdrop-blur-xl h-16 flex items-center justify-between px-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-xl flex items-center justify-center shadow-xl shadow-indigo-500/20"><Terminal className="w-5 h-5 text-white" /></div>
          <div>
            <span className="text-xl font-black tracking-tighter">GNEXUS <span className="text-indigo-500">PROMPT MAKER</span></span>
            <p className="text-[9px] text-slate-500 font-mono tracking-widest uppercase">Universal Synthesis Suite v9.0</p>
          </div>
        </div>
        <div className="flex gap-4">
          <button onClick={() => setIsSequenceMode(!isSequenceMode)} className={`px-4 py-2 rounded-xl border text-[10px] font-black transition-all flex items-center gap-2 ${isSequenceMode ? 'bg-purple-600 border-purple-400 text-white shadow-lg shadow-purple-500/20' : 'bg-slate-900 border-slate-800 text-slate-500'}`}>
            <ArrowRightCircle className="w-4 h-4" /> SCENE EXTENDER
          </button>
          <button onClick={async () => (window as any).aistudio?.openSelectKey()} className={`p-2 rounded-lg border transition-all ${hasVeoKey ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-slate-900 border-slate-800 text-slate-500'}`}>
            {hasVeoKey ? <Zap className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
          </button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="text-center mb-12 animate-in fade-in duration-700">
           <h1 className="text-5xl md:text-8xl font-black text-white tracking-tighter mb-4 uppercase">
             Design the <span className="text-indigo-500">Future.</span>
           </h1>
           <p className="text-slate-500 text-lg max-w-2xl mx-auto font-light leading-relaxed">
             Multi-modal architectural prompting for image, video, and code.
           </p>
        </div>

        {isSequenceMode && (
          <div className="mb-10 glass-card rounded-3xl p-8 border border-purple-500/40 bg-purple-500/5 animate-in slide-in-from-top-4 duration-500">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-black text-purple-400 flex items-center gap-3"><ArrowRightCircle className="w-5 h-5" /> SEQUENTIAL EXTENSION BUFFER</h2>
              <button onClick={() => setSequenceContext('')} className="text-[10px] font-bold text-slate-500 hover:text-rose-500 flex items-center gap-1 transition-colors"><Trash2 className="w-3 h-3" /> CLEAR CONTEXT</button>
            </div>
            <textarea
              value={sequenceContext}
              onChange={(e) => setSequenceContext(e.target.value)}
              placeholder="Inject previous scene output here for chaining continuity..."
              className="w-full bg-slate-950/60 border border-purple-800/20 rounded-2xl p-6 text-sm text-slate-300 focus:ring-1 focus:ring-purple-500 outline-none resize-none h-40 custom-scrollbar transition-all"
            />
          </div>
        )}

        <div className="glass-card rounded-[2.5rem] p-1 shadow-2xl mb-12 bg-slate-950/30 ring-1 ring-slate-800/50 overflow-hidden">
          <div className="flex flex-col lg:flex-row">
            <div className="flex-1 flex flex-col p-2">
              <textarea
                value={concept}
                onChange={(e) => setConcept(e.target.value)}
                placeholder="Describe your architectural vision... prompt context matrix initialization."
                className="bg-transparent text-white px-10 py-12 focus:outline-none text-2xl font-light resize-none min-h-[300px] placeholder:text-slate-800"
              />
              <div className="flex flex-col sm:flex-row items-center justify-between p-6 border-t border-slate-900 bg-slate-900/40 rounded-b-[2.8rem] gap-4">
                <div className="flex items-center gap-3">
                  <button onClick={() => setShowAdvanced(!showAdvanced)} className={`flex items-center gap-2 px-6 py-3 rounded-2xl text-[10px] font-black transition-all border ${showAdvanced ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400' : 'text-slate-500 hover:text-white border-transparent'}`}>
                    <Settings2 className="w-4 h-4" /> PARAMETERS
                  </button>
                  <button onClick={() => fileInputRef.current?.click()} className={`flex items-center gap-2 px-6 py-3 rounded-2xl text-[10px] font-black transition-all border ${videoData ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'text-slate-500 hover:text-white border-transparent'}`}>
                    <Upload className="w-4 h-4" /> {videoData ? 'LOADED' : 'UPLOAD'}
                  </button>
                  <input type="file" ref={fileInputRef} onChange={handleVideoUpload} accept="video/*" className="hidden" />
                </div>
                <button onClick={handleGenerate} disabled={isGenerating} className="w-full sm:w-auto px-16 py-5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 rounded-2xl font-black text-white transition-all shadow-2xl shadow-indigo-600/30 flex items-center justify-center gap-4 group active:scale-95">
                  {isGenerating ? <Loader2 className="w-6 h-6 animate-spin" /> : <><span className="tracking-widest uppercase">Synthesize</span><Sparkles className="w-6 h-6 group-hover:rotate-12 transition-transform" /></>}
                </button>
              </div>
            </div>
            {videoPreview && (
              <div className="lg:w-96 border-l border-slate-900 p-8 flex flex-col items-center justify-center gap-6 bg-black/40">
                <div className="relative group w-full">
                  <video src={videoPreview} className="w-full rounded-2xl shadow-2xl ring-1 ring-slate-800" autoPlay loop muted />
                </div>
                <button onClick={() => { setVideoData(null); setVideoPreview(null); }} className="text-[10px] text-rose-500 font-black tracking-widest flex items-center gap-2 hover:text-rose-400 transition-colors"><Trash2 className="w-4 h-4" /> DISCARD CONTEXT</button>
              </div>
            )}
          </div>

          {showAdvanced && (
            <div className="p-10 border-t border-slate-900 bg-slate-950/80 animate-in slide-in-from-top-6 duration-700">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12 pb-10 border-b border-slate-800">
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2"><Hash className="w-4 h-4 text-indigo-400" /> TARGET LINE COUNT</label>
                  <input
                    type="number"
                    value={targetLineCount}
                    onChange={(e) => setTargetLineCount(Number(e.target.value))}
                    min={50} max={5000}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-2xl px-5 py-3.5 text-sm font-black text-white outline-none focus:border-indigo-500 transition-all"
                  />
                </div>
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2"><Layers className="w-4 h-4 text-purple-400" /> COMPLEXITY</label>
                  <div className="flex gap-1.5 p-1 bg-slate-900/50 rounded-2xl border border-slate-800">
                    {(['simple', 'balanced', 'expert', 'ultra'] as ComplexityLevel[]).map(lvl => (
                      <button key={lvl} onClick={() => setComplexity(lvl)} className={`flex-1 py-2.5 rounded-xl text-[9px] font-black transition-all ${complexity === lvl ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-500 hover:text-slate-300'}`}>{lvl.toUpperCase()}</button>
                    ))}
                  </div>
                </div>
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2"><Monitor className="w-4 h-4 text-emerald-400" /> OUTPUT FORMAT</label>
                  <div className="flex gap-1.5 p-1 bg-slate-900/50 rounded-2xl border border-slate-800">
                    {(['normal', 'json'] as OutputFormat[]).map(fmt => (
                      <button key={fmt} onClick={() => setFormat(fmt)} className={`flex-1 py-2.5 rounded-xl text-[9px] font-black transition-all ${format === fmt ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/20' : 'text-slate-500 hover:text-slate-300'}`}>{fmt.toUpperCase()}</button>
                    ))}
                  </div>
                </div>
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2"><Cpu className="w-4 h-4 text-amber-400" /> MODALITIES</label>
                  <div className="flex gap-1.5 flex-wrap">
                    {([PromptModality.IMAGE, PromptModality.VIDEO, PromptModality.TEXT, PromptModality.CODE] as const).map(m => (
                      <button key={m} onClick={() => setActiveTools({ ...activeTools, [m]: !activeTools[m] })} className={`px-3 py-3 rounded-2xl border text-[9px] font-black transition-all ${activeTools[m] ? 'bg-slate-100 border-white text-black' : 'bg-slate-900/50 border-slate-800 text-slate-500'}`}>{m.toUpperCase()}</button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Video Synthesis Settings */}
              {activeTools[PromptModality.VIDEO] && (
                <div className="mb-12 p-8 bg-slate-900/30 rounded-[2rem] border border-indigo-500/20 animate-in fade-in slide-in-from-left-4 duration-500">
                  <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-2 mb-6"><Film className="w-4 h-4" /> VIDEO SYNTHESIS ENGINE CONTROLS</label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="space-y-3">
                      <label className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">Target Resolution</label>
                      <div className="flex gap-1.5 flex-wrap">
                        {['720p', '1080p', '2K', '4K'].map(res => (
                          <button key={res} onClick={() => setVideoRes(res)} className={`px-4 py-2 rounded-xl border text-[9px] font-black transition-all ${videoRes === res ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/20' : 'bg-slate-900 border-slate-800 text-slate-500'}`}>{res}</button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-3">
                      <label className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">Temporal Density (FPS)</label>
                      <div className="flex gap-1.5 flex-wrap">
                        {['24fps', '30fps', '60fps', '120fps'].map(fps => (
                          <button key={fps} onClick={() => setVideoFps(fps)} className={`px-4 py-2 rounded-xl border text-[9px] font-black transition-all ${videoFps === fps ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/20' : 'bg-slate-900 border-slate-800 text-slate-500'}`}>{fps}</button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-3">
                      <label className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">Chronos (Duration)</label>
                      <div className="relative">
                        <input type="text" value={videoDur} onChange={e => setVideoDur(e.target.value)} placeholder="e.g. 5s or 10s" className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-white outline-none focus:border-indigo-500 transition-all" />
                        <Clock className="absolute right-3 top-3 w-4 h-4 text-slate-700" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="mb-12">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2 mb-6"><Cpu className="w-4 h-4 text-blue-400" /> OPTIMIZATION TARGET CHANNELS</label>
                  <div className="flex flex-wrap gap-2">
                    {TARGET_MODELS.map(m => (
                      <button key={m.id} onClick={() => setTargetModel(m.id)} className={`px-4 py-3 rounded-xl border text-[9px] font-black transition-all ${targetModel === m.id ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/20' : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-700'}`}>{m.name.toUpperCase()}</button>
                    ))}
                  </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
                <ToolChooser title="Rendering Engine" icon={Palette} category="style" presets={PRESETS.styles} color="text-indigo-400" />
                <ToolChooser title="Photometric Matrix" icon={Sun} category="lighting" presets={PRESETS.lighting} color="text-amber-400" />
                <ToolChooser title="Optical Sensor" icon={Camera} category="camera" presets={PRESETS.camera} color="text-purple-400" />
                <ToolChooser title="Atmospherics" icon={Wind} category="atmosphere" presets={PRESETS.atmosphere} color="text-emerald-400" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-12 pt-10 border-t border-slate-900">
                <div className="space-y-4"><label className="text-[10px] font-black text-slate-500 tracking-widest uppercase">Mood Profile</label><input type="text" value={config.mood || ''} onChange={(e) => setConfig({ ...config, mood: e.target.value })} className="w-full bg-slate-900 border border-slate-800 rounded-2xl px-5 py-3.5 text-xs text-white outline-none focus:border-indigo-500 transition-all" /></div>
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-500 tracking-widest uppercase flex items-center gap-2"><Scaling className="w-4 h-4" /> ASPECT RATIO & SOCIAL PRESETS</label>
                  <div className="flex flex-col gap-4">
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-1.5">
                        {ASPECT_RATIOS.map(ar => (
                          <button key={ar.label} onClick={() => setSelectedAr(ar.value)} className={`px-3 py-2 rounded-xl border text-[9px] font-black transition-all flex items-center gap-1.5 ${selectedAr === ar.value ? 'bg-indigo-600 border-indigo-400 text-white' : 'bg-slate-900 border-slate-800 text-slate-500'}`}>
                            <ar.icon className="w-3 h-3" /> {ar.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-1.5">
                        {SOCIAL_PRESETS.map(ar => (
                          <button key={ar.label} onClick={() => setSelectedAr(ar.value)} className={`px-3 py-2 rounded-xl border text-[9px] font-black transition-all flex items-center gap-1.5 ${selectedAr === ar.value ? 'bg-pink-600 border-pink-400 text-white' : 'bg-slate-900 border-slate-800 text-slate-500'}`}>
                            <ar.icon className="w-3 h-3" /> {ar.label}
                          </button>
                        ))}
                        <button onClick={() => setSelectedAr('Custom')} className={`px-3 py-2 rounded-xl border text-[9px] font-black transition-all ${selectedAr === 'Custom' ? 'bg-indigo-600 border-indigo-400 text-white' : 'bg-slate-900 border-slate-800 text-slate-500'}`}>CUSTOM</button>
                      </div>
                    </div>
                    {selectedAr === 'Custom' && (
                      <input 
                        type="text" 
                        placeholder="e.g. 16:9 or 2.39:1" 
                        value={customAr} 
                        onChange={e => setCustomAr(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white outline-none focus:border-indigo-500"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {results && (
          <div className="space-y-16 animate-in fade-in slide-in-from-bottom-8 duration-1000">
             <div className="flex items-center justify-between border-b border-slate-800 pb-8">
              <h2 className="text-3xl font-black text-white flex items-center gap-5">
                <div className="p-4 bg-indigo-500/10 rounded-3xl border border-indigo-500/30 shadow-2xl shadow-indigo-500/10"><Cpu className="w-10 h-10 text-indigo-400" /></div>
                GNEXUS ARCHITECTURES
              </h2>
              <button onClick={() => setResults(null)} className="px-8 py-3 bg-slate-900 border border-slate-800 rounded-2xl text-[11px] font-black text-slate-400 hover:text-white transition-all flex items-center gap-3 active:scale-95"><RefreshCw className="w-5 h-5" /> RESET NEXUS</button>
            </div>

            <div className="grid grid-cols-1 gap-16">
              {Object.entries(results).map(([k, d]) => {
                const data = d as PromptOutput;
                const preview = previews[k];
                if (!data) return null;
                
                return (
                  <div key={k} className="glass-card rounded-[3rem] p-12 border border-slate-800/80 shadow-[0_35px_60px_-15px_rgba(0,0,0,0.5)] relative overflow-hidden group">
                    <div className="absolute -right-32 -top-32 w-96 h-96 rounded-full blur-[120px] opacity-10 bg-indigo-500 group-hover:opacity-20 transition-all duration-1000" />
                    <div className="flex flex-col md:flex-row justify-between items-start mb-10 relative z-10 gap-6">
                      <div className="space-y-4">
                        <div className="flex items-center gap-3">
                           <div className={`p-3 rounded-2xl ${data.modality === PromptModality.IMAGE ? 'bg-indigo-500/10' : data.modality === PromptModality.VIDEO ? 'bg-purple-500/10' : data.modality === PromptModality.CODE ? 'bg-amber-500/10' : 'bg-emerald-500/10'}`}>
                              {data.modality === PromptModality.IMAGE ? <ImageIcon className="w-8 h-8 text-indigo-400" /> : data.modality === PromptModality.VIDEO ? <Video className="w-8 h-8 text-purple-400" /> : data.modality === PromptModality.CODE ? <Code2 className="w-8 h-8 text-amber-400" /> : <FileText className="w-8 h-8 text-emerald-400" />}
                           </div>
                           <h3 className="text-3xl font-black text-white">{data.title}</h3>
                        </div>
                        <div className="flex flex-wrap gap-2 mt-4">{data.tags.map((t, i) => <span key={i} className="px-3 py-1 bg-slate-950 border border-slate-800 rounded-lg text-[10px] font-mono text-slate-500 uppercase tracking-widest shadow-inner">#{t}</span>)}</div>
                      </div>
                      <div className="flex flex-wrap gap-3 shrink-0">
                        <button onClick={() => extendSceneFromPrompt(data.content)} className="px-6 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-black tracking-widest flex items-center gap-2 shadow-xl shadow-purple-600/20 active:scale-95 transition-all">
                          <ArrowRightCircle className="w-4 h-4" /> EXTEND
                        </button>
                        {(data.modality === PromptModality.IMAGE || data.modality === PromptModality.VIDEO) && (
                          <div className="flex gap-2">
                             <button 
                                onClick={() => handleVisualize(data.modality, data.content, k, 'static')} 
                                disabled={preview?.loading} 
                                className={`px-6 py-3 rounded-2xl border text-[11px] font-black tracking-widest flex items-center gap-2 transition-all active:scale-95 ${preview?.type === 'static' ? 'bg-indigo-600 border-indigo-400 text-white' : 'bg-slate-900 border-slate-800 text-slate-400'}`}
                             >
                               {preview?.loading && preview.type === 'static' ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />} STATIC PREVIEW
                             </button>
                             <button 
                                onClick={() => handleVisualize(data.modality, data.content, k, 'motion')} 
                                disabled={preview?.loading} 
                                className={`px-6 py-3 rounded-2xl border text-[11px] font-black tracking-widest flex items-center gap-2 transition-all active:scale-95 ${preview?.type === 'motion' ? 'bg-purple-600 border-purple-400 text-white' : 'bg-slate-900 border-slate-800 text-slate-400'}`}
                             >
                               {preview?.loading && preview.type === 'motion' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Video className="w-4 h-4" />} MOTION CLIP
                             </button>
                          </div>
                        )}
                        <button onClick={() => { navigator.clipboard.writeText(data.content); setCopiedId(k); setTimeout(() => setCopiedId(null), 2000); }} className="p-4 rounded-2xl bg-slate-900 text-slate-400 hover:text-white border border-slate-800 transition-all active:scale-90">{copiedId === k ? <Check className="w-6 h-6 text-emerald-500" /> : <Copy className="w-6 h-6" />}</button>
                      </div>
                    </div>

                    {preview?.url && (
                      <div className="mb-10 rounded-[2.5rem] overflow-hidden border border-slate-800 shadow-2xl animate-in zoom-in-95 duration-500 relative bg-black/40">
                        <div className="aspect-video relative group/preview">
                          {preview.type === 'static' ? (
                            <img src={preview.url} className="w-full h-full object-cover" />
                          ) : (
                            <video src={preview.url} className="w-full h-full object-cover" controls autoPlay loop />
                          )}
                          <div className="absolute top-6 left-6 px-4 py-2 bg-black/80 rounded-xl text-[10px] font-black text-white uppercase tracking-[0.3em] backdrop-blur-xl border border-white/10 shadow-2xl">
                             {preview.type === 'static' ? 'Visual Confirmation Matrix' : 'Temporal Verification Clip'}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="bg-black/40 rounded-[2.5rem] p-10 border border-slate-900 mb-10 max-h-[800px] overflow-auto custom-scrollbar shadow-inner relative z-10">
                      <pre className="text-slate-300 font-mono text-sm leading-loose whitespace-pre-wrap">{data.content}</pre>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
                      {data.tips.map((t, i) => (
                        <div key={i} className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800/40 text-[11px] text-slate-400 flex items-start gap-5 hover:bg-slate-900/60 transition-colors">
                          <div className="mt-1 w-2.5 h-2.5 rounded-full bg-indigo-500 shrink-0 shadow-[0_0_10px_rgba(99,102,241,0.5)]" />
                          <span className="leading-relaxed">{t}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {isGenerating && (
          <div className="py-40 flex flex-col items-center gap-8 animate-in zoom-in duration-500">
             <div className="relative">
                <div className="w-32 h-32 border-[12px] border-indigo-500/10 rounded-full animate-ping absolute" />
                <div className="w-32 h-32 border-[12px] border-t-indigo-500 border-r-purple-500 border-b-emerald-500 border-l-slate-800 rounded-full animate-spin" />
             </div>
            <div className="text-center space-y-4">
              <h3 className="text-4xl font-black italic text-white uppercase tracking-tighter">GNEXUS INITIALIZATION...</h3>
              <p className="text-slate-500 font-mono text-xs uppercase tracking-[0.4em] animate-pulse">Computing Matrix v9.0</p>
            </div>
          </div>
        )}

        {!results && !isGenerating && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mt-20 opacity-80">
            {[
              { icon: Play, title: "SOCIAL MASTERY", desc: "Native presets for TikTok, Reels, YouTube and Instagram. Zero-config social media synthesis optimization." },
              { icon: Film, title: "VIDEO SYNTHESIS", desc: "Dedicated temporal engine control. Configure resolution, FPS and duration for high-end video architectures." },
              { icon: Code2, title: "CODE ARCHITECT", desc: "Specialized modality for algorithmic synthesis. Optimized using industry-leading code reasoning models." }
            ].map((item, i) => (
              <div key={i} className="group p-10 rounded-[2.5rem] border border-slate-800/50 bg-slate-900/10 hover:bg-slate-900/20 transition-all flex flex-col items-center text-center space-y-6 hover:scale-105 duration-500">
                <div className="p-6 rounded-3xl bg-slate-950 group-hover:scale-110 transition-transform ring-1 ring-slate-800 shadow-2xl">
                  <item.icon className="w-10 h-10 text-indigo-500/80" />
                </div>
                <h4 className="font-black text-slate-200 tracking-[0.3em] text-xs uppercase">{item.title}</h4>
                <p className="text-xs text-slate-500 leading-loose">{item.desc}</p>
              </div>
            ))}
          </div>
        )}
      </main>

      <footer className="py-24 border-t border-slate-900 text-center bg-slate-950/50 mt-40">
        <Terminal className="w-10 h-10 mx-auto mb-6 text-slate-800" />
        <p className="text-[11px] font-black tracking-[0.5em] text-slate-700 uppercase">GNEXUS PROMPT MAKER • Global Synthesis Research • 2025</p>
      </footer>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #334155; }
      `}</style>
    </div>
  );
};

export default App;
