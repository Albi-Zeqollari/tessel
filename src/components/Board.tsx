import { useMemo, useState, type CSSProperties } from 'react';
import { affected, type Shape } from '../engine';
import { useLang } from '../lang';
import { ShapeGlyph } from './Icons';

interface Props {
  size: number;
  shapes: Shape[];
  board: number[];
  onTap: (i: number) => void;
  hintIndex: number | null;
  lastTap: { i: number; id: number } | null;
  won: boolean;
}

export function Board({ size, shapes, board, onTap, hintIndex, lastTap, won }: Props) {
  const { t } = useLang();
  const [preview, setPreview] = useState<number | null>(null);

  const previewSet = useMemo(
    () => new Set(preview === null || won ? [] : affected(size, preview, shapes[preview])),
    [preview, size, shapes, won],
  );
  const tapSet = useMemo(
    () => new Set(lastTap ? affected(size, lastTap.i, shapes[lastTap.i]) : []),
    [lastTap, size, shapes],
  );

  return (
    <div
      className={won ? 'board is-won' : 'board'}
      style={{ '--n': size } as CSSProperties}
      role="group"
      aria-label={t('game.goal')}
    >
      {board.map((v, i) => {
        const r = Math.floor(i / size);
        const c = i % size;
        let delay = 0;
        let pop = '';
        if (lastTap && tapSet.has(i)) {
          const tr = Math.floor(lastTap.i / size);
          const tc = lastTap.i % size;
          delay = Math.max(Math.abs(tr - r), Math.abs(tc - c)) * 40;
          // Alternating the animation name restarts it on every tap.
          pop = lastTap.id % 2 ? ' pop-a' : ' pop-b';
        }
        if (won) delay = (r + c) * 55;
        const classes =
          `tile s${v}` +
          pop +
          (previewSet.has(i) ? ' is-preview' : '') +
          (preview === i && !won ? ' is-source' : '') +
          (hintIndex === i ? ' is-hint' : '');
        return (
          <button
            key={i}
            type="button"
            className={classes}
            style={{ '--d': `${delay}ms` } as CSSProperties}
            aria-label={t('tile.label', {
              r: r + 1,
              c: c + 1,
              colour: t(`colour.${v}` as 'colour.0'),
              shape: t(`shapeName.${shapes[i]}`),
            })}
            disabled={won}
            onClick={() => onTap(i)}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setPreview(i)}
            onPointerLeave={() => setPreview((p) => (p === i ? null : p))}
            onPointerDown={(e) => e.pointerType !== 'mouse' && setPreview(i)}
            onPointerUp={(e) => e.pointerType !== 'mouse' && setPreview(null)}
            onPointerCancel={() => setPreview(null)}
            onContextMenu={(e) => e.preventDefault()}
          >
            <span className="tile-glyph">
              <ShapeGlyph shape={shapes[i]} />
            </span>
            {v > 0 && (
              <span className="pips" aria-hidden="true">
                {Array.from({ length: v }, (_, k) => (
                  <i key={k} />
                ))}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
