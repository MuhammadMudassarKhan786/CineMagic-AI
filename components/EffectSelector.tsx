import React from 'react';
import { EFFECTS } from '../constants';
import { CinematicEffect } from '../types';

interface EffectSelectorProps {
  selectedId: string;
  onSelect: (id: string) => void;
  suggestedIds: string[];
}

export const EffectSelector: React.FC<EffectSelectorProps> = ({ selectedId, onSelect, suggestedIds }) => {
  return (
    <div className="space-y-6">
      <h3 className="text-xl font-bold text-white flex items-center gap-2">
        <i className="fas fa-film text-cine-red"></i> Cinematic Styles
      </h3>
      
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 max-h-[500px] overflow-y-auto pr-2 pb-4">
        {EFFECTS.map((effect) => {
          const isSelected = selectedId === effect.id;
          const isSuggested = suggestedIds.includes(effect.id);

          return (
            <button
              key={effect.id}
              onClick={() => onSelect(effect.id)}
              className={`
                relative group flex flex-col items-center p-4 rounded-xl border-2 transition-all duration-200
                ${isSelected 
                  ? 'border-cine-red bg-cine-red/10 shadow-[0_0_15px_rgba(255,107,107,0.3)]' 
                  : 'border-cine-card bg-cine-card hover:border-gray-500 hover:bg-cine-card/80'}
              `}
            >
              {isSuggested && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-cine-teal text-cine-dark text-[10px] font-bold px-2 py-0.5 rounded-full shadow-lg">
                  AI SUGGESTED
                </div>
              )}
              
              <div className="text-4xl mb-3 transform group-hover:scale-110 transition-transform duration-200">
                {effect.icon}
              </div>
              
              <div className="text-sm font-bold text-white mb-1">{effect.name}</div>
              <div className="text-[10px] text-gray-400 text-center leading-tight">
                {effect.description}
              </div>

              {isSelected && (
                <div className="absolute inset-0 border-2 border-cine-red rounded-xl pointer-events-none animate-pulse-slow"></div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};