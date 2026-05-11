import { RefreshCw, Search, ShieldCheck, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { type ShortPointFlag, getFlags, removeFlag, setFlag } from "../shared/flags";

export function App() {
  const [flags, setFlagState] = useState<ShortPointFlag[]>([]);
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void loadFlags();
  }, []);

  const filteredFlags = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return flags.filter((flag) => {
      return (
        normalizedQuery.length === 0 ||
        flag.label.toLowerCase().includes(normalizedQuery) ||
        flag.key.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [flags, query]);

  async function updateFlag(key: string, enabled: boolean) {
    setError(null);
    const currentFlags = flags;
    setFlagState(flags.map((flag) => (flag.key === key ? { ...flag, enabled } : flag)));

    try {
      setFlagState(await setFlag(key, enabled));
    } catch (caughtError) {
      setFlagState(currentFlags);
      setError(getErrorMessage(caughtError));
    }
  }

  async function clearFlag(key: string) {
    setError(null);

    try {
      setFlagState(await removeFlag(key));
    } catch (caughtError) {
      setError(getErrorMessage(caughtError));
    }
  }

  async function loadFlags() {
    setIsLoading(true);
    setError(null);

    try {
      setFlagState(await getFlags());
    } catch (caughtError) {
      setError(getErrorMessage(caughtError));
      setFlagState([]);
    } finally {
      setIsLoading(false);
    }
  }

  const enabledCount = flags.filter((flag) => flag.enabled).length;

  return (
    <main className="extension-shell">
      <header className="header">
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true">
            SP
          </div>
          <div>
            <p className="eyebrow">ShortPoint QC</p>
            <h1>Feature Flags</h1>
          </div>
        </div>
        <div className="status-pill" title="Enabled flags">
          <ShieldCheck size={16} aria-hidden="true" />
          <span>
            {enabledCount}/{flags.length}
          </span>
        </div>
      </header>

      <section className="toolbar" aria-label="Feature flag filters">
        <label className="search-field">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search flags"
          />
        </label>
      </section>

      <section className="flag-list" aria-busy={isLoading}>
        {isLoading ? (
          <p className="empty-state">Loading flags...</p>
        ) : error ? (
          <p className="empty-state error-state">{error}</p>
        ) : filteredFlags.length > 0 ? (
          filteredFlags.map((flag) => (
            <article className="flag-card" key={flag.key}>
              <div>
                <div className="flag-heading">
                  <h2>{flag.label}</h2>
                  <span>{flag.hasValue ? "set" : "default"}</span>
                </div>
                <p>{flag.description}</p>
                <code>{flag.key}</code>
              </div>

              <div className="flag-actions">
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={flag.enabled}
                    onChange={(event) => void updateFlag(flag.key, event.target.checked)}
                    aria-label={`Toggle ${flag.label}`}
                  />
                  <span />
                </label>
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => void clearFlag(flag.key)}
                  title={`Remove ${flag.label} override`}
                  aria-label={`Remove ${flag.label} override`}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            </article>
          ))
        ) : (
          <p className="empty-state">No flags match the current filters.</p>
        )}
      </section>

      <footer className="footer">
        <button type="button" onClick={() => void loadFlags()}>
          <RefreshCw size={16} aria-hidden="true" />
          Refresh
        </button>
      </footer>
    </main>
  );
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unknown error";
}
