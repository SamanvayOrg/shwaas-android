import commonQuestions from './questions/common/commonQuestions';
import adultQuestions from './questions/adult/adultQuestions';
import childQuestions from './questions/child/childQuestions';
import adultRecommendationType from './recommendations/adultRecommendationType';
import childRecommendationType from './recommendations/childRecommendationType';
import {removeAnswersNotInQuestionList, visibleQuestions} from './questionModel';
import {outputWeight} from './questions/utils';
import {findProblems, optionsOf} from './validation';
import en from '../i18n/locales/en/translation.json';

// Bugs that existed when these rules were added. Each is expected to fail: once
// the question is fixed, its test fails until the entry is removed from here.
// Do not add entries for new questions. Fixes can change a patient's
// recommendation, so they need clinical review.
const KNOWN_BAD_OUTPUT = [
  'adult: comorbidities',
  'adult: rbs',
  'adult: sickleDiseaseStatus',
  'adult: otherAilments',
  'child: assessUndernutrition',
];
const KNOWN_UNREACHABLE = ['adult: asthmaStatus'];
const KNOWN_WITHOUT_TEXT: Record<string, string[]> = {
  'adult: systolic': ['mmHg', 'highSystolicRed'],
};

type Form = Record<string, any>;
type AnyQuestion = Record<string, any>;

const flows: {name: string; questions: AnyQuestion[]; ages: number[]}[] = [
  {
    name: 'adult',
    questions: [...commonQuestions, ...adultQuestions],
    ages: [145, 400, 900],
  },
  {
    name: 'child',
    questions: [...commonQuestions, ...childQuestions],
    ages: [0, 1, 2, 6, 12, 24, 60, 61, 120, 121, 144],
  },
];

const numbers = [0, 1, 5, 10, 12, 15, 20, 25, 30, 40, 60, 75, 91, 94, 99, 120, 165, 200];

const sampleAnswers = (question: AnyQuestion, form: Form, ages: number[]): any[] => {
  const {type} = question;
  if (type.isAge) return ages;
  if (type.isBoolean) return [true, false];
  if (type.isSingleChoice) return question.options;
  // Selecting an option and clearing it again leaves an empty list.
  if (type.isMultiChoice)
    return [[], ...question.options.map((o: string) => [o]), question.options];
  if (type.isNumeric || type.isBreathCount) return numbers;
  if (type.isInformation) return [question.value(form)];
  return [];
};

// Seeded, so a failure is reproducible.
const randomFrom = (seed: number) => () => {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
};

// Answers the questionnaire many times over. At each visible question it records
// the output of every sample answer, then continues with one of them.
const exploreFlow = ({ages}: (typeof flows)[number]) => {
  const random = randomFrom(20261215);
  const outputs: Record<string, any[]> = {};
  for (let run = 0; run < 400; run++) {
    let form: Form = {};
    const asked = new Set<string>();
    for (;;) {
      const question = (visibleQuestions(form) as AnyQuestion[]).find(
        q => !asked.has(q.key),
      );
      if (!question) break;
      asked.add(question.key);
      outputs[question.key] = outputs[question.key] || [];
      const answers = sampleAnswers(question, form, ages);
      answers.forEach(answer =>
        outputs[question.key].push(
          question.output({...form, [question.key]: answer}),
        ),
      );
      if (answers.length > 0) {
        const answer = answers[Math.floor(random() * answers.length)];
        form = removeAnswersNotInQuestionList({...form, [question.key]: answer});
      }
    }
  }
  return outputs;
};

const translations: Record<string, string> = en;
const untranslated = (keys: any[]) =>
  [...new Set(keys)].filter(
    key => typeof key === 'string' && !translations[key]?.trim(),
  );

describe.each(flows)('$name questions', flow => {
  const {name, questions} = flow;
  const outputs = exploreFlow(flow);
  const testUnless = (known: string[], key: string) =>
    known.includes(`${name}: ${key}`) ? it.failing : it;

  it('are well formed and have unique keys', () => {
    expect(findProblems(questions)).toEqual([]);
  });

  questions.forEach(question => {
    const {key} = question;

    it(`${key} has English text for everything it displays`, () => {
      const messages = (outputs[key] || []).map(output => output?.message);
      const displayed = [
        key,
        question.label,
        question.helpText,
        question.unit,
        ...optionsOf(question),
        ...messages,
      ];
      expect(untranslated(displayed)).toEqual(
        KNOWN_WITHOUT_TEXT[`${name}: ${key}`] || [],
      );
    });

    testUnless(KNOWN_UNREACHABLE, key)(`${key} can be reached`, () => {
      expect(Object.keys(outputs)).toContain(key);
    });

    testUnless(KNOWN_BAD_OUTPUT, key)(`${key} outputs a valid weight for every answer`, () => {
      const weights = (outputs[key] || []).map(output => output?.weight);
      const invalid = weights.filter(
        weight => !Object.values(outputWeight).includes(weight),
      );
      // toEqual would treat [undefined] as equal to [].
      expect([...new Set(invalid)]).toStrictEqual([]);
    });
  });
});

describe('recommendations', () => {
  it.each([
    ['adult', adultRecommendationType],
    ['child', childRecommendationType],
  ])('%s recommendations have English text', (_name, types) => {
    const keys = Object.values(types).flatMap(type => [
      type.shortMessageKey,
      type.startingMessageKey,
      type.nextSteps,
    ]);
    expect(untranslated(keys)).toEqual([]);
  });
});
