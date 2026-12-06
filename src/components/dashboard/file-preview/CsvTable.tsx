'use client';

import React, { useMemo } from 'react';
import { CSV_PREVIEW_MAX_ROWS, parseCsv } from '@/lib/file-preview';

interface CsvTableProps {
  text: string;
  fileName: string;
}

// CSV preview: the first row as a sticky header (plus up to CSV_PREVIEW_MAX_ROWS rows), row numbers, and one scroller for both axes
export default function CsvTable({ text, fileName }: CsvTableProps) {
  const { rows, truncated } = useMemo(() => parseCsv(text, CSV_PREVIEW_MAX_ROWS + 1), [text]);
  const [header = [], ...body] = rows;
  const columnCount = Math.max(0, ...rows.map((row) => row.length));
  const columns = Array.from({ length: columnCount }, (_, i) => i);

  if (rows.length === 0) {
    return <p className="flex flex-1 items-center justify-center text-sm text-zinc-500">This file is empty.</p>;
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="min-w-full border-separate border-spacing-0 font-mono text-xs" aria-label={fileName}>
          <thead>
            <tr>
              <th scope="col" className="sticky top-0 left-0 z-20 w-12 border-b border-r border-zinc-800 bg-zinc-900 px-3 py-2 text-right text-zinc-600">
                <span className="sr-only">Row</span>
              </th>
              {columns.map((col) => (
                <th
                  key={col}
                  scope="col"
                  className="sticky top-0 z-10 whitespace-nowrap border-b border-r border-zinc-800 bg-zinc-900 px-3 py-2 text-left font-semibold text-(--type-color,var(--color-zinc-200))"
                >
                  {header[col] ?? ''}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {body.map((row, rowIndex) => (
              <tr key={rowIndex} className="hover:bg-zinc-900/60">
                <th
                  scope="row"
                  className="sticky left-0 border-b border-r border-zinc-800/60 bg-zinc-950 px-3 py-1.5 text-right font-normal text-zinc-600"
                >
                  {rowIndex + 1}
                </th>
                {columns.map((col) => (
                  <td key={col} className="max-w-[28rem] truncate whitespace-nowrap border-b border-r border-zinc-800/60 px-3 py-1.5 text-zinc-300" title={row[col]}>
                    {row[col] ?? ''}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {truncated && (
        <p className="shrink-0 border-t border-zinc-800 bg-zinc-900/60 px-4 py-2 text-[11px] text-zinc-500">
          Showing the first {CSV_PREVIEW_MAX_ROWS} rows. Download the file to see all of it.
        </p>
      )}
    </div>
  );
}
