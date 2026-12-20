import fs from 'fs';
import path from 'path';
import nutritionHtml from './nutritionHtml';

describe('nutrition calculator HTML', () => {
  it('is in sync with assets/nutrition/nutrition-calculator.html', () => {
    const source = fs.readFileSync(
      path.join(__dirname, '../../assets/nutrition/nutrition-calculator.html'),
      'utf8',
    );
    // If this fails, run "npm run build:nutrition".
    expect(nutritionHtml).toBe(source);
  });

  it('supports being embedded in the app', () => {
    expect(nutritionHtml).toContain('window.EMBEDDED');
    expect(nutritionHtml).toContain('ReactNativeWebView');
  });
});
