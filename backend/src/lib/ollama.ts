export class OllamaError extends Error {}

export async function readImageWithOllama<T>(
  prompt: string,
  imageBase64: string,
  jsonSchema: object,
  parse: (content: string) => T,
): Promise<T> {
  const baseUrl = process.env.OLLAMA_URL ?? 'http://localhost:11434';
  const model = process.env.OLLAMA_VISION_MODEL ?? 'qwen3-vl:8b-instruct';
  const apiKey = process.env.OLLAMA_API_KEY;

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        model,
        stream: false,
        think: false,
        format: jsonSchema,
        options: { temperature: 0 },
        messages: [{ role: 'user', content: prompt, images: [imageBase64] }],
      }),
    });
  } catch (error) {
    throw new OllamaError(`Ollama is not reachable at ${baseUrl}`, { cause: error });
  }

  if (!response.ok) {
    throw new OllamaError(`Ollama returned ${response.status}: ${await response.text()}`);
  }

  const body = (await response.json()) as { message?: { content?: string } };
  try {
    return parse(body.message?.content ?? '');
  } catch (error) {
    throw new OllamaError('Ollama returned unreadable output', { cause: error });
  }
}
