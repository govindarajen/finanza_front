import { useId, useState } from 'react';
import { Collapse } from 'reactstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronDown } from '@fortawesome/free-solid-svg-icons';

/**
 * Reusable collapsible section with a clickable header.
 * @param {string} title      Header label
 * @param {object} icon       FontAwesome icon definition (optional)
 * @param {boolean} defaultOpen Start expanded (default false)
 */
export default function CollapsibleSection({
  title, icon, defaultOpen = false, className = '', children,
}) {
  const [open, setOpen] = useState(defaultOpen);
  const generatedId = useId();
  const contentId = `collapsible-${generatedId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <div className={`collapsible-section ${className}`}>
      <button
        type="button"
        className="collapsible-section-header"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={contentId}
      >
        <span className="d-flex align-items-center gap-2 min-w-0">
          {icon && <FontAwesomeIcon icon={icon} />}
          <span className="fw-bold text-uppercase small text-muted text-truncate">{title}</span>
        </span>
        <FontAwesomeIcon
          icon={faChevronDown}
          className={`collapsible-section-chevron ${open ? 'open' : ''}`}
        />
      </button>
      <Collapse isOpen={open} id={contentId}>
        <div className="collapsible-section-body pt-2">
          {children}
        </div>
      </Collapse>
    </div>
  );
}
