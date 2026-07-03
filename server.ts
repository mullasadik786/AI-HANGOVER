import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

let aiClient: GoogleGenAI | null = null;

function getGeminiClient() {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required. Please set it in Settings > Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API endpoints go here
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  // Extract graph-vector memory nodes and relations from a natural language text block
  app.post("/api/extract-memories", async (req, res) => {
    try {
      const { text, existingNodes = [] } = req.body;
      if (!text || typeof text !== "string") {
        return res.status(400).json({ error: "Missing or invalid 'text' field" });
      }

      const ai = getGeminiClient();

      const systemInstruction = `You are a memory graph extractor for Cognee. Your goal is to analyze the input natural language text and extract discrete entities (nodes) and their semantic relationships (edges) to construct a hybrid graph-vector knowledge memory.
Identify any people, places, events, dates, concepts, preferences, or items as nodes. Connect them with verbs or directional relations.
Keep descriptions crisp and precise. Focus on constructing a useful network of facts.`;

      const prompt = `Analyze this input text: "${text}"

Extract entities (nodes) and relations (edges). 
Make sure each node has a unique string 'id' (camelCase or snake_case, e.g., 'rohan_groomsman' or 'beach_theme'), a readable 'label', and a category 'type' (e.g. 'person', 'location', 'event', 'preference', 'object', 'concept').
Make sure each edge has a 'source' matching a node id, a 'target' matching a node id, and a descriptive 'relation' verb.
Also extract a short list of 'key_facts' representing the core synthesized declarations.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              nodes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING, description: "Unique snake_case or camelCase identifier" },
                    label: { type: Type.STRING, description: "Capitalized human readable name/label" },
                    type: { type: Type.STRING, description: "Node category: person, location, event, preference, item, date, concept" }
                  },
                  required: ["id", "label", "type"]
                }
              },
              edges: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    source: { type: Type.STRING, description: "ID of source node" },
                    target: { type: Type.STRING, description: "ID of target node" },
                    relation: { type: Type.STRING, description: "Description of relation (e.g., 'is_groom', 'likes', 'scheduled_for')" }
                  },
                  required: ["source", "target", "relation"]
                }
              },
              key_facts: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "List of general plain-text facts compiled from the passage"
              }
            },
            required: ["nodes", "edges", "key_facts"]
          }
        }
      });

      const responseText = response.text;
      if (!responseText) {
        throw new Error("Empty response from Gemini API");
      }

      const result = JSON.parse(responseText.trim());
      res.json(result);
    } catch (error: any) {
      console.error("Error extracting memories:", error);
      res.status(500).json({ error: error.message || "Failed to extract memories" });
    }
  });

  // Chat Simulation endpoint: supports both "stateless" (hangover) and "cognee" (memory-enriched) responses
  app.post("/api/chat-simulation", async (req, res) => {
    try {
      const { question, mode, facts = [] } = req.body;
      if (!question || typeof question !== "string") {
        return res.status(400).json({ error: "Missing or invalid 'question' field" });
      }

      const ai = getGeminiClient();

      if (mode === "stateless") {
        // Stateless mode: LLM has NO access to the persistent memory graph
        const systemInstruction = `You are a standard stateless AI Assistant. You have a massive HANGOVER.
You wake up with absolutely NO memory of what we discussed earlier. You don't know who Rohan is, where the wedding is, or what plans exist.
If the user asks questions referring to any previous state, details, or specific context, you MUST react with confusion, mild hangover headache symptoms, and ask: "Wait, where am I?", "Who is Rohan?", "Do I know you?", or "Where is my context?"
Keep your answer humorous, confused, but polite. Highlight your complete memory loss.`;

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: question,
          config: {
            systemInstruction,
            temperature: 0.8,
          }
        });

        return res.json({
          answer: response.text,
          retrievedFacts: []
        });
      } else {
        // Cognee mode: Hybrid graph-vector memory retrieved
        // In a real system, Cognee performs vector similarity search, traverses the graph to fetch neighboring entities, and compiles the context block.
        // We simulate the retrieval process by identifying matching facts from our memory collection, and pass them as context.
        
        // Find facts containing any terms from the question
        const keywords = question.toLowerCase().split(/\s+/).filter(w => w.length > 3);
        const retrievedFacts = facts.filter((fact: string) => {
          return keywords.some(kw => fact.toLowerCase().includes(kw));
        });

        // Fallback to all facts if none matched specifically, up to 10
        const finalRetrieved = retrievedFacts.length > 0 ? retrievedFacts : facts.slice(0, 10);

        const contextBlock = finalRetrieved.length > 0
          ? `[COGNITIVE MEMORY LAYER RETRIEVED FACTS]\n${finalRetrieved.map((f: string, i: number) => `${i+1}. ${f}`).join("\n")}`
          : "[COGNITIVE MEMORY LAYER STATUS]: No direct match found. But connection is healthy.";

        const systemInstruction = `You are an AI Agent equipped with Cognee's persistent hybrid graph-vector memory layer.
You have NO hangover and remember everything perfectly across infinite sessions.
Use the following retrieved facts to answer the user's question accurately and helpfully.
If the facts don't contain the direct answer, answer based on your knowledge but acknowledge what was in your memory graph.
Keep your response professional, helpful, and confident, contrasting with a confused state.

${contextBlock}`;

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: question,
          config: {
            systemInstruction,
            temperature: 0.3,
          }
        });

        return res.json({
          answer: response.text,
          retrievedFacts: finalRetrieved
        });
      }
    } catch (error: any) {
      console.error("Error in chat simulation:", error);
      res.status(500).json({ error: error.message || "Failed to execute chat simulation" });
    }
  });

  // Serve static assets in production, setup Vite middleware in development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
