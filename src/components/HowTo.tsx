import { SHAPES } from '../engine';
import { useLang } from '../lang';
import { Dialog } from './Dialog';
import { ShapeGlyph } from './Icons';

export function HowToDialog({ onClose }: { onClose: () => void }) {
  const { t } = useLang();
  return (
    <Dialog label={t('how.title')} onClose={onClose} className="how">
      <h2>{t('how.title')}</h2>
      <div className="cycle" aria-hidden="true">
        <span className="tile s0 tile-mini" />
        <span className="cycle-arrow">→</span>
        <span className="tile s1 tile-mini" />
        <span className="cycle-arrow">→</span>
        <span className="tile s2 tile-mini" />
        <span className="cycle-arrow">→</span>
        <span className="tile s0 tile-mini" />
      </div>
      <ol className="how-steps">
        <li>{t('how.1')}</li>
        <li>{t('how.2')}</li>
        <li>{t('how.3')}</li>
        <li>{t('how.4')}</li>
      </ol>
      <ul className="shape-list">
        {SHAPES.map((s) => (
          <li key={s}>
            <span className="tile s1 tile-demo" aria-hidden="true">
              <span className="tile-glyph">
                <ShapeGlyph shape={s} />
              </span>
            </span>
            <span>{t(`shape.${s}`)}</span>
          </li>
        ))}
      </ul>
      <div className="sheet-actions">
        <button type="button" className="btn btn-primary" onClick={onClose} autoFocus>
          {t('how.ok')}
        </button>
      </div>
    </Dialog>
  );
}
