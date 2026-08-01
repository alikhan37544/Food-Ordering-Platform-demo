import React, { useEffect, useState } from 'react';
import type { AuditLog } from '../../types';
import * as adminApi from '../../api/admin';
import { Card } from '../../components/ui/Card';
import { Spinner } from '../../components/ui/Spinner';
import { Select } from '../../components/ui/Select';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState } from '../../components/ui/EmptyState';

export function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('all');
  const [page, setPage] = useState(1);
  const perPage = 20;

  useEffect(() => {
    adminApi.getAuditLogs().then((res) => {
      if (res.success && res.data) setLogs(res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const filtered = actionFilter === 'all' ? logs : logs.filter((l) => l.action === actionFilter);

  const totalPages = Math.ceil(filtered.length / perPage);
  const paged = filtered.slice((page - 1) * perPage, page * perPage);

  const uniqueActions = [...new Set(logs.map((l) => l.action))];

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Audit Logs</h1>

      <Select
        options={[{ value: 'all', label: 'All Actions' }, ...uniqueActions.map((a) => ({ value: a, label: a }))]}
        value={actionFilter}
        onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}
        className="max-w-xs"
      />

      {paged.length === 0 ? (
        <EmptyState icon="📝" title="No audit logs" description="No audit logs match the current filter" />
      ) : (
        <>
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase px-4 py-3">Timestamp</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase px-4 py-3">Action</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase px-4 py-3">Entity</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {paged.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{new Date(log.created_at).toLocaleString()}</td>
                    <td className="px-4 py-3 text-sm font-medium">{log.action}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{log.entity_type} #{log.entity_id}</td>
                    <td className="px-4 py-3 text-xs text-gray-500 max-w-xs truncate">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
