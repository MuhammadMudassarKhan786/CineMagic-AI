import { CinematicEffect, CameraMovementType } from '../types';

interface ExportSettings {
  intensity: number;
  movements: CameraMovementType[];
  speed: number;
  stabilization: number;
  splitDiopter: number;
}

export const exportMediaAsVideo = async (
  sourceUrl: string,
  type: 'image' | 'video',
  effect: CinematicEffect,
  settings: ExportSettings,
  quality: 'mobile' | 'hd' | 'cinema',
  onProgress: (progress: number) => void
): Promise<Blob> => {
  return new Promise(async (resolve, reject) => {
    // 1. Setup Canvas & Context
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { alpha: false });
    
    if (!ctx) {
      reject(new Error('Could not get canvas context'));
      return;
    }

    // 2. Load Source
    let img: HTMLImageElement | null = null;
    let video: HTMLVideoElement | null = null;
    let sourceWidth = 0;
    let sourceHeight = 0;
    let duration = 0; // seconds

    if (type === 'image') {
      img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = sourceUrl;
      await new Promise(r => img!.onload = r);
      sourceWidth = img.naturalWidth;
      sourceHeight = img.naturalHeight;
      // Calculate duration based on speed
      duration = Math.max(3, 20 - (settings.speed / 100) * 17);
    } else {
      video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.src = sourceUrl;
      video.muted = true;
      video.playsInline = true;
      video.preload = 'auto';
      await new Promise(r => video!.onloadedmetadata = r);
      sourceWidth = video.videoWidth;
      sourceHeight = video.videoHeight;
      duration = video.duration;
      if (!Number.isFinite(duration)) duration = 10; 
    }

    // 3. Set Dimensions based on Quality
    let targetWidth = sourceWidth;
    let targetHeight = sourceHeight;

    const qualityMap = {
      mobile: 1280, // 720p width approx
      hd: 1920,     // 1080p
      cinema: 3840  // 4K
    };
    
    const maxDim = qualityMap[quality];
    if (sourceWidth > maxDim) {
      const ratio = sourceHeight / sourceWidth;
      targetWidth = maxDim;
      targetHeight = Math.floor(maxDim * ratio);
    }
    
    if (targetWidth % 2 !== 0) targetWidth--;
    if (targetHeight % 2 !== 0) targetHeight--;

    canvas.width = targetWidth;
    canvas.height = targetHeight;

    // 4. Prepare Stream & Recorder
    const stream = canvas.captureStream(30);
    
    // Add audio track if video
    if (type === 'video' && video) {
      // @ts-ignore
      if (video.captureStream) {
         // @ts-ignore
         const videoStream = video.captureStream();
         const audioTracks = videoStream.getAudioTracks();
         if (audioTracks.length > 0) {
           stream.addTrack(audioTracks[0]);
         }
      }
    }

    const mimeTypes = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
      'video/mp4'
    ];
    const mimeType = mimeTypes.find(type => MediaRecorder.isTypeSupported(type)) || '';

    if (!mimeType) {
      reject(new Error('No supported video mime type found'));
      return;
    }

    const recorder = new MediaRecorder(stream, { 
      mimeType,
      videoBitsPerSecond: quality === 'cinema' ? 8000000 : quality === 'hd' ? 5000000 : 2500000 
    });

    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType });
      resolve(blob);
    };

    // 5. Animation Loop
    recorder.start();
    if (type === 'video' && video) video.play();

    const startTime = performance.now();
    let animationFrameId: number;

    const renderFrame = () => {
      const now = performance.now();
      const elapsed = (now - startTime) / 1000; // seconds

      if (elapsed >= duration || (type === 'video' && video?.ended)) {
        recorder.stop();
        cancelAnimationFrame(animationFrameId);
        return;
      }

      onProgress(Math.min(99, Math.floor((elapsed / duration) * 100)));

      // Clear
      ctx.fillStyle = 'black';
      ctx.fillRect(0, 0, targetWidth, targetHeight);

      // --- Apply Transforms ---
      ctx.save();
      
      let progress = elapsed / duration;
      // Single pass 0->1 for export (unless user manually loops video player later)
      const ease = (t: number) => t < .5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
      const t = ease(progress);

      const movements = settings.movements;
      const hasPanTilt = movements.some(m => ['pan_left', 'pan_right', 'tilt_up', 'tilt_down'].includes(m));
      const hasDollyIn = movements.includes('dolly_in');
      const hasDollyOut = movements.includes('dolly_out');
      const hasRoll = movements.some(m => ['roll_cw', 'roll_ccw'].includes(m));
      const hasShake = movements.includes('shake');
      const hasBreath = movements.includes('breath');
      const hasSway = movements.includes('sway');

      // Compositing Logic (Must match PreviewCanvas)
      // Add Stabilization (up to 15% crop)
      const stabilizationZoom = 1 + (settings.stabilization / 100) * 0.15;
      
      // Safety Zoom
      let effectZoom = 1.0;
      if (hasPanTilt) effectZoom = Math.max(effectZoom, 1.1);
      if (hasRoll) effectZoom = Math.max(effectZoom, 1.2); 
      if (hasShake) effectZoom = Math.max(effectZoom, 1.05);
      if (hasSway) effectZoom = Math.max(effectZoom, 1.05);

      const baseScale = effectZoom * stabilizationZoom;
      
      let scale = baseScale;
      let translateX = 0;
      let translateY = 0;
      let rotate = 0; // degrees

      if (hasDollyIn) {
        scale = baseScale * (1 + 0.2 * t);
      } else if (hasDollyOut) {
        scale = baseScale * (1.2 - 0.2 * t);
      }

      const range = 0.05;
      if (movements.includes('pan_left')) translateX += range - (2 * range * t);
      if (movements.includes('pan_right')) translateX += -range + (2 * range * t);
      if (movements.includes('tilt_up')) translateY += range - (2 * range * t);
      if (movements.includes('tilt_down')) translateY += -range + (2 * range * t);

      // Roll
      const rollRange = 5;
      if (movements.includes('roll_cw')) rotate += rollRange * t;
      if (movements.includes('roll_ccw')) rotate -= rollRange * t;

      // Shake (High frequency random noise)
      if (hasShake) {
        const shakeSpeed = 20 + (settings.speed / 5);
        const shakeAmp = 0.015 * (settings.speed / 50); 
        translateX += Math.sin(elapsed * shakeSpeed) * shakeAmp;
        translateY += Math.cos(elapsed * (shakeSpeed * 0.8)) * shakeAmp;
      }

      // Breath (Low frequency scale oscillation)
      if (hasBreath) {
        const breathSpeed = 1.5;
        const breathAmp = 0.03;
        scale *= (1 + Math.sin(elapsed * breathSpeed) * breathAmp);
      }

      // Sway (Low frequency translation)
      if (hasSway) {
        const swaySpeed = 1.0;
        const swayAmp = 0.03;
        translateX += Math.sin(elapsed * swaySpeed) * swayAmp;
        translateY += Math.cos(elapsed * (swaySpeed * 1.2)) * swayAmp;
      }

      // Apply Matrix
      ctx.translate(targetWidth / 2, targetHeight / 2);
      ctx.translate(translateX * targetWidth, translateY * targetHeight);
      ctx.rotate(rotate * Math.PI / 180);
      ctx.scale(scale, scale);
      ctx.translate(-targetWidth / 2, -targetHeight / 2);

      // --- Apply Filters ---
      const intensityMultiplier = settings.intensity / 100;
      const f = effect.filter;
      const baseFilterString = [
        f.contrast ? `contrast(${100 + (f.contrast - 100) * intensityMultiplier}%)` : '',
        f.brightness ? `brightness(${100 + (f.brightness - 100) * intensityMultiplier}%)` : '',
        f.saturate ? `saturate(${100 + (f.saturate - 100) * intensityMultiplier}%)` : '',
        f.sepia ? `sepia(${f.sepia * intensityMultiplier}%)` : '',
        f.grayscale ? `grayscale(${f.grayscale * intensityMultiplier}%)` : '',
        f.hueRotate ? `hue-rotate(${f.hueRotate * intensityMultiplier}deg)` : '',
        f.blur ? `blur(${f.blur * intensityMultiplier}px)` : ''
      ].filter(Boolean).join(' ');

      ctx.filter = baseFilterString || 'none';

      // Draw Source
      const drawSource = () => {
        if (type === 'image' && img) {
          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        } else if (type === 'video' && video) {
          ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
        }
      };

      drawSource();
      
      // --- Split Diopter Pass ---
      if (settings.splitDiopter > 0) {
        ctx.save();
        // Clip Left 40% (approx match to preview)
        ctx.beginPath();
        ctx.rect(0, 0, targetWidth * 0.4, targetHeight);
        ctx.clip();
        
        // Add extra blur to existing filter
        const blurAmount = (settings.splitDiopter / 100) * 10;
        ctx.filter = `${baseFilterString} blur(${blurAmount}px)`;
        
        drawSource();
        ctx.restore();
      }

      ctx.restore();
      ctx.filter = 'none';

      // --- Apply Overlays ---
      if (effect.overlayColor) {
        ctx.globalCompositeOperation = effect.overlayBlendMode as GlobalCompositeOperation || 'source-over';
        ctx.fillStyle = effect.overlayColor;
        ctx.globalAlpha = intensityMultiplier;
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.globalAlpha = 1.0;
        ctx.globalCompositeOperation = 'source-over';
      }

      if (effect.vignette) {
        const gradient = ctx.createRadialGradient(
          targetWidth/2, targetHeight/2, targetWidth/3, 
          targetWidth/2, targetHeight/2, targetWidth
        );
        gradient.addColorStop(0, 'rgba(0,0,0,0)');
        gradient.addColorStop(1, `rgba(0,0,0,${0.8 * intensityMultiplier})`);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, targetWidth, targetHeight);
      }

      if (effect.letterbox) {
        const barHeight = targetHeight * 0.1;
        ctx.fillStyle = 'black';
        ctx.fillRect(0, 0, targetWidth, barHeight);
        ctx.fillRect(0, targetHeight - barHeight, targetWidth, barHeight);
      }

      animationFrameId = requestAnimationFrame(renderFrame);
    };

    renderFrame();
  });
};