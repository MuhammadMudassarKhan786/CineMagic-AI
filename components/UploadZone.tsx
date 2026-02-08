import React, { useCallback, useState } from 'react';
import { Button } from './Button';

interface UploadZoneProps {
  onFileSelect: (file: File) => void;
}

export const UploadZone: React.FC<UploadZoneProps> = ({ onFileSelect }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      validateAndUpload(file);
    }
  }, []);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndUpload(e.target.files[0]);
    }
  };

  const validateAndUpload = (file: File) => {
    // Basic validation
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'video/mp4', 'video/quicktime', 'video/webm'];
    if (validTypes.includes(file.type)) {
      onFileSelect(file);
    } else {
      alert('Unsupported file type. Please upload an image or video.');
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto animate-fade-in">
      <div 
        className={`
          relative border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-300
          ${isDragging 
            ? 'border-cine-teal bg-cine-card/50 scale-105 shadow-[0_0_30px_rgba(78,205,196,0.3)]' 
            : 'border-cine-card bg-cine-card/20 hover:border-cine-red/50 hover:bg-cine-card/30'}
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="mb-6">
          <div className="w-20 h-20 mx-auto bg-gradient-to-br from-cine-red to-purple-600 rounded-full flex items-center justify-center shadow-lg mb-4">
            <i className="fas fa-magic text-3xl text-white"></i>
          </div>
          <h3 className="text-2xl font-bold mb-2">Upload Media</h3>
          <p className="text-gray-400 mb-6">Drag & drop images or videos here</p>
        </div>

        <div className="flex flex-col items-center gap-4">
          <label className="cursor-pointer">
            <input 
              type="file" 
              className="hidden" 
              accept="image/*,video/*"
              onChange={handleFileInput}
            />
            <div className="px-8 py-3 bg-cine-red hover:bg-red-500 text-white rounded-lg font-bold shadow-lg transition-transform hover:-translate-y-1">
              Select from Device
            </div>
          </label>
          <div className="text-sm text-gray-500">
            JPG, PNG, MP4, MOV (Max 50MB)
          </div>
        </div>

        {/* Demo Badges */}
        <div className="mt-8 pt-8 border-t border-white/10 flex justify-center gap-4 text-xs text-gray-500 uppercase tracking-wider">
          <span className="flex items-center gap-2"><i className="fas fa-camera"></i> Photos</span>
          <span className="flex items-center gap-2"><i className="fas fa-video"></i> Videos</span>
        </div>
      </div>
    </div>
  );
};