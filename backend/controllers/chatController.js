
const pool = require("../config/db");

// GET all conversations
const getConversations = async (req, res) => {
    try {
        // Fetch the latest 100 messages
        const [rows] = await pool.query(`
            SELECT
                id,
                role,
                content,
                token_count AS tokenCount,
                created_at AS createdAt
            FROM conversations
            ORDER BY id DESC
            LIMIT 100
        `);

        // Reverse into chronological order
        const conversations = rows.reverse();

        return res.status(200).json({
            success: true,
            message: "Conversations fetched successfully.",
            data: {
                conversations
            }
        });

    } catch (error) {
        console.error("Error fetching conversations:", error);

        return res.status(500).json({
            status: false,
            message: "Something went wrong try again later"
        });
    }
};

// POST a question and generate an AI response
const postConversation = async (req, res) => {
    try {
        console.log("POST /api/chat/conversations reached!");
console.log("Request body:", req.body);
        // 1. Validate the question
        const question = req.body?.question;

        if (
            typeof question !== "string" ||
            question.trim().length === 0
        ) {
            return res.status(400).json({
                status: false,
                message: "question is required"
            });
        }

        const trimmedQuestion = question.trim();

        if (trimmedQuestion.length > 65535) {
            return res.status(400).json({
                status: false,
                message: "question is too long"
            });
        }

        // 2. Check Gemini API key
        if (!process.env.GEMINI_API_KEY) {
            return res.status(500).json({
                status: false,
                message: "Gemini API key is not configured."
            });
        }

        // 3. Load the latest 5 previous messages
        const [historyRows] = await pool.query(`
            SELECT role, content
            FROM conversations
            ORDER BY id DESC
            LIMIT 5
        `);

        // Reverse into chronological order
        const history = historyRows.reverse();

        // 4. Save the user's question
        const [userResult] = await pool.query(
            `INSERT INTO conversations (role, content)
             VALUES (?, ?)`,
            ["user", trimmedQuestion]
        );

        // 5. Initialize Gemini
        const { GoogleGenAI } = await import("@google/genai");

        const ai = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY
        });

        // 6. Prepare conversation history for Gemini
        // Gemini uses "model" instead of "assistant"
        const contents = [
            ...history.map((message) => ({
                role: message.role === "assistant" ? "model" : "user",
                parts: [{ text: message.content }]
            })),
            {
                role: "user",
                parts: [{ text: trimmedQuestion }]
            }
        ];

        // 7. Generate an AI response
        const aiResponse = await ai.models.generateContent({
            model: process.env.GEMINI_MODEL || "gemini-3.8-flash",

            contents: contents,

            config: {
                systemInstruction: `
                    You are a helpful programming assistant.

                    Focus on:
                    - Software engineering
                    - Programming
                    - Computer science
                    - Information technology

                    Explain concepts clearly and practically.
                    Use Markdown when helpful.
                    Put code examples inside proper code blocks.

                    Politely decline unrelated topics and
                    guide users back to programming.

                    Avoid harmful, malicious, or unethical code.
                `
            }
        });

        // 8. Extract the assistant's answer
        const assistantAnswer = aiResponse.text;

        if (
            typeof assistantAnswer !== "string" ||
            assistantAnswer.trim().length === 0
        ) {
            return res.status(500).json({
                status: false,
                message: "The model returned an empty answer"
            });
        }

        // 9. Get token usage
        const tokenCount =
            aiResponse.usageMetadata?.totalTokenCount || 0;

        // 10. Save the assistant's answer
        const [assistantResult] = await pool.query(
            `INSERT INTO conversations
             (role, content, token_count)
             VALUES (?, ?, ?)`,
            ["assistant", assistantAnswer, tokenCount]
        );

        // 11. Fetch both saved messages
        const [savedMessages] = await pool.query(`
            SELECT
                id,
                role,
                content,
                token_count AS tokenCount,
                created_at AS createdAt
            FROM conversations
            WHERE id IN (?, ?)
            ORDER BY id ASC
        `, [
            userResult.insertId,
            assistantResult.insertId
        ]);

        const userConversation = savedMessages[0];
        const assistantConversation = savedMessages[1];

        // 12. Return the response
        return res.status(201).json({
            success: true,
            message: "Conversation posted successfully.",
            data: {
                userConversation,
                assistantConversation
            }
        });

    } catch (error) {
        console.error("Error posting conversation:");
        console.error(error);

        return res.status(500).json({
            status: false,
            message: "Something went wrong try again later"
        });
    }
};

module.exports = {
    getConversations,
    postConversation
};
