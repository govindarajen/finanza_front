import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button, Spinner } from 'reactstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from 'react-i18next';

const MENU_WIDTH = 272;
const MENU_HEIGHT = 190;
const MENU_HEIGHT_WITH_CHECK = 255;
const GAP = 6;
const VIEWPORT_MARGIN = 8;

/**
 * Icon action button that opens a confirmation menu (rendered in a portal so
 * it is never clipped by scrollable tables). Used to force-generate an
 * additional occurrence of an already generated rule.
 * When `checkLabel` is provided, a checkbox is shown and its checked state is
 * passed to `onConfirm(checked)`.
 */
export default function ConfirmActionDropdown({
  onConfirm,
  icon,
  confirmIcon,
  loading = false,
  disabled = false,
  title = '',
  buttonColor = 'warning',
  confirmTitle,
  confirmHelp,
  confirmLabel,
  checkLabel,
  checkDefault = false,
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [checked, setChecked] = useState(checkDefault);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  const computePosition = () => {
    const rect = (buttonRef.current || wrapperRef.current)?.getBoundingClientRect();
    if (!rect) return null;
    const menuHeight = checkLabel ? MENU_HEIGHT_WITH_CHECK : MENU_HEIGHT;
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const left = Math.min(
      Math.max(VIEWPORT_MARGIN, rect.right - MENU_WIDTH),
      Math.max(VIEWPORT_MARGIN, viewportW - MENU_WIDTH - VIEWPORT_MARGIN)
    );
    let top = rect.top - menuHeight - GAP;
    if (top < VIEWPORT_MARGIN) {
      top = rect.bottom + GAP;
    }
    if (top + menuHeight > viewportH - VIEWPORT_MARGIN) {
      top = Math.max(VIEWPORT_MARGIN, viewportH - menuHeight - VIEWPORT_MARGIN);
    }
    return { top, left };
  };

  const closeMenu = () => {
    setOpen(false);
    setChecked(checkDefault);
  };

  const toggleMenu = (event) => {
    event.stopPropagation();
    if (loading || disabled) return;
    if (open) {
      closeMenu();
      return;
    }
    const nextPosition = computePosition();
    if (!nextPosition) return;
    setPosition(nextPosition);
    setChecked(checkDefault);
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (event) => {
      if (wrapperRef.current?.contains(event.target)) return;
      if (menuRef.current?.contains(event.target)) return;
      closeMenu();
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') closeMenu();
    };
    const handleViewportChange = () => {
      const nextPosition = computePosition();
      if (nextPosition) setPosition(nextPosition);
      else closeMenu();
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

  const handleConfirm = () => {
    const nextChecked = checked;
    closeMenu();
    onConfirm(nextChecked);
  };

  return (
    <span
      ref={wrapperRef}
      className="d-inline-flex"
      onClick={(e) => e.stopPropagation()}
    >
      <Button
        ref={buttonRef}
        size="sm"
        color={buttonColor}
        disabled={loading || disabled}
        title={title}
        aria-label={title}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={toggleMenu}
      >
        {loading ? <Spinner size="sm" /> : <FontAwesomeIcon icon={icon} />}
      </Button>
      {open && createPortal(
        <div
          ref={menuRef}
          role="menu"
          className="dropdown-menu show confirmActionMenu "
          style={{
            position: 'fixed',
            top: position.top,
            left: position.left,
            width: MENU_WIDTH,
            zIndex: 1090,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <p className="dropdown-header px-2 mb-1 text-wrap">{confirmTitle}</p>
          {confirmHelp && (
            <p className="confirmActionHelp px-2 mb-2">{confirmHelp}</p>
          )}
          {checkLabel && (
            <label className="confirmActionCheck px-2 py-2 mb-1">
              <input
                type="checkbox"
                className="confirmActionCheckbox"
                checked={checked}
                onChange={(e) => setChecked(e.target.checked)}
              />
              <span>{checkLabel}</span>
            </label>
          )}
          <button
            type="button"
            role="menuitem"
            className="dropdown-item confirmActionConfirm"
            onClick={handleConfirm}
          >
            <FontAwesomeIcon icon={confirmIcon || icon} className="me-2" />
            {confirmLabel}
          </button>
          <div className="dropdown-divider" />
          <button
            type="button"
            role="menuitem"
            className="dropdown-item"
            onClick={closeMenu}
          >
            {t('cancel')}
          </button>
        </div>,
        document.body
      )}
    </span>
  );
}
