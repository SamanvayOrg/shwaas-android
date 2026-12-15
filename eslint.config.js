const {defineConfig, globalIgnores} = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

// Matches "@/folder", "@/folder/x", "../folder" and "../../folder/x".
const folders = (...names) => `^(@/|(\\.\\./)+)(${names.join('|')})(/|$)`;

const UI_PACKAGES = '^(react|react-dom|react-native|expo|jotai|react-i18next)([-/].*)?$';
const QUESTION_MODEL = '^(@/|(\\.\\./)+)domain/questionModel$';

const restrictImports = patterns => ({
  'no-restricted-imports': ['error', {patterns}],
});

const formAtomWrites = {
  selector:
    'CallExpression[callee.name=/^(useAtom|useSetAtom)$/][arguments.0.name=/^(formAtom|currentQuestionKeyAtom)$/]',
  message:
    'Change the form through an action atom in atoms/form.ts. Read these atoms with useAtomValue.',
};

module.exports = defineConfig([
  globalIgnores(['android/', 'ios/', 'dist/', '.expo/', 'coverage/']),
  expoConfig,
  {
    // Conventions used throughout this repo: "export default (...) =>" components
    // and "<Question>{...}" in question modules.
    files: ['**/*.{ts,tsx}'],
    rules: {
      'react/display-name': 'off',
      '@typescript-eslint/consistent-type-assertions': 'off',
    },
  },
  {
    files: ['scripts/**/*.js', '**/*.test.js'],
    languageOptions: {
      globals: {
        __dirname: 'readonly',
        describe: 'readonly',
        expect: 'readonly',
        it: 'readonly',
      },
    },
  },
  {
    files: ['domain/**/*.{ts,tsx}'],
    // Tests may read the translation files.
    ignores: ['**/*.test.ts'],
    rules: restrictImports([
      {
        regex: UI_PACKAGES,
        message: 'domain/ holds clinical logic and must not depend on UI or state libraries.',
      },
      {
        regex: folders('atoms', 'components', 'app', 'hooks', 'i18n'),
        message: 'domain/ must not depend on other layers of the app.',
      },
    ]),
  },
  {
    files: ['atoms/**/*.{ts,tsx}'],
    rules: restrictImports([
      {
        regex: folders('components', 'app', 'hooks', 'i18n'),
        message: 'atoms/ may depend on domain/ only.',
      },
    ]),
  },
  {
    files: ['components/**/*.{ts,tsx}', 'hooks/**/*.{ts,tsx}'],
    rules: restrictImports([
      {
        regex: folders('app'),
        message: 'Screens import components, so components must not import screens.',
      },
      {
        regex: QUESTION_MODEL,
        allowImportNames: ['visibleQuestions'],
        message:
          'Components may only read visibleQuestions. Navigation and answers go through atoms/form.ts.',
      },
    ]),
  },
  {
    files: ['app/**/*.{ts,tsx}'],
    rules: restrictImports([
      {
        regex: QUESTION_MODEL,
        importNames: ['removeAnswersNotInQuestionList', 'constructRecommendation'],
        message: 'These are internal to the form atoms and the question model.',
      },
    ]),
  },
  {
    files: ['app/**/*.{ts,tsx}', 'components/**/*.{ts,tsx}', 'hooks/**/*.{ts,tsx}'],
    rules: {'no-restricted-syntax': ['error', formAtomWrites]},
  },
]);
