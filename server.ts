import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL = "gemini-3-flash-preview";

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || '';
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '50mb' }));

  // API Routes
  app.post('/api/ai/generate-words', async (req, res) => {
    try {
      const { existingWords = [], count = 1 } = req.body;
      const prompt = `Generate ${count} unique, sophisticated English word(s) or common figures of speech for a Nigerian teacher's professional development. 
      The selection should be highly relevant for classroom teaching, academic writing, or professional education (NCE levels).
      
      For each entry, provide synonyms that a teacher could use to explain the word to students.
      
      Avoid these previously discussed words: ${existingWords.join(', ')}.
      
      Provide the result as a JSON array of objects:
      [
        {
          "word": "The word or figure of speech",
          "phonetic": "The IPA phonetic transcription",
          "definition": "A clear, professional definition suitable for a teacher",
          "example": "A sentence using it in a Nigerian educational or school setting",
          "synonyms": ["synonym 1", "synonym 2"],
          "antonyms": ["antonym 1", "antonym 2"],
          "category": "One of: Academic, Professional, Literary, Idiomatic, Figure of Speech"
        }
      ]`;

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                word: { type: Type.STRING },
                phonetic: { type: Type.STRING },
                definition: { type: Type.STRING },
                example: { type: Type.STRING },
                synonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
                antonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
                category: { 
                  type: Type.STRING,
                  enum: ['Academic', 'Professional', 'Literary', 'Idiomatic', 'Figure of Speech']
                }
              },
              required: ['word', 'phonetic', 'definition', 'example', 'synonyms', 'antonyms', 'category']
            }
          }
        }
      });

      const text = response.text;
      if (!text) throw new Error("No text returned from AI");
      const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
      const result = JSON.parse(cleanText);
      res.json(Array.isArray(result) ? result : [result]);
    } catch (error: any) {
      console.error('API /generate-words error:', error);
      res.status(500).json({ error: error.message || 'Failed to generate words' });
    }
  });

  app.post('/api/ai/study-guide', async (req, res) => {
    try {
      const { topic, moduleTitle, department } = req.body;
      const prompt = `As an expert educator in ${department}, provide a detailed, professional study guide for NCE (National Certificate in Education) students on the topic: "${topic}" within the module "${moduleTitle}". 
      Include:
      1. Learning Objectives
      2. Core Concepts explained simply but professionally
      3. Practical classroom applications
      4. Key vocabulary defined
      Use Markdown formatting.`;

      const ai = getAiClient();
      const result = await ai.models.generateContent({
        model: MODEL,
        contents: [{ role: 'user', parts: [{ text: prompt }] }]
      });

      res.json({ text: result.text || '' });
    } catch (error: any) {
      console.error('API /study-guide error:', error);
      res.status(500).json({ error: error.message || 'Failed to generate study guide' });
    }
  });

  app.post('/api/ai/transcription-challenge', async (req, res) => {
    try {
      const prompt = `As a phonetics expert, provide one English word and its phonetic transcription (IPA) for a spelling challenge. 
      Priority: Use words relevant to the NCE (Nigeria Certificate in Education) curriculum, specifically Social Studies (e.g., Democracy, Amalgamation, Governance) or Professional English for teachers.
      Return as JSON: { "transcription": string, "correctWord": string, "hint": string }`;

      const ai = getAiClient();
      const result = await ai.models.generateContent({
        model: MODEL,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              transcription: { type: Type.STRING },
              correctWord: { type: Type.STRING },
              hint: { type: Type.STRING }
            },
            required: ['transcription', 'correctWord', 'hint']
          }
        }
      });

      const text = result.text;
      if (!text) throw new Error("No text returned");
      const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
      res.json(JSON.parse(cleanText));
    } catch (error: any) {
      console.error('API /transcription-challenge error:', error);
      res.status(500).json({ error: error.message || 'Failed to generate challenge' });
    }
  });

  app.post('/api/ai/validate-transcription', async (req, res) => {
    try {
      const { transcription, userAnswer, correctWord } = req.body;
      const prompt = `The user is attempting to spell the word for the transcription /${transcription}/. 
      The user wrote: "${userAnswer}". The correct word is "${correctWord}".
      Is the user's answer correct? (Allow minor typos if they capture the sound, but prioritize correct spelling).
      Return as JSON: { "isCorrect": boolean, "message": string (short feedback) }`;

      const ai = getAiClient();
      const result = await ai.models.generateContent({
        model: MODEL,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isCorrect: { type: Type.BOOLEAN },
              message: { type: Type.STRING }
            },
            required: ['isCorrect', 'message']
          }
        }
      });

      const text = result.text;
      if (!text) throw new Error("No text returned");
      const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
      res.json(JSON.parse(cleanText));
    } catch (error: any) {
      console.error('API /validate-transcription error:', error);
      res.status(500).json({ error: error.message || 'Failed to validate' });
    }
  });

  app.post('/api/ai/quiz', async (req, res) => {
    try {
      const { moduleTitle, department, difficulty } = req.body;
      let difficultyContext = "";
      if (difficulty === 'Beginner') {
        difficultyContext = "Focus on fundamental concepts, basic terminology, and simple classroom scenarios. Questions should be straightforward and clear.";
      } else if (difficulty === 'Intermediate') {
        difficultyContext = "Focus on conceptual application, pedagogical theories, and more complex classroom management scenarios. Require active reasoning and higher-level thinking.";
      } else {
        difficultyContext = "Focus on deep critical analysis, complex multidisciplinary integration, and sophisticated professional challenges. Questions should be highly challenging, testing professional mastery and nuanced understanding.";
      }

      const prompt = `Generate 5 high-quality, professional multiple-choice questions for the NCE (National Certificate in Education) proficiency exam.
      Module: "${moduleTitle}"
      Department: "${department}"
      Difficulty Level: ${difficulty || 'Intermediate'}
      
      Requirements:
      - ${difficultyContext}
      - Focus on professional teaching knowledge and classroom application in the Nigerian context.
      - Return as JSON array of objects with fields: question (string), options (array of 4 strings), correctAnswer (index 0-3), explanation (string explaining why).`;

      const ai = getAiClient();
      const result = await ai.models.generateContent({
        model: MODEL,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctAnswer: { type: Type.NUMBER },
                explanation: { type: Type.STRING },
              },
              required: ['question', 'options', 'correctAnswer', 'explanation']
            }
          }
        }
      });

      const text = result.text;
      if (!text) throw new Error("No text returned");
      const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
      res.json(JSON.parse(cleanText));
    } catch (error: any) {
      console.error('API /quiz error:', error);
      res.status(500).json({ error: error.message || 'Failed to generate quiz' });
    }
  });

  app.post('/api/ai/dictionary', async (req, res) => {
    try {
      const { searchTerm } = req.body;
      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Provide dictionary data for the word "${searchTerm}". Include phonetic transcription (IPA), definition, and example sentence. Focus on standard educational English.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              word: { type: Type.STRING },
              phonetic: { type: Type.STRING },
              definition: { type: Type.STRING },
              example: { type: Type.STRING },
              synonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['word', 'phonetic', 'definition', 'example']
          }
        }
      });

      const text = response.text;
      if (!text) throw new Error("No text returned");
      const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
      res.json(JSON.parse(cleanText));
    } catch (error: any) {
      console.error('API /dictionary error:', error);
      res.status(500).json({ error: error.message || 'Failed to lookup word' });
    }
  });

  app.post('/api/ai/literature', async (req, res) => {
    try {
      const { type, poemTitle, author, searchQuery } = req.body;
      let prompt = '';
      if (type === 'unabridged') {
        prompt = `Provide the UNABRIDGED full text and an in-depth literary analysis for the poem "${poemTitle}" by ${author}. 
        Focus on the version often taught in Nigerian schools or global literature curricula.
        Return it in JSON format with fields: title, author, content, analysis.`;
      } else {
        prompt = `Find or provide a famous classic or Nigerian poem titled or by "${searchQuery}". 
        Include the title, author, full content (or a significant selection if very long), and a short literary analysis.
        Focus on Nigerian poets if possible or world classics often taught in schools.`;
      }

      const ai = getAiClient();
      const result = await ai.models.generateContent({
        model: MODEL,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              author: { type: Type.STRING },
              content: { type: Type.STRING },
              analysis: { type: Type.STRING },
            },
            required: ['title', 'author', 'content', 'analysis']
          }
        }
      });

      const text = result.text;
      if (!text) throw new Error("No text returned");
      const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
      res.json(JSON.parse(cleanText));
    } catch (error: any) {
      console.error('API /literature error:', error);
      res.status(500).json({ error: error.message || 'Failed to fetch literature' });
    }
  });

  app.post('/api/ai/phonetics', async (req, res) => {
    try {
      const { example, symbol, audioBase64, mimeType } = req.body;
      const prompt = `You are an expert phonetician specializing in Received Pronunciation (RP). 
      Analyze the user's audio provided for the text: "${example}".
      ${symbol === '?' ? 'This is a word or a short phrase.' : 'This focuses on the specific phoneme: /' + symbol + '/.'}
      
      Evaluate based on:
      1. Phoneme Accuracy: Vowel and consonant clarity.
      2. Word/Sentence Stress: Correct syllable emphasis.
      3. Intonation: Appropriate rise/fall of pitch.
      4. Rhythm: Natural flow and connections between words.
      
      Provide the result in the following JSON format:
      {
        "score": number (Overall score 0-100),
        "comment": "short encouraging summary",
        "accuracy": number (0-100),
        "stress": number (0-100),
        "intonation": number (0-100),
        "rhythm": number (0-100),
        "detailedFeedback": "specific actionable tips for improvement"
      }`;

      const contents: any[] = [
        {
          role: 'user',
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: mimeType || 'audio/webm',
                data: audioBase64
              }
            }
          ]
        }
      ];

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: MODEL,
        contents,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              comment: { type: Type.STRING },
              accuracy: { type: Type.NUMBER },
              stress: { type: Type.NUMBER },
              intonation: { type: Type.NUMBER },
              rhythm: { type: Type.NUMBER },
              detailedFeedback: { type: Type.STRING }
            },
            required: ["score", "comment", "accuracy", "stress", "intonation", "rhythm", "detailedFeedback"]
          }
        }
      });

      const text = response.text;
      if (!text) throw new Error("No text returned");
      const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
      res.json(JSON.parse(cleanText));
    } catch (error: any) {
      console.error('API /phonetics error:', error);
      res.status(500).json({ error: error.message || 'Failed to analyze pronunciation' });
    }
  });

  app.all('/api/*', (req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${port}`);
  });
}

startServer();
