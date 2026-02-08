import { GoogleGenAI } from "@google/genai";
import { AnalysisResult } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

/**
 * Converts a File object to a Base64 string required by Gemini
 */
const fileToGenerativePart = async (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      // Remove data url prefix (e.g. "data:image/jpeg;base64,")
      const base64Data = base64String.split(',')[1];
      resolve(base64Data);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const analyzeMediaWithGemini = async (file: File): Promise<AnalysisResult> => {
  // Defensive: Check for API Key
  if (!process.env.API_KEY) {
    console.warn("No API Key found. Returning mock analysis.");
    // Mock response if no key is present for dev preview purposes
    return new Promise(resolve => setTimeout(() => resolve({
      mediaType: file.type.startsWith('video') ? 'video' : 'image',
      mood: 'Neutral',
      suggestedEffects: ['epic', 'romance'],
      description: 'Analysis simulation (No API Key)'
    }), 1500));
  }

  try {
    const base64Data = await fileToGenerativePart(file);
    const mimeType = file.type;
    const isVideo = mimeType.startsWith('video');

    // Use gemini-2.5-flash-image (nano banana) which does NOT support responseSchema
    const modelName = 'gemini-2.5-flash-image'; 

    const prompt = `
      Analyze this ${isVideo ? 'video frame' : 'image'} for cinematic styling.
      
      Return a VALID JSON object with the following structure:
      {
        "mood": "string",
        "description": "string",
        "suggestedEffects": ["string", "string", "string"]
      }
      
      1. Identify the mood (e.g., Happy, Tense, Dark, Romantic).
      2. Identify the main subject and setting.
      3. Recommend 3 cinematic styles from this list: [Epic, Romance, Noir, Action, Horror, Social, Cyberpunk, Vintage, Nature, Fantasy].
      4. Provide a 1-sentence description of the visual content.
      
      IMPORTANT: Return ONLY the raw JSON string. Do not include markdown code blocks (no \`\`\`json).
    `;

    const response = await ai.models.generateContent({
      model: modelName,
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Data } },
          { text: prompt }
        ]
      }
      // Note: responseMimeType and responseSchema are NOT supported for gemini-2.5-flash-image
    });

    let text = response.text;
    if (!text) throw new Error("No response from Gemini");

    // Clean up potential markdown formatting if the model adds it despite instructions
    text = text.replace(/```json\n?/g, '').replace(/```/g, '').trim();

    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      console.warn("Failed to parse JSON, raw text:", text);
      // Fallback if JSON parsing fails but text exists
      data = {
        mood: 'Cinematic',
        description: text.substring(0, 100),
        suggestedEffects: ['epic', 'romance', 'action']
      };
    }

    // Normalize suggested effects to match our IDs
    const normalizedSuggestions = (data.suggestedEffects || []).map((s: string) => {
      const lower = s.toLowerCase();
      if (lower.includes('epic')) return 'epic';
      if (lower.includes('romance') || lower.includes('romantic')) return 'romance';
      if (lower.includes('noir')) return 'noir';
      if (lower.includes('action')) return 'action';
      if (lower.includes('horror')) return 'horror';
      if (lower.includes('social')) return 'social';
      if (lower.includes('cyber') || lower.includes('sci')) return 'scifi';
      if (lower.includes('vintage') || lower.includes('retro')) return 'vintage';
      if (lower.includes('nature')) return 'nature';
      if (lower.includes('fantasy')) return 'fantasy';
      return 'epic'; // Fallback
    });

    return {
      mediaType: isVideo ? 'video' : 'image',
      mood: data.mood || 'Unknown',
      description: data.description || 'Uploaded media',
      suggestedEffects: normalizedSuggestions.length > 0 ? normalizedSuggestions.slice(0, 3) : ['epic', 'romance', 'action']
    };

  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    // Fallback on error
    return {
      mediaType: file.type.startsWith('video') ? 'video' : 'image',
      mood: 'Unknown',
      suggestedEffects: ['epic', 'vintage', 'social'],
      description: 'Could not analyze media.'
    };
  }
};