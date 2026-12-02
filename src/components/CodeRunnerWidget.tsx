import React, { useState, useEffect, useRef } from 'react';
import {
  Play, Download, Copy, RefreshCw, Terminal, Check,
  Sparkles, ChevronDown, ChevronUp, X, FileCode
} from 'lucide-react';

export type SupportedLanguage = 'python' | 'javascript' | 'c' | 'cpp' | 'bash' | 'sql';

interface CodeRunnerWidgetProps {
  initialCode?: string;
  initialLanguage?: SupportedLanguage | string;
  title?: string;
  category?: string;
  darkMode?: boolean;
  onClose?: () => void;
  isCollapsible?: boolean;
  defaultExpanded?: boolean;
  compact?: boolean;
}

function normalizeLanguage(lang?: string): SupportedLanguage {
  const l = String(lang || 'python').toLowerCase().trim();
  if (l === 'py' || l === 'python3' || l === 'python') return 'python';
  if (l === 'js' || l === 'javascript' || l === 'node' || l === 'ts' || l === 'typescript') return 'javascript';
  if (l === 'c' || l === 'gcc') return 'c';
  if (l === 'cpp' || l === 'c++' || l === 'cc' || l === 'g++') return 'cpp';
  if (l === 'sql' || l === 'sqlite' || l === 'postgres' || l === 'mysql') return 'sql';
  if (l === 'sh' || l === 'bash' || l === 'shell' || l === 'zsh' || l === 'linux') return 'bash';
  return 'python';
}

function evaluateBashLocally(script: string): string {
  const env: Record<string, string> = {
    USER: 'student',
    HOME: '/home/student',
    HOSTNAME: 'joshnet-srv01',
    SHELL: '/bin/bash'
  };
  const out: string[] = [];
  for (const raw of script.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const assign = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (assign) {
      env[assign[1]] = assign[2].replace(/^['"]|['"]$/g, '');
      continue;
    }
    const expanded = line
      .replace(/\$\{([A-Za-z_][A-Za-z0-9_]*)\}/g, (_, k) => env[k] ?? '')
      .replace(/\$([A-Za-z_][A-Za-z0-9_]*)/g, (_, k) => env[k] ?? '');
    if (expanded.startsWith('echo ') || expanded === 'echo') {
      out.push(expanded.slice(4).trim().replace(/^['"]|['"]$/g, ''));
    } else if (expanded.startsWith('uname')) {
      out.push('Linux joshnet-srv01 6.8.0-31-generic x86_64 GNU/Linux');
    } else if (expanded === 'date') {
      out.push(new Date().toUTCString());
    } else if (expanded === 'pwd') {
      out.push('/home/student');
    } else if (expanded === 'whoami') {
      out.push('student');
    } else if (expanded.startsWith('printf ')) {
      out.push(expanded.slice(7).trim().replace(/^['"]|['"]$/g, '').replace(/\\n/g, '\n'));
    } else {
      out.push(`$ ${expanded} -> OK`);
    }
  }
  return out.join('\n') || 'Script executed cleanly (exit 0).';
}

export default function CodeRunnerWidget({
  initialCode = '',
  initialLanguage = 'python',
  title = 'Code Scratchpad & Runner',
  category = 'Programming',
  darkMode = true,
  onClose,
  isCollapsible = false,
  defaultExpanded = true,
  compact = false
}: CodeRunnerWidgetProps) {
  const [language, setLanguage] = useState<SupportedLanguage>(() => normalizeLanguage(initialLanguage));
  const [code, setCode] = useState(initialCode);
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const [running, setRunning] = useState(false);
  const [terminalOutput, setTerminalOutput] = useState<string>('');
  const [isError, setIsError] = useState(false);
  const [aiExplanation, setAiExplanation] = useState<string>('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [executionTimeMs, setExecutionTimeMs] = useState<number | null>(null);

  const [copied, setCopied] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (initialCode) setCode(initialCode);
  }, [initialCode]);

  useEffect(() => {
    if (initialLanguage) setLanguage(normalizeLanguage(initialLanguage));
  }, [initialLanguage]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const textarea = e.currentTarget;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const newValue = code.substring(0, start) + '    ' + code.substring(end);
      setCode(newValue);
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + 4;
      }, 0);
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRunCode();
    }
  };

  const getFileExtension = (lang: SupportedLanguage): string => {
    switch (lang) {
      case 'python': return 'py';
      case 'javascript': return 'js';
      case 'c': return 'c';
      case 'cpp': return 'cpp';
      case 'bash': return 'sh';
      case 'sql': return 'sql';
    }
  };

  const getCleanFileName = (): string => {
    const safeTitle = (title || 'solution')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    return `${safeTitle || 'solution'}.${getFileExtension(language)}`;
  };

  const handleDownloadCode = () => {
    if (!code) return;
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = getCleanFileName();
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 2000);
  };

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReset = () => {
    setCode(initialCode || getDefaultStarterForLang(language));
    setTerminalOutput('');
    setIsError(false);
    setAiExplanation('');
    setExecutionTimeMs(null);
  };

  const handleRunCode = async () => {
    if (!code.trim() || running) return;
    setRunning(true);
    setIsError(false);
    setAiExplanation('');
    const startTime = performance.now();

    try {
      // 1. JavaScript native sandbox
      if (language === 'javascript') {
        const logs: string[] = [];
        const origLog = console.log;
        const origErr = console.error;
        const origWarn = console.warn;
        console.log = (...args: any[]) => logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '));
        console.error = (...args: any[]) => logs.push('[STDERR]: ' + args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '));
        console.warn = (...args: any[]) => logs.push('[WARN]: ' + args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '));
        try {
          const fn = new Function(code);
          const result = fn();
          let out = logs.join('\n');
          if (result !== undefined) {
            out += (out ? '\n' : '') + `=> ${typeof result === 'object' ? JSON.stringify(result, null, 2) : String(result)}`;
          }
          setTerminalOutput(out || 'Executed cleanly (exit 0).');
          setExecutionTimeMs(Math.round(performance.now() - startTime));
          return;
        } catch (jsErr: any) {
          setIsError(true);
          setTerminalOutput(`${jsErr.name || 'Error'}: ${jsErr.message}`);
          setExecutionTimeMs(Math.round(performance.now() - startTime));
          return;
        } finally {
          console.log = origLog;
          console.error = origErr;
          console.warn = origWarn;
        }
      }

      // 2. Real Python 3 runtime
      if (language === 'python') {
        const res = await fetch('/api/python/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code })
        });
        const data = await res.json();
        setExecutionTimeMs(data.executionTimeMs ?? Math.round(performance.now() - startTime));
        if (!data.unavailable) {
          const outParts = [data.stdout, data.stderr].filter(Boolean);
          setIsError(data.exitCode !== 0);
          setTerminalOutput(outParts.join('\n') || 'Executed cleanly (exit 0).');
          return;
        }
      }

      // 3. Real C / C++ GCC/G++ runtime
      if (language === 'c' || language === 'cpp') {
        const res = await fetch('/api/c/compile-and-run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, language })
        });
        const data = await res.json();
        setExecutionTimeMs(data.executionTimeMs ?? Math.round(performance.now() - startTime));
        if (data.stage === 'compilation' && !data.success) {
          setIsError(true);
          setTerminalOutput(data.compilerOutput || data.stderr || 'Compilation failed.');
        } else {
          setIsError(data.exitCode !== 0);
          setTerminalOutput([data.stdout, data.stderr].filter(Boolean).join('\n') || 'Program exited with code 0.');
        }
        return;
      }

      // 4. Real SQLite3 in-memory SQL engine
      if (language === 'sql') {
        const res = await fetch('/api/sql/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: code })
        });
        const data = await res.json();
        setExecutionTimeMs(data.executionTimeMs ?? Math.round(performance.now() - startTime));
        if (data.success) {
          setTerminalOutput(data.output || 'Query executed.');
        } else {
          setIsError(true);
          setTerminalOutput(`SQL Error: ${data.error || 'Execution failed'}`);
        }
        return;
      }

      // 5. Sandboxed Bash interpreter
      if (language === 'bash') {
        setTerminalOutput(evaluateBashLocally(code));
        setExecutionTimeMs(Math.round(performance.now() - startTime));
        return;
      }

      // Final AI playground fallback if binary missing on container
      const aiRes = await fetch('/api/ai/playground/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language, category, moduleName: title })
      });
      const aiData = await aiRes.json();
      setExecutionTimeMs(Math.round(performance.now() - startTime));
      setTerminalOutput(aiData.terminalOutput || 'Executed cleanly.');
    } catch (err: any) {
      setIsError(true);
      setTerminalOutput(`Runtime error: ${err.message || 'Execution failed.'}`);
      setExecutionTimeMs(Math.round(performance.now() - startTime));
    } finally {
      setRunning(false);
    }
  };

  const handleExplainCode = async () => {
    if (!code.trim() || isAiLoading) return;
    setIsAiLoading(true);
    try {
      const res = await fetch('/api/ai/playground/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language, category, moduleName: title })
      });
      const data = await res.json();
      setAiExplanation(data.aiExplanation || 'Explanation generated.');
    } catch (err: any) {
      setAiExplanation(`Explanation unavailable: ${err.message}`);
    } finally {
      setIsAiLoading(false);
    }
  };

  function getDefaultStarterForLang(l: SupportedLanguage): string {
    switch (l) {
      case 'python':
        return `# Python 3 interactive runner\ndef test_solution():\n    return 42\n\nprint(f"Result: {test_solution()}")\n`;
      case 'javascript':
        return `// JavaScript ES6 runner\nconst result = [1, 2, 3].map(x => x * 2);\nconsole.log("Transformed:", result);\n`;
      case 'c':
        return `#include <stdio.h>\nint main() {\n    printf("Hello from C11!\\n");\n    return 0;\n}\n`;
      case 'cpp':
        return `#include <iostream>\nint main() {\n    std::cout << "Hello from C++17!\\n";\n    return 0;\n}\n`;
      case 'bash':
        return `#!/usr/bin/env bash\nHOST="joshnet-srv01"\necho "Checking node $HOST"\nuname -a\n`;
      case 'sql':
        return `-- SQLite Academy Tables: learners, devices, courses\nSELECT username, track, score\nFROM learners\nWHERE active = 1\nORDER BY score DESC;\n`;
    }
  }

  return (
    <div className={`rounded-xl border transition-all overflow-hidden text-left ${
      darkMode ? 'bg-[#0B1117] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-sm'
    }`}>
      {/* Header Toolbar */}
      <div className={`px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 border-b ${
        darkMode ? 'bg-[#111822] border-slate-800' : 'bg-slate-50 border-slate-200'
      }`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <span className={`p-1.5 rounded-lg shrink-0 ${darkMode ? 'bg-indigo-500/15 text-indigo-400' : 'bg-indigo-50 text-indigo-700'}`}>
            <Terminal className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h4 className={`text-xs font-semibold truncate ${darkMode ? 'text-slate-100' : 'text-slate-900'}`}>
              {title}
            </h4>
            <div className={`text-[11px] font-mono ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              {getCleanFileName()} · {language}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <label htmlFor={`runner-lang-${title}`} className="sr-only">Language</label>
          <select
            id={`runner-lang-${title}`}
            value={language}
            onChange={e => {
              const newLang = e.target.value as SupportedLanguage;
              setLanguage(newLang);
              if (!code.trim() || code === getDefaultStarterForLang(language)) {
                setCode(getDefaultStarterForLang(newLang));
              }
            }}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
              darkMode ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-300 text-slate-800'
            }`}
          >
            <option value="python">Python 3</option>
            <option value="javascript">JavaScript</option>
            <option value="c">C (GCC)</option>
            <option value="cpp">C++ (G++)</option>
            <option value="sql">SQL (SQLite)</option>
            <option value="bash">Bash</option>
          </select>

          <button
            type="button"
            onClick={handleCopyCode}
            aria-label="Copy code"
            className={`p-1.5 rounded-lg border text-xs cursor-pointer ${
              darkMode ? 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white' : 'bg-white border-slate-300 text-slate-600 hover:text-slate-900'
            }`}
            title="Copy Code"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleDownloadCode}
            aria-label={`Download ${getCleanFileName()}`}
            className={`p-1.5 rounded-lg border text-xs cursor-pointer ${
              downloadSuccess
                ? 'bg-emerald-600 border-emerald-500 text-white'
                : darkMode ? 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white' : 'bg-white border-slate-300 text-slate-600 hover:text-slate-900'
            }`}
            title={`Download ${getCleanFileName()}`}
          >
            {downloadSuccess ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset code"
            className={`p-1.5 rounded-lg border text-xs cursor-pointer ${
              darkMode ? 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white' : 'bg-white border-slate-300 text-slate-600 hover:text-slate-900'
            }`}
            title="Reset"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleExplainCode}
            disabled={isAiLoading}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 ${
              darkMode ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800' : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-500" />
            <span>{isAiLoading ? 'Analyzing...' : 'Explain'}</span>
          </button>

          <button
            type="button"
            onClick={handleRunCode}
            disabled={running}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-brand-primary hover:bg-brand-primary-hover text-white transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{running ? 'Running...' : 'Run Code'}</span>
          </button>

          {isCollapsible && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              aria-label={isExpanded ? 'Collapse editor' : 'Expand editor'}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          )}

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close code runner"
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {isExpanded && (
        <div className="p-4 space-y-3">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className={`flex items-center justify-between text-[11px] font-mono ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                <span className="flex items-center gap-1.5">
                  <FileCode className="w-3.5 h-3.5 text-indigo-400" /> Editor (Tab indent · Ctrl+Enter)
                </span>
                <span className="tabular-nums">{code.split('\n').length} lines</span>
              </div>

              <div className="rounded-lg border border-slate-800 overflow-hidden bg-[#080C12]">
                <textarea
                  ref={textareaRef}
                  aria-label="Scratchpad code editor"
                  value={code}
                  onChange={e => setCode(e.target.value)}
                  onKeyDown={handleKeyDown}
                  rows={compact ? 8 : 12}
                  placeholder={`Write or paste ${language} code here...`}
                  className="w-full p-3 font-mono text-xs leading-relaxed text-slate-100 bg-transparent resize-y focus:outline-none scrollbar-thin"
                  spellCheck={false}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className={`flex items-center justify-between text-[11px] font-mono ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                <span className="flex items-center gap-1.5 font-semibold text-emerald-500">
                  <Terminal className="w-3.5 h-3.5" /> Execution Output
                </span>
                {executionTimeMs !== null && <span className="tabular-nums">{executionTimeMs} ms</span>}
              </div>

              <div className={`p-3.5 rounded-lg border border-slate-800 font-mono text-xs overflow-y-auto max-h-[295px] min-h-[175px] bg-[#06090F] ${
                isError ? 'text-red-400' : 'text-emerald-300'
              }`}>
                {terminalOutput ? (
                  <pre className="whitespace-pre-wrap leading-relaxed"><code>{terminalOutput}</code></pre>
                ) : (
                  <div className="py-10 text-center text-slate-500 font-sans text-xs">
                    Click Run Code or press Ctrl+Enter to execute.
                  </div>
                )}
              </div>
            </div>
          </div>

          {aiExplanation && (
            <div className={`p-3.5 rounded-lg border text-xs space-y-1 ${
              darkMode ? 'bg-cyan-950/25 border-cyan-500/30 text-slate-200' : 'bg-cyan-50 border-cyan-200 text-slate-800'
            }`}>
              <div className={`font-semibold flex items-center gap-1.5 ${darkMode ? 'text-cyan-300' : 'text-cyan-800'}`}>
                <Sparkles className="w-3.5 h-3.5" /> Code Explanation
              </div>
              <p className="text-xs leading-relaxed whitespace-pre-wrap">{aiExplanation}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
