require("dotenv").config();

async function testGemini() {
  try {
    const { GoogleGenAI } = await import("@google/genai");

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });

    console.log("Sending request to Gemini...");

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
      contents: "Explain JavaScript in simple words."
    });

    console.log("\nGemini API is working!");
    console.log("\nAI Response:");
    console.log(response.text);

  } catch (error) {
    console.error("\nGemini API failed:");
    console.error(error);
  }
}

testGemini();