import { describe, expect, it } from 'vitest';
import { formatLevelLabel, renderHud } from '../src/ui/renderHud';
import { renderOverlay, type OverlayContext } from '../src/ui/renderOverlay';

const BASE: OverlayContext = {
  kind: 'none',
  levelIds: ['l1'],
  completedLevelIds: [],
  isUnlocked: () => true,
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

  it('paginates and scrolls the level selector for large level packs', () => {
    const levelIds = Array.from({ length: 1234 }, (_, i) => `l${i}`);
    const ctx: OverlayContext = {
      ...BASE,
      kind: 'levels',
      levelIds,
      completedLevelIds: levelIds.slice(0, 12),
      isUnlocked: (index) => index === 0 || ctx.completedLevelIds.includes(levelIds[index - 1]),
      currentLevelIndex: 60,
      levelPage: 1,
    };
    const html = renderOverlay(ctx);

    expect(html).toContain('class="overlay-card levels-card"');
    expect(html).toContain('class="level-grid-scroll"');
    expect(html).toContain('12 / 1234 complete');
    expect(html).toContain('Page 2 / 25');
    // Only the current 50-level chapter is in the DOM.
    expect((html.match(/data-level-index="/g) ?? []).length).toBe(50);
    expect(html).toContain('data-level-index="50"');
    expect(html).not.toContain('data-level-index="49"');
    expect(html).toContain('data-level-index="99"');
    expect(html).not.toContain('data-level-index="100"');
    expect(html).toContain('id="levels-prev-btn"');
    expect(html).toContain('id="levels-next-btn"');
    expect(html).toContain('class="level-btn is-current" data-level-index="60"');

    const firstPage = renderOverlay({ ...ctx, levelPage: 0 });
    expect(firstPage).toContain('id="levels-prev-btn" class="pager-btn" aria-label="Previous levels" title="Previous levels" disabled');
    expect(firstPage).toContain('data-level-index="0"');
    expect(firstPage).not.toContain('data-level-index="50"');

    const lastPage = renderOverlay({ ...ctx, levelPage: 24 });
    expect(lastPage).toContain('id="levels-next-btn" class="pager-btn" aria-label="Next levels" title="Next levels" disabled');
    expect(lastPage).toContain('data-level-index="1200"');
    expect(lastPage).toContain('data-level-index="1233"');
    expect(lastPage).not.toContain('data-level-index="1199"');
  });
});
