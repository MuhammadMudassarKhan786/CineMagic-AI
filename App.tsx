import React, { useState, useEffect, useRef } from 'react';
import { UploadZone } from './components/UploadZone';
import { PreviewCanvas } from './components/PreviewCanvas';
import { EffectSelector } from './components/EffectSelector';
import { Button } from './components/Button';
import { AppState, AnalysisResult, CinematicEffect, CameraMovementType } from './types';
import { EFFECTS, QUALITY_OPTIONS } from './constants';
import { analyzeMediaWithGemini } from './services/geminiService';
import { exportMediaAsVideo } from './services/videoProcessor';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    file: null,
    fileUrl: null,
    step: 'upload',
    isAnalyzing: false,
    analysis: null,
    selectedEffectId: 'epic',
    intensity: 80,
    cameraMovements: [], // Empty implies static
    movementSpeed: 50,
    stabilization: 0,
    splitDiopter: 0,
    isProcessingDownload: false,
    processingProgress: 0
  });

  const videoRef = useRef<HTMLVideoElement>(null);

  // Handle File Upload & AI Analysis
  const handleFileSelect = async (file: File) => {
    const url = URL.createObjectURL(file);
    setState(prev => ({ ...prev, file, fileUrl: url, step: 'analysis', isAnalyzing: true }));

    // Simulate AI Analysis delay + Real Call
    try {
      const result = await analyzeMediaWithGemini(file);
      setState(prev => ({
        ...prev,
        step: 'editor',
        isAnalyzing: false,
        analysis: result,
        selectedEffectId: result.suggestedEffects[0] || 'epic'
      }));
    } catch (e) {
      console.error(e);
      // Fallback
      setState(prev => ({ 
        ...prev, 
        step: 'editor', 
        isAnalyzing: false,
        analysis: { mediaType: 'image', mood: 'unknown', suggestedEffects: [], description: '' } 
      }));
    }
  };

  const handleDownloadStart = () => {
    setState(prev => ({ ...prev, step: 'download', isProcessingDownload: false, processingProgress: 0 }));
  };

  const handleExport = async (qualityId: 'mobile' | 'hd' | 'cinema') => {
    if (!state.fileUrl || !state.file) return;

    setState(prev => ({ ...prev, step: 'processing', isProcessingDownload: true, processingProgress: 0 }));

    const effect = EFFECTS.find(e => e.id === state.selectedEffectId);
    if (!effect) return;

    try {
      // Use the new Video Processor
      const blob = await exportMediaAsVideo(
        state.fileUrl,
        state.file.type.startsWith('video') ? 'video' : 'image',
        effect,
        {
          intensity: state.intensity,
          movements: state.cameraMovements,
          speed: state.movementSpeed,
          stabilization: state.stabilization,
          splitDiopter: state.splitDiopter
        },
        qualityId,
        (progress) => {
          setState(prev => ({ ...prev, processingProgress: progress }));
        }
      );

      // Trigger Download
      const extension = blob.type.includes('mp4') ? 'mp4' : 'webm';
      const timestamp = new Date().toISOString().slice(0,10).replace(/-/g,'');
      const filename = `CineMagic_${state.selectedEffectId}_${qualityId}_${timestamp}.${extension}`;
      
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      // Success state
      setState(prev => ({ ...prev, step: 'download', isProcessingDownload: false, processingProgress: 100 }));
      
    } catch (error) {
      console.error("Export failed", error);
      alert("Failed to export video. Your browser may not support this feature.");
      setState(prev => ({ ...prev, step: 'download', isProcessingDownload: false }));
    }
  };

  const handleReset = () => {
    if (state.fileUrl) URL.revokeObjectURL(state.fileUrl);
    setState({
      file: null,
      fileUrl: null,
      step: 'upload',
      isAnalyzing: false,
      analysis: null,
      selectedEffectId: 'epic',
      intensity: 80,
      cameraMovements: [],
      movementSpeed: 50,
      stabilization: 0,
      splitDiopter: 0,
      isProcessingDownload: false,
      processingProgress: 0
    });
  };

  const toggleMovement = (id: CameraMovementType) => {
    setState(prev => {
      // If Static selected, clear all
      if (id === 'static') return { ...prev, cameraMovements: [] };
      
      let newMovements = [...prev.cameraMovements];
      
      // Define conflicts that cannot exist together
      const conflicts: Record<string, string> = {
        'dolly_in': 'dolly_out', 'dolly_out': 'dolly_in',
        'pan_left': 'pan_right', 'pan_right': 'pan_left',
        'tilt_up': 'tilt_down', 'tilt_down': 'tilt_up',
        'roll_cw': 'roll_ccw', 'roll_ccw': 'roll_cw'
      };

      // Remove conflicting movement if present
      if (conflicts[id]) {
        newMovements = newMovements.filter(m => m !== conflicts[id]);
      }

      // Toggle current
      if (newMovements.includes(id)) {
        newMovements = newMovements.filter(m => m !== id);
      } else {
        newMovements.push(id);
      }
      
      return { ...prev, cameraMovements: newMovements };
    });
  };

  const movementOptions: { id: CameraMovementType; icon: string; label: string }[] = [
    { id: 'static', icon: 'fa-ban', label: 'None' },
    { id: 'dolly_in', icon: 'fa-expand', label: 'Dolly In' },
    { id: 'dolly_out', icon: 'fa-compress', label: 'Dolly Out' },
    { id: 'pan_left', icon: 'fa-arrow-left', label: 'Pan Left' },
    { id: 'pan_right', icon: 'fa-arrow-right', label: 'Pan Right' },
    { id: 'tilt_up', icon: 'fa-arrow-up', label: 'Tilt Up' },
    { id: 'tilt_down', icon: 'fa-arrow-down', label: 'Tilt Down' },
    { id: 'roll_cw', icon: 'fa-rotate-right', label: 'Roll CW' },
    { id: 'roll_ccw', icon: 'fa-rotate-left', label: 'Roll CCW' },
    { id: 'shake', icon: 'fa-bolt', label: 'Shake' },
    { id: 'breath', icon: 'fa-wind', label: 'Breath' },
    { id: 'sway', icon: 'fa-water', label: 'Sway' },
  ];

  // Helper to check if active
  const isMovementActive = (id: CameraMovementType) => {
    if (id === 'static') return state.cameraMovements.length === 0;
    return state.cameraMovements.includes(id);
  };

  return (
    <div className="min-h-screen flex flex-col font-sans text-white">
      {/* HEADER */}
      <header className="px-6 py-4 border-b border-white/10 bg-cine-dark/95 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={handleReset}>
            <div className="w-8 h-8 bg-gradient-to-br from-cine-red to-purple-600 rounded flex items-center justify-center">
              <i className="fas fa-play text-white text-xs"></i>
            </div>
            <h1 className="text-xl font-bold tracking-tight">Cine<span className="text-cine-red">Magic</span> AI</h1>
          </div>
          {state.step !== 'upload' && (
             <Button variant="ghost" size="sm" onClick={handleReset}>New Project</Button>
          )}
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-8 flex flex-col">
        
        {/* STEP 1: UPLOAD */}
        {state.step === 'upload' && (
          <div className="flex-1 flex flex-col items-center justify-center min-h-[60vh]">
            <div className="text-center mb-10">
              <h2 className="text-4xl md:text-5xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
                Turn your media cinematic.
              </h2>
              <p className="text-xl text-gray-400 max-w-2xl mx-auto">
                Instant Hollywood effects powered by AI. Drag, drop, and transform.
              </p>
            </div>
            <UploadZone onFileSelect={handleFileSelect} />
          </div>
        )}

        {/* STEP 2: ANALYSIS LOADING */}
        {state.step === 'analysis' && (
          <div className="flex-1 flex flex-col items-center justify-center">
            <div className="relative w-24 h-24 mb-8">
              <div className="absolute inset-0 border-4 border-cine-card rounded-full"></div>
              <div className="absolute inset-0 border-4 border-t-cine-teal border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <i className="fas fa-eye text-2xl text-cine-teal animate-pulse"></i>
              </div>
            </div>
            <h3 className="text-2xl font-bold mb-2">Analyzing Scene...</h3>
            <p className="text-gray-400">AI is identifying lighting, mood, and composition.</p>
          </div>
        )}

        {/* STEP 3: EDITOR */}
        {state.step === 'editor' && state.fileUrl && (
          <div className="flex flex-col lg:flex-row gap-8 h-full">
            {/* Left: Preview */}
            <div className="lg:w-2/3 flex flex-col gap-4">
              <PreviewCanvas 
                fileUrl={state.fileUrl} 
                fileType={state.analysis?.mediaType || 'image'}
                effectId={state.selectedEffectId}
                intensity={state.intensity}
                cameraMovements={state.cameraMovements}
                movementSpeed={state.movementSpeed}
                stabilization={state.stabilization}
                splitDiopter={state.splitDiopter}
              />
              
              {/* Controls Container */}
              <div className="w-full">
                {/* Intensity Slider */}
                <div className="bg-cine-card p-4 rounded-xl flex flex-col gap-2">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm font-bold text-gray-300">Filter Intensity</span>
                    <span className="text-xs font-mono text-gray-400">{state.intensity}%</span>
                  </div>
                  <input 
                    type="range" 
                    min="0" 
                    max="100" 
                    value={state.intensity}
                    onChange={(e) => setState(s => ({ ...s, intensity: parseInt(e.target.value) }))}
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-cine-red"
                  />
                </div>
              </div>

              {/* AI Insight */}
              {state.analysis && (
                <div className="bg-cine-card/50 border border-cine-teal/20 p-4 rounded-xl flex gap-3 items-start">
                  <i className="fas fa-robot text-cine-teal mt-1"></i>
                  <div>
                    <h4 className="text-sm font-bold text-cine-teal mb-1">AI Analysis</h4>
                    <p className="text-sm text-gray-300 italic">"{state.analysis.description}"</p>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Controls */}
            <div className="lg:w-1/3 flex flex-col gap-6 overflow-y-auto">
              {/* Camera Movement Selector */}
              <div className="bg-cine-card/30 p-4 rounded-xl border border-white/5 space-y-4">
                 <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <i className="fas fa-video text-cine-gold"></i> Camera Motion
                </h3>
                
                <div className="grid grid-cols-4 gap-2">
                  {movementOptions.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => toggleMovement(opt.id)}
                      className={`
                        flex flex-col items-center justify-center p-2 rounded-lg border text-xs font-medium transition-all
                        ${isMovementActive(opt.id)
                          ? 'bg-cine-gold text-cine-dark border-cine-gold shadow-[0_0_10px_rgba(255,209,102,0.3)]' 
                          : 'bg-cine-card border-transparent text-gray-400 hover:bg-cine-card/80 hover:text-white'}
                      `}
                      title={opt.label}
                    >
                      <i className={`fas ${opt.icon} mb-1 text-lg`}></i>
                      <span className="scale-90 hidden sm:block">{opt.label.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>

                {/* Motion Speed Slider */}
                <div className="pt-2 border-t border-white/5">
                   <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Speed</span>
                    <span className="text-xs font-mono text-cine-gold">{state.movementSpeed}%</span>
                  </div>
                  <input 
                    type="range" 
                    min="0" 
                    max="100" 
                    value={state.movementSpeed}
                    onChange={(e) => setState(s => ({ ...s, movementSpeed: parseInt(e.target.value) }))}
                    disabled={state.cameraMovements.length === 0}
                    className={`w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-cine-gold ${state.cameraMovements.length === 0 ? 'opacity-30 cursor-not-allowed' : ''}`}
                  />
                </div>

                {/* Stabilization Slider */}
                <div className="pt-4 border-t border-white/5">
                   <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2">
                      <i className="fas fa-crosshairs"></i> Stabilizer
                    </span>
                    <span className="text-xs font-mono text-cine-teal">{state.stabilization}%</span>
                  </div>
                  <input 
                    type="range" 
                    min="0" 
                    max="100" 
                    value={state.stabilization}
                    onChange={(e) => setState(s => ({ ...s, stabilization: parseInt(e.target.value) }))}
                    className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-cine-teal"
                  />
                  <p className="text-[10px] text-gray-500 mt-1">Applies zoom crop to smooth shaky footage</p>
                </div>

                 {/* Split Diopter Slider */}
                <div className="pt-4 border-t border-white/5">
                   <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2">
                      <i className="fas fa-glasses"></i> Split Diopter
                    </span>
                    <span className="text-xs font-mono text-cine-red">{state.splitDiopter}%</span>
                  </div>
                  <input 
                    type="range" 
                    min="0" 
                    max="100" 
                    value={state.splitDiopter}
                    onChange={(e) => setState(s => ({ ...s, splitDiopter: parseInt(e.target.value) }))}
                    className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-cine-red"
                  />
                  <p className="text-[10px] text-gray-500 mt-1">Blurs left field to simulate deep focus lens effect</p>
                </div>
              </div>

              <EffectSelector 
                selectedId={state.selectedEffectId} 
                onSelect={(id) => setState(s => ({ ...s, selectedEffectId: id }))}
                suggestedIds={state.analysis?.suggestedEffects || []}
              />
              
              <div className="mt-auto pt-4 border-t border-white/10 pb-4">
                <Button 
                  size="lg" 
                  className="w-full shadow-cine-red/20 shadow-xl"
                  onClick={handleDownloadStart}
                >
                  <i className="fas fa-file-export mr-2"></i> Review Export
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: PROCESSING */}
        {state.step === 'processing' && (
          <div className="flex-1 flex flex-col items-center justify-center max-w-md mx-auto w-full">
            <h3 className="text-2xl font-bold mb-8">Rendering Final Video</h3>
            
            <div className="w-full bg-cine-card rounded-full h-4 mb-4 overflow-hidden relative">
              <div 
                className="bg-gradient-to-r from-cine-red to-cine-teal h-full transition-all duration-100 ease-linear"
                style={{ width: `${state.processingProgress}%` }}
              ></div>
            </div>
            
            <div className="w-full flex justify-between text-sm text-gray-400 font-mono">
              <span>Encoding Frames...</span>
              <span>{state.processingProgress}%</span>
            </div>

            <div className="mt-8 space-y-2 text-sm text-gray-500">
               <p><i className="fas fa-check text-green-500 mr-2"></i> Analyzing Frame Data</p>
               <p><i className="fas fa-check text-green-500 mr-2"></i> Applying Cinematic Filters</p>
               <p className={state.processingProgress > 10 ? '' : 'opacity-30'}>
                 <i className={`fas ${state.processingProgress > 10 ? 'fa-video text-cine-gold' : 'fa-circle'} mr-2`}></i> 
                 Applying Camera Motion
               </p>
            </div>
          </div>
        )}

        {/* STEP 5: DOWNLOAD */}
        {state.step === 'download' && (
          <div className="flex-1 flex flex-col items-center justify-center animate-fade-in">
             {!state.isProcessingDownload ? (
               <>
                <div className="w-20 h-20 bg-cine-card border border-white/10 rounded-full flex items-center justify-center shadow-lg mb-6">
                  <i className="fas fa-file-video text-3xl text-cine-gold"></i>
                </div>
                
                <h2 className="text-3xl font-bold mb-2">Ready to Export</h2>
                <p className="text-gray-400 mb-8">Choose output quality</p>

                <div className="grid md:grid-cols-3 gap-4 w-full max-w-4xl mb-8">
                  {QUALITY_OPTIONS.map((opt) => (
                    <div key={opt.id} className="bg-cine-card p-6 rounded-xl border border-white/5 hover:border-cine-red transition-colors group cursor-pointer relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20">
                        <i className="fas fa-film text-6xl"></i>
                      </div>
                      <h4 className="text-lg font-bold mb-1">{opt.label}</h4>
                      <p className="text-sm text-gray-400 mb-4">{opt.desc}</p>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="w-full group-hover:bg-cine-red group-hover:border-cine-red group-hover:text-white"
                        onClick={() => handleExport(opt.id as any)}
                      >
                        Export Video
                      </Button>
                    </div>
                  ))}
                </div>

                <div className="flex gap-4">
                  <Button variant="secondary" onClick={() => setState(s => ({ ...s, step: 'editor' }))}>
                    <i className="fas fa-pen mr-2"></i> Keep Editing
                  </Button>
                  <Button variant="ghost" onClick={handleReset}>
                    <i className="fas fa-trash mr-2"></i> Start Over
                  </Button>
                </div>
               </>
             ) : (
                /* This is covered by 'processing' step usually, but as a fallback/overlap safety */
                <p>Starting export...</p>
             )}
          </div>
        )}
      </main>
    </div>
  );
};

export default App;