const assert = require('node:assert/strict');
const { afterEach, test } = require('node:test');
const { searchTavily } = require('../.server-build/server/tavily.js');
const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
});

function searchPayload(count = 1, host = 'example.org') {
  return {
    results: Array.from({ length: count }, (_, index) => ({
      title: `Interview ${index + 1}`,
      url: `https://${host}/source-${index + 1}`,
      content: 'Search snippets are not source verification.',
      published_date: '2026-01-03',
      score: 0.94 - index * 0.01,
    })),
  };
}

function extractPayload(urls, rawContent) {
  return {
    results: urls.map((url) => ({
      url,
      raw_content: rawContent(url),
      published_date: '2026-01-02',
    })),
    failed_results: [],
  };
}

function makeAnswer(candidate, person, answer = 'Use the source’s practical guidance.') {
  return {
    id: `${person}-${candidate.id}`,
    person,
    profession: 'experienced professional',
    answer,
    answerType: 'paraphrase',
    source: {
      title: candidate.title,
      publisher: candidate.publisher,
      url: candidate.url,
      publishedDate: candidate.publishedDate,
    },
  };
}

test('uses basic Tavily search, extracts original source text, and evaluates candidate experts', async () => {
  const calls = [];
  global.fetch = async (url, options) => {
    const body = JSON.parse(options.body);
    calls.push({ url, body });
    const payload = url.endsWith('/search')
      ? searchPayload()
      : extractPayload(body.urls, () => 'Charlie Munger is an investor and author. He explains how to think about risk.');
    return new Response(JSON.stringify(payload), { status: 200 });
  };

  const evaluated = [];
  const evaluate = async (query, context, candidates, key) => {
    evaluated.push({ query, context, candidates, key });
    return makeAnswer(candidates[0], 'Charlie Munger');
  };
  const response = await searchTavily(
    'How do great investors think about risk?',
    'server-only-tavily-key',
    'server-only-gemini-key',
    undefined,
    evaluate,
  );

  assert.equal(response.answer.person, 'Charlie Munger');
  assert.equal(response.answer.answerType, 'paraphrase');
  assert.equal(evaluated.length, 1);
  assert.equal(evaluated[0].key, 'server-only-gemini-key');
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, 'https://api.tavily.com/search');
  assert.equal(calls[0].body.query, 'How do great investors think about risk? experienced professional practitioner expert practical guidance instructional material advice interview article');
  assert.equal(calls[0].body.api_key, 'server-only-tavily-key');
  assert.equal(calls[0].body.include_answer, false);
  assert.equal(calls[0].body.include_raw_content, false);
  assert.equal(calls[0].body.search_depth, 'basic');
  assert.equal(calls[0].body.max_results, 8);
  assert.equal(calls[1].url, 'https://api.tavily.com/extract');
  assert.deepEqual(calls[1].body.urls, ['https://example.org/source-1']);
  assert.equal(calls[1].body.extract_depth, 'advanced');
  assert.equal(calls[1].body.format, 'text');
});

test('extracts and evaluates remaining candidates when the initial sources have no credible answer', async () => {
  const calls = [];
  const results = searchPayload(8, 'soil.example').results;
  global.fetch = async (url, options) => {
    const body = JSON.parse(options.body);
    calls.push({ url, body });
    if (url.endsWith('/search')) return new Response(JSON.stringify({ results }), { status: 200 });
    const rawContent = (sourceUrl) => sourceUrl.endsWith('source-8')
      ? 'Test Person is an experienced soil scientist. Improve soil health by adding organic matter and keeping the ground covered.'
      : 'This source has no useful advice or verified expertise.';
    return new Response(JSON.stringify(extractPayload(body.urls, rawContent)), { status: 200 });
  };

  let evaluationCount = 0;
  const evaluate = async (_query, _context, candidates) => {
    evaluationCount += 1;
    const candidate = candidates.find((item) => item.url === 'https://soil.example/source-8');
    return candidate ? makeAnswer(candidate, 'Test Person') : null;
  };
  const response = await searchTavily(
    'How can I improve soil health?',
    'server-only-tavily-key',
    'server-only-gemini-key',
    undefined,
    evaluate,
  );

  assert.equal(response.answer.person, 'Test Person');
  assert.equal(response.answer.source.url, 'https://soil.example/source-8');
  assert.equal(calls.length, 3);
  assert.equal(evaluationCount, 2);
  assert.deepEqual(calls[1].body.urls, results.slice(0, 5).map((result) => result.url));
  assert.deepEqual(calls[2].body.urls, results.slice(5).map((result) => result.url));
});

test('reuses verified source text and cached answers for conversational follow-ups', async () => {
  const calls = [];
  global.fetch = async (url, options) => {
    const body = JSON.parse(options.body);
    calls.push({ url, body });
    const payload = url.endsWith('/search')
      ? searchPayload(1, 'culinary.example')
      : extractPayload(body.urls, () => 'Chef Ana Rivera is a professional chef. Start chicken bones in cold water and bring them to a gentle simmer.');
    return new Response(JSON.stringify(payload), { status: 200 });
  };

  let evaluationCount = 0;
  const evaluate = async (_query, context, candidates) => {
    evaluationCount += 1;
    if (evaluationCount === 2) assert.match(context, /gentle simmer/);
    return makeAnswer(candidates[0], 'Chef Ana Rivera');
  };
  const initial = await searchTavily(
    'How do I make great chicken broth?',
    'server-only-tavily-key',
    'server-only-gemini-key',
    undefined,
    evaluate,
  );
  const cached = await searchTavily(
    'How do I make great chicken broth?',
    'server-only-tavily-key',
    'server-only-gemini-key',
    undefined,
    evaluate,
  );
  const followUp = await searchTavily(
    'Should I roast these bones first?',
    'server-only-tavily-key',
    'server-only-gemini-key',
    'User: How do I make great chicken broth?\nAssistant: Chef Ana Rivera explains that cold water and a gentle simmer help make broth.',
    evaluate,
  );

  assert.equal(initial.answer.person, 'Chef Ana Rivera');
  assert.equal(cached.answer.person, 'Chef Ana Rivera');
  assert.equal(followUp.answer.person, 'Chef Ana Rivera');
  assert.equal(calls.length, 2);
  assert.equal(evaluationCount, 2);
});

test('surfaces Tavily rate limits and exhausted credits', async () => {
  global.fetch = async () => new Response('{}', { status: 429 });
  await assert.rejects(
    () => searchTavily('How do I grow tomatoes?', 'tavily-key', 'gemini-key'),
    /rate limit/i,
  );
  global.fetch = async () => new Response('{}', { status: 402 });
  await assert.rejects(
    () => searchTavily('How do I build a habit?', 'tavily-key', 'gemini-key'),
    /credits are exhausted/i,
  );
});
