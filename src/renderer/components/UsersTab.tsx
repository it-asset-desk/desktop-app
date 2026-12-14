import React, { useState, useEffect } from 'react';
import { UserAccount } from '../../types';
import { useAlert } from './common/AlertContext';
import { useLoading } from './common/LoadingOverlay';
import { Users, UserPlus, Shield, User, Trash2, Key, CheckCircle, AlertCircle, ShieldAlert, ShieldCheck } from 'lucide-react';

interface Props {
  currentUser: UserAccount;
}

export const UsersTab: React.FC<Props> = ({ currentUser }) => {
  const { showSuccess, showError, showWarning } = useAlert();
  const { showLoading, hideLoading } = useLoading();

  const [users, setUsers] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // New user form state
  const [newUsername, setNewUsername] = useState('');
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'user'>('user');

  // Change password modal/inline state
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [editPassword, setEditPassword] = useState('');

  const loadUsers = async () => {
    try {
      const fetched = await window.api.getUsers();
      setUsers(fetched);
    } catch (err: any) {
      console.error(err);
      showError('فشل جلب المستخدمين من السيرفر', err.message);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim() || !newName.trim() || !newPassword) {
      setStatusMsg({ type: 'error', text: 'يرجى ملء جميع الحقول المطلوبة للمستخدم الجديد.' });
      showWarning('بيانات غير مكتملة', 'يرجى ملء جميع الحقول المطلوبة للمستخدم الجديد.');
      return;
    }

    setLoading(true);
    setStatusMsg(null);
    showLoading('جاري إنشاء المستخدم على السيرفر المركزي...');
    try {
      await window.api.addUser({
        username: newUsername.trim(),
        name: newName.trim(),
        password: newPassword,
        role: newRole,
      });

      const successTxt = `تم إنشاء المستخدم "${newName}" بنجاح بالسيرفر!`;
      setStatusMsg({ type: 'success', text: successTxt });
      showSuccess('تمت إضافة المستخدم', successTxt);
      setNewUsername('');
      setNewName('');
      setNewPassword('');
      setNewRole('user');
      await loadUsers();
    } catch (err: any) {
      const errTxt = err.message || 'فشل إنشاء المستخدم على السيرفر.';
      setStatusMsg({ type: 'error', text: errTxt });
      showError('فشل إنشاء المستخدم بالسيرفر', errTxt);
    } finally {
      setLoading(false);
      hideLoading();
    }
  };

  const handleUpdatePassword = async (id: number) => {
    if (!editPassword) {
      showWarning('تنبيه', 'يرجى إدخال كلمة المرور الجديدة');
      return;
    }
    showLoading('جاري تحديث كلمة المرور بالسيرفر المركزي...');
    try {
      await window.api.updateUser({ id, password: editPassword });
      showSuccess('نجاح التعديل', 'تم تحديث كلمة المرور بنجاح بالسيرفر المركزي');
      setEditingUserId(null);
      setEditPassword('');
    } catch (err: any) {
      showError('فشل التعديل', err.message || 'حدث خطأ أثناء تعديل كلمة المرور');
    } finally {
      hideLoading();
    }
  };

  const handleDeleteUser = async (user: UserAccount) => {
    if (user.id === currentUser.id) {
      showError('عملية غير مسموحة', 'لا يمكنك حذف حسابك الحالي الذي قمت بتسجيل الدخول به!');
      return;
    }

    if (!confirm(`هل أنت متأكد من حذف المستخدم "${user.name}" (${user.username}) من قاعدة بيانات السيرفر؟`)) {
      return;
    }

    showLoading('جاري حذف المستخدم من السيرفر...');
    try {
      await window.api.deleteUser(user.id);
      showSuccess('تم الحذف', `تم حذف المستخدم "${user.name}" بنجاح من السيرفر.`);
      await loadUsers();
    } catch (err: any) {
      showError('فشل الحذف من السيرفر', err.message || 'حدث خطأ أثناء حذف المستخدم');
    } finally {
      hideLoading();
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <span className="w-2.5 h-6 bg-purple-500 rounded-full inline-block"></span>
          إدارة المستخدمين والصلاحيات
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          إضافة مستخدمين جدد، وتحديد الصلاحيات بين مدير نظام (Admin) ومستخدم عادي (User).
        </p>
      </div>

      {statusMsg && (
        <div className={`p-4 rounded-xl flex items-center gap-3 text-sm ${
          statusMsg.type === 'success' ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400' : 'bg-red-500/10 border border-red-500/30 text-red-400'
        }`}>
          {statusMsg.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Grid: Create User Form & Permissions Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Create User Card */}
        <div className="lg:col-span-7 bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-xl backdrop-blur-sm">
          <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
            <UserPlus size={16} className="text-purple-400" />
            <span>إضافة مستخدم جديد</span>
          </h3>

          <form onSubmit={handleAddUser} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">اسم المستخدم (للدخول)</label>
                <input
                  type="text"
                  dir="ltr"
                  placeholder="مثال: waleed"
                  className="w-full h-11 bg-slate-900 border border-slate-700 rounded-xl px-3.5 text-sm text-white focus:outline-none focus:border-purple-500 font-mono"
                  value={newUsername}
                  onChange={e => setNewUsername(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">الاسم الظاهر / الفني</label>
                <input
                  type="text"
                  placeholder="مثال: وليد مصطفى"
                  className="w-full h-11 bg-slate-900 border border-slate-700 rounded-xl px-3.5 text-sm text-white focus:outline-none focus:border-purple-500"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">كلمة المرور</label>
                <input
                  type="password"
                  dir="ltr"
                  placeholder="••••••••"
                  className="w-full h-11 bg-slate-900 border border-slate-700 rounded-xl px-3.5 text-sm text-white focus:outline-none focus:border-purple-500 font-mono"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">الصلاحية والمسؤولية</label>
                <select
                  className="w-full h-11 bg-slate-900 border border-slate-700 rounded-xl px-3 text-sm text-white focus:outline-none focus:border-purple-500 font-bold"
                  value={newRole}
                  onChange={e => setNewRole(e.target.value as 'admin' | 'user')}
                >
                  <option value="user">مستخدم عادي (فني تسجيل وطباعة فقط)</option>
                  <option value="admin">مدير نظام (صلاحيات كاملة وحذف وإعدادات)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 mt-2 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-purple-900/30 transition-all text-sm disabled:opacity-50"
            >
              <UserPlus size={16} />
              <span>{loading ? 'جارٍ الحفظ...' : 'إنشاء المستخدم الآن'}</span>
            </button>
          </form>
        </div>

        {/* Roles explanation card */}
        <div className="lg:col-span-5 bg-slate-800/50 border border-slate-700/60 rounded-2xl p-6 space-y-4 text-xs">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            <Shield size={16} className="text-cyan-400" />
            <span>جدول الفروق بين الصلاحيات</span>
          </h3>

          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1.5">
            <div className="font-bold text-amber-400 flex items-center gap-1.5">
              <ShieldAlert size={14} />
              <span>مدير نظام (Admin):</span>
            </div>
            <ul className="list-disc list-inside text-slate-300 space-y-0.5 text-[11px]">
              <li>تسجيل الأجهزة وطباعة الملصقات والباركود.</li>
              <li>البحث في السجل وتصدير تقارير الإكسيل.</li>
              <li><strong className="text-white">حذف الأجهزة من السجل.</strong></li>
              <li><strong className="text-white">تعديل إعدادات الطابعة والمنظومة.</strong></li>
              <li><strong className="text-white">إدارة وحذف وإضافة المستخدمين وتغيير كلمات السر.</strong></li>
            </ul>
          </div>

          <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 space-y-1.5">
            <div className="font-bold text-cyan-400 flex items-center gap-1.5">
              <ShieldCheck size={14} />
              <span>مستخدم عادي (User):</span>
            </div>
            <ul className="list-disc list-inside text-slate-300 space-y-0.5 text-[11px]">
              <li>تسجيل أجهزة الصيانة وطباعة الملصقات.</li>
              <li>استعراض سجل الأجهزة وإعادة طباعة الباركود.</li>
              <li>تصدير تقارير الإكسيل والبحث بالسكانر.</li>
              <li><span className="text-red-400 font-bold">لا يمكنه حذف أي جهاز من السجل.</span></li>
              <li><span className="text-red-400 font-bold">لا يمكنه تعديل إعدادات الطابعة أو المستخدمين.</span></li>
            </ul>
          </div>
        </div>
      </div>

      {/* Users List Table */}
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-xl backdrop-blur-sm">
        <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
          <Users size={16} className="text-cyan-400" />
          <span>المستخدمين المسجلين في النظام ({users.length})</span>
        </h3>

        <div className="overflow-x-auto rounded-xl border border-slate-700/60">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-900/80 text-slate-400 font-semibold border-b border-slate-700/60">
              <tr>
                <th className="py-3 px-3.5">الاسم الظاهر</th>
                <th className="py-3 px-3.5">اسم المستخدم</th>
                <th className="py-3 px-3.5">الصلاحية (Role)</th>
                <th className="py-3 px-3.5">تاريخ الإنشاء</th>
                <th className="py-3 px-3.5 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/40 font-medium">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-slate-700/20 transition-colors">
                  <td className="py-3 px-3.5 text-white font-bold flex items-center gap-2">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                      u.role === 'admin' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                    }`}>
                      {u.role === 'admin' ? <Shield size={14} /> : <User size={14} />}
                    </div>
                    <span>{u.name}</span>
                    {u.id === currentUser.id && (
                      <span className="text-[10px] bg-slate-700 text-slate-300 px-1.5 py-0.5 rounded">حسابك الحالي</span>
                    )}
                  </td>
                  <td className="py-3 px-3.5 font-mono text-slate-300">{u.username}</td>
                  <td className="py-3 px-3.5">
                    {u.role === 'admin' ? (
                      <span className="bg-amber-500/10 border border-amber-500/30 text-amber-400 px-2.5 py-0.5 rounded-full font-bold text-[11px] inline-flex items-center gap-1">
                        <Shield size={11} />
                        مدير نظام (Admin)
                      </span>
                    ) : (
                      <span className="bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 px-2.5 py-0.5 rounded-full font-bold text-[11px] inline-flex items-center gap-1">
                        <User size={11} />
                        مستخدم عادي (User)
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3.5 text-slate-400 font-mono text-[11px]">
                    {u.createdAt ? u.createdAt.slice(0, 10) : '---'}
                  </td>
                  <td className="py-3 px-3.5 text-center">
                    <div className="flex items-center justify-center gap-2">
                      {editingUserId === u.id ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="password"
                            placeholder="كلمة السر الجديدة"
                            className="h-8 w-32 bg-slate-900 border border-slate-700 rounded-lg px-2 text-xs text-white"
                            value={editPassword}
                            onChange={e => setEditPassword(e.target.value)}
                          />
                          <button
                            onClick={() => handleUpdatePassword(u.id)}
                            className="h-8 px-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold"
                          >
                            حفظ
                          </button>
                          <button
                            onClick={() => { setEditingUserId(null); setEditPassword(''); }}
                            className="h-8 px-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg text-xs"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => setEditingUserId(u.id)}
                            title="تغيير كلمة المرور"
                            className="p-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 transition-colors"
                          >
                            <Key size={14} />
                          </button>

                          {u.id !== currentUser.id && (
                            <button
                              onClick={() => handleDeleteUser(u)}
                              title="حذف المستخدم"
                              className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

