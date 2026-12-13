import React from 'react';

/**
 * Parses inline Markdown tokens: **bold**, `code`, *italic*, and [links](url).
 * Enforces safe link protocols (http, https, mailto).
 */
export const renderInline = (text: string): React.ReactNode[] => {
  const nodes: React.ReactNode[] = [];
  let i = 0;
  const len = text.length;

  while (i < len) {
    // Bold: **text**
    if (text.startsWith('**', i)) {
      const end = text.indexOf('**', i + 2);
      if (end !== -1) {
        const boldText = text.slice(i + 2, end);
        nodes.push(
          <strong key={`b-${i}`} className="font-semibold text-slate-900">
            {renderInline(boldText)}
          </strong>
        );
        i = end + 2;
        continue;
      }
    }

    // Inline code: `code`
    if (text[i] === '`') {
      const end = text.indexOf('`', i + 1);
      if (end !== -1) {
        const codeText = text.slice(i + 1, end);
        nodes.push(
          <code
            key={`c-${i}`}
            className="px-1.5 py-0.5 rounded-md bg-slate-100 text-emerald-800 text-[11px] font-mono border border-slate-200/80"
          >
            {codeText}
          </code>
        );
        i = end + 1;
        continue;
      }
    }

    // Italic: *text* (when not part of **)
    if (text[i] === '*' && !text.startsWith('**', i)) {
      const end = text.indexOf('*', i + 1);
      if (end !== -1 && !text.startsWith('**', end)) {
        const italicText = text.slice(i + 1, end);
        nodes.push(
          <em key={`em-${i}`} className="italic text-slate-600">
            {renderInline(italicText)}
          </em>
        );
        i = end + 1;
        continue;
      }
    }

    // Link: [label](url)
    if (text[i] === '[') {
      const closeBracket = text.indexOf(']', i + 1);
      if (closeBracket !== -1 && text[closeBracket + 1] === '(') {
        const closeParen = text.indexOf(')', closeBracket + 2);
        if (closeParen !== -1) {
          const label = text.slice(i + 1, closeBracket);
          const url = text.slice(closeBracket + 2, closeParen).trim();
          const isSafeUrl = /^(https?:|mailto:)/i.test(url);
          if (isSafeUrl) {
            nodes.push(
              <a
                key={`a-${i}`}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-600 hover:text-emerald-700 underline font-medium"
              >
                {label}
              </a>
            );
          } else {
            nodes.push(
              <span key={`unsafe-link-${i}`} className="text-slate-700 font-medium">
                {label}
              </span>
            );
          }
          i = closeParen + 1;
          continue;
        }
      }
    }

    // Regular text segment until next markdown token
    let nextSpecial = len;
    for (let j = i + 1; j < len; j++) {
      if (
        text.startsWith('**', j) ||
        text[j] === '`' ||
        (text[j] === '*' && !text.startsWith('**', j)) ||
        (text[j] === '[' && text.indexOf(']', j) !== -1)
      ) {
        nextSpecial = j;
        break;
      }
    }

    nodes.push(text.slice(i, nextSpecial));
    i = nextSpecial;
  }

  return nodes;
};
