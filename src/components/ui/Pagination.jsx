import { useTranslation } from 'react-i18next';
import { Button } from 'reactstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons';

function getPageItems(pageCount, current) {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, i) => i);
  }
  const pages = [0];
  if (current > 2) pages.push('left-ellipsis');
  const start = Math.max(1, current - 1);
  const end = Math.min(pageCount - 2, current + 1);
  for (let i = start; i <= end; i += 1) pages.push(i);
  if (current < pageCount - 3) pages.push('right-ellipsis');
  pages.push(pageCount - 1);
  return pages;
}

export default function Pagination({
  pageIndex = 0,
  pageCount = 1,
  totalItems = 0,
  pageSize = 10,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50],
}) {
  const { t } = useTranslation();
  if (totalItems <= 0) return null;

  const safeCount = Math.max(1, pageCount);
  const from = pageIndex * pageSize + 1;
  const to = Math.min(totalItems, (pageIndex + 1) * pageSize);
  const items = getPageItems(safeCount, pageIndex);

  return (
    <div className="tablePagination d-flex flex-wrap justify-content-between align-items-center gap-2">
      <div className="d-flex align-items-center gap-2 small text-muted flex-wrap">
        <span>{t('pagination_range', { from, to, total: totalItems })}</span>
        {onPageSizeChange && (
          <select
            className="form-select form-select-sm pagination-size"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            aria-label={t('pagination_rowsPerPage')}
          >
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>{t('pagination_rowsOption', { count: size })}</option>
            ))}
          </select>
        )}
      </div>
      <div className="d-flex align-items-center gap-1 flex-wrap">
        <Button
          size="sm"
          color="light"
          className="tablePageBtn"
          disabled={pageIndex <= 0}
          onClick={() => onPageChange(pageIndex - 1)}
          aria-label={t('pagination_prev')}
        >
          <FontAwesomeIcon icon={faChevronLeft} />
        </Button>
        {items.map((item, idx) => (
          item === 'left-ellipsis' || item === 'right-ellipsis' ? (
            <span key={`${item}-${idx}`} className="px-1 text-muted">…</span>
          ) : (
            <Button
              key={item}
              size="sm"
              color="light"
              className={`tablePageBtn ${item === pageIndex ? 'activePage' : ''}`}
              onClick={() => onPageChange(item)}
              aria-current={item === pageIndex ? 'page' : undefined}
            >
              {item + 1}
            </Button>
          )
        ))}
        <Button
          size="sm"
          color="light"
          className="tablePageBtn"
          disabled={pageIndex >= safeCount - 1}
          onClick={() => onPageChange(pageIndex + 1)}
          aria-label={t('pagination_next')}
        >
          <FontAwesomeIcon icon={faChevronRight} />
        </Button>
      </div>
    </div>
  );
}
