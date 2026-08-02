import React, { useEffect, useState } from 'react';
import { MapPin, Bell } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import * as authApi from '../../api/auth';
import * as addressesApi from '../../api/addresses';
import * as usersApi from '../../api/users';
import * as loyaltyApi from '../../api/loyalty';
import * as notificationsApi from '../../api/notifications';
import type { SavedAddress, Notification, User } from '../../types';
import { Tabs } from '../../components/ui/Tabs';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { useToast } from '../../components/ui/Toast';

export function ProfilePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('profile');

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">My Profile</h1>
      <Tabs
        tabs={[
          { key: 'profile', label: 'Profile' },
          { key: 'addresses', label: 'Addresses' },
          { key: 'loyalty', label: 'Loyalty' },
          { key: 'notifications', label: 'Notifications' },
        ]}
        activeKey={activeTab}
        onChange={setActiveTab}
      />
      {activeTab === 'profile' && <ProfileTab user={user!} />}
      {activeTab === 'addresses' && <AddressesTab />}
      {activeTab === 'loyalty' && <LoyaltyTab />}
      {activeTab === 'notifications' && <NotificationsTab />}
    </div>
  );
}

function ProfileTab({ user }: { user: User }) {
  const { showToast } = useToast();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ?? '');
  const [birthday, setBirthday] = useState(user.birthday ?? '');
  const [marketing, setMarketing] = useState(user.marketing_opt_in);
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');

  const handleSave = async () => {
    setSaving(true);
    try {
      await usersApi.updateProfile({ name, phone, birthday, marketing_opt_in: marketing });
      showToast({ type: 'success', message: 'Profile updated!' });
    } catch {
      showToast({ type: 'error', message: 'Failed to update profile' });
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await authApi.changePassword({ currentPassword: currentPass, newPassword: newPass });
      showToast({ type: 'success', message: 'Password changed!' });
      setShowPassword(false);
      setCurrentPass('');
      setNewPass('');
    } catch {
      showToast({ type: 'error', message: 'Failed to change password' });
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <h3 className="font-semibold text-[var(--color-text-primary)] mb-4">Personal Information</h3>
        <div className="space-y-4">
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Email" value={user.email} disabled />
          <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Input label="Birthday" type="date" value={birthday} onChange={(e) => setBirthday(e.target.value)} />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={marketing}
              onChange={(e) => setMarketing(e.target.checked)}
              className="rounded text-[var(--color-primary)]"
            />
            Receive marketing emails
          </label>
          <Button variant="primary" onClick={handleSave} loading={saving}>Save Changes</Button>
        </div>
      </Card>

      <Card>
        <h3 className="font-semibold text-[var(--color-text-primary)] mb-4">Change Password</h3>
        {!showPassword ? (
          <Button variant="outline" onClick={() => setShowPassword(true)}>Change Password</Button>
        ) : (
          <form onSubmit={handleChangePassword} className="space-y-4">
            <Input label="Current Password" type="password" value={currentPass} onChange={(e) => setCurrentPass(e.target.value)} required />
            <Input label="New Password" type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} required />
            <div className="flex gap-3">
              <Button type="submit" variant="primary">Update Password</Button>
              <Button variant="ghost" onClick={() => setShowPassword(false)}>Cancel</Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}

function AddressesTab() {
  const { showToast } = useToast();
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ label: '', address_line: '', city: '', postcode: '' });

  useEffect(() => {
    addressesApi.list().then((res) => {
      if (res.success && res.data) setAddresses(res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleAdd = async () => {
    try {
      const res = await addressesApi.create(form);
      if (res.success && res.data) {
        setAddresses([...addresses, res.data]);
        setShowModal(false);
        setForm({ label: '', address_line: '', city: '', postcode: '' });
        showToast({ type: 'success', message: 'Address added!' });
      }
    } catch {
      showToast({ type: 'error', message: 'Failed to add address' });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await addressesApi.remove(id);
      setAddresses(addresses.filter((a) => a.id !== id));
      showToast({ type: 'success', message: 'Address removed' });
    } catch {
      showToast({ type: 'error', message: 'Failed to remove address' });
    }
  };

  if (loading) return <div className="py-8 flex justify-center"><Spinner /></div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold text-[var(--color-text-primary)]">Saved Addresses</h3>
        <Button variant="primary" size="sm" onClick={() => setShowModal(true)}>+ Add Address</Button>
      </div>

      {addresses.length === 0 ? (
        <EmptyState icon={<MapPin className="w-12 h-12" strokeWidth={1.5} />} title="No addresses saved" description="Add an address for faster checkout" />
      ) : (
        addresses.map((a) => (
          <Card key={a.id} className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <p className="font-medium text-[var(--color-text-primary)]">{a.label}</p>
                {a.is_default && <Badge variant="info" dot>Default</Badge>}
              </div>
              <p className="text-sm text-[var(--color-text-secondary)]">{a.address_line}, {a.city}, {a.postcode}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => addressesApi.setDefault(a.id)}>Set Default</Button>
              <Button variant="ghost" size="sm" onClick={() => handleDelete(a.id)}>🗑️</Button>
            </div>
          </Card>
        ))
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add Address">
        <div className="space-y-3">
          <Input label="Label" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Home" />
          <Input label="Address" value={form.address_line} onChange={(e) => setForm({ ...form, address_line: e.target.value })} />
          <Input label="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          <Input label="Postcode" value={form.postcode} onChange={(e) => setForm({ ...form, postcode: e.target.value })} />
          <Button variant="primary" className="w-full" onClick={handleAdd}>Save Address</Button>
        </div>
      </Modal>
    </div>
  );
}

function LoyaltyTab() {
  const [balance, setBalance] = useState<{ balance: number } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loyaltyApi.getBalance().then((res) => {
      if (res.success && res.data) setBalance(res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="py-8 flex justify-center"><Spinner /></div>;

  return (
    <div className="space-y-6">
      <Card className="text-center py-8">
        <p className="text-sm text-[var(--color-text-secondary)] mb-2">Your Points Balance</p>
        <p className="text-5xl font-bold text-[var(--color-primary)]">{balance?.balance ?? 0}</p>
        <p className="text-sm text-[var(--color-text-muted)] mt-2">Earn 1 point per £1 spent</p>
      </Card>
    </div>
  );
}

function NotificationsTab() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    notificationsApi.list().then((res) => {
      if (res.success && res.data) setNotifications(res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleMarkAll = async () => {
    try {
      await notificationsApi.markAllRead();
      setNotifications(notifications.map((n) => ({ ...n, is_read: true })));
      showToast({ type: 'success', message: 'All marked as read' });
    } catch {
      showToast({ type: 'error', message: 'Failed to mark as read' });
    }
  };

  if (loading) return <div className="py-8 flex justify-center"><Spinner /></div>;

  if (notifications.length === 0) {
    return <EmptyState icon={<Bell className="w-12 h-12" strokeWidth={1.5} />} title="No notifications" description="You're all caught up!" />;
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button variant="ghost" size="sm" onClick={handleMarkAll}>Mark all read</Button>
      </div>
      {notifications.map((n) => (
        <Card key={n.id} className={n.is_read ? '' : 'border-l-4 border-l-[var(--color-primary)]'}>
          <h4 className="font-medium text-sm text-[var(--color-text-primary)]">{n.title}</h4>
          <p className="text-sm text-[var(--color-text-secondary)] mt-1">{n.body}</p>
          <p className="text-xs text-[var(--color-text-muted)] mt-2">{new Date(n.created_at).toLocaleString()}</p>
        </Card>
      ))}
    </div>
  );
}
