import { escapeHtml, safeUrl } from './emojiParser';

/** Aperçu d'une actualité, tel qu'elle se lira sur Discord. Le texte est échappé d'abord. */
export function newsMarkdownHtml(text: string): string {
  return escapeHtml(text)
    // Headers
    .replace(/^### (.*$)/gim, '<h5 class="text-sm font-semibold text-primary mt-4 mb-2">$1</h5>')
    .replace(/^## (.*$)/gim, '<h4 class="text-base font-semibold text-on-surface mt-6 mb-3 border-b border-outline-variant/20 pb-1">$1</h4>')
    .replace(/^# (.*$)/gim, '<h3 class="text-xl font-semibold text-on-surface mt-8 mb-4">$1</h3>')
    // Bold & Italic
    .replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-primary">$1</strong>')
    .replace(/\*(.*?)\*/g, '<em class="italic">$1</em>')
    // Links
    .replace(/\[(.*?)\]\((.*?)\)/g, (_match, label: string, url: string) => {
      const href = safeUrl(url);
      if (!href) return label;
      return `<a href="${href}" target="_blank" rel="noopener noreferrer" class="text-primary hover:underline font-bold">${label}</a>`;
    })
    // Blockquotes : le chevron est déjà échappé
    .replace(/^&gt; (.*$)/gim, '<blockquote class="border-l-4 border-primary/30 pl-4 py-1 my-2 bg-primary/5 rounded-r-lg italic text-sm text-on-surface-variant">$1</blockquote>')
    // List items
    .replace(/^- (.*$)/gim, '<li class="ml-4 list-disc text-sm text-on-surface-variant">$1</li>')
    // Line breaks
    .replace(/\n/g, '<br/>');
}
