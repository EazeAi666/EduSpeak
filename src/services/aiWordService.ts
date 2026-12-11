export interface GeneratedWord {
  word: string;
  phonetic: string;
  definition: string;
  example: string;
  synonyms: string[];
  antonyms?: string[];
  category: 'Academic' | 'Professional' | 'Literary' | 'Idiomatic' | 'Figure of Speech';
}

export async function generateNewWords(existingWords: string[], count: number = 1): Promise<GeneratedWord[]> {
  try {
    const res = await fetch('/api/ai/generate-words', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ existingWords, count })
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => null);
      throw new Error(errData?.error || 'Failed to generate words from server');
    }
    const data = await res.json();
    return Array.isArray(data) ? data : [data];
  } catch (error) {
    console.error('AI Word Generation Error:', error);
    return [];
  }
}
