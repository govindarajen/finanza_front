import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Button } from 'reactstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrashCan } from '@fortawesome/free-solid-svg-icons';

const MENU_WIDTH = 210;
const MENU_HEIGHT = 134;
const GAP = 6;
const VIEWPORT_MARGIN = 8;

/**
 * Trash icon button that opens a small confirmation menu positioned right
 * above the button (rendered in a portal to avoid clipping/positioning issues
 * inside tables and cards). Stops click propagation so it also works inside
 * clickable table rows.
 */
export default function ConfirmDeleteButton({
  deleteFunction, data, afterDelete, title, size = 'sm',
}) {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  const computePosition = () => {
    const rect = (buttonRef.current || wrapperRef.current)?.getBoundingClientRect();
    if (!rect) return null;
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const left = Math.min(
      Math.max(VIEWPORT_MARGIN, rect.right - MENU_WIDTH),
      Math.max(VIEWPORT_MARGIN, viewportW - MENU_WIDTH - VIEWPORT_MARGIN)
    );
    let top = rect.top - MENU_HEIGHT - GAP;
    if (top < VIEWPORT_MARGIN) {
      top = rect.bottom + GAP;
    }
    if (top + MENU_HEIGHT > viewportH - VIEWPORT_MARGIN) {
      top = Math.max(VIEWPORT_MARGIN, viewportH - MENU_HEIGHT - VIEWPORT_MARGIN);
    }
    return { top, left };
  };

  const toggleMenu = (event) => {
    event.stopPropagation();
    if (open) {
      setOpen(false);
      return;
    }
    const nextPosition = computePosition();
    if (!nextPosition) return;
    setPosition(nextPosition);
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (event) => {
      if (wrapperRef.current?.contains(event.target)) return;
      if (menuRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const handleViewportChange = () => {
      const nextPosition = computePosition();
      if (nextPosition) setPosition(nextPosition);
      else setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleDelete = () => {
    dispatch(deleteFunction(data));
    setOpen(false);
    if (typeof afterDelete === 'function') afterDelete();
  };

  return (
    <span
      ref={wrapperRef}
      className="d-inline-flex"
      onClick={(e) => e.stopPropagation()}
    >
      <Button
        ref={buttonRef}
        size={size}
        color="outline-danger"
        title={title || t('delete')}
        aria-label={title || t('delete')}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={toggleMenu}
      >
        <FontAwesomeIcon icon={faTrashCan} />
      </Button>
      {open && createPortal(
        <div
          ref={menuRef}
          role="menu"
          className="dropdown-menu show shadow-sm confirmDeleteMenu"
          style={{ position: 'fixed', top: position.top, left: position.left, width: MENU_WIDTH, zIndex: 1090 }}
        >
          <p className="dropdown-header px-2">{t('confirmDeleteTitle')}</p>
          <button type="button" role="menuitem" className="dropdown-item text-danger" onClick={handleDelete}>
            <FontAwesomeIcon icon={faTrashCan} className="me-2" />
            {t('delete')}
          </button>
          <div className="dropdown-divider" />
          <button type="button" role="menuitem" className="dropdown-item" onClick={() => setOpen(false)}>
            {t('cancel')}
          </button>
        </div>,
        document.body
      )}
    </span>
  );
}
