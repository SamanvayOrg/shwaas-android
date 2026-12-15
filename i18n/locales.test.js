import fs from 'fs';
import path from 'path';
import untranslatedKeys from './untranslatedKeys.json';

// Reads the folder, so a new locale is checked without being listed here.
const localesDir = path.join(__dirname, 'locales');
const readLocale = locale =>
  JSON.parse(
    fs.readFileSync(path.join(localesDir, locale, 'translation.json'), 'utf8'),
  );
const locales = fs.readdirSync(localesDir).filter(name => !name.startsWith('.'));
const englishKeys = Object.keys(readLocale('en')).sort();

describe.each(locales)('locale %s', locale => {
  const translations = readLocale(locale);

  it('has the same keys as English', () => {
    expect(Object.keys(translations).sort()).toEqual(englishKeys);
  });

  // untranslatedKeys.json lists the text that was already blank when this check
  // was added. Remove keys from it as they are translated; do not add to it.
  it('has no blank text beyond the known untranslated keys', () => {
    const blank = Object.keys(translations).filter(key => !translations[key].trim());
    expect(blank.sort()).toEqual([...(untranslatedKeys[locale] || [])].sort());
  });
});
