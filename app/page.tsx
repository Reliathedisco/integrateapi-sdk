"use client";

import React, { useState } from "react";

const defaultSdk = `import Stripe from "stripe"
const stripe = new Stripe(process.env.STRIPE_KEY)
await stripe.checkout.sessions.create({
  mode: "subscription",
  line_items: [{ price: "price_123", quantity: 1 }]
})`;

const defaultNoSdk = `export async function checkout() {
  const res = await fetch("/api/checkout", {
    method: "POST",
    body: JSON.stringify({ plan: "pro" })
  })
  return res.json()
}`;

export default function HomePage() {
  const [useCase, setUseCase] = useState("");
  const [sdkCode, setSdkCode] = useState(defaultSdk);
  const [noSdkCode, setNoSdkCode] = useState(defaultNoSdk);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 1600);
  };

  const fallbackNoSdk = (text: string) => {
    setNoSdkCode(`export async function checkout() {
  const payload = { useCase: "${text.replace(/"/g, '\\"')}" }
  const res = await fetch("/api/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  })
  return res.json()
}`);
  };

  const handleGenerate = async () => {
    const text = useCase.trim() || "subscription checkout with trial + coupon";
    setLoading(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ useCase: text }),
      });

      if (!res.ok) throw new Error("Failed to generate");

      const data = await res.json();
      if (data.sdkVersion) setSdkCode(data.sdkVersion.trim());
      if (data.noSdkVersion) setNoSdkCode(data.noSdkVersion.trim());
      if (!data.sdkVersion && !data.noSdkVersion && data.raw) {
        setSdkCode(data.raw.trim());
      }
    } catch (error) {
      fallbackNoSdk(text);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    const text = noSdkCode.trim();
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      showNotice("copied");
      return;
    }

    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    showNotice(ok ? "copied" : "copy failed");
  };

  const handleExport = () => {
    const blob = new Blob([noSdkCode.trim()], { type: "text/plain" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "checkout.js";
    document.body.appendChild(link);
    link.click();
    window.setTimeout(() => {
      URL.revokeObjectURL(link.href);
      link.remove();
    }, 1000);
    showNotice("downloaded");
  };

  const handleTryCli = () => {
    const url = "https://integrateapi.io";
    const opened = window.open(url, "_blank", "noopener,noreferrer");
    if (!opened) window.location.href = url;
    showNotice("opening integrateapi");
  };

  return (
    <main className="wrap">
      <section className="stack">
        <div className="card">
          <div className="title">stripe checkout: sdk vs no sdk</div>
          <div className="usecase">
            <div>
              <label htmlFor="usecase">paste your use case:</label>
              <textarea
                id="usecase"
                placeholder="subscription checkout with trial + coupon..."
                value={useCase}
                onChange={(event) => setUseCase(event.target.value)}
              />
            </div>
            <button className="btn" type="button" onClick={handleGenerate} disabled={loading}>
              {loading ? "generating..." : "generate"}
            </button>
          </div>
        </div>

        <div className="card output">
          <div className="output-header">side by side output</div>
          <div className="columns">
            <div className="column">
              <h3>
                <span>❌</span> sdk version
              </h3>
              <pre className="code sdk">{sdkCode}</pre>
            </div>
            <div className="column">
              <h3>
                <span>✅</span> your version
              </h3>
              <pre className="code nosdk">{noSdkCode}</pre>
            </div>
          </div>
          <div className="vote">
            <h4>I would use this tool again in the future </h4>
            <div className="choices">
              <button
                type="button"
                onClick={() => showNotice("Thanks for your vote!")}
              >
                👍
              </button>
              <button
                type="button"
                onClick={() => showNotice("Thanks for your vote!")}
              >
                👎
              </button>
            </div>
          </div>
          <div className="actions">
            <div className="left">
              <button className="ghost" type="button" onClick={handleCopy}>
                copy code
              </button>
              <button className="ghost" type="button" onClick={handleExport}>
                export
              </button>
              <button className="ghost" type="button" onClick={handleTryCli}>
                try cli
              </button>
            </div>
          </div>
          {notice ? <div className="notice">{notice}</div> : null}
          <div
            className="powered"
            style={{
              display: "flex",
              justifyContent: "center",
              marginTop: "14px",
              width: "100%",
            }}
          >
            powered by integrateapi
          </div>
        </div>
      </section>
    </main>
  );
}
