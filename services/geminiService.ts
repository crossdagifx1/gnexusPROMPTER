
import { GoogleGenAI, Type } from "@google/genai";
import { PromptConfig, MultiModalPromptResult } from "../types";

const aiClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateAdvancedPrompts = async (
  baseConcept: string,
  configs: PromptConfig[],
  videoBase64?: string
): Promise<MultiModalPromptResult> => {
  const ai = aiClient();
  const model = "gemini-3-pro-preview";

  const systemInstruction = `
    You are the "GNEXUS Architect," the world's most advanced AI Prompt and Code Engineer. 
    Your goal is to synthesize hyper-detailed technical architectures for image, video, and code synthesis.

    STRICT LINE COUNT ARCHITECTURE:
    - You MUST adhere to the user's requested "Target Line Count" (e.g., 500-5000 lines).
    - Provide a technical manifesto. Describe pixel-level physics, refractive indices, camera sensor noise, volumetric scattering, and sub-surface parameters.
    - If format is "Normal", use detailed Markdown. If "JSON", return the content as a valid JSON string inside the prompt field.

    MODALITY SPECIFICS:
    - IMAGE: Focus on lens physics, lighting arrays, and engine-specific tokens (e.g., --v 6.1, --ar).
    - VIDEO: Include temporal consistency logic, motion vector descriptions, and frame-to-frame physics. Handle user-specified RESOLUTION, FPS, and DURATION if provided.
    - CODE: Generate highly optimized code snippets, architectural patterns, or logic scripts. If using 'qwen/qwen3-coder', focus on algorithmic efficiency and modern syntax.
    - TEXT: Deep narrative logic, character psychology, and world-building consistency.

    SCENE EXTENSION & SEQUENCING:
    - Maintain 100% continuity if Sequence Context is provided. Analyze the previous frame/scene and describe the delta for the next scene.
  `;

  const parts: any[] = [
    { text: `
      GLOBAL CONCEPT: "${baseConcept}"
      
      TARGET CONFIGURATIONS:
      ${configs.map(c => `
      - MODALITY: ${c.modality.toUpperCase()}
        * TARGET LINE COUNT: ${c.targetLineCount}
        * COMPLEXITY: ${c.complexity.toUpperCase()}
        * OUTPUT FORMAT: ${c.format.toUpperCase()}
        * OPTIMIZATION MODEL: ${c.targetModel}
        * STYLE: ${c.style}
        * LIGHTING: ${c.lighting}
        * CAMERA: ${c.camera}
        * ATMOSPHERE: ${c.atmosphere}
        * ASPECT RATIO: ${c.aspectRatio}
        ${c.modality === 'video' ? `* VIDEO SPECS: Res: ${c.videoResolution}, FPS: ${c.videoFps}, Dur: ${c.videoDuration}` : ''}
        * SEQUENCE CONTEXT: ${c.sequenceContext || 'First Scene (No sequence)'}
      `).join('\n')}
    ` }
  ];

  if (videoBase64) {
    parts.push({
      inlineData: {
        mimeType: "video/mp4",
        data: videoBase64
      }
    });
  }

  const response = await ai.models.generateContent({
    model,
    contents: { parts },
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      thinkingConfig: { thinkingBudget: 24000 },
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          imagePrompt: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              content: { type: Type.STRING },
              tags: { type: Type.ARRAY, items: { type: Type.STRING } },
              tips: { type: Type.ARRAY, items: { type: Type.STRING } },
              modality: { type: Type.STRING }
            }
          },
          videoPrompt: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              content: { type: Type.STRING },
              tags: { type: Type.ARRAY, items: { type: Type.STRING } },
              tips: { type: Type.ARRAY, items: { type: Type.STRING } },
              modality: { type: Type.STRING }
            }
          },
          textPrompt: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              content: { type: Type.STRING },
              tags: { type: Type.ARRAY, items: { type: Type.STRING } },
              tips: { type: Type.ARRAY, items: { type: Type.STRING } },
              modality: { type: Type.STRING }
            }
          },
          codePrompt: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              content: { type: Type.STRING },
              tags: { type: Type.ARRAY, items: { type: Type.STRING } },
              tips: { type: Type.ARRAY, items: { type: Type.STRING } },
              modality: { type: Type.STRING }
            }
          }
        }
      }
    }
  });

  try {
    const text = response.text;
    if (!text) throw new Error("Empty response from the Nexus.");
    return JSON.parse(text);
  } catch (error) {
    console.error("Parsing error:", error);
    throw new Error("Architect failed to parse. The complexity might be too high for the current budget.");
  }
};

export const generateImagePreview = async (prompt: string): Promise<string> => {
  const ai = aiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: [{ parts: [{ text: `Photorealistic preview for: ${prompt.substring(0, 1000)}` }] }],
    config: { imageConfig: { aspectRatio: "1:1" } }
  });
  const part = response.candidates?.[0]?.content?.parts.find(p => p.inlineData);
  if (part?.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
  throw new Error("Preview failed.");
};

export const generateVideoPreview = async (prompt: string): Promise<string> => {
  const ai = aiClient();
  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt: `Visual verification: ${prompt.substring(0, 800)}`,
    config: { resolution: '720p', aspectRatio: '16:9' }
  });
  while (!operation.done) {
    await new Promise(r => setTimeout(r, 8000));
    operation = await ai.operations.getVideosOperation({ operation });
  }
  const link = operation.response?.generatedVideos?.[0]?.video?.uri;
  const res = await fetch(`${link}&key=${process.env.API_KEY}`);
  const blob = await res.blob();
  return URL.createObjectURL(blob);
};