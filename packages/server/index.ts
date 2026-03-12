import express from 'express';
import type { Request, Response } from 'express';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { randomUUID } from 'crypto';
import { z } from 'zod';
dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const app = express();
app.use(express.json());
const PORT = process.env.PORT || 3000;

app.get('/', (req: Request, res: Response) => {
   res.send('hello world');
});

app.get('/api/hello', (req: Request, res: Response) => {
   res.json({ message: 'hello world' });
});

// In-memory store for demo purposes
const conversations: Record<string, any[]> = {};

const chatSchema = z.object({
   prompt: z
      .string()
      .trim()
      .min(1, 'Prompt cannot be empty')
      .max(1000, 'Prompt is too long'),
   conversationId: z.string().optional(),
});

app.post('/api/chat', async (req: Request, res: Response) => {
   try {
      const parsedData = chatSchema.safeParse(req.body);
      if (!parsedData.success) {
         const formattedError = z.treeifyError(parsedData.error);
         return res.status(400).json({ error: formattedError });
      }

      let { prompt, conversationId } = parsedData.data;

      // 1. Streamlined initialization
      if (!conversationId || !conversations[conversationId]) {
         conversationId = conversationId || randomUUID();
         conversations[conversationId] = [];
      }

      const history: any[] = conversations[conversationId]!;

      // 2. Add user message to history
      history.push({
         role: 'user',
         parts: [{ text: prompt }],
      });

      // 3. Pass the HISTORY array to the model, not just the prompt
      const result = await ai.models.generateContent({
         model: 'gemini-2.5-flash',
         contents: history,
         config: {
            maxOutputTokens: 250,
            temperature: 0.2,
         },
      });

      // Safely extract the text
      const responseText =
         result.text ?? "I'm sorry, I couldn't generate a response.";

      // 4. Add model response to history
      history.push({
         role: 'model',
         parts: [{ text: responseText }],
      });

      console.log(' history:', history);

      res.json({
         message: responseText,
         conversationId,
      });
   } catch (error) {
      console.error('Error generating content:', error);
      res.status(500).json({ error: 'Failed to generate content' });
   }
});

app.listen(PORT, () => {
   console.log(`Server is running on port http://localhost:${PORT}`);
});
