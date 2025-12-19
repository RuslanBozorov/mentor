
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { UserProfile, LessonContent, TaskResponse } from "../types";

// Barqaror modellar
const MODEL_TEXT = 'gemini-3-flash-preview';
const MODEL_TTS = 'gemini-2.5-flash-preview-tts';

// API xatolarini tahlil qilish va retry qilish uchun yordamchi funksiya
async function callGeminiWithRetry(apiCall: () => Promise<any>, retries = 2): Promise<any> {
  try {
    return await apiCall();
  } catch (error: any) {
    const isQuotaError = error?.message?.includes('429') || error?.message?.includes('quota');
    if (isQuotaError && retries > 0) {
      // 2 soniya kutib qayta urinish
      await new Promise(resolve => setTimeout(resolve, 2000));
      return callGeminiWithRetry(apiCall, retries - 1);
    }
    
    if (isQuotaError) {
      throw new Error("Hozirda darslar juda ko'p. Ustoz biroz dam olyapti (API Limit). Iltimos, 1 daqiqadan so'ng qayta urinib ko'ring.");
    }
    throw error;
  }
}

export const generateLesson = async (user: UserProfile, isExam: boolean = false): Promise<LessonContent> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  const prompt = `
    Sen professional AI English Tutorsan. 
    Talaba darajasi: ${user.currentLevel}, Maqsadi: ${user.goal}, Dars: ${user.currentTaskIndex + 1}/5.
    Til: ${user.language}.
    
    Vazifa turlari: 'mcq', 'correction', 'writing', 'speaking'.
    Qoidalar: Soft Uzbek (samimiy) tilda tushuntir.
  `;

  return callGeminiWithRetry(async () => {
    const result = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            explanation: { type: Type.STRING },
            examples: { 
              type: Type.ARRAY, 
              items: { 
                type: Type.OBJECT, 
                properties: {
                  original: { type: Type.STRING },
                  translation: { type: Type.STRING }
                }
              } 
            },
            task: {
              type: Type.OBJECT,
              properties: {
                taskType: { type: Type.STRING },
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                audioPrompt: { type: Type.STRING }
              }
            }
          }
        }
      }
    });

    const parsed = JSON.parse(result.text || "{}");
    return {
      ...parsed,
      examples: parsed.examples || [],
      task: {
        taskType: parsed.task?.taskType || 'mcq',
        question: parsed.task?.question || '',
        options: parsed.task?.options || [],
        audioPrompt: parsed.task?.audioPrompt || ''
      }
    };
  });
};

export const evaluateTask = async (
  user: UserProfile, 
  lesson: LessonContent, 
  userAnswer: string
): Promise<TaskResponse> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

  const prompt = `
    Talaba javobini chuqur tahlil qil:
    Savol: "${lesson.task.question}"
    Talaba javobi: "${userAnswer}"
    Mavzu: "${lesson.title}"
    Natija JSON formatida (success, feedback, mistakes, reason, coins, motivation).
  `;

  return callGeminiWithRetry(async () => {
    const result = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            feedback: { type: Type.STRING },
            mistakes: { type: Type.ARRAY, items: { type: Type.STRING } },
            reason: { type: Type.STRING },
            coins: { type: Type.INTEGER },
            motivation: { type: Type.STRING },
            success: { type: Type.BOOLEAN }
          }
        }
      }
    });

    const parsed = JSON.parse(result.text || "{}");
    return {
      ...parsed,
      mistakes: parsed.mistakes || [],
      next_task: ""
    };
  });
};

const decodeBase64 = (base64: string) => {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
};

const decodeAudioData = async (
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> => {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
};

export const speakText = async (text: string) => {
  if (!text) return;
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  try {
    const response = await ai.models.generateContent({
      model: MODEL_TTS,
      contents: [{ parts: [{ text: `Say clearly: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) return;

    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    if (audioCtx.state === 'suspended') await audioCtx.resume();

    const audioBuffer = await decodeAudioData(
      decodeBase64(base64Audio),
      audioCtx,
      24000,
      1,
    );

    const source = audioCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioCtx.destination);
    source.start(0);
  } catch (e: any) {
    console.warn("TTS xatosi yoki limit.");
  }
};
