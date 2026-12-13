import React from 'react';
import { renderInline } from './markdownInline';

interface MarkdownTableProps {
  tableLines: string[];
  keyPrefix: string;
}

export const MarkdownTable: React.FC<MarkdownTableProps> = ({ tableLines, keyPrefix }) => {
  if (tableLines.length === 0) return null;

  const parseRow = (rowStr: string) =>
    rowStr
      .slice(1, -1)
      .split('|')
      .map((c) => c.trim());

  const headers = parseRow(tableLines[0]);
  const dataRows: string[][] = [];

  for (let t = 1; t < tableLines.length; t++) {
    const rowStr = tableLines[t];
    if (/^\|[\s\-:]+(\|[\s\-:]+)+\|$/.test(rowStr)) {
      continue;
    }
    dataRows.push(parseRow(rowStr));
  }

  return (
    <div
      key={`tbl-${keyPrefix}`}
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
};
