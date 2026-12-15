import questionTypes from './questionTypes/QuestionType';

type UncheckedQuestion = {
  key?: unknown;
  label?: unknown;
  type?: {key: string};
  options?: string[];
  optionImages?: object;
  show?: unknown;
  output?: unknown;
  value?: unknown;
};

const isFunction = (value: unknown) => typeof value === 'function';

const optionsOf = (question: UncheckedQuestion): string[] =>
  question.type === questionTypes.boolean
    ? ['yes', 'no']
    : question.options || [];

const problemsInQuestion = (question: UncheckedQuestion): string[] => {
  if (!question.key) {
    return [`Question does not have key - ${JSON.stringify(question)}`];
  }
  const problems: string[] = [];
  const check = (ok: boolean, problem: string) => {
    if (!ok) problems.push(`Question ${question.key} ${problem}`);
  };
  const {type} = question;
  const isChoice =
    type === questionTypes.singleChoice || type === questionTypes.multichoice;
  const options = optionsOf(question);

  check(!!question.label, 'should have a label');
  check(
    Object.values(questionTypes).some(known => known === type),
    'should have a type from questionTypes',
  );
  check(isFunction(question.show), 'does not have the show function');
  check(isFunction(question.output), 'does not have the output function');
  check(!isChoice || options.length > 0, 'should have options');
  check(
    type !== questionTypes.information || isFunction(question.value),
    'does not have the value function',
  );
  Object.keys(question.optionImages || {}).forEach(option =>
    check(options.includes(option), `has an image for unknown option ${option}`),
  );
  return problems;
};

const findProblems = (questions: UncheckedQuestion[]): string[] => {
  const keys = questions.map(question => question.key);
  const duplicates = keys.filter((key, index) => keys.indexOf(key) !== index);
  return [
    ...questions.flatMap(problemsInQuestion),
    ...duplicates.map(key => `Duplicate question key ${key}`),
  ];
};

// Runs during startup and logs to the console, for debugging new questions.
// questionRules.test.ts fails the build on the same problems.
const validate = (questions: UncheckedQuestion[]) =>
  findProblems(questions).forEach(problem => console.error(problem));

export {validate, findProblems, optionsOf};
