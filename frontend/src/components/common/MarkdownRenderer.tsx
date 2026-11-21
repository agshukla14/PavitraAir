import React from 'react';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

/**
 * Clean, lightweight, zero-dependency Markdown parser & renderer.
 * Handles headings, tables, ordered/unordered lists, blockquotes, code blocks,
 * bold, italic, inline code, and links with emerald/slate typography.
 */
export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  className = '',
}) => {
  if (!content) return null;

  // Render inline tokens (bold, italic, code, links, etc.)
  const renderInline = (text: string): React.ReactNode[] => {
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
            const url = text.slice(closeBracket + 2, closeParen);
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
            i = closeParen + 1;
            continue;
          }
        }
      }

      // Regular text segment until next markdown token
      let nextSpecial = len;
      for (let j = i; j < len; j++) {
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

  // Split lines into structured blocks
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let lineIdx = 0;

  while (lineIdx < lines.length) {
    const rawLine = lines[lineIdx];
    const trimmed = rawLine.trim();

    // Empty lines
    if (!trimmed) {
      elements.push(<div key={`sp-${lineIdx}`} className="h-1.5" />);
      lineIdx++;
      continue;
    }

    // Code blocks: ```
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      lineIdx++;
      while (lineIdx < lines.length && !lines[lineIdx].trim().startsWith('```')) {
        codeLines.push(lines[lineIdx]);
        lineIdx++;
      }
      lineIdx++; // skip closing ```
      elements.push(
        <pre
          key={`cb-${lineIdx}`}
          className="p-3 my-2 rounded-xl bg-slate-900 text-slate-100 text-xs font-mono overflow-x-auto border border-slate-800"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    // Table block: lines starting and ending with |
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const tableLines: string[] = [];
      while (
        lineIdx < lines.length &&
        lines[lineIdx].trim().startsWith('|') &&
        lines[lineIdx].trim().endsWith('|')
      ) {
        tableLines.push(lines[lineIdx].trim());
        lineIdx++;
      }

      // Parse headers, separator, and data rows
      if (tableLines.length >= 1) {
        const parseRow = (rowStr: string) =>
          rowStr
            .slice(1, -1)
            .split('|')
            .map((c) => c.trim());

        const headers = parseRow(tableLines[0]);
        const dataRows: string[][] = [];

        for (let t = 1; t < tableLines.length; t++) {
          const rowStr = tableLines[t];
          // Skip markdown separator row like | --- | :---: |
          if (/^\|[\s\-:]+(\|[\s\-:]+)+\|$/.test(rowStr)) {
            continue;
          }
          dataRows.push(parseRow(rowStr));
        }

        elements.push(
          <div
            key={`tbl-${lineIdx}`}
            className="overflow-x-auto my-2.5 rounded-xl border border-slate-200/90 shadow-2xs"
          >
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-emerald-50/70 border-b border-emerald-200/80 text-emerald-950 font-semibold">
                  {headers.map((h, hIdx) => (
                    <th key={`th-${hIdx}`} className="py-2 px-3 font-bold">
                      {renderInline(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {dataRows.map((row, rIdx) => (
                  <tr
                    key={`tr-${rIdx}`}
                    className={rIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={`td-${cIdx}`}
                        className={`py-2 px-3 text-slate-700 ${
                          cIdx === 0 ? 'font-semibold text-slate-800' : ''
                        }`}
                      >
                        {renderInline(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }
    }

    // Horizontal Rule: --- or ***
    if (trimmed === '---' || trimmed === '***' || trimmed === '___') {
      elements.push(<hr key={`hr-${lineIdx}`} className="my-2.5 border-slate-200/80" />);
      lineIdx++;
      continue;
    }

    // Heading 1: # ...
    if (trimmed.startsWith('# ')) {
      elements.push(
        <h2
          key={`h1-${lineIdx}`}
          className="text-base font-bold text-slate-900 mt-3 mb-1.5 border-b border-slate-200/80 pb-1"
        >
          {renderInline(trimmed.substring(2))}
        </h2>
      );
      lineIdx++;
      continue;
    }

    // Heading 2: ## ...
    if (trimmed.startsWith('## ')) {
      elements.push(
        <h3
          key={`h2-${lineIdx}`}
          className="text-sm sm:text-base font-bold text-emerald-950 mt-3 mb-1 flex items-center gap-1.5"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 inline-block" />
          {renderInline(trimmed.substring(3))}
        </h3>
      );
      lineIdx++;
      continue;
    }

    // Heading 3: ### ...
    if (trimmed.startsWith('### ')) {
      elements.push(
        <h4
          key={`h3-${lineIdx}`}
          className="text-xs sm:text-sm font-bold text-slate-900 mt-2.5 mb-1 flex items-center gap-1.5 border-b border-slate-100 pb-0.5"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
          {renderInline(trimmed.substring(4))}
        </h4>
      );
      lineIdx++;
      continue;
    }

    // Heading 4: #### ...
    if (trimmed.startsWith('#### ')) {
      elements.push(
        <h5
          key={`h4-${lineIdx}`}
          className="text-xs font-bold text-slate-800 mt-2 mb-0.5"
        >
          {renderInline(trimmed.substring(5))}
        </h5>
      );
      lineIdx++;
      continue;
    }

    // Blockquote: > ...
    if (trimmed.startsWith('> ')) {
      elements.push(
        <blockquote
          key={`bq-${lineIdx}`}
          className="border-l-3 border-emerald-500 pl-3 py-1 my-1.5 text-xs text-slate-700 italic bg-emerald-50/40 rounded-r-lg"
        >
          {renderInline(trimmed.substring(2))}
        </blockquote>
      );
      lineIdx++;
      continue;
    }

    // Sub-bullet point: indented by 2+ spaces or tabs with - or *
    if (
      /^\s{2,}[-*]\s/.test(rawLine) ||
      rawLine.startsWith('\t- ') ||
      rawLine.startsWith('\t* ')
    ) {
      const bulletText = rawLine.replace(/^\s*[-*]\s/, '');
      elements.push(
        <div key={`sbl-${lineIdx}`} className="flex items-start gap-2 pl-4 text-slate-600 my-0.5">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-1.5 shrink-0" />
          <div className="flex-1 leading-relaxed">{renderInline(bulletText)}</div>
        </div>
      );
      lineIdx++;
      continue;
    }

    // Main bullet points: - or *
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const bulletText = trimmed.substring(2);
      elements.push(
        <div key={`bl-${lineIdx}`} className="flex items-start gap-2 pl-1 text-slate-800 my-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 shrink-0" />
          <div className="flex-1 leading-relaxed">{renderInline(bulletText)}</div>
        </div>
      );
      lineIdx++;
      continue;
    }

    // Ordered list item: 1. , 2. , etc.
    const numMatch = trimmed.match(/^(\d+)\.\s(.*)$/);
    if (numMatch) {
      const num = numMatch[1];
      const itemText = numMatch[2];
      elements.push(
        <div key={`num-${lineIdx}`} className="flex items-start gap-2 pl-1 text-slate-800 my-1.5">
          <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
            {num}
          </span>
          <div className="flex-1 leading-relaxed">{renderInline(itemText)}</div>
        </div>
      );
      lineIdx++;
      continue;
    }

    // Standard paragraph
    elements.push(
      <p key={`p-${lineIdx}`} className="text-slate-700 leading-relaxed my-1">
        {renderInline(trimmed)}
      </p>
    );
    lineIdx++;
  }

  return (
    <div className={`space-y-1.5 text-xs sm:text-sm leading-relaxed ${className}`}>
      {elements}
    </div>
  );
};
