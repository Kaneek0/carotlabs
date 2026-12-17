import React from 'react';

export function UmaBackgroundShapes() {
  return (
    <div aria-hidden="true"
      className="uma-app-ornaments fixed inset-0 pointer-events-none select-none overflow-hidden z-0">
      {/* Large translucent facets, tinted by the active palette. */}
      <svg focusable="false" viewBox="0 0 1440 900" preserveAspectRatio="none"
        className="hidden size-full sm:block">
        <path d="M0 0h566q42 0 6 20L0 244Z" fill="var(--theme-highlight)" opacity=".09" />
        <path d="M120 0h884q38 0 2 19L624 202q-18 8-38 4L0 97V54Z" fill="var(--surface)" opacity=".60" />
        <path d="M1209 0h231v900h-353l153-491q5-20-18-29l-322-110Z"
          fill="var(--theme-accent)" opacity=".10" />
        <path d="M1440 110v790h-151l-151-500q-6-22 15-34Z"
          fill="var(--theme-highlight)" opacity=".085" />
        <path d="M0 345l366 118q28 9 14 36L186 900H0Z" fill="var(--raised)" opacity=".36" />
        <path d="M0 700l245-203q25-19 14 10L132 900H0Z" fill="var(--theme-accent)" opacity=".06" />
      </svg>
      <svg focusable="false" viewBox="0 0 390 844" preserveAspectRatio="none"
        className="size-full sm:hidden">
        <path d="M0 0h239q18 0 2 8L0 113Z" fill="var(--theme-highlight)" opacity=".10" />
        <path d="M285 0h105v844h-91l68-541-268-131Z" fill="var(--theme-accent)" opacity=".10" />
        <path d="M0 225l282 98q17 8 8 23L0 753Z" fill="var(--raised)" opacity=".35" />
        <path d="M390 413v431H193l108-281q5-12 12-23Z" fill="var(--theme-highlight)" opacity=".08" />
      </svg>
    </div>
  );
}

export default UmaBackgroundShapes;
