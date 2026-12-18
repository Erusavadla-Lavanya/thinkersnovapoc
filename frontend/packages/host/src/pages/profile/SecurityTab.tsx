import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { Banner } from '../../components/ui';
import { ROLE_LABELS } from '../../components/layout/navigation';
import { apiRequest } from '../../utils/api';
import SectionCard from './SectionCard';

/** Sign-in details and password change. Uses the existing emailed-code reset; passwords stay in Cognito. */
export default function SecurityTab({ user, lastLoginAt }: { user: any; lastLoginAt?: string | null }) {
  const { email } = user; // always the signed-in account, also when a super admin's profile shows a linked employee
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const post = async (path: string, body: object, onDone: () => void) => {
    setBusy(true);
    setMessage(null);
    try {
      await apiRequest(path, { method: 'POST', body: JSON.stringify(body) });
      onDone();
    } catch (err: any) {
      setMessage({ kind: 'error', text: err.message || 'Something went wrong' });
    }
    setBusy(false);
  };

  const sendCode = () =>
    post('/auth/forgot-password', { email }, () => {
      setCodeSent(true);
      setMessage({ kind: 'success', text: `We sent a verification code to ${email}.` });
    });

  const changePassword = (event: React.FormEvent) => {
    event.preventDefault();
    if (password !== confirm) {
      setMessage({ kind: 'error', text: "Passwords don't match" });
      return;
    }
    void post('/auth/reset-password', { email, code: code.trim(), newPassword: password }, () => {
      setCodeSent(false);
      setCode('');
      setPassword('');
      setConfirm('');
      setMessage({ kind: 'success', text: 'Your password was changed.' });
    });
  };

  return (
    <div className="space-y-4">
      <SectionCard
        title="Sign-in details"
        groups={[{ fields: [
          { key: 'email', label: 'Sign-in email', locked: true },
          { key: 'role', label: 'Role', locked: true },
          { key: 'lastLogin', label: 'Last sign-in', locked: true },
        ] }]}
        values={{ email, role: ROLE_LABELS[user.role], lastLogin: lastLoginAt && new Date(lastLoginAt).toLocaleString('en-GB') }}
      />
      <section className="hrms-card space-y-4 p-6">
        <div>
          <h3 className="text-[15.5px] font-bold text-slate-900">Password</h3>
          <p className="mt-0.5 text-[12px] text-slate-500">We email you a code to confirm it is you.</p>
        </div>
        {message && <Banner kind={message.kind}>{message.text}</Banner>}
        {!codeSent ? (
          <button type="button" onClick={sendCode} disabled={busy} className="hrms-btn-primary"><KeyRound size={15} /> {busy ? 'Sending…' : 'Change password'}</button>
        ) : (
          <form onSubmit={changePassword} className="grid max-w-md gap-3">
            <input className="hrms-input" placeholder="Verification code" aria-label="Verification code" autoComplete="one-time-code" required minLength={4} value={code} onChange={(e) => setCode(e.target.value)} />
            <input className="hrms-input" type="password" placeholder="New password" aria-label="New password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
            <input className="hrms-input" type="password" placeholder="Confirm new password" aria-label="Confirm new password" autoComplete="new-password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            <div className="flex gap-2">
              <button type="submit" disabled={busy} className="hrms-btn-primary">{busy ? 'Saving…' : 'Save password'}</button>
              <button type="button" disabled={busy} onClick={sendCode} className="hrms-btn-secondary">Resend code</button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
