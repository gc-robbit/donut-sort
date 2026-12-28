import { describe, expect, it } from 'vitest';
import { renderBoard } from '../src/ui/renderBoard';

describe('renderBoard responsive columns', () => {
  it('uses one desktop column per pole', () => {
    for (const count of [3, 4, 5, 6, 7, 8]) {
      const html = renderBoard({ capacity: 4, poles: Array.from({ length: count }, () => []) }, null);
      expect(html).toContain(`--cols-desktop:${count}`);
    }
  });

  it('fits small boards in one mobile row and splits larger boards into two rows', () => {
    const expected = new Map([
      [3, 3],
      [4, 4],
      [5, 3],
      [6, 3],
      [7, 4],
      [8, 4],
    ]);

    for (const [count, mobileCols] of expected) {
      const html = renderBoard({ capacity: 4, poles: Array.from({ length: count }, () => []) }, null);
      expect(html).toContain(`--cols-mobile:${mobileCols}`);
    }
  });

  it('lifts the contiguous top run of the selected pole', () => {
    const html = renderBoard({ capacity: 4, poles: [[2, 0, 0, 0], [1]] }, 0);
    expect(html).toContain('class="pole is-selected" data-pole-index="0"');
    expect((html.match(/is-lifted/g) ?? []).length).toBe(3);
  });

  it('omits visible pole names while keeping accessible labels', () => {
    const html = renderBoard({ capacity: 4, poles: [[0], [1]] }, null);
    expect(html).not.toContain('pole-label');
    expect(html).toContain('aria-label="Pole 1"');
  });

  it('renders retired poles as invisible spacers (no pole art, no donuts)', () => {
    const html = renderBoard(
      { capacity: 4, poles: [[0], [], [1]], disabledPoles: [false, true, false] },
      null,
    );
    expect(html).toContain('class="pole is-cleared" aria-hidden="true"');
    expect((html.match(/class="pole is-cleared"/g) ?? []).length).toBe(1);
    expect((html.match(/data-pole-index="/g) ?? []).length).toBe(2);
    expect((html.match(/class="donut /g) ?? []).length).toBe(2);
  });

  it('renders only invisible spacers after win once the monster has eaten all poles', () => {
    const html = renderBoard(
      { capacity: 4, poles: [[], [], []], disabledPoles: [true, true, true] },
      null,
    );
    expect((html.match(/<div class="pole is-cleared" aria-hidden="true"><\/div>/g) ?? []).length).toBe(3);
    expect(html).not.toContain('data-pole-index');
    expect(html).not.toContain('role="button"');
    expect(html).not.toContain('donut');
  });
});
