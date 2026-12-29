import { describe, expect, it } from 'vitest';
import { renderHud } from '../src/ui/renderHud';
import { renderOverlay, type OverlayContext } from '../src/ui/renderOverlay';

const BASE: OverlayContext = {
  kind: 'none',
  levelIds: ['l1'],
  completedLevelIds: [],
  unlockedIndexes: [true],
  currentLevelIndex: 0,
  isLastLevel: false,
};

describe('how to play and overlay copy', () => {
  it('renders a how-to-play button in the HUD', () => {
    expect(renderHud(1, 50, 'playing')).toContain('id="howto-btn"');
  });

  it('explains the core rules in the how-to-play overlay', () => {
    const html = renderOverlay({ ...BASE, kind: 'howto' });
    expect(html).toContain('aria-label="How to play"');
    expect(html).toContain('top run of same-color donuts');
    expect(html).toContain('id="close-overlay-btn"');
  });

  it('keeps win and stuck overlays free of in-progress narration', () => {
    const win = renderOverlay({ ...BASE, kind: 'win' });
    expect(win).toContain('<h2>Level complete!</h2>');
    expect(win).not.toContain('ate every donut');
    expect(win).toContain('id="next-btn"');

    const last = renderOverlay({ ...BASE, kind: 'win', isLastLevel: true });
    expect(last).toContain('<h2>All levels cleared!</h2>');
    expect(last).not.toContain('id="next-btn"');

    const stuck = renderOverlay({ ...BASE, kind: 'stuck' });
    expect(stuck).toContain('<h2>No moves left</h2>');
    expect(stuck).toContain('no legal pours left');
  });
});
