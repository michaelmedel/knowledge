const assert = require('node:assert/strict');
const { test } = require('node:test');
const { verifyExpertSelection } = require('../.server-build/server/gemini.js');

const candidate = {
  id: 'source-1',
  title: 'Chicken Stock Technique',
  publisher: 'culinary.example',
  url: 'https://culinary.example/chicken-stock',
  publishedDate: '2026-03-10',
  rawContent: 'Chef Ana Rivera is a professional chef and recipe developer. Start chicken bones in cold water and bring the pot slowly to a gentle simmer. Keep the broth below a rolling boil to preserve a clear texture.',
};

function paraphraseSelection(overrides = {}) {
  return {
    selected_source_id: candidate.id,
    person_name: 'Ana Rivera',
    identity_evidence: 'Chef Ana Rivera is a professional chef and recipe developer.',
    expertise: 'professional chef and recipe developer',
    expertise_evidence: 'Chef Ana Rivera is a professional chef and recipe developer.',
    answer: 'Start the bones in cold water, bring the pot slowly to a gentle simmer, and avoid a rolling boil.',
    answer_type: 'paraphrase',
    answer_evidence: [
      'Start chicken bones in cold water and bring the pot slowly to a gentle simmer.',
      'Keep the broth below a rolling boil to preserve a clear texture.',
    ],
    source_is_sufficient: true,
    ...overrides,
  };
}

test('accepts a practical paraphrase only when expert identity, expertise, and evidence are in the source', () => {
  const answer = verifyExpertSelection(paraphraseSelection(), candidate);

  assert.equal(answer.person, 'Ana Rivera');
  assert.equal(answer.profession, 'professional chef and recipe developer');
  assert.equal(answer.answerType, 'paraphrase');
  assert.equal(answer.answer, 'Start the bones in cold water, bring the pot slowly to a gentle simmer, and avoid a rolling boil.');
  assert.equal(answer.source.url, candidate.url);
  assert.equal(answer.sourceDocument.title, candidate.title);
  assert.match(answer.sourceDocument.content, /Start chicken bones/);
  assert.equal(answer.sourceDocument.truncated, false);
});

test('rejects fabricated credentials and answer evidence absent from the source', () => {
  const fabricatedCredentials = verifyExpertSelection(
    paraphraseSelection({ expertise: 'Michelin-starred chef' }),
    candidate,
  );
  const unsupportedEvidence = verifyExpertSelection(
    paraphraseSelection({ answer_evidence: ['Add saffron for a richer broth.'] }),
    candidate,
  );

  assert.equal(fabricatedCredentials, null);
  assert.equal(unsupportedEvidence, null);
});

test('accepts a direct quotation only when its wording appears in the retrieved source', () => {
  const exactQuote = 'Keep the broth below a rolling boil to preserve a clear texture.';
  const valid = verifyExpertSelection(
    paraphraseSelection({
      answer: exactQuote,
      answer_type: 'quotation',
      answer_evidence: [exactQuote],
    }),
    candidate,
  );
  const altered = verifyExpertSelection(
    paraphraseSelection({
      answer: 'Never let the broth boil or it will turn cloudy.',
      answer_type: 'quotation',
      answer_evidence: [exactQuote],
    }),
    candidate,
  );
  const changedCase = verifyExpertSelection(
    paraphraseSelection({
      answer: exactQuote.toLocaleLowerCase(),
      answer_type: 'quotation',
      answer_evidence: [exactQuote],
    }),
    candidate,
  );

  assert.equal(valid.answerType, 'quotation');
  assert.equal(altered, null);
  assert.equal(changedCase, null);
});

test('includes complete practical details only when each detail is evidenced by the source', () => {
  const complete = {
    summary: 'Start bones in cold water and simmer gently.',
    ingredients: [
      { text: 'Chicken bones', evidence: 'Start chicken bones in cold water' },
    ],
    instructions: [
      { text: 'Bring the pot to a gentle simmer and avoid a rolling boil.', evidence: 'bring the pot slowly to a gentle simmer. Keep the broth below a rolling boil' },
    ],
    tips: [],
    cautions: [
      { text: 'Avoid a rolling boil.', evidence: 'Keep the broth below a rolling boil' },
    ],
    timing: [],
    missing_information: ['Exact cooking time', 'Temperature'],
  };
  const valid = verifyExpertSelection(
    paraphraseSelection({
      answer_format: 'recipe',
      complete_answer: complete,
    }),
    candidate,
  );
  const unsupported = verifyExpertSelection(
    paraphraseSelection({
      answer_format: 'recipe',
      complete_answer: {
        ...complete,
        ingredients: [
          { text: 'Saffron', evidence: 'Add saffron for a rich broth.' },
        ],
      },
    }),
    candidate,
  );

  assert.equal(valid.completeAnswer.format, 'recipe');
  assert.equal(valid.completeAnswer.instructions[0].evidence.length > 0, true);
  assert.deepEqual(valid.completeAnswer.missingInformation, ['Exact cooking time', 'Temperature']);
  assert.equal(unsupported.completeAnswer, undefined);
});

test('rejects an otherwise valid selection when the source is marked insufficient', () => {
  const insufficient = verifyExpertSelection(
    paraphraseSelection({ source_is_sufficient: false }),
    candidate,
  );

  assert.equal(insufficient, null);
});
