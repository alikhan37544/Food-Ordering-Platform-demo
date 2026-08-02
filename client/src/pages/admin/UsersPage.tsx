import React, { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import type { User, UserRole } from '../../types';
import { USER_ROLES } from '../../types';
import * as adminApi from '../../api/admin';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { SearchInput } from '../../components/ui/SearchInput';
import { Select } from '../../components/ui/Select';
import { Spinner } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';

export function UsersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  useEffect(() => {
    adminApi.getUsers().then((res) => {
      if (res.success && res.data) setUsers(res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleRoleChange = async (id: number, role: string) => {
    try {
      await adminApi.updateUserRole(id, role);
      setUsers(users.map((u) => (u.id === id ? { ...u, role: role as UserRole } : u)));
      showToast({ type: 'success', message: 'Role updated!' });
    } catch {
      showToast({ type: 'error', message: 'Failed to update role' });
    }
  };

  const handleSuspend = async (id: number, current: boolean) => {
    try {
      await adminApi.suspendUser(id);
      setUsers(users.map((u) => (u.id === id ? { ...u, is_active: !current } : u)));
      showToast({ type: 'success', message: `User ${current ? 'suspended' : 'reactivated'}!` });
    } catch {
      showToast({ type: 'error', message: 'Failed to update user' });
    }
  };

  const filtered = users.filter((u) => {
    if (search) {
      const q = search.toLowerCase();
      if (!u.name.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false;
    }
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    return true;
  });

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Users</h1>

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Search users..." className="flex-1" />
        <Select
          options={[{ value: 'all', label: 'All Roles' }, ...USER_ROLES.map((r) => ({ value: r, label: r.charAt(0).toUpperCase() + r.slice(1) }))]}
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="sm:w-48"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<Users className="w-12 h-12" strokeWidth={1.5} />} title="No users found" description="Try adjusting your search or filter" />
      ) : (
        <div className="bg-[var(--color-surface-raised)] rounded-[var(--radius-lg)] border border-[var(--color-border)] overflow-hidden">
          <table className="w-full">
            <thead className="bg-[var(--color-surface-alt)]">
              <tr>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">User</th>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Role</th>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3 hidden sm:table-cell">Status</th>
                <th className="text-right text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-[var(--color-surface-alt)]">
                  <td className="px-4 py-3">
                    <p className="text-sm font-medium text-[var(--color-text-primary)]">{u.name}</p>
                    <p className="text-xs text-[var(--color-text-secondary)]">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      className="border border-[var(--color-border)] rounded px-2 py-1 text-xs"
                    >
                      {USER_ROLES.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell">
                    <Badge variant={u.is_active ? 'success' : 'danger'} dot>
                      {u.is_active ? 'Active' : 'Suspended'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="ghost" size="sm" onClick={() => handleSuspend(u.id, u.is_active)}>
                      {u.is_active ? '⏸️ Suspend' : '▶️ Activate'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}