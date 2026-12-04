import { describe, expect, it } from 'vitest';
import {
  MARKDOWN_EDITOR_TYPES,
  SPLIT_DEFAULT,
  SPLIT_MAX,
  SPLIT_MIN,
  SPLIT_STEP,
  clampSplitRatio,
  formatMermaidError,
  getMarkdownEditorTabs,
  getMermaidSource,
  isMarkdownEditorType,
  nextSplitRatio,
  splitRatioFromPointer,
  toMermaidId,
  type MarkdownAstNode,
} from './markdown-editor';
import { isCodeEditorType } from './code-editor';

describe('isMarkdownEditorType', () => {
  it('is true for notes and prompts', () => {
    expect(isMarkdownEditorType('note')).toBe(true);
    expect(isMarkdownEditorType('prompt')).toBe(true);
  });

  it('ignores case', () => {
    expect(isMarkdownEditorType('Note')).toBe(true);
    expect(isMarkdownEditorType('PROMPT')).toBe(true);
  });

  it('is false for other types and empty values', () => {
    for (const type of ['snippet', 'command', 'link', 'file', 'image', 'notes', '']) {
      expect(isMarkdownEditorType(type)).toBe(false);
    }
    expect(isMarkdownEditorType(null)).toBe(false);
    expect(isMarkdownEditorType(undefined)).toBe(false);
  });

  it('never overlaps with the code editor types', () => {
    for (const type of MARKDOWN_EDITOR_TYPES) {
      expect(isCodeEditorType(type)).toBe(false);
    }
  });
});

describe('getMarkdownEditorTabs', () => {
  it('shows only the preview in read-only mode', () => {
    expect(getMarkdownEditorTabs(true)).toEqual(['preview']);
  });

  it('starts on write with preview available in edit mode', () => {
    expect(getMarkdownEditorTabs(false)).toEqual(['write', 'preview']);
  });
});

describe('clampSplitRatio', () => {
  it('keeps ratios inside the allowed range', () => {
    expect(clampSplitRatio(0.5)).toBe(0.5);
    expect(clampSplitRatio(0)).toBe(SPLIT_MIN);
    expect(clampSplitRatio(1)).toBe(SPLIT_MAX);
  });

  it('keeps the exact limits and clamps negative values and -Infinity', () => {
    expect(clampSplitRatio(SPLIT_MIN)).toBe(SPLIT_MIN);
    expect(clampSplitRatio(SPLIT_MAX)).toBe(SPLIT_MAX);
    expect(clampSplitRatio(-3)).toBe(SPLIT_MIN);
    expect(clampSplitRatio(Number.NEGATIVE_INFINITY)).toBe(SPLIT_DEFAULT);
  });

  it('falls back to the default for non-numbers', () => {
    expect(clampSplitRatio(Number.NaN)).toBe(SPLIT_DEFAULT);
    expect(clampSplitRatio(Number.POSITIVE_INFINITY)).toBe(SPLIT_DEFAULT);
  });
});

describe('splitRatioFromPointer', () => {
  it('maps the pointer position to a share of the container width', () => {
    expect(splitRatioFromPointer(400, 100, 1000)).toBeCloseTo(0.3);
  });

  it('clamps positions past the edges', () => {
    expect(splitRatioFromPointer(0, 100, 1000)).toBe(SPLIT_MIN);
    expect(splitRatioFromPointer(5000, 100, 1000)).toBe(SPLIT_MAX);
  });

  it('returns the default for an unmeasured container', () => {
    expect(splitRatioFromPointer(400, 0, 0)).toBe(SPLIT_DEFAULT);
    expect(splitRatioFromPointer(400, 0, -10)).toBe(SPLIT_DEFAULT);
    expect(splitRatioFromPointer(400, 0, Number.NaN)).toBe(SPLIT_DEFAULT);
  });
});

describe('nextSplitRatio', () => {
  it('moves by one step with the arrow keys', () => {
    expect(nextSplitRatio(0.5, 'ArrowLeft')).toBeCloseTo(0.5 - SPLIT_STEP);
    expect(nextSplitRatio(0.5, 'ArrowRight')).toBeCloseTo(0.5 + SPLIT_STEP);
  });

  it('stops at the limits', () => {
    expect(nextSplitRatio(SPLIT_MIN, 'ArrowLeft')).toBe(SPLIT_MIN);
    expect(nextSplitRatio(SPLIT_MAX, 'ArrowRight')).toBe(SPLIT_MAX);
  });

  it('jumps to the limits with Home and End', () => {
    expect(nextSplitRatio(0.5, 'Home')).toBe(SPLIT_MIN);
    expect(nextSplitRatio(0.5, 'End')).toBe(SPLIT_MAX);
  });

  it('ignores other keys', () => {
    expect(nextSplitRatio(0.5, 'Enter')).toBeNull();
    expect(nextSplitRatio(0.5, 'arrowleft')).toBeNull();
    expect(nextSplitRatio(0.5, '')).toBeNull();
  });

  it('clamps an out-of-range current value', () => {
    expect(nextSplitRatio(5, 'ArrowRight')).toBe(SPLIT_MAX);
    expect(nextSplitRatio(-5, 'ArrowLeft')).toBe(SPLIT_MIN);
  });
});

const text = (value: string): MarkdownAstNode => ({ type: 'text', value });
const pre = (className: unknown, value: string): MarkdownAstNode => ({
  type: 'element',
  tagName: 'pre',
  children: [{ type: 'element', tagName: 'code', properties: { className }, children: [text(value)] }],
});

describe('getMermaidSource', () => {
  it('returns the source of a mermaid block without the trailing newline', () => {
    expect(getMermaidSource(pre(['language-mermaid'], 'graph TD\n  A --> B\n'))).toBe('graph TD\n  A --> B');
  });

  it('accepts a class string', () => {
    expect(getMermaidSource(pre('language-mermaid', 'pie\n'))).toBe('pie');
  });

  it('joins nested text nodes', () => {
    const node: MarkdownAstNode = {
      type: 'element',
      tagName: 'pre',
      children: [
        {
          type: 'element',
          tagName: 'code',
          properties: { className: ['language-mermaid'] },
          children: [text('graph '), { type: 'element', tagName: 'span', children: [text('LR')] }],
        },
      ],
    };
    expect(getMermaidSource(node)).toBe('graph LR');
  });

  it('returns null for other code blocks', () => {
    expect(getMermaidSource(pre(['language-ts'], 'const a = 1;'))).toBeNull();
    expect(getMermaidSource(pre(undefined, 'plain'))).toBeNull();
    expect(getMermaidSource(pre(['language-mermaidx'], 'x'))).toBeNull();
  });

  it('finds the mermaid class among other classes', () => {
    expect(getMermaidSource(pre('hljs language-mermaid', 'pie'))).toBe('pie');
    expect(getMermaidSource(pre(['hljs', 'language-mermaid'], 'pie'))).toBe('pie');
  });

  it('removes only one trailing newline and handles empty blocks', () => {
    expect(getMermaidSource(pre(['language-mermaid'], 'pie\n\n'))).toBe('pie\n');
    expect(getMermaidSource(pre(['language-mermaid'], ''))).toBe('');
  });

  it('returns null when className has an unexpected type', () => {
    expect(getMermaidSource(pre(42, 'pie'))).toBeNull();
  });

  it('returns null without a code child or node', () => {
    expect(getMermaidSource({ type: 'element', tagName: 'pre', children: [text('x')] })).toBeNull();
    expect(getMermaidSource(undefined)).toBeNull();
  });
});

describe('toMermaidId', () => {
  it('builds a valid DOM id from a React id', () => {
    expect(toMermaidId(':r1a:', 3)).toBe('mermaid-r1a-3');
    expect(toMermaidId('«r2»', 1)).toBe('mermaid-r2-1');
  });

  it('keeps ids unique per render count and keeps dashes and underscores', () => {
    expect(toMermaidId(':r1:', 1)).not.toBe(toMermaidId(':r1:', 2));
    expect(toMermaidId('a_b-c', 0)).toBe('mermaid-a_b-c-0');
  });
});

describe('formatMermaidError', () => {
  it('joins the position and the expectation of a parse error', () => {
    const message = "Parse error on line 3:\n...graph TD  A -->\n----------------^\nExpecting 'AMP', got 'EOF'";
    expect(formatMermaidError(message)).toBe("Parse error on line 3: Expecting 'AMP', got 'EOF'");
  });

  it('keeps the first line of other errors', () => {
    expect(formatMermaidError('No diagram type detected matching given configuration for text: foo\nmore')).toBe(
      'No diagram type detected matching given configuration for text: foo',
    );
  });

  it('shortens long messages', () => {
    const result = formatMermaidError('x'.repeat(500));
    expect(result).toHaveLength(160);
    expect(result.endsWith('…')).toBe(true);
  });

  it('falls back for empty messages', () => {
    expect(formatMermaidError('  \n ')).toBe('Invalid diagram');
    expect(formatMermaidError('')).toBe('Invalid diagram');
  });

  it('does not shorten a message of exactly the maximum length', () => {
    expect(formatMermaidError('x'.repeat(160))).toBe('x'.repeat(160));
    expect(formatMermaidError('x'.repeat(161))).toHaveLength(160);
  });

  it('keeps a single-line parse error as is and handles CRLF line breaks', () => {
    expect(formatMermaidError('Parse error on line 1:')).toBe('Parse error on line 1:');
    expect(formatMermaidError('Parse error on line 2:\r\n...\r\n---^\r\nExpecting X')).toBe(
      'Parse error on line 2: Expecting X',
    );
  });

  it('matches "parse error" case-insensitively', () => {
    expect(formatMermaidError('PARSE ERROR on line 1:\nsrc\nExpecting Y')).toBe('PARSE ERROR on line 1: Expecting Y');
  });
});
