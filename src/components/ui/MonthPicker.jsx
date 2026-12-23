import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { pad2, todayMonth } from '../../helpers/finance';

/**
 * Month + year selector (instead of a native `input[type=month]` that requires
 * typing). Value format: `YYYY-MM`, or `''` when `allowEmpty` is enabled.
 */
export default function MonthPicker({
  value,
  onChange,
  allowEmpty = false,
  className = '',
  selectClassName = 'form-select',
}) {
  const { t } = useTranslation();
  const currentMonth = todayMonth();
  const currentYear = currentMonth.slice(0, 4);
  const [valueYear, valueMonth] = value ? String(value).split('-') : ['', ''];
  const displayYear = valueYear || currentYear;

  const years = useMemo(() => {
    const thisYear = Number(currentYear);
    const list = [];
    for (let year = thisYear + 10; year >= thisYear - 20; year -= 1) {
      list.push(String(year));
    }
    if (valueYear && !list.includes(valueYear)) list.push(valueYear);
    return list.sort((a, b) => Number(b) - Number(a));
  }, [currentYear, valueYear]);

  const handleMonthChange = (event) => {
    const nextMonth = event.target.value;
    if (!nextMonth) {
      onChange('');
      return;
    }
    onChange(`${displayYear}-${nextMonth}`);
  };

  const handleYearChange = (event) => {
    const nextYear = event.target.value;
    const nextMonth = valueMonth || currentMonth.slice(5, 7);
    onChange(`${nextYear}-${nextMonth}`);
  };

  return (
    <div className={`monthPicker d-flex align-items-center gap-1 ${className}`}>
      <select
        className={selectClassName}
        value={valueMonth}
        onChange={handleMonthChange}
        aria-label={t('month')}
      >
        {allowEmpty && <option value="">{t('transactions_filterAllMonths')}</option>}
        {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
          <option key={month} value={pad2(month)}>{t(`month_${month}`)}</option>
        ))}
      </select>
      <select
        className={selectClassName}
        value={displayYear}
        onChange={handleYearChange}
        aria-label={t('year')}
      >
        {years.map((year) => (
          <option key={year} value={year}>{year}</option>
        ))}
      </select>
    </div>
  );
}
