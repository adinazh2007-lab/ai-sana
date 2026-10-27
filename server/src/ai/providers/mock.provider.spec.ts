import { MockProvider } from './mock.provider';

describe('MockProvider', () => {
  it('returns mockResponse verbatim, ignoring the prompts', async () => {
    const provider = new MockProvider();
    const result = await provider.complete({
      systemPrompt: 'system',
      userPrompt: 'user',
      mockResponse: '{"items":[]}',
      jsonMode: true,
    });
    expect(result).toBe('{"items":[]}');
  });

  it('exposes its name as "mock"', () => {
    expect(new MockProvider().name).toBe('mock');
  });
});
