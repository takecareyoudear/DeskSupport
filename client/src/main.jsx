import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import './aurum-auth.css';
import aurumArtwork from './aurum-reference.jpg';
import Home from './Home';
import PasswordRecovery from './PasswordRecovery';
import { requestJson } from './api.mjs';

const API = import.meta.env.DEV ? (import.meta.env.VITE_API_URL || '') : '';
function App() {
  const [mode, setMode] = useState('login');
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [user, setUser] = useState(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => { const controller = new AbortController(); fetch(`${API}/api/auth/me`, {credentials:'include',signal:controller.signal}).then(response=>response.ok?response.json():null).then(data=>{if(data?.user)setUser(data.user);}).catch(()=>{}); return ()=>controller.abort(); }, []);
  async function request(path, body) {
    return requestJson(`${API}/api/auth/${path}`, body);
  }
  function switchMode(next) { setMode(next); setStep(0); setError(''); setNotice(''); setPassword(''); setConfirm(''); setOtp(''); setToken(''); setVisible(false); }
  async function sendCode() { await request('send-otp', {email}); setStep(1); setNotice('A verification code has been sent. Check your inbox and spam folder.'); }
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      if (mode === 'login') { const data = await request('login', {identifier:email,password}); setUser(data.user); }
      else if (step === 0) await sendCode();
      else if (step === 1) { const data = await request('verify-otp', {email,otp}); setToken(data.registrationToken); setStep(2); }
      else { if (password !== confirm) throw new Error('Your passwords do not match.'); const data = await request('register', {registrationToken:token,fullName:name,username,password}); switchMode('login'); setNotice(`Account created. Your organization ID is ${data.organizationId}. Sign in to get started.`); }
    } catch (err) { setError(err instanceof TypeError ? 'Cannot reach the server. Please check your connection and try again.' : err.message); }
    finally { setBusy(false); }
  }
  async function resend() { setBusy(true); setError(''); try { await sendCode(); } catch(err) { setError(err.message); } finally { setBusy(false); } }
  if (user) return <Home user={user} onLogout={async () => { await request('logout', {}); setUser(null); setPassword(''); }} />;
  const isLogin = mode === 'login';
  const isRegister = mode === 'register';
  const registrationTitle = ['Create your account', 'Verify your email', 'Set up your account'];
  const registrationSubtitle = [
    'Enter your email address to get started.',
    `Enter the 6-digit code sent to ${email}.`,
    'Enter your details and choose a password.',
  ];
  const registrationAction = ['Send verification code', 'Verify email', 'Create account'];

  return (
    <div className="aurum-page">
      <aside className="aurum-artwork" aria-label="Aurum Jewels Limited">
        <div className="aurum-scene">
          <img src={aurumArtwork} alt="Gold jewelry with the Aurum logo and the tagline Crafting Excellence Together" />
        </div>
        <div className="aurum-logo">
          <img src={aurumArtwork} alt="Aurum Jewels Limited logo" />
        </div>
      </aside>
      <main className="aurum-main">
        <section className="aurum-auth" aria-label="Account access">
          {mode === 'recovery' ? (
            <PasswordRecovery
              request={request}
              initialEmail={email}
              onBack={message => {
                switchMode('login');
                if (message) setNotice(message);
              }}
            />
          ) : (
            <>
              <h1>{isLogin ? 'Sign In' : registrationTitle[step]}</h1>
              <p className="subtitle">
                {isLogin ? 'Access your support workspace.' : registrationSubtitle[step]}
              </p>
              {isRegister && (
                <div className="steps" aria-label="Registration progress">
                  {['Email', 'Verify', 'Your details'].map((label, index) => (
                    <React.Fragment key={label}>
                      {index > 0 && <span className="step-line" />}
                      <span className={index <= step ? 'step current' : 'step'} aria-current={index === step ? 'step' : undefined}>
                        <b>{index + 1}</b>{label}
                      </span>
                    </React.Fragment>
                  ))}
                </div>
              )}
              <form onSubmit={submit}>
                {(isLogin || step === 0) && (
                  <label>
                    {isLogin ? 'Username or email address' : 'Email address'}
                    <input
                      type={isLogin ? 'text' : 'email'}
                      autoComplete={isLogin ? 'username' : 'email'}
                      placeholder={isLogin ? 'Enter your username or email' : 'you@company.com'}
                      value={email}
                      onChange={event => setEmail(event.target.value)}
                      required
                      maxLength={254}
                    />
                  </label>
                )}
                {isRegister && step === 1 && (
                  <label>
                    Verification code
                    <input
                      className="otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      placeholder="000000"
                      value={otp}
                      onChange={event => setOtp(event.target.value.replace(/\D/g, ''))}
                      required
                      autoFocus
                    />
                  </label>
                )}
                {isRegister && step === 2 && (
                  <>
                    <label>
                      Username
                      <input
                        autoComplete="username"
                        value={username}
                        onChange={event => setUsername(event.target.value.toLowerCase())}
                        pattern="[a-z0-9][a-z0-9_.]{2,39}"
                        minLength={3}
                        maxLength={40}
                        placeholder="Choose a unique username"
                        required
                      />
                      <span className="hint">3-40 letters, numbers, dots or underscores.</span>
                    </label>
                    <label>
                      Full name
                      <input
                        autoComplete="name"
                        placeholder="Your full name"
                        value={name}
                        onChange={event => setName(event.target.value)}
                        minLength={2}
                        maxLength={100}
                        required
                      />
                    </label>
                  </>
                )}
                {(isLogin || step === 2) && (
                  <>
                    <label htmlFor="auth-password">Password</label>
                    <div className="password">
                      <input
                        id="auth-password"
                        type={visible ? 'text' : 'password'}
                        autoComplete={isLogin ? 'current-password' : 'new-password'}
                        placeholder={isLogin ? 'Enter your password' : 'Create a strong password'}
                        value={password}
                        onChange={event => setPassword(event.target.value)}
                        minLength={isLogin ? 1 : 12}
                        maxLength={128}
                        required
                      />
                      <button type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(value => !value)}>
                        {visible ? 'Hide' : 'Show'}
                      </button>
                    </div>
                    {isRegister && (
                      <>
                        <p className="hint">Use at least 12 characters.</p>
                        <label>
                          Confirm password
                          <input
                            type="password"
                            autoComplete="new-password"
                            placeholder="Enter your password again"
                            value={confirm}
                            onChange={event => setConfirm(event.target.value)}
                            required
                            maxLength={128}
                          />
                        </label>
                      </>
                    )}
                  </>
                )}
                {isLogin && (
                  <div className="forgot-password">
                    <button type="button" disabled={busy} onClick={() => switchMode('recovery')}>Forgot password?</button>
                  </div>
                )}
                {error && <div role="alert" className="error">{error}</div>}
                {notice && <div role="status" className="notice">{notice}</div>}
                <button className="primary" disabled={busy}>
                  {busy ? 'Please wait…' : isLogin ? 'Log in' : registrationAction[step]}
                </button>
                {isRegister && step === 1 && (
                  <div className="code-actions">
                    <button type="button" disabled={busy} onClick={() => { setStep(0); setError(''); setNotice(''); setOtp(''); }}>Change email</button>
                    <button type="button" disabled={busy} onClick={resend}>Resend code</button>
                  </div>
                )}
              </form>
              {isRegister && (
                <button className="aurum-secondary" type="button" disabled={busy} onClick={() => switchMode('login')}>
                  Back to sign in
                </button>
              )}
            </>
          )}
          <p className="aurum-company">Aurum Jewels Limited</p>
        </section>
      </main>
    </div>
  );
}
createRoot(document.getElementById('root')).render(<App/>);
