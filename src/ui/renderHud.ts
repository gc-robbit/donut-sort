import type { GameStatus } from '../game/types';

export function formatLevelLabel(levelNumber: number, totalLevels: number, status: GameStatus): string {
  if (status === 'won') return 'Level complete!';
  if (status === 'stuck') return 'No moves left';
  return `Level ${levelNumber} / ${totalLevels}`;
}

export function renderHud(_levelNumber: number, _totalLevels: number, _status: GameStatus, audioEnabled = true): string {
  // The level label lives in the game card (top-right); this header is branding + controls.
  const audioLabel = audioEnabled ? 'Mute music and sounds' : 'Unmute music and sounds';

  return `
    <header class="hud">
      <div class="title-wrap">
        <div class="title-badge" aria-hidden="true">
          <svg class="title-donut" viewBox="0 0 120 48" focusable="false">
            <use href="#donut-0"></use>
          </svg>
        </div>
        <div class="title-lockup">
          <h1 class="game-title"><span class="title-word">Donut</span> <span class="title-word title-word-sort">Sort</span></h1>
        </div>
      </div>
      <div class="controls">
        <button type="button" id="howto-btn" class="howto-btn" aria-label="How to play" title="How to play">?</button>
        <button type="button" id="audio-btn" class="audio-btn" aria-pressed="${audioEnabled}" aria-label="${audioLabel}">${audioEnabled ? '🔊' : '🔇'}</button>
        <button type="button" id="retry-btn" class="retry-btn" aria-label="Retry level" title="Retry level">
          <svg class="retry-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/>
            <path d="M21 3v5h-5"/>
          </svg>
        </button>
        <button type="button" id="levels-btn" class="levels-btn" aria-label="Levels" title="Levels">
          <svg class="levels-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <rect x="3" y="3" width="7" height="7" rx="1.8"/>
            <rect x="14" y="3" width="7" height="7" rx="1.8"/>
            <rect x="3" y="14" width="7" height="7" rx="1.8"/>
            <rect x="14" y="14" width="7" height="7" rx="1.8"/>
          </svg>
        </button>
      </div>
    </header>
  `;
}

export function renderStatusMessage(message: string): string {
  return `<p class="status" id="status" role="status">${message}</p>`;
}

export function renderMonster(chomping = false, full = false): string {
  return `
    <div class="table${full ? ' is-full' : ''}" aria-label="Table">
      <div class="monster ${chomping ? 'is-chomping' : ''}${full ? ' is-full' : ''}" role="img" aria-label="Friendly blob monster">
        <svg class="monster-art" viewBox="0 0 180 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <linearGradient id="blob-body" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#a6e9d8" />
              <stop offset="100%" stop-color="#6ec9b2" />
            </linearGradient>
          </defs>
          <ellipse cx="90" cy="110" rx="62" ry="8" fill="rgba(90,55,30,0.14)" />
          <path d="M30 92 C18 84 12 72 16 64 C20 57 30 58 36 66" fill="#84d8c2" stroke="#3f8f7b" stroke-width="3" stroke-linecap="round" />
          <path d="M150 92 C162 84 168 72 164 64 C160 57 150 58 144 66" fill="#84d8c2" stroke="#3f8f7b" stroke-width="3" stroke-linecap="round" />
          <g class="monster-body">
            <path d="M26 98 C18 76 26 40 50 24 C72 10 108 10 130 24 C154 40 162 76 154 98 C148 110 32 110 26 98 Z" fill="url(#blob-body)" stroke="#3f8f7b" stroke-width="3.5" />
            <ellipse class="monster-belly" cx="90" cy="90" rx="42" ry="12" fill="rgba(255,255,255,0.22)" />
            <path d="M46 36 C54 26 68 20 82 20" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="5" stroke-linecap="round" />
          </g>
          <ellipse class="monster-cheek" cx="54" cy="76" rx="11" ry="6" fill="#ff9cb8" opacity="0.55" />
          <ellipse class="monster-cheek" cx="126" cy="76" rx="11" ry="6" fill="#ff9cb8" opacity="0.55" />
          <g class="monster-eye">
            <ellipse cx="68" cy="60" rx="10" ry="12" fill="#fffdf9" stroke="#3f8f7b" stroke-width="2" />
            <g class="monster-pupil">
              <circle cx="70" cy="62" r="5" fill="#2f2a28" />
              <circle cx="72" cy="59" r="1.8" fill="#ffffff" />
            </g>
          </g>
          <g class="monster-eye">
            <ellipse cx="112" cy="60" rx="10" ry="12" fill="#fffdf9" stroke="#3f8f7b" stroke-width="2" />
            <g class="monster-pupil">
              <circle cx="110" cy="62" r="5" fill="#2f2a28" />
              <circle cx="112" cy="59" r="1.8" fill="#ffffff" />
            </g>
          </g>
          <g class="monster-mouth">
            <path class="mouth-closed" d="M76 80 Q90 93 104 80" fill="none" stroke="#4a2f3a" stroke-width="3.5" stroke-linecap="round" />
            <g class="mouth-open">
              <path d="M72 76 Q90 72 108 76 C108 98 98 104 90 104 C82 104 72 98 72 76 Z" fill="#4a2f3a" stroke="#3f8f7b" stroke-width="2" />
              <path d="M80 96 Q90 88 100 96 Q90 104 80 96 Z" fill="#ff8fb1" />
            </g>
          </g>
        </svg>
      </div>
      <div class="monster-thought" aria-hidden="true">
        <svg viewBox="0 0 80 76" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="67" r="3" fill="#fffdf9" stroke="#ead7c7" stroke-width="1.5" />
          <circle cx="26" cy="56" r="5" fill="#fffdf9" stroke="#ead7c7" stroke-width="1.5" />
          <circle cx="50" cy="30" r="25" fill="#fffdf9" stroke="#ead7c7" stroke-width="2.5" />
          <circle cx="50" cy="30" r="16" fill="#e3ab6d" stroke="#a66b3a" stroke-width="2" />
          <path d="M35 30a15 15 0 0 1 30 0c0 5-7 7-15 7s-15-2-15-7Z" fill="#ff8fb1" />
          <g stroke="#fffdf9" stroke-width="2" stroke-linecap="round">
            <path d="m41 23 3 2" />
            <path d="m51 20 2 3" />
            <path d="m59 25-2 3" />
            <path d="m44 32 3 1" />
          </g>
          <circle cx="50" cy="31" r="5" fill="#fff8ef" stroke="#a66b3a" stroke-width="1.5" />
        </svg>
      </div>
    </div>
  `;
}
