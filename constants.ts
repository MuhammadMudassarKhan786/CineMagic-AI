import { CinematicEffect } from './types';

export const EFFECTS: CinematicEffect[] = [
  {
    id: 'epic',
    name: 'Epic Cinematic',
    icon: '🚀',
    description: 'Teal & Orange blockbuster look with high contrast.',
    category: 'Cinematic',
    filter: { contrast: 140, saturate: 120, sepia: 20, hueRotate: -10, brightness: 110 },
    overlayColor: 'rgba(0, 40, 60, 0.2)',
    overlayBlendMode: 'overlay',
    vignette: true,
    letterbox: true
  },
  {
    id: 'romance',
    name: 'Romantic Drama',
    icon: '💖',
    description: 'Warm, soft glow with pastel tones.',
    category: 'Mood',
    filter: { contrast: 90, brightness: 115, saturate: 90, sepia: 15, blur: 0 },
    overlayColor: 'rgba(255, 200, 150, 0.15)',
    overlayBlendMode: 'screen',
    vignette: false,
    letterbox: false
  },
  {
    id: 'noir',
    name: 'Film Noir',
    icon: '🎭',
    description: 'High contrast black & white classic style.',
    category: 'Artistic',
    filter: { grayscale: 100, contrast: 150, brightness: 90 },
    vignette: true,
    letterbox: false
  },
  {
    id: 'action',
    name: 'Action Movie',
    icon: '🔥',
    description: 'Gritty, high saturation, and intense contrast.',
    category: 'Cinematic',
    filter: { contrast: 160, saturate: 150, brightness: 105 },
    vignette: true,
    letterbox: true
  },
  {
    id: 'horror',
    name: 'Horror / Thriller',
    icon: '😱',
    description: 'Cold, desaturated, green-tinted shadows.',
    category: 'Mood',
    filter: { saturate: 50, contrast: 130, brightness: 80, hueRotate: 90, sepia: 20 },
    overlayColor: 'rgba(0, 50, 20, 0.2)',
    overlayBlendMode: 'multiply',
    vignette: true,
    letterbox: false
  },
  {
    id: 'social',
    name: 'Social Viral',
    icon: '📱',
    description: 'Bright, poppy colors optimized for phones.',
    category: 'Social',
    filter: { contrast: 110, saturate: 140, brightness: 110 },
    letterbox: false,
    vignette: false
  },
  {
    id: 'scifi',
    name: 'Cyberpunk',
    icon: '🕶️',
    description: 'Neon pinks and blues with a futuristic vibe.',
    category: 'Artistic',
    filter: { contrast: 130, saturate: 180, hueRotate: 190 },
    overlayColor: 'rgba(255, 0, 255, 0.1)',
    overlayBlendMode: 'color-dodge',
    letterbox: true,
    vignette: true
  },
  {
    id: 'vintage',
    name: 'Vintage 8mm',
    icon: '🎪',
    description: 'Faded colors, warm tint, and low contrast.',
    category: 'Artistic',
    filter: { contrast: 90, sepia: 60, saturate: 80, brightness: 110 },
    overlayColor: 'rgba(255, 200, 100, 0.1)',
    overlayBlendMode: 'multiply',
    vignette: true,
    letterbox: false
  },
  {
    id: 'nature',
    name: 'Nature Doc',
    icon: '🌄',
    description: 'Vibrant greens and realistic tones.',
    category: 'Cinematic',
    filter: { saturate: 130, contrast: 110, brightness: 105 },
    letterbox: false,
    vignette: false
  },
  {
    id: 'fantasy',
    name: 'Fantasy',
    icon: '✨',
    description: 'Dreamy, ethereal purple glow.',
    category: 'Mood',
    filter: { contrast: 95, saturate: 110, brightness: 115, hueRotate: 20 },
    overlayColor: 'rgba(100, 50, 200, 0.2)',
    overlayBlendMode: 'screen',
    letterbox: false,
    vignette: true
  }
];

export const QUALITY_OPTIONS = [
  { id: 'mobile', label: 'Mobile (720p)', desc: 'Fast, small file size' },
  { id: 'hd', label: 'HD (1080p)', desc: 'Best balance' },
  { id: 'cinema', label: 'Cinema (4K)', desc: 'Maximum quality' },
];