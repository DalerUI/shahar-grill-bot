import { useState } from 'react';
import { Check, Copy, FileCode2, Terminal } from 'lucide-react';
import { WINDOWS_SETUP_STEPS } from '../data/menuData';

const PROJECT_FILES = [
  {
    name: 'requirements.txt',
    role: 'Python paketlari: aiogram>=3.10.0, fastapi, uvicorn, aiosqlite, python-dotenv, pydantic.',
  },
  {
    name: '.env.example',
    role: 'BOT_TOKEN, ADMIN_ID va WEBAPP_URL konfiguratsiya shabloni.',
  },
  {
    name: 'database.py',
    role: 'aiosqlite bazasi: users va orders jadvallari, yaratish, yangilash va tarixni olish.',
  },
  {
    name: 'webapp/index.html',
    role: 'Telegram WebApp SDK, Dark/Light moslashuv, qidiruv, filtr, modal va MainButton.',
  },
  {
    name: 'server.py',
    role: 'FastAPI + aiogram 3.x (asyncio.gather), HMAC-SHA256 tekshiruvi va admin inline tugmalari.',
  },
];

export function SetupGuidePanel() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Clipboard unavailable in restricted sandbox
    }
  };

  return (
    <section className="space-y-8">
      <div className="border-b border-[var(--app-border)] pb-4">
        <h1 className="font-display text-2xl font-bold tracking-tight">
          Loyiha fayllari va Windows’da ishga tushirish
        </h1>
        <p className="text-sm text-[var(--app-muted)] mt-1.5 max-w-2xl">
          Telegram Mini App uchun barcha 5 ta majburiy fayl loyihaning asosiy
          papkasida to‘liq yozib qo‘yilgan. Quyida ishga tushirish uchun 4 ta
          qisqa qadam keltirilgan.
        </p>
      </div>

      {/* 5 generated files */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {PROJECT_FILES.map((file) => (
          <div
            key={file.name}
            className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 space-y-2"
          >
            <div className="flex items-center gap-2 font-display text-sm font-bold">
              <FileCode2 className="w-4 h-4 text-[var(--app-accent)] shrink-0" />
              <span className="truncate">{file.name}</span>
            </div>
            <p className="text-xs leading-relaxed text-[var(--app-muted)]">
              {file.role}
            </p>
          </div>
        ))}
      </div>

      {/* 4 steps */}
      <div className="space-y-4">
        <h2 className="font-display text-lg font-bold flex items-center gap-2">
          <Terminal className="w-4 h-4 text-[var(--app-accent)]" />
          <span>4 qadamli ko‘rsatma</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {WINDOWS_SETUP_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 flex flex-col gap-3"
            >
              <div className="text-xs text-[var(--app-muted)] font-semibold tabular-nums">
                {item.step}-qadam
              </div>
              <h3 className="font-display text-base font-bold leading-snug">
                {item.title}
              </h3>
              <div className="rounded-xl bg-[var(--app-surface-subtle)] px-3.5 py-2.5 flex items-center justify-between gap-3">
                <code className="text-xs font-mono text-[var(--app-text)] break-all">
                  {item.command}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopy(item.step, item.command)}
                  aria-label={`${item.step}-qadam buyrug‘ini nusxalash`}
                  className="shrink-0 min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[var(--app-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-surface)] transition-colors"
                >
                  {copiedKey === item.step ? (
                    <Check className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
              <p className="text-xs leading-relaxed text-[var(--app-muted)]">
                {item.note}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
