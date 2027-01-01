import { describe, expect, it } from 'vitest';
import { formatLevelLabel, renderHud } from '../src/ui/renderHud';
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

  it('renders the bakery logo title in the HUD and formats the separate level badge', () => {
    const hud = renderHud(1, 50, 'playing');
    expect(hud).toContain('<h1 class="game-title"><span class="title-word">Donut</span> <span class="title-word title-word-sort">Sort</span></h1>');
    expect(hud).toContain('<use href="#donut-0"></use>');
    expect(hud).not.toContain('The Cozy Bakery Puzzle');
    expect(hud).not.toContain('id="level-label"');
    expect(hud).toContain('id="retry-btn" class="retry-btn" aria-label="Retry level" title="Retry level"');
    expect(hud).toContain('<svg class="retry-icon"');
    expect(hud).toContain('id="levels-btn" class="levels-btn" aria-label="Levels" title="Levels"');
    expect(hud).toContain('<svg class="levels-icon"');
    expect(formatLevelLabel(1, 50, 'playing')).toBe('Level 1 / 50');
    expect(formatLevelLabel(24, 50, 'won')).toBe('Level complete!');
    expect(formatLevelLabel(24, 50, 'stuck')).toBe('No moves left');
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
