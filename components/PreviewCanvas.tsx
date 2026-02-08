import React, { useState, useRef, useEffect, useMemo } from 'react';
import { CinematicEffect, CameraMovementType } from '../types';
import { EFFECTS } from '../constants';

interface PreviewCanvasProps {
  fileUrl: string | null;
  fileType: 'image' | 'video';
  effectId: string;
  intensity: number; // 0-100
  cameraMovements: CameraMovementType[];
  movementSpeed: number; // 0-100
  stabilization: number; // 0-100
  splitDiopter: number; // 0-100
}

export const PreviewCanvas: React.FC<PreviewCanvasProps> = ({ 
  fileUrl, 
  fileType, 
  effectId, 
  intensity,
  cameraMovements,
  movementSpeed,
  stabilization,
  splitDiopter
}) => {
  const [comparePos, setComparePos] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const selectedEffect = useMemo(() => EFFECTS.find(e => e.id === effectId) || EFFECTS[0], [effectId]);
  const intensityMultiplier = intensity / 100;

  // Memoize dynamic filter string
  const filterString = useMemo(() => {
    const { filter } = selectedEffect;
    const parts = [];
    if (filter.contrast) parts.push(`contrast(${100 + (filter.contrast - 100) * intensityMultiplier}%)`);
    if (filter.brightness) parts.push(`brightness(${100 + (filter.brightness - 100) * intensityMultiplier}%)`);
    if (filter.saturate) parts.push(`saturate(${100 + (filter.saturate - 100) * intensityMultiplier}%)`);
    if (filter.sepia) parts.push(`sepia(${filter.sepia * intensityMultiplier}%)`);
    if (filter.grayscale) parts.push(`grayscale(${filter.grayscale * intensityMultiplier}%)`);
    if (filter.hueRotate) parts.push(`hue-rotate(${filter.hueRotate * intensityMultiplier}deg)`);
    if (filter.blur) parts.push(`blur(${filter.blur * intensityMultiplier}px)`);
    return parts.join(' ');
  }, [selectedEffect, intensityMultiplier]);

  const handleMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDragging || !containerRef.current) return;
    
    const rect = containerRef.current.getBoundingClientRect();
    let clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    
    let pos = ((clientX - rect.left) / rect.width) * 100;
    pos = Math.max(0, Math.min(100, pos));
    setComparePos(pos);
  };

  const videoRefOriginal = useRef<HTMLVideoElement>(null);
  const videoRefEffect = useRef<HTMLVideoElement>(null);
  const imgRefOriginal = useRef<HTMLImageElement>(null);
  const imgRefEffect = useRef<HTMLImageElement>(null);

  // Unified Animation Loop for Transform & Video Sync
  useEffect(() => {
    let rafId: number;
    let startTime = performance.now();

    const updateLoop = () => {
      // 1. Calculate Transform
      const duration = Math.max(3, 20 - (movementSpeed / 100) * 17);
      const now = performance.now();
      
      // Calculate cycle for preview (ping-pong effect 0->1->0)
      const elapsed = (now - startTime) / 1000;
      const cycle = (elapsed % (duration * 2)) / duration;
      const progressRaw = cycle <= 1 ? cycle : 2 - cycle; // 0->1->0
      
      // Ease
      const ease = (t: number) => t < .5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
      const t = ease(progressRaw);

      // Compositing Logic (matches videoProcessor)
      const hasPanTilt = cameraMovements.some(m => ['pan_left', 'pan_right', 'tilt_up', 'tilt_down'].includes(m));
      const hasDollyIn = cameraMovements.includes('dolly_in');
      const hasDollyOut = cameraMovements.includes('dolly_out');
      const hasRoll = cameraMovements.some(m => ['roll_cw', 'roll_ccw'].includes(m));
      const hasShake = cameraMovements.includes('shake');
      const hasBreath = cameraMovements.includes('breath');
      const hasSway = cameraMovements.includes('sway');

      // Start with base scale to cover edges if panning/rotating
      // Add stabilization zoom (up to 15% extra crop at 100%)
      const stabilizationZoom = 1 + (stabilization / 100) * 0.15;
      
      // Determine required safety zoom for various effects
      let effectZoom = 1.0;
      if (hasPanTilt) effectZoom = Math.max(effectZoom, 1.1);
      if (hasRoll) effectZoom = Math.max(effectZoom, 1.2); // Rotation needs more room
      if (hasShake) effectZoom = Math.max(effectZoom, 1.05);
      if (hasSway) effectZoom = Math.max(effectZoom, 1.05);
      
      const baseScale = effectZoom * stabilizationZoom;
      
      let scale = baseScale;
      let tx = 0; // percentage 0.0-1.0
      let ty = 0;
      let rot = 0; // degrees

      // Dolly
      if (hasDollyIn) {
        scale = baseScale * (1 + 0.2 * t);
      } else if (hasDollyOut) {
        scale = baseScale * (1.2 - 0.2 * t);
      }

      // Pan/Tilt (Move 5%)
      const range = 0.05;
      if (cameraMovements.includes('pan_left')) tx += range - (2 * range * t); // 5% -> -5%
      if (cameraMovements.includes('pan_right')) tx += -range + (2 * range * t);
      if (cameraMovements.includes('tilt_up')) ty += range - (2 * range * t);
      if (cameraMovements.includes('tilt_down')) ty += -range + (2 * range * t);

      // Roll (Rotate +/- 5 deg)
      const rollRange = 5;
      if (cameraMovements.includes('roll_cw')) rot += rollRange * t;
      if (cameraMovements.includes('roll_ccw')) rot -= rollRange * t;

      // Shake (High frequency random noise)
      if (hasShake) {
        // Use elapsed time for rapid vibration
        const shakeSpeed = 20 + (movementSpeed / 5);
        const shakeAmp = 0.015 * (movementSpeed / 50); // ~1.5% max
        tx += Math.sin(elapsed * shakeSpeed) * shakeAmp;
        ty += Math.cos(elapsed * (shakeSpeed * 0.8)) * shakeAmp;
      }

      // Breath (Low frequency scale oscillation)
      if (hasBreath) {
        // Breathe period ~ 4-6s
        const breathSpeed = 1.5;
        const breathAmp = 0.03;
        scale *= (1 + Math.sin(elapsed * breathSpeed) * breathAmp);
      }

      // Sway (Low frequency translation)
      if (hasSway) {
        const swaySpeed = 1.0;
        const swayAmp = 0.03;
        tx += Math.sin(elapsed * swaySpeed) * swayAmp;
        ty += Math.cos(elapsed * (swaySpeed * 1.2)) * swayAmp;
      }

      // Order: Scale -> Rotate -> Translate (CSS applies right-to-left usually but string concatenation applies simply)
      // Standard: translate(tx, ty) rotate(rot) scale(scale)
      // This means: Scale image around center, then Rotate around center, then Translate.
      const transformStr = `translate(${tx * 100}%, ${ty * 100}%) rotate(${rot}deg) scale(${scale}) translateZ(0)`;

      // Apply to elements
      const elements = [videoRefOriginal.current, videoRefEffect.current, imgRefOriginal.current, imgRefEffect.current];
      elements.forEach(el => {
        if (el) el.style.transform = transformStr;
      });


      // 2. Sync Videos (if applicable)
      if (fileType === 'video') {
        const v1 = videoRefOriginal.current;
        const v2 = videoRefEffect.current;
        if (v1 && v2) {
          if (Math.abs(v1.currentTime - v2.currentTime) > 0.03) {
            v2.currentTime = v1.currentTime;
          }
          // Handle playing state
          if (!v1.paused && v2.paused) v2.play().catch(() => {});
          if (v1.paused && !v2.paused) v2.pause();
        }
      }

      rafId = requestAnimationFrame(updateLoop);
    };

    // Reset start time when params change to avoid jumping
    startTime = performance.now();
    rafId = requestAnimationFrame(updateLoop);

    return () => cancelAnimationFrame(rafId);
  }, [cameraMovements, movementSpeed, stabilization, fileType]);

  if (!fileUrl) return null;

  return (
    <div 
      ref={containerRef}
      className="relative w-full aspect-video bg-black rounded-lg overflow-hidden shadow-2xl group select-none touch-none"
      onMouseDown={() => setIsDragging(true)}
      onMouseUp={() => setIsDragging(false)}
      onMouseLeave={() => setIsDragging(false)}
      onTouchStart={() => setIsDragging(true)}
      onTouchEnd={() => setIsDragging(false)}
      onMouseMove={handleMouseMove}
      onTouchMove={handleMouseMove}
    >
      {/* 1. ORIGINAL LAYER */}
      <div className="absolute inset-0 w-full h-full flex items-center justify-center overflow-hidden bg-black">
        {fileType === 'video' ? (
          <video 
            ref={videoRefOriginal}
            src={fileUrl} 
            className="w-full h-full object-cover will-change-transform" 
            autoPlay loop muted playsInline 
          />
        ) : (
          <img 
            ref={imgRefOriginal}
            src={fileUrl} 
            alt="Original" 
            className="w-full h-full object-cover will-change-transform" 
          />
        )}
        <div className="absolute top-4 left-4 bg-black/50 text-white text-xs px-2 py-1 rounded backdrop-blur z-10 pointer-events-none">
          Original
        </div>
      </div>

      {/* 2. EFFECT LAYER */}
      <div 
        className="absolute inset-0 w-full h-full overflow-hidden z-10"
        style={{ width: `${comparePos}%`, borderRight: '2px solid white', willChange: 'width' }}
      >
        <div className="relative w-full h-full bg-black overflow-hidden">
          {/* Media with Filter */}
          <div className="w-full h-full overflow-hidden" style={{ width: `${10000 / Math.max(0.1, comparePos)}%` }}>
             <div className="relative w-screen max-w-none h-full overflow-hidden" style={{ width: containerRef.current ? containerRef.current.clientWidth : '100%' }}>
                {fileType === 'video' ? (
                  <video 
                    ref={videoRefEffect}
                    src={fileUrl} 
                    className="w-full h-full object-cover transition-none will-change-transform" 
                    style={{ filter: filterString }}
                    loop muted playsInline 
                  />
                ) : (
                  <img 
                    ref={imgRefEffect}
                    src={fileUrl} 
                    alt="Styled" 
                    className="w-full h-full object-cover transition-none will-change-transform"
                    style={{ filter: filterString }}
                  />
                )}
                
                {/* Split Diopter Blur Overlay */}
                {splitDiopter > 0 && (
                  <div 
                    className="absolute top-0 left-0 h-full w-[40%] pointer-events-none"
                    style={{ 
                      backdropFilter: `blur(${(splitDiopter / 100) * 10}px)`,
                      WebkitBackdropFilter: `blur(${(splitDiopter / 100) * 10}px)`,
                      maskImage: 'linear-gradient(to left, transparent, black 40%)',
                      WebkitMaskImage: 'linear-gradient(to left, transparent, black 40%)',
                      zIndex: 10
                    }}
                  />
                )}
             </div>
          </div>

          {/* Overlays (Vignette, etc.) */}
          <div className="absolute inset-0 pointer-events-none" style={{ width: containerRef.current ? containerRef.current.clientWidth : '100%' }}>
            {/* Color Overlay */}
            {selectedEffect.overlayColor && (
              <div 
                className="absolute inset-0 w-full h-full mix-blend-overlay"
                style={{ 
                  backgroundColor: selectedEffect.overlayColor,
                  mixBlendMode: selectedEffect.overlayBlendMode as any,
                  opacity: intensityMultiplier
                }}
              />
            )}
            
            {/* Vignette */}
            {selectedEffect.vignette && (
              <div 
                className="absolute inset-0 w-full h-full"
                style={{
                  background: 'radial-gradient(circle, transparent 50%, rgba(0,0,0,0.8) 100%)',
                  opacity: intensityMultiplier
                }}
              />
            )}

            {/* Letterbox */}
            {selectedEffect.letterbox && (
              <>
                <div className="absolute top-0 left-0 w-full h-[10%] bg-black transition-transform duration-500" style={{ transform: `translateY(${intensity < 50 ? '-100%' : '0'})` }} />
                <div className="absolute bottom-0 left-0 w-full h-[10%] bg-black transition-transform duration-500" style={{ transform: `translateY(${intensity < 50 ? '100%' : '0'})` }} />
              </>
            )}

             <div className="absolute top-4 right-4 bg-cine-red/80 text-white text-xs px-2 py-1 rounded backdrop-blur font-bold">
              {selectedEffect.name}
            </div>
          </div>
        </div>
      </div>

      {/* 3. SLIDER HANDLE */}
      <div 
        className="absolute top-0 bottom-0 w-1 bg-white cursor-ew-resize flex items-center justify-center shadow-[0_0_10px_rgba(0,0,0,0.5)] z-20"
        style={{ left: `${comparePos}%`, willChange: 'left' }}
      >
        <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-lg transform hover:scale-110 transition-transform">
          <i className="fas fa-arrows-left-right text-gray-800 text-xs"></i>
        </div>
      </div>
    </div>
  );
};