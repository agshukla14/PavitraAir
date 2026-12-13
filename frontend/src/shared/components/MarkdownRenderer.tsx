import React from 'react';
import { renderInline } from './markdownInline';
import { MarkdownTable } from './MarkdownTable';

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
      const startIdx = lineIdx;
      while (
        lineIdx < lines.length &&
        lines[lineIdx].trim().startsWith('|') &&
        lines[lineIdx].trim().endsWith('|')
      ) {
        tableLines.push(lines[lineIdx].trim());
        lineIdx++;
      }
      elements.push(
        <MarkdownTable
          key={`tbl-${startIdx}`}
          tableLines={tableLines}
          keyPrefix={`${startIdx}`}
        />
      );
      continue;
    }

    // Horizontal Rule: --- or ***
    if (trimmed === '---' || trimmed === '***' || trimmed === '___') {
      elements.push(<hr key={`hr-${lineIdx}`} className="my-2.5 border-slate-200/80" />);
      lineIdx++;
      continue;
    }

    // Headings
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

    // Blockquote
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

    // Sub-bullet point
    if (/^\s{2,}[-*]\s/.test(rawLine) || rawLine.startsWith('\t- ') || rawLine.startsWith('\t* ')) {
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

    // Main bullet points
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

    // Ordered list item
    const numMatch = trimmed.match(/^(\d+)\.\s(.*)$/);
    if (numMatch) {
      elements.push(
        <div key={`num-${lineIdx}`} className="flex items-start gap-2 pl-1 text-slate-800 my-1.5">
          <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
            {numMatch[1]}
          </span>
          <div className="flex-1 leading-relaxed">{renderInline(numMatch[2])}</div>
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
