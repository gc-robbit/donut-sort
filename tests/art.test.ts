import { describe, expect, it } from 'vitest';
import { renderBoard } from '../src/ui/renderBoard';
import { renderMonster } from '../src/ui/renderHud';
import { renderDonutSprites } from '../src/ui/renderSprites';

describe('phase 2 SVG donut sprites and expressive monster', () => {
  it('defines one reusable SVG symbol per flavor plus a shared dough base', () => {
    const sprites = renderDonutSprites();
    expect(sprites).toContain('id="donut-base"');
    for (let flavor = 0; flavor < 8; flavor++) {
      expect(sprites).toContain(`<symbol id="donut-${flavor}"`);
    }
    // Every flavor has its own topping geometry (no duplicate topping markup).
    const toppings = sprites.match(/<g (?:stroke|fill)[^>]*>[\s\S]*?<\/g>/g) ?? [];
    expect(new Set(toppings).size).toBe(8);
    // Dough silhouette has no contrasting outline stroke.
    expect(sprites).toContain('<rect x="2" y="3" width="116" height="42" rx="21" fill="url(#donut-dough)"/>');
  });

  it('renders hidden donuts as foggy silhouettes (no "?") while keeping visible <use> hooks', () => {
    const html = renderBoard({ capacity: 4, poles: [[0, 7], [3]], hidden: [[true, false], [false]] }, null);
    expect(html).toContain('class="donut is-hidden" aria-label="Hidden donut">');
    expect(html).not.toContain('>?</div>');
    expect(html).toContain('<use href="#donut-hidden"/>');
    expect(html).toContain('class="donut color-7"');
    expect(html).toContain('<svg class="donut-art" viewBox="0 0 120 48" aria-hidden="true"><use href="#donut-7"/></svg>');
    expect(html).toContain('<use href="#donut-3"/>');
    expect((html.match(/<use href="#donut-hidden"/g) ?? []).length).toBe(1);
  });

  it('keeps SVG hooks for eye tracking, idle blink, cheek puff, and belly plump', () => {
    const html = renderMonster();
    expect(html).toContain('class="monster-body"');
    expect(html).toContain('class="monster-belly"');
    expect((html.match(/class="monster-eye"/g) ?? []).length).toBe(2);
    expect((html.match(/class="monster-pupil"/g) ?? []).length).toBe(2);
    expect((html.match(/class="monster-cheek"/g) ?? []).length).toBe(2);
  });
});
