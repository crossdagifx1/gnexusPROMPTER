import { PromptConfig, MultiModalPromptResult } from "../types";

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

const callOpenRouter = async (model: string, messages: any[], jsonMode: boolean = false, signal?: AbortSignal) => {
  const response = await fetch(OPENROUTER_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${process.env.API_KEY}`,
      "X-Title": "GNEXUS Prompt Nexus",
      "HTTP-Referer": "https://aistudio.google.com/"
    },
    credentials: "omit",
    body: JSON.stringify({
      model: model,
      messages: messages,
      ...(jsonMode ? { response_format: { type: "json_object" } } : {})
    }),
    signal
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: { message: "System Desync" } }));
    throw new Error(errorData.error?.message || `API Failure: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
};

export const generateAdvancedPrompts = async (
  baseConcept: string,
  configs: PromptConfig[],
  videoBase64?: string,
  imageBase64?: string,
  signal?: AbortSignal
): Promise<MultiModalPromptResult> => {
  const primaryModel = configs[0]?.targetModel || "tngtech/deepseek-r1t2-chimera:free";

  const systemInstruction = `
    You are the "GNEXUS Architect."
    Your purpose is to generate extremely long, high-fidelity technical prompts.
    Target exactly ${configs[0]?.targetLineCount || 1000} lines of depth.
    Use hyper-technical vocabulary related to computer graphics, cinematography, and physics.
    Always return a valid JSON object.
  `;

  const promptBody = `
    CONCEPT: "${baseConcept}"
    MODALITIES: ${configs.map(c => c.modality.toUpperCase()).join(', ')}
    LINES: ${configs[0]?.targetLineCount}
    SEED: ${configs[0]?.seed || 'CRYPTO_RANDOM'}
    
    SCHEMA:
    {
      "imagePrompt": { "title": "...", "content": "...", "tags": [], "tips": [], "modality": "image" },
      "videoPrompt": { ... },
      "textPrompt": { ... },
      "codePrompt": { ... }
    }
  `;

  const initialResponse = await callOpenRouter(primaryModel, [
    { role: "system", content: systemInstruction },
    { role: "user", content: promptBody }
  ], true, signal);

  let result: MultiModalPromptResult = JSON.parse(initialResponse);

  for (const key of Object.keys(result) as Array<keyof MultiModalPromptResult>) {
    const prompt = result[key];
    const config = configs.find(c => c.modality === prompt?.modality);
    
    if (prompt && config && config.targetLineCount > 400) {
      const expansionModel = config.modality === 'code' ? "qwen/qwen3-coder:free" : "deepseek/deepseek-r1-0528:free";
      const expanded = await callOpenRouter(expansionModel, [
        { role: "system", content: "You are the depth-expansion module. Append massive technical detail to reach the target line count." },
        { role: "user", content: `EXPAND TO ${config.targetLineCount} LINES: ${prompt.content}` }
      ], false, signal);
      prompt.content = expanded.replace(/^```[a-z]*\n?|\n?```$/g, '').trim();
    }
  }

  return result;
};

export const analyzeImageToPrompt = async (imageBase64: string): Promise<string> => {
  const response = await fetch(OPENROUTER_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${process.env.API_KEY}`
    },
    credentials: "omit",
    body: JSON.stringify({
      model: "nvidia/nemotron-nano-12b-v2-vl:free",
      messages: [{
        role: "user",
        content: [
          { type: "text", text: "Perform a technical aesthetic deconstruction of this image into a prompt DNA manifest." },
          { type: "image_url", image_url: { url: `data:image/jpeg;base64,${imageBase64}` } }
        ]
      }]
    })
  });

  const data = await response.json();
  return data.choices?.[0]?.message?.content || "Deconstruction failure.";
};