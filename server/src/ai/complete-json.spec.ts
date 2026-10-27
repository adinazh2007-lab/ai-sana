import { completeJson, parseJsonLoose } from './complete-json';
import { LlmProvider } from './llm-provider';

interface Payload {
  value: string;
}

/** Провайдер-дублёр: отдаёт заранее заданную последовательность ответов/ошибок. */
class ScriptedProvider extends LlmProvider {
  readonly name = 'scripted';
  private index = 0;

  constructor(private readonly script: (string | Error)[]) {
    super();
  }

  async complete(): Promise<string> {
    const next = this.script[this.index];
    this.index += 1;
    if (next instanceof Error) throw next;
    return next;
  }
}

describe('parseJsonLoose', () => {
  it('parse_json_loose_strips_markdown_fence', () => {
    const raw = '```json\n{"value":"ok"}\n```';
    expect(parseJsonLoose<Payload>(raw)).toEqual({ value: 'ok' });
  });

  it('parse_json_loose_parses_plain_json', () => {
    const raw = '{"value":"ok"}';
    expect(parseJsonLoose<Payload>(raw)).toEqual({ value: 'ok' });
  });

  it('parse_json_loose_rejects_garbage', () => {
    expect(() => parseJsonLoose<Payload>('не json вообще')).toThrow();
  });
});

describe('completeJson', () => {
  const fallback: Payload = { value: 'fallback' };

  it('complete_json_returns_ai_source_on_valid_response', async () => {
    const provider = new ScriptedProvider(['{"value":"from-ai"}']);
    const [result, source] = await completeJson<Payload>(
      provider,
      'sys',
      'user',
      fallback,
    );
    expect(source).toBe('ai');
    expect(result).toEqual({ value: 'from-ai' });
  });

  it('complete_json_retries_once_then_succeeds', async () => {
    const provider = new ScriptedProvider([
      'не json',
      '{"value":"second-try"}',
    ]);
    const [result, source] = await completeJson<Payload>(
      provider,
      'sys',
      'user',
      fallback,
    );
    expect(source).toBe('ai');
    expect(result).toEqual({ value: 'second-try' });
  });

  it('complete_json_falls_back_after_two_bad_responses', async () => {
    const provider = new ScriptedProvider(['не json', 'снова не json']);
    const [result, source] = await completeJson<Payload>(
      provider,
      'sys',
      'user',
      fallback,
    );
    expect(source).toBe('fallback');
    expect(result).toEqual(fallback);
  });

  it('falls back when the provider throws instead of returning bad text', async () => {
    const provider = new ScriptedProvider([
      new Error('network error'),
      new Error('network error'),
    ]);
    const [result, source] = await completeJson<Payload>(
      provider,
      'sys',
      'user',
      fallback,
    );
    expect(source).toBe('fallback');
    expect(result).toEqual(fallback);
  });
});
