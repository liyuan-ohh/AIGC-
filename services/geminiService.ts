import { GoogleGenAI } from "@google/genai";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found");
  }
  return new GoogleGenAI({ apiKey });
};

/**
 * Sends the original image and the mask to Gemini for inpainting.
 * We send two images:
 * 1. The original image.
 * 2. The mask image (white pixels = remove, black pixels = keep).
 */
export const removeWatermark = async (
  originalImageBase64: string,
  maskImageBase64: string
): Promise<string> => {
  try {
    const ai = getClient();

    // Remove data URL prefix if present to get raw base64
    const cleanOriginal = originalImageBase64.split(',')[1] || originalImageBase64;
    const cleanMask = maskImageBase64.split(',')[1] || maskImageBase64;

    const prompt = "Based on the first image (original) and the second image (mask), remove the content from the original image that corresponds to the white areas in the mask. Fill the erased areas naturally to match the surrounding background texture and lighting. Return only the final processed image.";

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/png',
              data: cleanOriginal
            }
          },
          {
            inlineData: {
              mimeType: 'image/png',
              data: cleanMask
            }
          },
          {
            text: prompt
          }
        ]
      }
    });

    // We expect a single image part in response
    const parts = response.candidates?.[0]?.content?.parts;
    if (!parts) {
      throw new Error("No content received from API");
    }

    for (const part of parts) {
      if (part.inlineData && part.inlineData.data) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }

    throw new Error("No image data found in response");

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};
