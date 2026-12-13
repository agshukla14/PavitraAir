import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MarkdownRenderer } from '@/shared/components/MarkdownRenderer';
import { MarkdownTable } from '@/shared/components/MarkdownTable';

describe('MarkdownRenderer & MarkdownTable', () => {
  it('renders markdown tables properly', () => {
    const tableLines = [
      '| Pollutant | Limit | Health Advisory |',
      '| --- | --- | --- |',
      '| PM2.5 | 15 µg/m³ | Avoid exertion |',
      '| PM10 | 45 µg/m³ | Wear mask |',
    ];

    render(<MarkdownTable tableLines={tableLines} keyPrefix="test" />);
    expect(screen.getByText('Pollutant')).toBeInTheDocument();
    expect(screen.getByText('PM2.5')).toBeInTheDocument();
    expect(screen.getByText('Avoid exertion')).toBeInTheDocument();
    expect(screen.getByText('PM10')).toBeInTheDocument();
  });

  it('renders headings, code blocks, lists, links, alerts, and inline styles in MarkdownRenderer', () => {
    const content = `
# Main Heading
## Sub Heading
### Section Heading

This is a paragraph with **bold text**, *italic text*, and [a link](https://pavitraair.org).

> [!NOTE]
> This is a helpful environmental note.

> [!WARNING]
> High particulate smog detected today!

\`\`\`json
{ "aqi": 300, "status": "severe" }
\`\`\`

- Bullet item 1
- Bullet item 2
1. Numbered item 1
2. Numbered item 2

| Metric | Value |
| --- | --- |
| AQI | 150 |
`;

    const { container } = render(<MarkdownRenderer content={content} />);
    expect(screen.getByText('Main Heading')).toBeInTheDocument();
    expect(screen.getByText('Sub Heading')).toBeInTheDocument();
    expect(screen.getByText('Section Heading')).toBeInTheDocument();
    expect(screen.getByText(/This is a helpful environmental note/i)).toBeInTheDocument();
    expect(screen.getByText(/High particulate smog detected today!/i)).toBeInTheDocument();
    expect(container.querySelector('code')).toBeInTheDocument();
    expect(screen.getByText('Bullet item 1')).toBeInTheDocument();
    expect(screen.getByText('Numbered item 1')).toBeInTheDocument();
  });
});
