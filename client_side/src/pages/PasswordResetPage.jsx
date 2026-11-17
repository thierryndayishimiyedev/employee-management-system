import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/api'
import { useLanguage } from '../context/LanguageContext'

export function RequestPasswordResetPage() {
  const { t } = useLanguage()
  const [email, setEmail] = useState(''); const [role, setRole] = useState('OWNER'); const [sending, setSending] = useState(false)
  const submit = async (event) => { event.preventDefault(); setSending(true); try { const response = await api.post('/auth/password-reset/request', { email, role }); toast.success(response.data?.data?.message || t('passwordReset.resetRequestSuccess')); } catch (error) { toast.error(error.response?.data?.message || t('passwordReset.resetRequestFailed')); } finally { setSending(false); } }
  return <PublicCard title={t('passwordReset.ownerSuperAdminTitle')}><p className="text-sm text-slate-600">{t('passwordReset.ownerSuperAdminDescription')}</p><form onSubmit={submit} className="mt-5 space-y-4"><label className="block text-sm font-semibold">{t('passwordReset.accountType')}<select value={role} onChange={(event) => setRole(event.target.value)} className="mt-1 w-full rounded-lg border p-3"><option value="OWNER">Owner</option><option value="SUPER_ADMIN">Super Admin</option></select></label><label className="block text-sm font-semibold">{t('passwordReset.verifiedEmail')}<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-lg border p-3" /></label><button disabled={sending} className="w-full rounded-lg bg-blue-700 p-3 font-bold text-white disabled:opacity-60">{sending ? t('passwordReset.sending') : t('passwordReset.sendResetLink')}</button></form></PublicCard>
}

export function ConfirmPasswordResetPage() {
  const { t } = useLanguage()
  const [search] = useSearchParams(); const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState(''); const [saving, setSaving] = useState(false)
  const submit = async (event) => { event.preventDefault(); if (password !== confirm) return toast.error(t('passwordReset.passwordMismatch')); setSaving(true); try { const response = await api.post('/auth/password-reset/confirm', { token: search.get('token'), password }); toast.success(response.data?.data?.message || t('passwordReset.resetSuccess')); } catch (error) { toast.error(error.response?.data?.message || t('passwordReset.resetFailed')); } finally { setSaving(false); } }
  return <PublicCard title={t('passwordReset.chooseNewPassword')}><form onSubmit={submit} className="space-y-4"><label className="block text-sm font-semibold">{t('passwordReset.newPassword')}<input required minLength="8" type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 w-full rounded-lg border p-3" /></label><label className="block text-sm font-semibold">{t('passwordReset.confirmNewPassword')}<input required minLength="8" type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} className="mt-1 w-full rounded-lg border p-3" /></label><button disabled={saving} className="w-full rounded-lg bg-blue-700 p-3 font-bold text-white disabled:opacity-60">{saving ? t('passwordReset.saving') : t('passwordReset.resetPassword')}</button></form></PublicCard>
}

function PublicCard({ title, children }) {
  const { t } = useLanguage()
  return <main className="flex min-h-screen items-center justify-center bg-slate-50 p-5"><section className="w-full max-w-md rounded-2xl border bg-white p-7 shadow-sm"><p className="text-xs font-bold uppercase tracking-wider text-blue-700">C.M.K Gatsibo</p><h1 className="mt-2 text-2xl font-bold text-slate-900">{title}</h1>{children}<Link to="/login" className="mt-5 inline-block text-sm font-semibold text-blue-700">{t('passwordReset.backToSignIn')}</Link></section></main>
}
