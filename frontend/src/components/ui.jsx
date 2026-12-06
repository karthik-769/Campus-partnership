import React from "react";

export function labelize(value) {
  return String(value ?? "").replaceAll("_", " ").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (letter) => letter.toUpperCase());
}

export function shortDate(value) {
  return value ? new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short" }) : "No date";
}

export function Page({ title, subtitle, actions, children }) {
  return (
    <div className="page">
      <header className="page-head">
        <div><h1>{title}</h1>{subtitle && <p className="muted">{subtitle}</p>}</div>
        {actions && <div className="actions">{actions}</div>}
      </header>
      {children}
    </div>
  );
}

export function Card({ title, aside, children, className = "" }) {
  return (
    <section className={`card ${className}`}>
      {(title || aside) && <div className="card-head"><h2>{title}</h2>{aside}</div>}
      {children}
    </section>
  );
}

export function Stat({ value, label, tinted }) {
  return <div className={`card stat ${tinted ? "tinted" : ""}`}><strong>{value}</strong><span>{label}</span></div>;
}

export function Pill({ tone = "", children }) {
  return <span className={`pill ${tone}`}>{children}</span>;
}

export function ErrorBanner({ message, onClose }) {
  if (!message) return null;
  return <div className="banner error" role="alert"><span>{message}</span>{onClose && <button type="button" className="link-button" onClick={onClose}>Dismiss</button>}</div>;
}

export function Empty({ children }) {
  return <p className="empty">{children}</p>;
}

export function Rows({ items, empty }) {
  if (!items.length) return <Empty>{empty}</Empty>;
  return (
    <ul className="rows">
      {items.map((item) => <li key={item.key}><div><strong>{item.title}</strong><span>{item.sub}</span></div>{item.badge != null && <Pill>{item.badge}</Pill>}</li>)}
    </ul>
  );
}

// Loads data once and exposes loading and error states.
export function useLoad(loader) {
  const [state, setState] = React.useState({ data: null, error: "" });
  React.useEffect(() => {
    let live = true;
    loader()
      .then((data) => live && setState({ data, error: "" }))
      .catch((error) => live && setState({ data: null, error: error.response?.data?.error || "Unable to load. Check that the API is running." }));
    return () => { live = false; };
  }, [loader]);
  return state;
}
