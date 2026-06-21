"use client";

import { useEffect, useRef, useState } from "react";
import { translateEpub, type EpubProgress } from "@/lib/epub";
import { translateBatch, type DeepLPlan } from "@/lib/deepl";

// DeepL target language codes — short list to start, can expand.
const TARGETS: { code: string; label: string }[] = [
  { code: "RU", label: "Русский" },
  { code: "EN-US", label: "English (US)" },
  { code: "EN-GB", label: "English (UK)" },
  { code: "DE", label: "Deutsch" },
  { code: "FR", label: "Français" },
  { code: "ES", label: "Español" },
  { code: "IT", label: "Italiano" },
  { code: "PT-PT", label: "Português" },
  { code: "JA", label: "日本語" },
  { code: "ZH", label: "中文" },
  { code: "PL", label: "Polski" },
  { code: "UK", label: "Українська" },
];

const KEY_LS = "pukauth-deepl-key"; // shared-pattern name typo notwithstanding
const PLAN_LS = "btr-deepl-plan";
const TARGET_LS = "btr-target-lang";

type RunState =
  | { kind: "idle" }
  | { kind: "running"; progress: EpubProgress; stringsBatched: number }
  | { kind: "done"; url: string; filename: string; strings: number; files: number }
  | { kind: "error"; message: string };

export default function Home() {
  const [apiKey, setApiKey] = useState("");
  const [plan, setPlan] = useState<DeepLPlan>("free");
  const [target, setTarget] = useState("RU");
  const [run, setRun] = useState<RunState>({ kind: "idle" });
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const k = localStorage.getItem(KEY_LS);
    if (k) setApiKey(k);
    const p = localStorage.getItem(PLAN_LS) as DeepLPlan | null;
    if (p === "free" || p === "pro") setPlan(p);
    const t = localStorage.getItem(TARGET_LS);
    if (t) setTarget(t);
  }, []);

  useEffect(() => {
    if (apiKey) localStorage.setItem(KEY_LS, apiKey);
  }, [apiKey]);
  useEffect(() => {
    localStorage.setItem(PLAN_LS, plan);
  }, [plan]);
  useEffect(() => {
    localStorage.setItem(TARGET_LS, target);
  }, [target]);

  async function handleFile(file: File) {
    if (!apiKey.trim()) {
      setRun({ kind: "error", message: "Сначала вставь DeepL API ключ." });
      return;
    }
    setRun({
      kind: "running",
      progress: { total: 0, done: 0 },
      stringsBatched: 0,
    });
    try {
      const result = await translateEpub(
        file,
        async (texts) => {
          const out = await translateBatch(texts, {
            apiKey: apiKey.trim(),
            plan,
            targetLang: target,
          });
          setRun((prev) =>
            prev.kind === "running"
              ? { ...prev, stringsBatched: prev.stringsBatched + texts.length }
              : prev,
          );
          return out;
        },
        (progress) => {
          setRun((prev) =>
            prev.kind === "running" ? { ...prev, progress } : prev,
          );
        },
      );
      const url = URL.createObjectURL(result.blob);
      const filename = file.name.replace(/\.epub$/i, "") + `.${target}.epub`;
      setRun({
        kind: "done",
        url,
        filename,
        strings: result.stringsTranslated,
        files: result.filesProcessed,
      });
    } catch (err) {
      setRun({
        kind: "error",
        message: err instanceof Error ? err.message : "Неизвестная ошибка",
      });
    }
  }

  return (
    <div className="space-y-8">
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold">1. DeepL ключ</h2>
        <p className="text-sm text-slate-600">
          Зарегистрируй <a className="underline" href="https://www.deepl.com/signup?cta=free-api" target="_blank" rel="noopener noreferrer">DeepL API Free</a> (500&nbsp;000 символов в месяц, карта не нужна). Ключ хранится у тебя в браузере.
        </p>
        <input
          type="password"
          placeholder="DeepL API key (заканчивается на :fx для Free)"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-4 py-2 font-mono text-sm"
        />
        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              checked={plan === "free"}
              onChange={() => setPlan("free")}
            />
            Free (api-free.deepl.com)
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              checked={plan === "pro"}
              onChange={() => setPlan("pro")}
            />
            Pro (api.deepl.com)
          </label>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold">2. Целевой язык</h2>
        <select
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-4 py-2"
        >
          {TARGETS.map((t) => (
            <option key={t.code} value={t.code}>
              {t.label} ({t.code})
            </option>
          ))}
        </select>
      </section>

      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold">3. EPUB файл</h2>
        <input
          ref={fileInputRef}
          type="file"
          accept=".epub,application/epub+zip"
          disabled={run.kind === "running"}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
          }}
          className="w-full rounded-lg border border-dashed border-slate-300 px-4 py-6 text-sm cursor-pointer"
        />
        {run.kind === "running" && (
          <div className="text-sm text-slate-700">
            <p>
              Файлы: {run.progress.done} / {run.progress.total}
              {run.progress.currentFile && (
                <span className="font-mono text-xs text-slate-500 ml-2">
                  {run.progress.currentFile}
                </span>
              )}
            </p>
            <p>Строк переведено: {run.stringsBatched}</p>
            <div className="mt-2 h-2 w-full overflow-hidden rounded bg-slate-200">
              <div
                className="h-full bg-blue-600 transition-all"
                style={{
                  width:
                    run.progress.total > 0
                      ? `${(100 * run.progress.done) / run.progress.total}%`
                      : "0%",
                }}
              />
            </div>
          </div>
        )}
        {run.kind === "done" && (
          <div className="space-y-2">
            <p className="text-green-700 font-bold">
              Готово. Файлов: {run.files}, строк: {run.strings}.
            </p>
            <a
              href={run.url}
              download={run.filename}
              className="inline-block rounded-lg bg-green-600 px-5 py-2 font-bold text-white hover:bg-green-700"
            >
              Скачать {run.filename}
            </a>
          </div>
        )}
        {run.kind === "error" && (
          <p className="text-red-600 text-sm">Ошибка: {run.message}</p>
        )}
      </section>

      <p className="text-xs text-slate-500">
        Что переводится: текстовые ноды xhtml/html файлов внутри EPUB. Что сохраняется: вся структура (главы, абзацы, теги, css, картинки, шрифты). Что НЕ трогается: содержимое <code>&lt;script&gt;</code>, <code>&lt;style&gt;</code>, <code>&lt;code&gt;</code>, <code>&lt;pre&gt;</code>.
      </p>
    </div>
  );
}
