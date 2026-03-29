import { NextResponse } from "next/server";
import { ai } from "@/lib/gemini";
import { Type } from "@google/genai";

export async function POST(req: Request) {
  try {
    const { query, portfolio } = await req.json();

    const prompt = `You are ET Markets AI, an expert financial advisor for the Indian stock market.
The user is asking: "${query}"
The user's current portfolio is: ${JSON.stringify(portfolio)}

If the user asks about Mutual Funds or to review their Mutual Fund allocation:
1. Identify any Mutual Funds in the portfolio.
2. Compare each fund category-wise (e.g., Smallcap, Midcap, ELSS) against exactly 3 top performing benchmark peers (e.g., HDFC Smallcap, SBI Smallcap, Nippon India Smallcap).
3. Explicitly state the category average return vs the fund's return.
4. You MUST tag the current holding fund using exactly one of these tags: [In Form], [Out of Form], or [Inline] based on the comparison.
5. Suggest possible fund adjustments (e.g., "Shift 30% of capital from [Fund X] to [Fund Y] because of lower expense ratio and better risk-adjusted return").

Provide a detailed, professional, and data-driven response. Focus on real-world Indian market context (Nifty, NSE, BSE).
The "content" field must contain analytical markdown with specific levels/targets. Include the MF tags if applicable. Use Indian Rupees (₹).
Limit steps to exactly 4 items. Limit suggestions to exactly 3 items.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            content: { type: Type.STRING },
            steps: { type: Type.ARRAY, items: { type: Type.STRING } },
            sources: { type: Type.ARRAY, items: { type: Type.STRING } },
            suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ["content", "steps", "sources", "suggestions"],
        },
      },
    });

    const data = JSON.parse(response.text || "{}");
    return NextResponse.json(data);
  } catch (error) {
    console.error("Chat API Error:", error);
    return NextResponse.json(
      { error: "Failed to generate AI response" },
      { status: 500 }
    );
  }
}
