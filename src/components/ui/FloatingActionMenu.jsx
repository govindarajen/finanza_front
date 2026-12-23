import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus } from '@fortawesome/free-solid-svg-icons';

export default function FloatingActionMenu({ items = [], label }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (!items.length) return null;

  return (
    <>
      {open && <div className="fab-backdrop" onClick={() => setOpen(false)} />}
      <div className={`fab${open ? ' open' : ''}`}>
        {open && (
          <div className="fab-menu">
            {items.map((item, index) => (
              <button
                key={item.key || index}
                type="button"
                className={`fab-item${item.className ? ` ${item.className}` : ''}`}
                style={{ animationDelay: `${index * 40}ms` }}
                onClick={() => {
                  setOpen(false);
                  if (typeof item.onClick === 'function') item.onClick();
                }}
              >
                <span className="fab-item-icon">
                  <FontAwesomeIcon icon={item.icon || faPlus} />
                </span>
                <span className="fab-item-label">{item.label}</span>
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          className="fab-btn"
          onClick={() => setOpen((prev) => !prev)}
          aria-label={label || t('fab_open')}
          aria-expanded={open}
        >
          <FontAwesomeIcon icon={faPlus} />
        </button>
      </div>
    </>
  );
}
