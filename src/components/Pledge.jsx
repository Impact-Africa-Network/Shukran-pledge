import { useState, useEffect, useRef, useCallback } from "react";

// ─── Colour tokens (mirrors original CSS vars) ───────────────────────────────
const C = {
  gold: "#C9942A",
  goldLight: "#E8B84B",
  green: "#1A6B3A",
  greenDark: "#0F4525",
  red: "#B31C2B",
  cream: "#FAF6EF",
  text: "#2D2D2D",
  muted: "#6B6B6B",
};

// ─── Seed data ────────────────────────────────────────────────────────────────
const INITIAL_COUNT = 1312;

const SEED_RECENT = [
  { name: "Grace W.", flag: "🇰🇪", loc: "Nairobi, Kenya", ts: Date.now() - 240000 },
  { name: "David O.", flag: "🇰🇪", loc: "Mombasa, Kenya", ts: Date.now() - 480000 },
  { name: "Sarah J.", flag: "🇬🇧", loc: "London, UK", ts: Date.now() - 720000 },
  { name: "Tom H.", flag: "🇺🇸", loc: "New York, USA", ts: Date.now() - 1100000 },
  { name: "Peter K.", flag: "🇰🇪", loc: "Nairobi, Kenya", ts: Date.now() - 1500000 },
  { name: "Fatuma A.", flag: "🇰🇪", loc: "Mombasa, Kenya", ts: Date.now() - 2100000 },
  { name: "Lena M.", flag: "🇩🇪", loc: "Berlin, Germany", ts: Date.now() - 2800000 },
];

const SIM_PLEDGES = [
  { name: "Wanjiru K.", flag: "🇰🇪", loc: "Nairobi, Kenya" },
  { name: "Hassan A.", flag: "🇰🇪", loc: "Mombasa, Kenya" },
  { name: "Lucy N.", flag: "🇰🇪", loc: "Nakuru, Kenya" },
  { name: "James R.", flag: "🇦🇺", loc: "Sydney, Australia" },
  { name: "Zawadi M.", flag: "🇰🇪", loc: "Nairobi, Kenya" },
  { name: "Claire D.", flag: "🇫🇷", loc: "Paris, France" },
  { name: "Brian M.", flag: "🇰🇪", loc: "Kisumu, Kenya" },
  { name: "Anna S.", flag: "🇿🇦", loc: "Cape Town, SA" },
];

const SHARE_TEXT = `I just signed the Shukran 'Travel That Gives Back' Pledge. Join me — let's put Ksh 1 Billion in the hands of Kenya's frontline tourism workers by Dec 31. #TravelThatGivesBack`;

// ─── Helpers ──────────────────────────────────────────────────────────────────
function timeAgo(ts) {
  const d = Math.floor((Date.now() - ts) / 1000);
  if (d < 60) return "Just now";
  if (d < 3600) return `${Math.floor(d / 60)}m ago`;
  if (d < 86400) return `${Math.floor(d / 3600)}h ago`;
  return `${Math.floor(d / 86400)}d ago`;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

// ─── Animated Counter ─────────────────────────────────────────────────────────
function useAnimatedCount(target, duration = 1200) {
  const [display, setDisplay] = useState(0);
  const prevTarget = useRef(target);
  const rafRef = useRef(null);

  useEffect(() => {
    const start = prevTarget.current === target ? 0 : display;
    prevTarget.current = target;
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const value = Math.round(start + easeOutCubic(progress) * (target - start));
      setDisplay(value);
      if (progress < 1) rafRef.current = requestAnimationFrame(step);
    }

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target]);

  return display;
}

// ─── Ticker Item ──────────────────────────────────────────────────────────────
function TickerItem({ item, isNew }) {
  const [visible, setVisible] = useState(!isNew);

  useEffect(() => {
    if (isNew) {
      const t = setTimeout(() => setVisible(true), 10);
      return () => clearTimeout(t);
    }
  }, [isNew]);

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "8px",
        padding: "8px 0",
        borderBottom: `1px solid #F5F0E8`,
        fontSize: "0.82rem",
        color: C.text,
        opacity: visible ? 1 : 0,
        transform: visible ? "none" : "translateX(-8px)",
        transition: "opacity 0.4s ease, transform 0.4s ease",
      }}
    >
      <span style={{ fontSize: "1rem", flexShrink: 0 }}>{item.flag}</span>
      <span style={{ fontWeight: "bold", color: C.greenDark }}>{item.name}</span>
      <span style={{ fontSize: "0.74rem", color: C.muted }}>{item.loc}</span>
      <span style={{ fontSize: "0.68rem", color: C.muted, marginLeft: "auto", whiteSpace: "nowrap" }}>
        {timeAgo(item.ts)}
      </span>
    </div>
  );
}

// ─── Left Panel ───────────────────────────────────────────────────────────────
function LeftPanel({ count }) {
  const displayCount = useAnimatedCount(count);

  return (
    <div
      style={{
        background: `linear-gradient(160deg, ${C.greenDark} 0%, ${C.green} 60%, #2D5A3D 100%)`,
        color: "white",
        padding: "clamp(32px, 5vw, 60px) clamp(24px, 4vw, 50px)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        position: "relative",
        overflow: "hidden",
        minHeight: "100vh",
      }}
    >
      {/* Subtle pattern overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none'%3E%3Cg fill='%23ffffff' fill-opacity='0.03'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          pointerEvents: "none",
        }}
      />

      <div style={{ position: "relative", zIndex: 1 }}>
        {/* Logos row */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "48px" }}>
          <div>
            <div style={{ fontSize: "1.4rem", fontWeight: "bold", color: C.goldLight, letterSpacing: "2px" }}>
              SHUKRAN
            </div>
            <div style={{ fontSize: "0.72rem", fontWeight: 300, opacity: 0.6, letterSpacing: "1px", marginTop: "2px" }}>
              Tipping Changes Lives
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: "1.4rem", fontWeight: "bold", color: C.goldLight, letterSpacing: "2px" }}>
              SHUKRAN
            </div>
            <div style={{ fontSize: "0.72rem", fontWeight: 300, opacity: 0.6, letterSpacing: "1px", marginTop: "2px" }}>
              Travel That Gives Back
            </div>
          </div>
        </div>

        {/* Kenyan flag stripes */}
        <div style={{ display: "flex", gap: "5px", marginBottom: "28px" }}>
          {[["#000", 32], [C.red, 32], ["#3CB371", 32], ["#fff", 32]].map(([bg, w], i) => (
            <div key={i} style={{ width: w, height: 6, borderRadius: 2, background: bg }} />
          ))}
        </div>

        {/* Headline */}
        <h1 style={{ fontFamily: "Georgia, serif", lineHeight: 1.15, marginBottom: "20px" }}>
          <span
            style={{
              color: C.goldLight,
              display: "block",
              fontSize: "clamp(3rem, 6.5vw, 5.2rem)",
              letterSpacing: "-2px",
              lineHeight: 1,
              marginBottom: "6px",
            }}
          >
            Ksh 1 Billion
          </span>
          <span style={{ fontSize: "clamp(1.6rem, 3.5vw, 2.6rem)" }}>
            to the Frontlines
            <br />
            of Tourism
          </span>
        </h1>

        <p style={{ fontSize: "0.95rem", opacity: 0.82, lineHeight: 1.75, marginBottom: "36px", maxWidth: 400, fontFamily: "Georgia, serif" }}>
          We are on a mission to drive{" "}
          <strong style={{ color: C.goldLight }}>Ksh 1 Billion</strong> in tips and donations to the service workers,
          communities and conservancies that make Kenya tourism special.
        </p>

        {/* Why list */}
        <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "16px", marginBottom: "48px" }}>
          {[
            { icon: "🤝", label: "Service Workers", desc: "— guides, housekeepers, waiters and hospitality staff who make every journey unforgettable." },
            { icon: "🏘️", label: "Communities", desc: "— families and villages in Kenya's wildlife corridors sharing in the prosperity of tourism." },
            { icon: "🌿", label: "Conservancies", desc: "— Kenya's extraordinary wildlife and wild places, funded by those who love them." },
          ].map(({ icon, label, desc }) => (
            <li key={label} style={{ display: "flex", alignItems: "flex-start", gap: "14px", fontSize: "0.9rem", opacity: 0.85, lineHeight: 1.5, fontFamily: "Georgia, serif" }}>
              <span style={{ fontSize: "1.4rem", flexShrink: 0, marginTop: "-2px" }}>{icon}</span>
              <span>
                <strong style={{ color: C.goldLight }}>{label}</strong> {desc}
              </span>
            </li>
          ))}
        </ul>

        {/* Counter */}
        <div style={{ borderTop: "1px solid rgba(255,255,255,0.15)", paddingTop: "28px" }}>
          <div style={{ fontSize: "2.4rem", fontWeight: "bold", color: C.goldLight, lineHeight: 1 }}>
            {displayCount.toLocaleString()}
          </div>
          <div style={{ fontSize: "0.72rem", letterSpacing: "2px", textTransform: "uppercase", opacity: 0.5, marginTop: "4px", fontFamily: "Georgia, serif" }}>
            Total Pledges Signed
          </div>
        </div>
      </div>

      <div style={{ position: "relative", zIndex: 1, fontSize: "0.72rem", opacity: 0.4, fontFamily: "Georgia, serif" }}>
        © 2025 Shukran Technologies · shukran.co.ke
      </div>
    </div>
  );
}

// ─── Form Panel ───────────────────────────────────────────────────────────────
function FormPanel({ onSuccess, onCountChange }) {
  const [fields, setFields] = useState({ first: "", last: "", email: "", phone: "", location: "", comment: "" });
  const [committed, setCommitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [errors, setErrors] = useState({});

  const set = (key) => (e) => setFields((f) => ({ ...f, [key]: e.target.value }));

  const validate = () => {
    const errs = {};
    if (!fields.first.trim()) errs.first = true;
    if (!fields.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) errs.email = true;
    if (!committed) errs.committed = true;
    return errs;
  };

  const handleSubmit = () => {
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    setTimeout(() => {
      onSuccess({ first: fields.first, last: fields.last, location: fields.location || "Kenya" });
      onCountChange((c) => c + 1);
      setLoading(false);
    }, 800);
  };

  const inputStyle = (key) => ({
    border: `1.5px solid ${errors[key] ? C.red : focusedField === key ? C.green : "#E0E0E0"}`,
    borderRadius: "7px",
    padding: "13px 15px",
    fontSize: "0.93rem",
    fontFamily: "Georgia, serif",
    color: C.text,
    outline: "none",
    background: focusedField === key ? "#fff" : "#FAFAFA",
    width: "100%",
    transition: "border-color 0.2s, background 0.2s",
  });

  return (
    <div>
      <div style={{ fontSize: "0.72rem", letterSpacing: "2px", textTransform: "uppercase", color: C.gold, marginBottom: "10px", fontFamily: "Georgia, serif" }}>
        Join the Movement
      </div>
      <h2 style={{ fontSize: "1.7rem", color: C.greenDark, marginBottom: "8px", fontFamily: "Georgia, serif" }}>
        Sign the Pledge
      </h2>
      <p style={{ color: C.muted, fontSize: "0.9rem", lineHeight: 1.65, marginBottom: "32px", fontFamily: "Georgia, serif" }}>
        Add your name to the cause. It takes 30 seconds and sends a powerful signal about the power of tourism for Kenya.
      </p>

      {/* Name row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginBottom: "16px" }}>
        {[["first", "First Name *", "Amina"], ["last", "Last Name *", "Odhiambo"]].map(([key, label, ph]) => (
          <div key={key} style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
            <label style={{ fontSize: "0.74rem", letterSpacing: "0.5px", textTransform: "uppercase", color: C.muted, fontFamily: "Georgia, serif" }}>{label}</label>
            <input
              value={fields[key]}
              onChange={set(key)}
              placeholder={ph}
              onFocus={() => setFocusedField(key)}
              onBlur={() => setFocusedField(null)}
              style={inputStyle(key)}
            />
          </div>
        ))}
      </div>

      {/* Single fields */}
      {[
        ["email", "Email Address *", "you@example.com", "email"],
        ["phone", "Phone / WhatsApp", "+254 7XX XXX XXX", "tel"],
        ["location", "Country / City", "e.g. Nairobi, Kenya", "text"],
      ].map(([key, label, ph, type]) => (
        <div key={key} style={{ display: "flex", flexDirection: "column", gap: "5px", marginBottom: "16px" }}>
          <label style={{ fontSize: "0.74rem", letterSpacing: "0.5px", textTransform: "uppercase", color: C.muted, fontFamily: "Georgia, serif" }}>{label}</label>
          <input
            type={type}
            value={fields[key]}
            onChange={set(key)}
            placeholder={ph}
            onFocus={() => setFocusedField(key)}
            onBlur={() => setFocusedField(null)}
            style={inputStyle(key)}
          />
        </div>
      ))}

      {/* Textarea */}
      <div style={{ display: "flex", flexDirection: "column", gap: "5px", marginBottom: "16px" }}>
        <label style={{ fontSize: "0.74rem", letterSpacing: "0.5px", textTransform: "uppercase", color: C.muted, fontFamily: "Georgia, serif" }}>
          Your Message (optional)
        </label>
        <textarea
          value={fields.comment}
          onChange={set("comment")}
          placeholder="Share why you're signing…"
          onFocus={() => setFocusedField("comment")}
          onBlur={() => setFocusedField(null)}
          style={{ ...inputStyle("comment"), minHeight: "90px", resize: "vertical" }}
        />
      </div>

      {/* Pledge checkbox */}
      <div
        style={{
          background: C.cream,
          border: `1px solid ${errors.committed ? C.red : "#E0D9CC"}`,
          borderRadius: "8px",
          padding: "16px 18px",
          marginBottom: "20px",
          display: "flex",
          alignItems: "flex-start",
          gap: "12px",
          transition: "border-color 0.2s",
        }}
      >
        <input
          type="checkbox"
          checked={committed}
          onChange={(e) => { setCommitted(e.target.checked); setErrors((err) => ({ ...err, committed: false })); }}
          style={{ marginTop: "3px", accentColor: C.green, width: "16px", height: "16px", flexShrink: 0, cursor: "pointer" }}
        />
        <label style={{ fontSize: "0.85rem", color: C.text, lineHeight: 1.6, cursor: "pointer", fontFamily: "Georgia, serif" }}>
          I commit to championing <strong>Travel That Gives Back</strong> and putting Ksh 1 Billion into Kenya's frontline tourism by December 31, 2025.
        </label>
      </div>

      {/* Submit */}
      <button
        onClick={handleSubmit}
        disabled={loading}
        style={{
          width: "100%",
          background: loading ? C.green : C.greenDark,
          color: "#fff",
          border: "none",
          padding: "16px",
          borderRadius: "8px",
          fontSize: "1rem",
          fontFamily: "Georgia, serif",
          fontWeight: "bold",
          letterSpacing: "0.5px",
          cursor: loading ? "not-allowed" : "pointer",
          opacity: loading ? 0.7 : 1,
          transition: "all 0.2s",
        }}
      >
        {loading ? "Signing…" : "✊ Sign the Pledge"}
      </button>

      <p style={{ fontSize: "0.72rem", color: C.muted, textAlign: "center", marginTop: "10px", lineHeight: 1.5, fontFamily: "Georgia, serif" }}>
        Your name appears publicly on the pledge wall. Email and phone are kept private.
      </p>
    </div>
  );
}

// ─── Ticker ───────────────────────────────────────────────────────────────────
function Ticker({ recent }) {
  const [newIdx, setNewIdx] = useState(null);
  const prevLen = useRef(recent.length);

  useEffect(() => {
    if (recent.length > prevLen.current) {
      setNewIdx(0);
      prevLen.current = recent.length;
      const t = setTimeout(() => setNewIdx(null), 500);
      return () => clearTimeout(t);
    }
  }, [recent]);

  return (
    <div style={{ marginTop: "32px", borderTop: `1px solid #F0EAE0`, paddingTop: "20px" }}>
      <div style={{ fontSize: "0.7rem", letterSpacing: "2px", textTransform: "uppercase", color: C.muted, marginBottom: "10px", display: "flex", alignItems: "center", gap: "8px", fontFamily: "Georgia, serif" }}>
        <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#22C55E", display: "inline-block", animation: "pulse 1.5s infinite" }} />
        Recently Signed
      </div>
      {recent.slice(0, 5).map((item, i) => (
        <TickerItem key={item.ts + item.name} item={item} isNew={i === 0 && newIdx === 0} />
      ))}
    </div>
  );
}

// ─── Success Panel ────────────────────────────────────────────────────────────
function SuccessPanel({ count }) {
  const [copied, setCopied] = useState(false);
  const shareUrl = typeof window !== "undefined" ? window.location.href : "";

  const shareTwitter = () => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(SHARE_TEXT)}&url=${encodeURIComponent(shareUrl)}`, "_blank");
  const shareWhatsApp = () => window.open(`https://wa.me/?text=${encodeURIComponent(SHARE_TEXT + "\n" + shareUrl)}`, "_blank");
  const shareFacebook = () => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`, "_blank");
  const copyLink = () => {
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  const ShareBtn = ({ onClick, bg, children }) => {
    const [hovered, setHovered] = useState(false);
    return (
      <button
        onClick={onClick}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          display: "flex", alignItems: "center", justifyContent: "center", gap: "7px",
          padding: "12px", borderRadius: "8px", border: "none",
          fontSize: "0.84rem", fontFamily: "Georgia, serif", cursor: "pointer", fontWeight: "bold",
          background: bg, color: "#fff",
          transform: hovered ? "translateY(-1px)" : "none",
          opacity: hovered ? 0.9 : 1,
          transition: "all 0.2s",
        }}
      >
        {children}
      </button>
    );
  };

  return (
    <div style={{ textAlign: "center", padding: "20px 0" }}>
      <div style={{ fontSize: "3.5rem", marginBottom: "16px" }}>🎉</div>
      <h3 style={{ fontSize: "1.5rem", color: C.greenDark, marginBottom: "10px", fontFamily: "Georgia, serif" }}>
        Asante! You're in.
      </h3>
      <p style={{ color: C.muted, fontSize: "0.9rem", lineHeight: 1.7, marginBottom: "24px", fontFamily: "Georgia, serif" }}>
        Your pledge is on the wall. You've joined <strong>{count.toLocaleString()}</strong> others committed to putting Ksh 1 Billion into the hands of Kenya's frontline tourism workers.
        <br /><br />
        <strong>Now share it — every person you bring in moves the needle.</strong>
      </p>

      <div style={{ fontSize: "0.7rem", letterSpacing: "2px", textTransform: "uppercase", color: C.muted, marginBottom: "10px", textAlign: "left", fontFamily: "Georgia, serif" }}>
        Share with your network
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "20px" }}>
        <ShareBtn onClick={shareTwitter} bg="#000">𝕏 Share on X</ShareBtn>
        <ShareBtn onClick={shareWhatsApp} bg="#25D366">💬 WhatsApp</ShareBtn>
        <ShareBtn onClick={shareFacebook} bg="#1877F2">f Facebook</ShareBtn>
        <ShareBtn onClick={copyLink} bg={C.greenDark}>{copied ? "✅ Copied!" : "🔗 Copy Link"}</ShareBtn>
      </div>

      <div style={{ background: C.cream, border: `1px solid #E0D9CC`, borderRadius: "10px", padding: "20px", textAlign: "left" }}>
        <div style={{ fontSize: "0.9rem", fontWeight: "bold", color: C.greenDark, marginBottom: "6px", fontFamily: "Georgia, serif" }}>
          Do you work at a hotel, lodge, camp or restaurant?
        </div>
        <p style={{ fontSize: "0.83rem", color: C.muted, lineHeight: 1.6, marginBottom: "12px", fontFamily: "Georgia, serif" }}>
          Get your business on Shukran and make digital tipping a reality for your team — increasing their take-home pay from day one.
        </p>
        <a
          href="#"
          style={{
            display: "inline-block", background: C.gold, color: "#fff",
            padding: "10px 22px", borderRadius: "6px", fontSize: "0.84rem",
            fontFamily: "Georgia, serif", fontWeight: "bold", textDecoration: "none",
          }}
        >
          Get Your Business on Shukran →
        </a>
      </div>
    </div>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function PledgePage() {
  const [count, setCount] = useState(INITIAL_COUNT);
  const [recent, setRecent] = useState(SEED_RECENT);
  const [submitted, setSubmitted] = useState(false);
  const simIdxRef = useRef(0);

  // Simulate incoming pledges every 22s
  useEffect(() => {
    const id = setInterval(() => {
      const p = SIM_PLEDGES[simIdxRef.current++ % SIM_PLEDGES.length];
      setCount((c) => c + 1);
      setRecent((r) => [{ ...p, ts: Date.now() }, ...r]);
    }, 22000);
    return () => clearInterval(id);
  }, []);

  const handleSuccess = ({ first, last, location }) => {
    const name = first + (last ? ` ${last[0]}.` : "");
    setRecent((r) => [{ name, flag: "🇰🇪", loc: location, ts: Date.now() }, ...r]);
    setSubmitted(true);
  };

  return (
    <>
      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: ${C.cream}; }
      `}</style>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          minHeight: "100vh",
        }}
      >
        {/* LEFT */}
        <LeftPanel count={count} />

        {/* RIGHT */}
        <div
          style={{
            background: "#fff",
            padding: "clamp(32px, 5vw, 60px) clamp(24px, 4vw, 50px)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <div style={{ maxWidth: "460px", width: "100%", margin: "0 auto" }}>
            {submitted ? (
              <SuccessPanel count={count} />
            ) : (
              <>
                <FormPanel onSuccess={handleSuccess} onCountChange={setCount} />
                <Ticker recent={recent} />
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}