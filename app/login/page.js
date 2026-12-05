"use client";


import { MuiAction, MuiSurface } from '@/components/MuiUI';
import { Alert, Button, CircularProgress, InputAdornment, TextField } from "@mui/material";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import ClassField from "@/components/ClassField";
import { authApi } from "@/lib/api";
import Link from "next/link";
import Icon from "@/components/Icons";
import styles from "./login.module.css";

const features = [
  ["calendar", "Study planner", "Make time for learning."],
  ["brain", "Practice assessments", "Try questions at your level."],
  ["chart", "Learning progress", "See your learning grow."],
  ["chat", "Learning tutor", "Get help with school topics."],
];

function LoginContent() {
  const router = useRouter();
  const { user, profile, loading, login, register } = useAuth();
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") === "register" ? "register" : "login";
  const [name, setName] = useState("");
  const [grade, setGrade] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [policy, setPolicy] = useState("checking");
  const [policyRetry, setPolicyRetry] = useState(0);
  const registering = mode === "register";

  useEffect(() => {
    let live = true;
    setPolicy("checking");
    authApi.registrationPolicy().then(result => {
      if (live) setPolicy(result?.enabled === true ? "enabled" : result?.enabled === false ? "disabled" : "unknown");
    }).catch(() => { if (live) setPolicy("unknown"); });
    return () => { live = false; };
  }, [policyRetry]);

  useEffect(() => {
    if (!loading && user && profile) router.replace(profile.role === "admin" ? "/admin" : "/dashboard");
  }, [loading, user, profile, router]);

  function switchMode(next) {
    if (busy) return;
    router.replace(next === "register" ? "/login?mode=register" : "/login", { scroll: false });
    setError("");
    setPassword("");
    setShowPassword(false);
  }

  async function submit(event) {
    event.preventDefault();
    if (busy || (registering && policy === "disabled")) return;
    setBusy(true);
    setError("");
    try {
      if (registering) await register(email.trim(), password, name.trim(), grade);
      else await login(email.trim(), password);
    } catch (err) {
      setError(err?.message || "Unable to continue. Please retry.");
    } finally { setBusy(false); }
  }

  return (
    <main className={styles.page} data-learning-theme="entry">
      <Link href="/" className={styles.backHome}><Icon name="home" size={18}/> Back to home</Link>
      <div className={styles.layout}>
        <MuiSurface component="aside" className={styles.intro} aria-label="About Junior Genius">
          <div className={styles.brand}>
            <span className={styles.mark} aria-hidden="true"><Icon name="junior" size={22}/></span>
            <div><strong>Junior Genius</strong><small>Classes 1–10</small></div>
          </div>
          <div className={styles.introContent}>
            <h1>Small steps. Big discoveries.</h1>
            <p>Learn at your own pace, practise new ideas and see how far you have come.</p>
          </div>
          <div className={styles.features}>
            {features.map(([icon, title, description]) => (
              <MuiSurface className={styles.feature} key={title}>
                <span className={styles.featureIcon} aria-hidden="true"><Icon name={icon} size={19}/></span>
                <div><strong>{title}</strong><small>{description}</small></div>
              </MuiSurface>
            ))}
          </div>
        </MuiSurface>
        <MuiSurface component="section" className={styles.card} aria-labelledby="auth-title">
          <div className={`${styles.brand} ${styles.mobileBrand}`}>
            <span className={styles.mark} aria-hidden="true"><Icon name="junior" size={22}/></span>
            <div><strong>Junior Genius</strong><small>Classes 1–10</small></div>
          </div>
          <div className={styles.heading}>
            <h2 id="auth-title">{registering ? "Start your learning journey" : "Welcome back!"}</h2>
            <p>{registering ? "Enter your details and select your class." : "Enter your email and password to continue."}</p>
          </div>
          <div className={styles.modeSwitch} role="group" aria-label="Account action">
            <MuiAction type="button" aria-pressed={!registering} disabled={busy} onClick={() => switchMode("login")}>Sign in</MuiAction>
            <MuiAction type="button" aria-pressed={registering} disabled={busy} onClick={() => switchMode("register")}>Create account</MuiAction>
          </div>
          {registering && policy === "disabled" ? (
            <div className={styles.notice} role="status">Public registration is disabled by your administrator. Please contact them to create an account.</div>
          ) : (
            <form className={styles.form} onSubmit={submit}>
              {registering && <>
                <TextField fullWidth label="Student name" autoComplete="name" placeholder="Enter your full name" value={name} onChange={e => setName(e.target.value)} required disabled={busy}/>
                <label>Class<ClassField value={grade} onChange={setGrade} disabled={busy}/></label>
              </>}
              <TextField fullWidth label="Email" type="email" autoComplete="email" placeholder="Enter your email" value={email} onChange={e => setEmail(e.target.value)} required disabled={busy}/>
              <TextField fullWidth id="auth-password" label="Password" autoComplete={registering ? "new-password" : "current-password"} type={showPassword ? "text" : "password"} placeholder={registering ? "At least 6 characters" : "Enter your password"} value={password} onChange={e => setPassword(e.target.value)} required disabled={busy} slotProps={{htmlInput:{minLength:registering?6:undefined},input:{endAdornment:<InputAdornment position="end"><Button type="button" size="small" aria-pressed={showPassword} onClick={()=>setShowPassword(v=>!v)}>{showPassword?"Hide":"Show"}</Button></InputAdornment>}}}/>
              {error && <Alert severity="error">{error}</Alert>}
              <Button variant="contained" type="submit" className={styles.submit} disabled={busy}>{busy ? "Please wait…" : registering ? "Create account" : "Sign in"}</Button>
            </form>
          )}
          {registering && policy === "unknown" && <div className={styles.notice} role="status">
            Registration availability could not be checked. You can try creating an account; the server will verify whether registration is allowed.
            <MuiAction type="button" className={styles.link} onClick={() => setPolicyRetry(n => n + 1)}>Retry availability check</MuiAction>
          </div>}
          <div className={styles.footer}>
            <span>{registering ? "Already have an account?" : "New to Junior Genius?"}</span>
            <MuiAction type="button" className={styles.link} disabled={busy} onClick={() => switchMode(registering ? "login" : "register")}>{registering ? "Sign in" : "Create an account"}</MuiAction>
          </div>
        </MuiSurface>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return <Suspense fallback={<div className="center-screen"><CircularProgress aria-label="Opening sign in"/></div>}><LoginContent/></Suspense>;
}
