import { describe, expect, it } from 'vitest';
import { renderMarkdown, safeLink } from '../../src/lib/markdown';

describe('renderMarkdown', () => {
  it('shows HTML as text', () => {
    const html = renderMarkdown('Hallo <img src=x onerror=alert(1)>\n\n<script>alert(1)</script>', 'de');
    expect(html).not.toMatch(/<(img|script)/);
    expect(html).toContain('&lt;script&gt;');
  });
  it('drops links that run code and images from elsewhere', () => {
    expect(renderMarkdown('[a](javascript:alert(1)) [b](//evil.example)', 'de')).not.toContain('<a');
    expect(renderMarkdown('![Bild](https://evil.example/a.png)', 'de')).not.toContain('<img');
  });
  it('escapes quotes in addresses and descriptions', () => {
    const url = `/api/v1/public/website/images/${'0'.repeat(8)}-0000-7000-8000-${'0'.repeat(12)}/${'a'.repeat(64)}`;
    expect(renderMarkdown(`![x" onload="y](${url})`, 'de')).toContain('alt="x&quot; onload=&quot;y"');
  });
  it('leads to the English page and keeps one h1 per page', () => {
    expect(renderMarkdown('# Titel\n\n[Laser](/geraete/muse-a3)', 'en')).toBe(
      '<h2>Titel</h2>\n<p><a href="/en/equipment/muse-a3" rel="noopener">Laser</a></p>\n',
    );
  });
});
it('safeLink accepts web, mail and own addresses only', () => {
  expect(safeLink('mailto:a@example.org', 'de')).toBe('mailto:a@example.org');
  for (const url of ['data:text/html,x', '/\\evil.example', '//evil.example', 'foo'])
    expect(safeLink(url, 'de')).toBeNull();
});
