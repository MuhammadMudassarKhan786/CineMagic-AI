export interface AnalysisResult {
  mediaType: 'image' | 'video';
  mood: string;
  suggestedEffects: string[];
  description: string;
}

export interface CinematicEffect {
  id: string;
  name: string;
  icon: string;
  description: string;
  category: 'Cinematic' | 'Mood' | 'Social' | 'Artistic';
  // CSS Filter Simulation values
  filter: {
    contrast?: number; // %
    brightness?: number; // %
    saturate?: number; // %
    sepia?: number; // %
    grayscale?: number; // %
    hueRotate?: number; // deg
    blur?: number; // px
  };
  overlayColor?: string;
  overlayBlendMode?: string; // CSS mix-blend-mode
  vignette?: boolean;
  letterbox?: boolean; // 2.35:1 bars
}

export type ProcessingStep = 'upload' | 'analysis' | 'editor' | 'processing' | 'download';

export type CameraMovementType = 
  | 'static' 
  | 'dolly_in' | 'dolly_out' 
  | 'pan_left' | 'pan_right' 
  | 'tilt_up' | 'tilt_down'
  | 'roll_cw' | 'roll_ccw'
  | 'shake'
  | 'breath'
  | 'sway';

export interface AppState {
  file: File | null;
  fileUrl: string | null;
  step: ProcessingStep;
  isAnalyzing: boolean;
  analysis: AnalysisResult | null;
  selectedEffectId: string;
  intensity: number; // 0-100
  cameraMovements: CameraMovementType[];
  movementSpeed: number; // 0-100
  stabilization: number; // 0-100
  splitDiopter: number; // 0-100
  isProcessingDownload: boolean;
  processingProgress: number;
}