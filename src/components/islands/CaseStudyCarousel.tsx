import React, { useState } from 'react';
import '../ComicPanel.css';
import '../ComicNarration.css';
import './CaseStudyCarousel.css';
import type { ComicNarrationPlacement, ComicPanelProps } from '../../types/comicpanel';

export interface CaseStudyBeat {
  id: string;
  tabLabel: string;
  title: string;
  /** 'accent-bottom-left' puts the tall unbounded panel at Row 2 Left (Formettle crane);
   *  'accent-bottom-right' puts the unbounded panel at Row 2 Right (SovTech & Troy). */
  layout: 'accent-bottom-left' | 'accent-bottom-right';
  panels: [ComicPanelProps, ComicPanelProps, ComicPanelProps, ComicPanelProps];
}

interface CaseStudyCarouselProps {
  beats: CaseStudyBeat[];
  widthClass?: string;
}

interface CaptionGroup {
  v: 'top' | 'center' | 'bottom';
  h: 'left' | 'center' | 'right';
  items: ComicNarrationPlacement[];
}

function groupCaptions(panel: ComicPanelProps): CaptionGroup[] {
  const captions: ComicNarrationPlacement[] =
    panel.narrations ??
    (panel.text
      ? [
          {
            text: panel.text,
            verticalPosition: panel.verticalPosition,
            horizontalPosition: panel.horizontalPosition,
          },
        ]
      : []);

  const groups: CaptionGroup[] = [];
  for (const caption of captions) {
    const v = caption.verticalPosition ?? 'center';
    const h = caption.horizontalPosition ?? 'center';
    const existing = groups.find((g) => g.v === v && g.h === h);
    if (existing) {
      existing.items.push(caption);
    } else {
      groups.push({ v, h, items: [caption] });
    }
  }
  return groups;
}

function ReactComicPanel(panel: ComicPanelProps) {
  const groups = groupCaptions(panel);
  const isUnbounded = panel.variant === 'unbounded';

  return (
    <div
      className={`comic-panel-container${isUnbounded ? ' is-unbounded' : ''}`}
      style={{ '--panel-image': `url("${panel.backgroundImage}")` } as React.CSSProperties}
    >
      <img
        className="comic-panel-image"
        src={panel.backgroundImage}
        alt={panel.altText ?? 'Comic panel'}
        loading="eager"
        decoding="async"
        style={panel.objectPosition ? { objectPosition: panel.objectPosition } : undefined}
      />
      {groups.map((group, gIdx) => (
        <div
          key={`${group.v}-${group.h}-${gIdx}`}
          className={`narration-container v-${group.v} h-${group.h}${group.items.length > 1 ? ' is-stack' : ''}`}
        >
          {group.items.map((caption, cIdx) => (
            <span
              key={cIdx}
              className={`narration-item${caption.align ? ` align-${caption.align}` : ''}`}
            >
              <div className="comic-narration-container">
                <div className="comic-narration-border" />
                <span
                  className="comic-narration-text"
                  dangerouslySetInnerHTML={{ __html: caption.text }}
                />
              </div>
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

const CaseStudyCarousel: React.FC<CaseStudyCarouselProps> = ({ beats, widthClass = 'w-full' }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const beat = beats[activeIndex];
  const total = beats.length;

  const goPrev = () => setActiveIndex((idx) => (idx - 1 + total) % total);
  const goNext = () => setActiveIndex((idx) => (idx + 1) % total);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    }
  };

  return (
    <div className={`case-carousel ${widthClass}`} onKeyDown={handleKeyDown}>
      <div className="case-carousel-controls">
        <div className="case-carousel-tabs" role="tablist" aria-label="Case studies">
          {beats.map((item, idx) => {
            const selected = idx === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`case-tab-${item.id}`}
                aria-selected={selected}
                aria-controls={`case-panel-${item.id}`}
                className={`case-tab${selected ? ' is-active' : ''}`}
                onClick={() => setActiveIndex(idx)}
              >
                {item.tabLabel}
              </button>
            );
          })}
        </div>

        <div className="case-carousel-pager">
          <button
            type="button"
            className="case-nav-btn"
            onClick={goPrev}
            aria-label="Previous case study"
          >
            ← Prev
          </button>
          <span className="case-counter" aria-live="polite">
            {activeIndex + 1} / {total}
          </span>
          <button
            type="button"
            className="case-nav-btn"
            onClick={goNext}
            aria-label="Next case study"
          >
            Next →
          </button>
        </div>
      </div>

      <div
        role="tabpanel"
        id={`case-panel-${beat.id}`}
        aria-labelledby={`case-tab-${beat.id}`}
        className="case-grid"
      >
        <div className="w-full aspect-[4/3] md:col-span-6">
          <ReactComicPanel {...beat.panels[0]} />
        </div>
        <div className="w-full aspect-[4/3] md:col-span-6">
          <ReactComicPanel {...beat.panels[1]} />
        </div>

        {beat.layout === 'accent-bottom-left' ? (
          <>
            <div className="w-full aspect-[3/4] md:aspect-auto md:relative md:col-span-5">
              <div className="w-full h-full md:absolute md:inset-0">
                <ReactComicPanel {...beat.panels[2]} />
              </div>
            </div>
            <div className="w-full aspect-[4/3] md:col-span-7">
              <ReactComicPanel {...beat.panels[3]} />
            </div>
          </>
        ) : (
          <>
            <div className="w-full aspect-[4/3] md:col-span-7">
              <ReactComicPanel {...beat.panels[2]} />
            </div>
            <div className="w-full aspect-[4/5] md:aspect-auto md:relative md:col-span-5">
              <div className="w-full h-full md:absolute md:inset-0">
                <ReactComicPanel {...beat.panels[3]} />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default CaseStudyCarousel;
