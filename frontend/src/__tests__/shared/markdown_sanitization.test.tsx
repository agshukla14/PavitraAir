import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MarkdownRenderer } from '@/shared/components/MarkdownRenderer';

describe('MarkdownRenderer Link Sanitization', () => {
  it('renders malicious javascript: protocol as plain text without an anchor', () => {
    const { container } = render(
      <MarkdownRenderer content="Click [here](javascript:alert(1)) to view." />
    );

    // Ensure no clickable anchor element is rendered
    const anchor = container.querySelector('a');
    expect(anchor).toBeNull();

    // Verify label text is rendered safely as plain text inside a span
    const span = screen.getByText('here');
    expect(span.tagName.toLowerCase()).toBe('span');
    expect(span).not.toHaveAttribute('href');
  });

  it('renders mixed-case JaVaScRiPt: protocol safely as plain text', () => {
    const { container } = render(
      <MarkdownRenderer content="Visit [malicious site](JaVaScRiPt:alert('xss')) now." />
    );

    const anchor = container.querySelector('a');
    expect(anchor).toBeNull();

    const span = screen.getByText('malicious site');
    expect(span.tagName.toLowerCase()).toBe('span');
    expect(span).not.toHaveAttribute('href');
  });

  it('renders data: protocol safely as plain text without an anchor', () => {
    const { container } = render(
      <MarkdownRenderer content="Read [data document](data:text/html,<script>alert(1)</script>) here." />
    );

    const anchor = container.querySelector('a');
    expect(anchor).toBeNull();

    const span = screen.getByText('data document');
    expect(span.tagName.toLowerCase()).toBe('span');
    expect(span).not.toHaveAttribute('href');
  });

  it('renders valid https:// link with rel="noopener noreferrer" and target="_blank"', () => {
    render(
      <MarkdownRenderer content="Visit [Official EPA](https://www.epa.gov) for research." />
    );

    const link = screen.getByRole('link', { name: 'Official EPA' });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', 'https://www.epa.gov');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('renders valid mailto: link safely', () => {
    render(
      <MarkdownRenderer content="Contact us at [Support Email](mailto:support@pavitraair.org)." />
    );

    const link = screen.getByRole('link', { name: 'Support Email' });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', 'mailto:support@pavitraair.org');
  });
});
