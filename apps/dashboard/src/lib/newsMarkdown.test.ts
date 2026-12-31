import { describe, expect, test } from 'bun:test';
import { newsMarkdownHtml } from './newsMarkdown';

describe('aperçu d\'une actualité', () => {
  test('une citation est rendue, comme sur Discord', () => {
    const html = newsMarkdownHtml('> Une citation');
    expect(html).toMatch(/<blockquote[^>]*>Une citation<\/blockquote>/);
    expect(html).not.toContain('&gt;');
  });

  test('titres, gras, listes et liens restent rendus', () => {
    expect(newsMarkdownHtml('## Titre')).toMatch(/<h4[^>]*>Titre<\/h4>/);
    expect(newsMarkdownHtml('**gras**')).toMatch(/<strong[^>]*>gras<\/strong>/);
    expect(newsMarkdownHtml('- point')).toMatch(/<li[^>]*>point<\/li>/);
    expect(newsMarkdownHtml('[ici](https://exemple.fr)')).toContain('href="https://exemple.fr"');
  });

  test('le HTML saisi n\'est jamais interprété', () => {
    expect(newsMarkdownHtml('<img src=x>')).toBe('&lt;img src=x&gt;');
    expect(newsMarkdownHtml('[clic](javascript:alert(1))')).not.toContain('<a ');
  });
});
