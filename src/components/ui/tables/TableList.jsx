import { useEffect, useMemo, useState } from 'react';
import {
    useReactTable,
    getCoreRowModel,
    getPaginationRowModel,
    flexRender,
} from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import moment from 'moment';
import Pagination from '../Pagination';

/**
 * Reusable data table built on @tanstack/react-table.
 *
 * @param {Array}  data       rows (array of objects)
 * @param {Array}  columns    [{ label, field, type, render }] — type is 'text' | 'date' | 'switch'
 *                            render(row) can return custom JSX for a cell.
 * @param {Function} onRowClick  called with the original row object
 * @param {boolean} selectable   show row checkboxes (bulk actions)
 * @param {Array} selectedRowIds controlled selected row ids
 * @param {Function} onSelectionChange called with new selected ids array
 * @param {Function} getRowId    row => id (defaults to row._id)
 */
export default function TableList({
    data = [],
    columns = [],
    onRowClick,
    emptyText = 'Aucune donnée',
    selectable = false,
    selectedRowIds = [],
    onSelectionChange,
    getRowId = (row) => row?._id,
    pageSizeOptions = [10, 25, 50],
    initialPageSize = 10,
}) {
    const { t } = useTranslation();
    const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: initialPageSize });

    // Reset to first page when the dataset changes.
    useEffect(() => {
        setPagination((prev) => (prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }));
    }, [data]);

    const tableColumns = useMemo(
        () =>
            columns.map((col) => ({
                accessorKey: col.field,
                header: col.label,
                cell: (info) => {
                    if (typeof col.render === 'function') {
                        return col.render(info.row.original);
                    }
                    const value = info.getValue();
                    if (col.type === 'date') {
                        return value ? moment(value).format('YYYY-MM-DD') : '';
                    }
                    if (col.type === 'switch') {
                        return <input type="checkbox" checked={!!value} readOnly />;
                    }
                    return value ?? '';
                },
            })),
        [columns]
    );

    const table = useReactTable({
        data,
        columns: tableColumns,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        state: { pagination },
        onPaginationChange: setPagination,
    });

    const totalPages = Math.max(1, table.getPageCount());
    const pageRows = table.getRowModel().rows;
    const selectedKeySet = useMemo(
        () => new Set((selectedRowIds || []).map((id) => String(id))),
        [selectedRowIds]
    );
    const allPageSelected = pageRows.length > 0 && pageRows.every(
        (row) => selectedKeySet.has(String(getRowId(row.original)))
    );

    const togglePage = () => {
        if (!onSelectionChange) return;
        const pageIds = pageRows.map((row) => getRowId(row.original));
        if (allPageSelected) {
            const pageKeySet = new Set(pageIds.map(String));
            onSelectionChange((selectedRowIds || []).filter((id) => !pageKeySet.has(String(id))));
        } else {
            const existing = new Map((selectedRowIds || []).map((id) => [String(id), id]));
            pageIds.forEach((id) => existing.set(String(id), id));
            onSelectionChange([...existing.values()]);
        }
    };

    const toggleRow = (row) => {
        if (!onSelectionChange) return;
        const id = getRowId(row);
        if (selectedKeySet.has(String(id))) {
            onSelectionChange((selectedRowIds || []).filter((x) => String(x) !== String(id)));
        } else {
            onSelectionChange([...(selectedRowIds || []), id]);
        }
    };

    return (
        <div className="tableList mb-1">
            <div className="tableListScroll">
                <table className="table">
                    <thead>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <tr key={headerGroup.id}>
                                {selectable && (
                                    <th className="select-col rounded-start">
                                        <input
                                            type="checkbox"
                                            className="form-check-input"
                                            checked={allPageSelected}
                                            onChange={togglePage}
                                            aria-label={t('select_all_page')}
                                        />
                                    </th>
                                )}
                                {headerGroup.headers.map((header, index) => (
                                    <th
                                        key={header.id}
                                        className={`${!selectable && index === 0 ? 'rounded-start' : ''} ${index === headerGroup.headers.length - 1 ? 'rounded-end' : ''}`}
                                    >
                                        {flexRender(header.column.columnDef.header, header.getContext())}
                                    </th>
                                ))}
                            </tr>
                        ))}
                    </thead>
                    <tbody className="tableBody">
                        {pageRows.length === 0 && (
                            <tr>
                                <td
                                    colSpan={tableColumns.length + (selectable ? 1 : 0) || 1}
                                    className="text-center text-muted py-4"
                                >
                                    {emptyText}
                                </td>
                            </tr>
                        )}
                        {pageRows.map((row) => (
                            <tr key={row.id} onClick={() => onRowClick && onRowClick(row.original)} className="table-row">
                                {selectable && (
                                    <td className="select-col" onClick={(e) => e.stopPropagation()}>
                                        <input
                                            type="checkbox"
                                            className="form-check-input"
                                            checked={selectedKeySet.has(String(getRowId(row.original)))}
                                            onChange={() => toggleRow(row.original)}
                                            aria-label={t('select_row')}
                                        />
                                    </td>
                                )}
                                {row.getVisibleCells().map((cell) => (
                                    <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <Pagination
                pageIndex={pagination.pageIndex}
                pageCount={totalPages}
                totalItems={data.length}
                pageSize={pagination.pageSize}
                onPageChange={(idx) => setPagination((prev) => ({ ...prev, pageIndex: idx }))}
                onPageSizeChange={(size) => setPagination({ pageIndex: 0, pageSize: size })}
                pageSizeOptions={pageSizeOptions}
            />
        </div>
    );
}
