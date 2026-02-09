export enum PromptModality {
  IMAGE = 'image',
  VIDEO = 'video',
  TEXT = 'text',
  CODE = 'code'
}

export type ComplexityLevel = 'simple' | 'balanced' | 'expert' | 'ultra';
export type OutputFormat = 'json' | 'normal';

export interface PromptConfig {
  modality: PromptModality;
  seed?: number;
  style: string;
  mood: string;
  lighting: string;
  aspectRatio: string;
  complexity: ComplexityLevel;
  format: OutputFormat;
  camera: string;
  atmosphere: string;
  targetModel: string;
  targetLineCount: number;
  sequenceContext?: string;
  // Video Specifics
  videoResolution?: string;
  videoFps?: string;
  videoDuration?: string;
}

export interface PromptOutput {
  title: string;
  content: string;
  tags: string[];
  tips: string[];
  modality: PromptModality;
  currentLineCount?: number;
}

export interface MultiModalPromptResult {
  imagePrompt?: PromptOutput;
  videoPrompt?: PromptOutput;
  textPrompt?: PromptOutput;
  codePrompt?: PromptOutput;
}
