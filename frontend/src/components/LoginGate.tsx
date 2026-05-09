import { useState, type FormEvent, type ReactNode } from "react";
import { motion } from "framer-motion";
import { NexusWordmark } from "./NexusWordmark";

const STORAGE_KEY = "nexus-auth-v1";
const SESSION_MS = 24 * 60 * 60 * 1000; // 24h then re-prompt

function isAuthed(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const { ts } = JSON.parse(raw) as { ts: number };
    return typeof ts === "number" && Date.now() - ts < SESSION_MS;
  } catch {
    return false;
  }
}

interface Props {
  children: ReactNode;
}

/**
 * Demo-grade access gate. Compares submitted credentials to the
 * `VITE_AUTH_USER` / `VITE_AUTH_PASS` env vars (baked in at build time).
 * NOT real security — anyone reading the JS bundle can extract the values.
 * Goal is just keeping casual visitors out of a demo URL.
 */
export function LoginGate({ children }: Props) {
  const [authed, setAuthed] = useState<boolean>(isAuthed);
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (authed) return <>{children}</>;

  const expectedUser = (import.meta.env.VITE_AUTH_USER as string | undefined) ?? "admin";
  const expectedPass = (import.meta.env.VITE_AUTH_PASS as string | undefined) ?? "demo123";

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    setSubmitting(true);
    // Tiny artificial delay so the button shows feedback — also makes
    // brute-force script kiddies marginally more annoyed.
    setTimeout(() => {
      if (user.trim() === expectedUser && pass === expectedPass) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ts: Date.now() }));
        setAuthed(true);
      } else {
        setErr("Invalid credentials");
      }
      setSubmitting(false);
    }, 280);
  }

  return (
    <div className="h-full w-full flex items-center justify-center bg-bg overflow-hidden relative">
      {/* Subtle radial glow behind the card */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(34,211,238,0.05) 0%, rgba(0,0,0,0) 60%)",
        }}
      />

      <motion.form
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        onSubmit={onSubmit}
        className="relative w-[360px] bg-surface border border-border rounded-2xl p-8 flex flex-col gap-5 shadow-2xl"
      >
        <div className="flex flex-col items-center gap-2">
          <NexusWordmark className="text-3xl" />
          <div className="text-[9px] tracking-[0.32em] uppercase text-textMuted mt-1">
            Mission Control · Sign In
          </div>
        </div>

        <div className="h-px bg-border my-1" />

        <Field label="Username">
          <input
            type="text"
            autoFocus
            autoComplete="username"
            value={user}
            onChange={(e) => setUser(e.target.value)}
            className="w-full bg-surfaceDeep border border-border rounded-md px-3 py-2 text-sm text-textPrimary focus:border-accent focus:outline-none transition"
          />
        </Field>

        <Field label="Password">
          <input
            type="password"
            autoComplete="current-password"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            className="w-full bg-surfaceDeep border border-border rounded-md px-3 py-2 text-sm text-textPrimary focus:border-accent focus:outline-none transition"
          />
        </Field>

        {err && (
          <div className="text-[11px] text-danger border border-danger/30 bg-danger/10 rounded-md px-3 py-2 tracking-[0.04em]">
            {err}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || !user || !pass}
          className="bg-accent text-bg font-semibold text-xs tracking-[0.18em] uppercase rounded-md py-2.5 transition hover:bg-accentDeep hover:text-textPrimary disabled:bg-surfaceDeep disabled:text-textMuted disabled:cursor-not-allowed"
        >
          {submitting ? "Authenticating…" : "Sign In"}
        </button>

        <div className="text-[10px] text-textMuted/70 text-center tracking-[0.06em]">
          Authorized personnel only · Session expires in 24h
        </div>
      </motion.form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[10px] font-semibold tracking-[0.18em] uppercase text-textMuted">
        {label}
      </label>
      {children}
    </div>
  );
}
