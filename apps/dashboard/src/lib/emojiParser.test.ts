import { describe, expect, test } from 'bun:test';
import { parseDiscordEmojisAndMarkdown as render } from './emojiParser';

describe('texte Discord rendu en HTML', () => {
  test('un emoji au nom à plusieurs tirets bas garde ses attributs intacts', () => {
    const html = render('<:mon_super_emoji:123456789012345678>');
    expect(html).toContain('alt=":mon_super_emoji:"');
    expect(html).toContain('title=":mon_super_emoji:"');
    expect(html).not.toContain('<em');
  });

  test('un code en ligne montre le texte tel quel', () => {
    const html = render('`**gras** _italique_ <b>`');
    expect(html).toContain('>**gras** _italique_ &lt;b&gt;</code>');
    expect(html).not.toContain('<strong');
    expect(html).not.toContain('<em');
  });

  test('une adresse n\'est pas mise en italique, nue ou dans un lien', () => {
    expect(render('https://exemple.fr/mon_beau_salon')).toBe('https://exemple.fr/mon_beau_salon');
    expect(render('[ici](https://exemple.fr/mon_beau_salon)')).toContain('href="https://exemple.fr/mon_beau_salon"');
  });

  test('la mise en forme autour d\'une adresse ou d\'un emoji reste rendue', () => {
    expect(render('**https://exemple.fr/a_b_c**')).toMatch(/<strong[^>]*>https:\/\/exemple\.fr\/a_b_c<\/strong>/);
    expect(render('_salut <:a_b_c:123456789012345678>_')).toMatch(/^<em class="italic">salut <img /);
    expect(render('[**ici**](https://exemple.fr)')).toMatch(/<a [^>]*><strong[^>]*>ici<\/strong><\/a>/);
  });

  test('les tirets bas à l\'intérieur d\'un mot ne sont pas de l\'italique, comme sur Discord', () => {
    expect(render('mon_role_vip')).toBe('mon_role_vip');
  });

  test('un bloc de code garde les signes que le remplacement interpréterait', () => {
    expect(render('```\nprix $& $1\n```')).toContain('prix $&amp; $1');
  });

  test('un lien dangereux ne rend que son texte', () => {
    expect(render('[clic](javascript:alert(1))')).not.toContain('<a ');
  });

  test('un repère glissé dans le texte ne fait rien réapparaître', () => {
    expect(render('\uE0000\uE000')).toBe('0');
  });
});
