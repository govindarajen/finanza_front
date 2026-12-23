import { useEffect, useMemo, useState } from 'react';
import {
    useReactTable,
    getCoreRowModel,
    getPaginationRowModel,
    flexRender,
} from '@tanstack/react-table';
import moment from 'moment';

/**
 * Reusable data table built on @tanstack/react-table.
 *
 * @param {Array}  data       rows (array of objects)
 * @param {Array}  columns    [{ label, field, type, render }] — type is 'text' | 'date' | 'switch'
 *                            render(row) can return custom JSX for a cell.
 * @param {Function} onRowClick  called with the original row object
 */
export default function TableList({ data = [], columns = [], onRowClick, emptyText = 'Aucune donnée' }) {
    const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 12 });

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

    const totalPages = table.getPageCount();

    return (
        <div className="tableList mb-1">
            <div className="tableListScroll">
                <table className="table">
                    <thead>
                    {table.getHeaderGroups().map((headerGroup) => (
                        <tr key={headerGroup.id}>
                            {headerGroup.headers.map((header, index) => (
                                <th
                                    key={header.id}
                                    className={`${index === 0 ? 'rounded-start' : ''} ${index === headerGroup.headers.length - 1 ? 'rounded-end' : ''}`}
                                >
                                    {flexRender(header.column.columnDef.header, header.getContext())}
                                </th>
                            ))}
                        </tr>
                    ))}
                </thead>
                <tbody className="tableBody">
                    {table.getRowModel().rows.length === 0 && (
                        <tr>
                            <td colSpan={tableColumns.length || 1} className="text-center text-muted py-4">
                                {emptyText}
                            </td>
                        </tr>
                    )}
                    {table.getRowModel().rows.map((row) => (
                        <tr key={row.id} onClick={() => onRowClick && onRowClick(row.original)} className="table-row">
                            {row.getVisibleCells().map((cell) => (
                                <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
            </div>
            {totalPages > 1 && (
                <div className="pagination d-flex justify-content-center mb-1">
                    {Array.from({ length: totalPages }).map((_, index) => (
                        <button
                            key={index}
                            type="button"
                            className={`tablePageBtn btn btn-sm mx-1 ${pagination.pageIndex === index ? ' activePage' : ''}`}
                            onClick={() => table.setPageIndex(index)}
                        >
                            {index + 1}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
