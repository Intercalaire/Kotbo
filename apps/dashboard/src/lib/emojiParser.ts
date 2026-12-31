// ─────────────────────────────────────────────────────────────
// Kotbo Discord Emoji & Markdown Parser
// ─────────────────────────────────────────────────────────────

export function escapeHtml(text: string): string {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Une URL n'est reprise dans un `href` que si son schema est inoffensif.
 * Sans ce filtre, `[clic](javascript:...)` produisait un lien executable, et
 * les blancs intercalaires (`java\nscript:`) suffisaient a contourner un test
 * naif sur le prefixe.
 */
const SAFE_URL_SCHEME = /^(?:https?:\/\/|mailto:|\/(?!\/))/i;

export function safeUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  // eslint-disable-next-line no-control-regex -- Retrait intentionnel des caractères de contrôle ASCII
  const candidate = url.replace(/[\u0000-\u0020\u007f]/g, '');
  return SAFE_URL_SCHEME.test(candidate) ? candidate : null;
}

/** Repère d'un morceau mis à l'abri : caractère à usage privé, absent des textes. */
const SHELTER = '\uE000';

export function parseDiscordEmojisAndMarkdown(text: string | null | undefined): string {
  if (!text) return '';

  // Le HTML déjà produit (code, emojis, liens) et les adresses sont mis à l'abri :
  // les règles de mise en forme y verraient sinon leurs propres signes, et un
  // emoji « :mon_super_emoji: » finissait en balises d'italique dans son `alt`.
  const sheltered: string[] = [];
  const shelter = (html: string) => `${SHELTER}${sheltered.push(html) - 1}${SHELTER}`;

  // 1. Code, en bloc puis en ligne : son contenu ne se met pas en forme
  const raw = text
    .replaceAll(SHELTER, '')
    .replace(/```(\w*)\n?([\s\S]*?)```/g, (_m, lang, code) => shelter(
      `<div class="my-1.5 rounded bg-[#1e1f22] border border-white/5 overflow-hidden">` +
      (lang ? `<div class="px-3 py-1 text-2xs font-mono text-[#72767d] border-b border-white/5 uppercase tracking-wider">${escapeHtml(lang)}</div>` : '') +
      `<pre class="px-3 py-2 font-mono text-xs text-[#e3e5e8] whitespace-pre-wrap leading-relaxed overflow-x-auto">${escapeHtml(code.replace(/\n$/, ''))}</pre></div>`
    ))
    .replace(/`([^`\n]+)`/g, (_m, code) => shelter(
      `<code class="bg-[#1e1f22] px-1.5 py-0.5 rounded font-mono text-xs text-[#e3e5e8] border border-white/5">${escapeHtml(code)}</code>`
    ));

  // 2. Escape HTML for safety
  let html = escapeHtml(raw);

  // 3. Custom emojis
  html = html.replace(/&lt;a?:(\w+):(\d+)&gt;/g, (match, name, id) => {
    const isAnimated = match.startsWith('&lt;a:');
    const ext = isAnimated ? 'gif' : 'webp';
    return shelter(`<img src="https://cdn.discordapp.com/emojis/${id}.${ext}?size=48&quality=lossless" alt=":${name}:" title=":${name}:" class="inline-block h-[1.25em] w-[1.25em] mx-0.5 align-middle" style="vertical-align: -0.2em;" />`);
  });

  // 4. Masked links: [text](url), then bare URLs
  html = html
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, label: string, url: string) => {
      const href = safeUrl(url);
      if (!href) return label;
      return `${shelter(`<a href="${href}" class="text-[#00a8fc] hover:underline" target="_blank" rel="noopener noreferrer">`)}${label}${shelter('</a>')}`;
    })
    .replace(/https?:\/\/[^\s\uE000*|]*[^\s\uE000*|_~).,!?;:]/g, shelter);

  // 5. Spoiler tags: ||text||
  html = html.replace(/\|\|(.*?)\|\|/g, '<span class="bg-[#1e1f22] text-[#1e1f22] hover:text-[#dcddde] rounded px-1 py-0.5 cursor-pointer transition-colors duration-200" title="Spoiler">$1</span>');

  // 6. Headings (Discord supports # ## ### at line start)
  html = html.replace(/^### (.+)$/gm, '<h3 class="text-base font-bold text-white mt-2 mb-1 leading-snug">$1</h3>');
  html = html.replace(/^## (.+)$/gm, '<h2 class="text-lg font-bold text-white mt-2 mb-1 leading-snug">$1</h2>');
  html = html.replace(/^# (.+)$/gm, '<h1 class="text-xl font-bold text-white mt-2 mb-1 leading-snug">$1</h1>');

  // 7. Blockquotes: > text or >>> multiline
  html = html.replace(/^&gt;&gt;&gt; ([\s\S]+)$/gm, '<div class="border-l-4 border-[#4e5058] pl-3 my-1">$1</div>');
  html = html.replace(/^&gt; (.+)$/gm, '<div class="border-l-4 border-[#4e5058] pl-3 my-0.5">$1</div>');

  // 8. Unordered lists: - item or * item
  html = html.replace(/^(?:- |\* )(.+)$/gm, '<div class="flex gap-2 items-start ml-1"><span class="text-[#b5bac1] mt-px select-none">•</span><span>$1</span></div>');

  // 9. Discord markdown formatting (order matters: bold-italic first)
  html = html
    .replace(/\*\*\*(.*?)\*\*\*/g, '<strong class="font-bold text-white"><em class="italic">$1</em></strong>')
    .replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-white">$1</strong>')
    .replace(/__(.*?)__/g, '<u class="underline">$1</u>')
    .replace(/~~(.*?)~~/g, '<del class="line-through opacity-70">$1</del>')
    .replace(/\*(.*?)\*/g, '<em class="italic">$1</em>')
    // Discord laisse « mon_role_vip » tel quel : jamais d'italique à l'intérieur d'un mot.
    .replace(/(?<!\w)_([^\s].*?[^\s])_(?!\w)/g, '<em class="italic">$1</em>');

  // 10. Line breaks
  html = html.replace(/\n/g, '<br />');

  // 11. Tout ce qui était à l'abri revient : un morceau sur deux entre les repères.
  return html.split(SHELTER).map((part, index) => (index % 2 ? sheltered[Number(part)] : part)).join('');
}

export type EmojiSegment =
  | { type: 'text'; value: string }
  | { type: 'emoji'; name: string; url: string };

const CUSTOM_EMOJI_RE = /<(a?):(\w{2,32}):(\d{15,25})>/g;

/**
 * Découpe un texte en portions brutes et emojis personnalisés Discord.
 *
 * Rendu tel quel, un `<:nom:id>` se lit comme du code : l'utilisateur croit son réglage
 * cassé. Le découpage est partagé pour que le composant d'affichage et les endroits qui ne
 * peuvent pas porter d'image - un `<option>`, un `title` - parlent du même format.
 */
export function customEmojiSegments(value: string | null | undefined): EmojiSegment[] {
  const text = value ?? '';
  const out: EmojiSegment[] = [];
  let last = 0;
  CUSTOM_EMOJI_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = CUSTOM_EMOJI_RE.exec(text)) !== null) {
    if (match.index > last) out.push({ type: 'text', value: text.slice(last, match.index) });
    const [, animated, name, id] = match;
    out.push({
      type: 'emoji',
      name,
      // Le CDN sert le GIF animé et le WEBP fixe : demander la mauvaise extension renvoie
      // une image cassée, pas une image figée.
      url: `https://cdn.discordapp.com/emojis/${id}.${animated === 'a' ? 'gif' : 'webp'}?size=48&quality=lossless`,
    });
    last = CUSTOM_EMOJI_RE.lastIndex;
  }
  if (last < text.length) out.push({ type: 'text', value: text.slice(last) });
  return out;
}

/** Texte débarrassé de ses emojis personnalisés, pour les endroits qui ne rendent pas d'image. */
export function stripCustomEmoji(value: string | null | undefined): string {
  return customEmojiSegments(value)
    .map((segment) => (segment.type === 'text' ? segment.value : ''))
    .join('')
    .trim();
}
