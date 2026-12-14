import React, { useState, useRef, useEffect } from 'react';
import {
  Play, RotateCcw, Copy, Check, Download, Sparkles, Terminal,
  BarChart2, CheckCircle, AlertCircle, Code2, X, Maximize2, Minimize2, Sliders, Wand2, BookOpen
} from 'lucide-react';
import { CategoryName, Document } from '../types.js';
import SimulatorCourseNotes from './SimulatorCourseNotes.js';

interface VariableInspection {
  name: string;
  type: string;
  value: string;
}

interface PlotData {
  type: 'scatter_regression' | 'loss_curve' | 'clusters' | 'confusion_matrix' | 'bar_metrics';
  title: string;
  xlabel?: string;
  ylabel?: string;
  points?: Array<{ x: number; y: number; label?: string; cluster?: number }>;
  line?: { slope: number; intercept: number } | null;
  epochs?: Array<{ epoch: number; loss: number; accuracy: number }>;
  matrix?: { tp: number; fp: number; fn: number; tn: number; accuracy: number };
  bars?: Array<{ label: string; value: number }>;
}

const PYTHON_TEMPLATES = [
  {
    id: 'py_basics',
    title: '1. Python Fundamentals & Diagnostics',
    category: 'Programming',
    desc: 'Dictionaries, list comprehensions, and structured metrics',
    code: `# Python 3 Fundamentals
def analyze_students(scores):
    passing = [s for s in scores if scores[s] >= 75]
    average = sum(scores.values()) / len(scores)
    return {
        "total_students": len(scores),
        "passing_count": len(passing),
        "average_score": round(average, 2),
        "top_student": max(scores, key=scores.get)
    }

class_scores = {
    "Joshua": 94,
    "Sarah": 88,
    "David": 72,
    "Elena": 98,
    "Marcus": 65
}

results = analyze_students(class_scores)

print("=== JoshNet Python Diagnostics ===")
for metric, val in results.items():
    print(f" - {metric.replace('_', ' ').title()}: {val}")
`
  },
  {
    id: 'py_oop',
    title: '2. OOP Network Device Model',
    category: 'Programming',
    desc: 'Classes, encapsulation, and interface tables',
    code: `# Python OOP: Networking Device Model
class NetworkInterface:
    def __init__(self, name, ip, subnet="255.255.255.0"):
        self.name = name
        self.ip = ip
        self.subnet = subnet
        self.status = "UP"

class CiscoRouter:
    def __init__(self, hostname):
        self.hostname = hostname
        self.interfaces = {}

    def add_interface(self, name, ip):
        self.interfaces[name] = NetworkInterface(name, ip)

    def show_ip_brief(self):
        print(f"=== Router [{self.hostname}] Interface Table ===")
        for iface in self.interfaces.values():
            print(f"  {iface.name:<16} IP: {iface.ip:<16} Status: {iface.status}")

edge_router = CiscoRouter("R1-Edge-Gateway")
edge_router.add_interface("GigabitEth0/0", "192.168.1.1")
edge_router.add_interface("GigabitEth0/1", "10.0.0.1")
edge_router.add_interface("Serial0/1/0", "203.0.113.5")
edge_router.show_ip_brief()
`
  },
  {
    id: 'ml_regression',
    title: '3. ML: Linear Regression (Latency vs Size)',
    category: 'Machine Learning',
    desc: 'Least squares fit, R2 score, and scatter plot',
    code: `# Machine Learning: Simple Linear Regression
import numpy as np

X = [64, 128, 256, 512, 1024, 1400, 1500, 2048]
y = [2.4, 3.2, 5.1, 9.8, 18.4, 24.2, 26.0, 35.6]

n = len(X)
mean_x = float(np.mean(X))
mean_y = float(np.mean(y))

numerator = sum((X[i] - mean_x) * (y[i] - mean_y) for i in range(n))
denominator = sum((X[i] - mean_x) ** 2 for i in range(n))

slope = numerator / denominator
intercept = mean_y - (slope * mean_x)

ss_tot = sum((y[i] - mean_y) ** 2 for i in range(n))
ss_res = sum((y[i] - (slope * X[i] + intercept)) ** 2 for i in range(n))
r2 = 1 - (ss_res / ss_tot)

print("=== Trained Linear Regression Model ===")
print(f" - Formula      : Latency = {slope:.4f} * Size + {intercept:.4f}")
print(f" - R2 Score     : {r2:.4f}")
print(f" - Mean Sq Error: {ss_res / n:.4f}")

print("\\n=== Inference Predictions ===")
for test in [300, 800, 1600]:
    pred = slope * test + intercept
    print(f" - Input: {test} KB -> Predicted Latency: {pred:.2f} ms")
`
  },
  {
    id: 'ml_decision_tree',
    title: '4. ML: Intrusion Classifier & Matrix',
    category: 'Machine Learning',
    desc: 'Feature threshold classifier and confusion matrix',
    code: `# Network Traffic Intrusion Classifier
dataset = [
    {"ip": "192.168.1.45", "rps": 12, "syn_ratio": 1.0, "label": "Normal"},
    {"ip": "192.168.1.52", "rps": 45, "syn_ratio": 1.1, "label": "Normal"},
    {"ip": "10.0.0.14",    "rps": 850, "syn_ratio": 14.2, "label": "DDoS"},
    {"ip": "192.168.1.88", "rps": 22, "syn_ratio": 0.9, "label": "Normal"},
    {"ip": "172.16.4.11",  "rps": 1200, "syn_ratio": 22.0, "label": "DDoS"},
    {"ip": "10.0.0.99",    "rps": 640, "syn_ratio": 11.5, "label": "DDoS"},
    {"ip": "192.168.1.91", "rps": 5, "syn_ratio": 1.0, "label": "Normal"}
]

correct = 0
tp, fp, fn, tn = 0, 0, 0, 0

print("=== Classification Audit ===")
for row in dataset:
    prediction = "DDoS" if (row["rps"] > 200 and row["syn_ratio"] > 5.0) else "Normal"
    is_correct = prediction == row["label"]
    if is_correct:
        correct += 1
    if prediction == "DDoS" and row["label"] == "DDoS": tp += 1
    elif prediction == "DDoS" and row["label"] == "Normal": fp += 1
    elif prediction == "Normal" and row["label"] == "DDoS": fn += 1
    else: tn += 1
    status = "MATCH" if is_correct else "MISS "
    print(f" [{status}] IP: {row['ip']:<13} | Pred: {prediction:<6} | Actual: {row['label']}")

accuracy = (correct / len(dataset)) * 100
print(f"\\nAccuracy: {accuracy:.1f}% | TP={tp}, FP={fp}, FN={fn}, TN={tn}")
`
  },
  {
    id: 'ml_kmeans',
    title: '5. ML: K-Means Workload Clustering',
    category: 'Machine Learning',
    desc: 'Cluster network hosts by CPU and bandwidth',
    code: `# K-Means Server Clustering
servers = [
    {"name": "Web-01",   "cpu": 22, "bw": 120},
    {"name": "Web-02",   "cpu": 28, "bw": 140},
    {"name": "DB-01",    "cpu": 85, "bw": 840},
    {"name": "DB-02",    "cpu": 92, "bw": 910},
    {"name": "Cache-01", "cpu": 45, "bw": 450},
    {"name": "Cache-02", "cpu": 52, "bw": 480}
]

centroids = {
    "Tier 1 (Light Web)": [20, 100],
    "Tier 2 (Cache/App)": [50, 450],
    "Tier 3 (Heavy DB)":  [88, 850]
}

def distance(p1, p2):
    return ((p1[0] - p2[0])**2 + (p1[1] - p2[1])**2) ** 0.5

print("=== K-Means Cluster Assignments ===")
assignments = {}
for s in servers:
    pt = [s["cpu"], s["bw"]]
    assigned_cluster = min(centroids.keys(), key=lambda c: distance(pt, centroids[c]))
    assignments[s["name"]] = assigned_cluster
    print(f" - {s['name']:<10} [CPU: {s['cpu']}%, BW: {s['bw']} Mbps] => {assigned_cluster}")
`
  },
  {
    id: 'ml_neural_net',
    title: '6. ML: Neural Net Loss Convergence',
    category: 'Machine Learning',
    desc: 'Track epoch loss descent and accuracy growth',
    code: `# Neural Network Training Loss Simulation
import math

epochs = list(range(1, 51, 3))
losses = [round(0.85 * math.exp(-0.065 * ep), 4) for ep in epochs]
accuracies = [round(min(99.2, 50.0 + 49.2 * (1 - math.exp(-0.07 * ep))), 1) for ep in epochs]

print("=== Training Convergence Summary ===")
for ep, loss, acc in zip(epochs, losses, accuracies):
    print(f" - Epoch {ep:02d}/50 | Loss: {loss:.4f} | Accuracy: {acc:.1f}%")
`
  },
  {
    id: 'py_matplotlib_bar',
    title: '7. Matplotlib: Bandwidth Throughput Chart',
    category: 'Data Visualization',
    desc: 'Plot custom bar charts using matplotlib.pyplot',
    code: `# Matplotlib Chart Output
import matplotlib.pyplot as plt

links = ["WAN-1", "Core-A", "Edge-B", "VPN-GW", "DMZ"]
throughput_mbps = [940, 820, 615, 430, 750]

plt.title("Interface Throughput (Mbps)")
plt.bar(links, throughput_mbps)
plt.show()

for name, val in zip(links, throughput_mbps):
    print(f"{name:<8}: {val} Mbps")
`
  },
  {
    id: 'ml_sklearn_pandas',
    title: '8. Scikit-Learn & Pandas Pipeline',
    category: 'Machine Learning',
    desc: 'DataFrame analytics, StandardScaler, and LogisticRegression classifier',
    code: `# End-to-End Pandas + Scikit-Learn ML Pipeline
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score

df = pd.DataFrame({
    "latency_ms": [12, 18, 22, 15, 190, 240, 310, 275, 14, 21, 290, 260],
    "pkt_loss":   [0.1, 0.2, 0.3, 0.0, 4.5, 6.2, 8.1, 5.9, 0.2, 0.4, 7.4, 6.0],
    "anomaly":    [0,   0,   0,   0,   1,   1,   1,   1,   0,   0,   1,   1]
})

print("=== Telemetry Summary ===")
print(df.describe())

X = df[["latency_ms", "pkt_loss"]].values
y = df["anomaly"].values

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)
scaler = StandardScaler()
X_train_s = scaler.fit_transform(X_train)
X_test_s = scaler.transform(X_test)

clf = LogisticRegression(max_iter=400)
clf.fit(X_train_s, y_train)
preds = clf.predict(X_test_s)

acc = accuracy_score(y_test, preds)
print(f"\\nTest Accuracy: {acc * 100:.1f}%")
print("Predictions  :", preds.tolist())
`
  }
];

export default function PythonSimulator({
  darkMode = true,
  initialTemplateId,
  embedded = false,
  documents = [],
  onOpenLibrary,
  onClose
}: {
  darkMode?: boolean;
  initialTemplateId?: string;
  embedded?: boolean;
  documents?: Document[];
  onOpenLibrary?: (category?: CategoryName, docId?: string) => void;
  onClose?: () => void;
}) {
  const [selectedTemplate, setSelectedTemplate] = useState<string>(initialTemplateId || 'ml_regression');
  const [code, setCode] = useState<string>(() => {
    const matched = PYTHON_TEMPLATES.find(t => t.id === (initialTemplateId || 'ml_regression'));
    return matched ? matched.code : PYTHON_TEMPLATES[2].code;
  });
  const [stdinInput, setStdinInput] = useState<string>('');
  const [cliArgs, setCliArgs] = useState<string>('');
  const [showInputDrawer, setShowInputDrawer] = useState<boolean>(false);

  const [terminalOutput, setTerminalOutput] = useState<string>('');
  const [stderrOutput, setStderrOutput] = useState<string>('');
  const [exitCode, setExitCode] = useState<number | null>(null);
  const [pythonVersion, setPythonVersion] = useState<string>('3.11');
  const [executionTimeMs, setExecutionTimeMs] = useState<number | null>(null);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [variables, setVariables] = useState<VariableInspection[]>([]);
  const [plotData, setPlotData] = useState<PlotData | null>(null);

  const [aiExplanation, setAiExplanation] = useState<string>('');
  const [aiSuggestion, setAiSuggestion] = useState<{ updatedCode: string; explanation: string; highlights: string[] } | null>(null);
  const [aiGoal, setAiGoal] = useState<string>('');
  const [showAiBar, setShowAiBar] = useState<boolean>(false);
  const [aiHybridNote, setAiHybridNote] = useState<string>('');
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'console' | 'visualization' | 'variables' | 'notes'>('console');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [cursorPos, setCursorPos] = useState<{ ln: number; col: number }>({ ln: 1, col: 1 });

  const consoleEndRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [terminalOutput, stderrOutput]);

  const updateCursorPosition = (el: HTMLTextAreaElement) => {
    const pos = el.selectionStart || 0;
    const before = el.value.slice(0, pos);
    const lines = before.split('\n');
    setCursorPos({ ln: lines.length, col: lines[lines.length - 1].length + 1 });
  };

  const handleSelectTemplate = (templateId: string) => {
    setSelectedTemplate(templateId);
    const tmpl = PYTHON_TEMPLATES.find(t => t.id === templateId);
    if (tmpl) {
      setCode(tmpl.code);
      setTerminalOutput('');
      setStderrOutput('');
      setExitCode(null);
      setPlotData(null);
      setVariables([]);
      setAiExplanation('');
      setAiSuggestion(null);
      setAiHybridNote('');
      setExecutionTimeMs(null);
    }
  };

  const runPythonSource = async (sourceCode: string) => {
    if (!sourceCode.trim() || isRunning) return;
    setIsRunning(true);
    setTerminalOutput('');
    setStderrOutput('');
    setAiHybridNote('');
    setExitCode(null);
    const startTime = performance.now();

    try {
      const res = await fetch('/api/python/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: sourceCode, stdin: stdinInput, args: cliArgs })
      });
      const data = await res.json();
      const elapsed = data.executionTimeMs ?? Math.round(performance.now() - startTime);
      setExecutionTimeMs(elapsed);

      if (data.unavailable) {
        const aiRes = await fetch('/api/ai/playground/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: sourceCode, language: 'python', category: 'Python', moduleName: 'Python Sandbox' })
        });
        const aiData = await aiRes.json();
        setTerminalOutput(aiData.terminalOutput || 'Execution finished.');
        setAiHybridNote('Executed via JoshNet AI Sandbox Evaluator.');
        setExitCode(0);
        setActiveTab('console');
        return;
      }

      if (data.aiNote) {
        setAiHybridNote(data.aiNote);
      }
      setPythonVersion(data.pythonVersion || '3.11');
      setExitCode(typeof data.exitCode === 'number' ? data.exitCode : (data.success ? 0 : 1));
      setTerminalOutput(data.stdout || (!data.stderr ? '(Process finished with exit code 0 and produced no output)' : ''));
      setStderrOutput(data.stderr || '');
      setVariables(Array.isArray(data.variables) ? data.variables : []);
      setPlotData(data.plot || null);

      if (data.stderr) {
        setActiveTab('console');
      } else if (data.plot) {
        setActiveTab('visualization');
      } else {
        setActiveTab('console');
      }
    } catch (err: any) {
      setStderrOutput(`Runtime connection error: ${err.message || 'Unable to execute Python script.'}`);
      setExitCode(1);
      setActiveTab('console');
    } finally {
      setIsRunning(false);
    }
  };

  const handleRunPython = () => runPythonSource(code);

  const handleExplainWithAI = async () => {
    if (!code.trim() || isAiLoading) return;
    setIsAiLoading(true);
    setAiExplanation('');
    try {
      const res = await fetch('/api/ai/playground/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          language: 'Python 3',
          category: 'Programming & Machine Learning',
          moduleName: 'Interactive Python Simulation',
          userId: 'usr_student'
        })
      });
      const data = await res.json();
      setAiExplanation(data.aiExplanation || 'Analysis complete.');
      setActiveTab('console');
    } catch (err: any) {
      setAiExplanation(`AI explanation unavailable right now: ${err.message}`);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleAiCodeAssist = async (mode: 'improve' | 'fix' | 'transform', customGoal?: string) => {
    if ((!code.trim() && !(customGoal || aiGoal).trim()) || isAiLoading) return;
    setIsAiLoading(true);
    setAiSuggestion(null);
    try {
      const res = await fetch('/api/ai/code-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          language: 'Python 3 / Machine Learning',
          mode,
          errorOutput: mode === 'fix' ? stderrOutput : '',
          goal: customGoal !== undefined ? customGoal : aiGoal,
          userId: 'usr_student'
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setAiExplanation(data.error || 'JoshNet AI could not process the code right now.');
        setActiveTab('console');
        return;
      }
      setAiSuggestion({
        updatedCode: data.updatedCode,
        explanation: data.explanation,
        highlights: data.highlights || []
      });
      setActiveTab('console');
    } catch (err: any) {
      setAiExplanation(`JoshNet AI unavailable right now: ${err.message}`);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRunPython();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const updated = code.slice(0, start) + '    ' + code.slice(end);
      setCode(updated);
      setTimeout(() => {
        el.selectionStart = el.selectionEnd = start + 4;
        updateCursorPosition(el);
      }, 0);
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPy = () => {
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${selectedTemplate}.py`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const lineCount = code.split('\n').length;

  return (
    <div className={`rounded-xl border transition-all overflow-hidden flex flex-col ${
      isFullscreen ? 'fixed inset-4 z-50 shadow-2xl' : 'w-full'
    } ${
      darkMode ? 'bg-[#0B1117] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-sm'
    }`}>
      {/* Studio Top Bar */}
      <div className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-3 ${
        darkMode ? 'bg-[#111822] border-slate-800' : 'bg-slate-50 border-slate-200'
      }`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className={`p-2 rounded-lg shrink-0 ${darkMode ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-700'}`}>
            <Code2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className={`font-display text-sm font-bold truncate ${darkMode ? 'text-slate-100' : 'text-slate-900'}`}>
              Python &amp; Machine Learning Studio
            </h2>
            <div className={`flex items-center gap-2 text-xs tabular-nums ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              <span>CPython {pythonVersion}</span>
              <span aria-hidden="true">·</span>
              <span>numpy, pandas, sklearn, matplotlib</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <label htmlFor="python-template-select" className="sr-only">Select Python template</label>
          <select
            id="python-template-select"
            value={selectedTemplate}
            onChange={e => handleSelectTemplate(e.target.value)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer max-w-[240px] truncate ${
              darkMode ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-300 text-slate-800'
            }`}
          >
            {PYTHON_TEMPLATES.map(tmpl => (
              <option key={tmpl.id} value={tmpl.id}>{tmpl.title}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setActiveTab(activeTab === 'notes' ? 'console' : 'notes')}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              activeTab === 'notes'
                ? (darkMode ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300' : 'bg-blue-50 border-blue-300 text-blue-800')
                : (darkMode ? 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white' : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100')
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Course Notes</span>
          </button>

          <button
            type="button"
            onClick={() => setShowInputDrawer(!showInputDrawer)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              showInputDrawer
                ? (darkMode ? 'bg-amber-500/15 border-amber-500/40 text-amber-300' : 'bg-amber-50 border-amber-300 text-amber-800')
                : (darkMode ? 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white' : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100')
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>stdin / args</span>
          </button>

          <button
            type="button"
            onClick={handleCopyCode}
            aria-label="Copy Python code"
            className={`p-2 rounded-lg border transition-colors cursor-pointer shrink-0 ${
              darkMode ? 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white' : 'bg-white border-slate-300 text-slate-600 hover:text-slate-900'
            }`}
            title="Copy Code"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={handleDownloadPy}
            aria-label="Download .py script"
            className={`p-2 rounded-lg border transition-colors cursor-pointer shrink-0 ${
              darkMode ? 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white' : 'bg-white border-slate-300 text-slate-600 hover:text-slate-900'
            }`}
            title="Download .py"
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            className={`p-2 rounded-lg border transition-colors cursor-pointer shrink-0 ${
              darkMode ? 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white' : 'bg-white border-slate-300 text-slate-600 hover:text-slate-900'
            }`}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Python Simulator"
              className="p-2 rounded-lg bg-red-500/10 border border-red-500/30 text-red-500 hover:bg-red-500/20 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Optional stdin & argv Drawer */}
      {showInputDrawer && (
        <div className={`px-4 py-3 border-b grid grid-cols-1 md:grid-cols-2 gap-3 text-xs ${
          darkMode ? 'bg-[#0E151E] border-slate-800' : 'bg-slate-50 border-slate-200'
        }`}>
          <div>
            <label htmlFor="py-stdin" className={`block font-medium mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
              Standard Input (stdin for input())
            </label>
            <textarea
              id="py-stdin"
              rows={2}
              value={stdinInput}
              onChange={e => setStdinInput(e.target.value)}
              placeholder="Line 1 input&#10;Line 2 input"
              className={`w-full rounded-lg border px-3 py-1.5 font-mono text-xs focus:outline-none ${
                darkMode ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
              }`}
            />
          </div>
          <div>
            <label htmlFor="py-args" className={`block font-medium mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
              Command-Line Arguments (sys.argv)
            </label>
            <input
              id="py-args"
              type="text"
              value={cliArgs}
              onChange={e => setCliArgs(e.target.value)}
              placeholder="--epochs 50 --lr 0.01"
              className={`w-full rounded-lg border px-3 py-2 font-mono text-xs focus:outline-none ${
                darkMode ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
              }`}
            />
          </div>
        </div>
      )}

      {/* Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-[480px] max-h-[680px] overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
        {/* Left: Code Editor (7 cols) */}
        <div className="lg:col-span-7 flex flex-col bg-[#080C12] text-slate-100 overflow-hidden">
          <div className="px-4 py-2 bg-[#0E141D] border-b border-slate-800 flex items-center justify-between text-xs font-mono">
            <span className="text-slate-300 font-medium">main.py</span>
            <span className="text-[11px] text-slate-400 tabular-nums">
              Ln {cursorPos.ln}, Col {cursorPos.col} · {lineCount} lines · Ctrl+Enter to Run
            </span>
          </div>

          <div className="flex-1 flex overflow-hidden relative">
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="w-12 bg-[#06090F] py-3 pr-2.5 text-right font-mono text-xs text-slate-600 select-none border-r border-slate-800/80 overflow-hidden leading-6 tabular-nums shrink-0"
            >
              {Array.from({ length: lineCount }).map((_, idx) => (
                <div key={idx}>{idx + 1}</div>
              ))}
            </div>

            <textarea
              ref={editorRef}
              aria-label="Python source code editor"
              value={code}
              onChange={e => {
                setCode(e.target.value);
                updateCursorPosition(e.currentTarget);
              }}
              onClick={e => updateCursorPosition(e.currentTarget)}
              onKeyUp={e => updateCursorPosition(e.currentTarget)}
              onScroll={e => {
                if (gutterRef.current) gutterRef.current.scrollTop = e.currentTarget.scrollTop;
              }}
              onKeyDown={handleEditorKeyDown}
              wrap="off"
              className="flex-1 p-3 bg-transparent text-slate-100 font-mono text-xs leading-6 focus:outline-none resize-none overflow-auto scrollbar-thin selection:bg-emerald-500/30 caret-emerald-400"
              spellCheck={false}
              placeholder="Write Python or Machine Learning code here..."
            />
          </div>

          {/* Optional JoshNet AI Transform / Enhancement Bar */}
          {showAiBar && (
            <div className="px-4 py-2.5 bg-[#0E141D] border-t border-slate-800 flex flex-wrap items-center gap-2 text-xs">
              <input
                type="text"
                aria-label="Describe how JoshNet AI should build or improve this Python code"
                value={aiGoal}
                onChange={e => setAiGoal(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAiCodeAssist(aiGoal.trim() ? 'transform' : 'improve');
                  }
                }}
                placeholder="Ask JoshNet AI (e.g. 'Add k-fold cross validation and plot accuracy')..."
                className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
              />
              <button
                type="button"
                onClick={() => handleAiCodeAssist(aiGoal.trim() ? 'transform' : 'improve')}
                disabled={isAiLoading}
                className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                {isAiLoading ? 'Enhancing...' : 'Generate / Upgrade'}
              </button>
            </div>
          )}

          {/* Editor Action Bar */}
          <div className="px-4 py-2.5 bg-[#0E141D] border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => handleSelectTemplate(selectedTemplate)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>

              <button
                type="button"
                onClick={handleExplainWithAI}
                disabled={isAiLoading}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium cursor-pointer transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span>{isAiLoading ? 'Analyzing...' : 'Explain Code'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleAiCodeAssist('improve')}
                disabled={isAiLoading}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium cursor-pointer transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Wand2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Improve with AI</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAiBar(!showAiBar)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  showAiBar
                    ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                    : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
                }`}
              >
                Custom AI Goal
              </button>
            </div>

            <button
              type="button"
              onClick={handleRunPython}
              disabled={isRunning}
              className="px-5 py-2 rounded-lg font-semibold text-xs transition-colors cursor-pointer flex items-center gap-2 text-white bg-brand-primary hover:bg-brand-primary-hover disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {isRunning ? (
                <>
                  <div className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  <span>Running...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Run Python</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right: Console, Plots, Variables & Course Notes (5 cols) */}
        <div className="lg:col-span-5 flex flex-col bg-[#080C12] text-slate-100 overflow-hidden">
          <div className="px-3 py-2 bg-[#0E141D] border-b border-slate-800 flex items-center justify-between gap-2">
            <div role="tablist" aria-label="Python output views" className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-xs overflow-x-auto scrollbar-thin">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'console'}
                onClick={() => setActiveTab('console')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'console' ? 'bg-slate-800 text-emerald-300 font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Console
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'visualization'}
                onClick={() => setActiveTab('visualization')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  activeTab === 'visualization' ? 'bg-slate-800 text-emerald-300 font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                <BarChart2 className="w-3.5 h-3.5" />
                <span>Plots{plotData ? ' (1)' : ''}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'variables'}
                onClick={() => setActiveTab('variables')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  activeTab === 'variables' ? 'bg-slate-800 text-emerald-300 font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Variables ({variables.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'notes'}
                onClick={() => setActiveTab('notes')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 ${
                  activeTab === 'notes' ? 'bg-slate-800 text-cyan-300 font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Notes</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums">
              {executionTimeMs !== null && <span className="text-slate-400">{executionTimeMs} ms</span>}
              {exitCode !== null && (
                <span className={exitCode === 0 ? 'text-emerald-400 font-semibold' : 'text-red-400 font-semibold'}>
                  exit {exitCode}
                </span>
              )}
            </div>
          </div>

          {activeTab === 'console' && (
            <div className="flex-1 p-4 font-mono text-xs overflow-y-auto space-y-3 scrollbar-thin">
              <div className="text-[11px] text-slate-500 pb-1.5 border-b border-slate-800/70">
                $ python3 main.py {cliArgs}
              </div>
              {aiHybridNote && (
                <div className="px-3 py-2 rounded-lg bg-indigo-950/40 border border-indigo-500/30 text-indigo-200 font-sans text-[11px] flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>{aiHybridNote}</span>
                </div>
              )}
              {terminalOutput && (
                <pre className="whitespace-pre-wrap leading-relaxed text-emerald-300">{terminalOutput}</pre>
              )}
              {stderrOutput && (
                <div className="p-3 rounded-lg bg-red-950/40 border border-red-500/30 text-red-300 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 font-sans font-semibold text-xs text-red-400">
                      <AlertCircle className="w-3.5 h-3.5" /> Runtime Error / Traceback
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAiCodeAssist('fix')}
                      disabled={isAiLoading}
                      className="px-2.5 py-1 rounded-md bg-red-500/20 hover:bg-red-500/30 border border-red-400/40 text-red-100 font-sans text-[11px] font-semibold cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-50"
                    >
                      <Wand2 className="w-3 h-3" />
                      <span>{isAiLoading ? 'Fixing...' : 'Fix with JoshNet AI'}</span>
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap leading-relaxed text-[11px]">{stderrOutput}</pre>
                </div>
              )}
              {!terminalOutput && !stderrOutput && !aiSuggestion && (
                <div className="py-12 text-center text-slate-500 space-y-1 font-sans">
                  <Terminal className="w-6 h-6 mx-auto text-slate-600 mb-2" />
                  <p className="text-xs">Click Run Python or press Ctrl+Enter to execute.</p>
                </div>
              )}
              {aiSuggestion && (
                <div className="p-3 rounded-lg bg-emerald-950/30 border border-emerald-500/30 text-slate-100 font-sans text-xs space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-emerald-300 flex items-center gap-1.5">
                      <Wand2 className="w-3.5 h-3.5" /> JoshNet AI Code Upgrade Ready
                    </span>
                    <button type="button" onClick={() => setAiSuggestion(null)} className="text-slate-400 hover:text-white cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-200">{aiSuggestion.explanation}</p>
                  {aiSuggestion.highlights.length > 0 && (
                    <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-300">
                      {aiSuggestion.highlights.map((h, i) => <li key={i}>{h}</li>)}
                    </ul>
                  )}
                  <div className="flex items-center gap-2 pt-1 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        setCode(aiSuggestion.updatedCode);
                        setAiSuggestion(null);
                      }}
                      className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-[11px] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Apply to Editor
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = aiSuggestion.updatedCode;
                        setCode(next);
                        setAiSuggestion(null);
                        runPythonSource(next);
                      }}
                      className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Apply &amp; Run
                    </button>
                  </div>
                </div>
              )}
              {aiExplanation && (
                <div className="p-3 rounded-lg bg-cyan-950/30 border border-cyan-500/30 text-cyan-100 font-sans text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-cyan-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> Code Explanation
                    </span>
                    <button type="button" onClick={() => setAiExplanation('')} className="text-slate-400 hover:text-white cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed whitespace-pre-wrap text-slate-200">{aiExplanation}</p>
                </div>
              )}
              <div ref={consoleEndRef} />
            </div>
          )}

          {activeTab === 'visualization' && (
            <div className="flex-1 p-4 overflow-y-auto space-y-4 font-sans text-xs scrollbar-thin">
              {plotData ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-slate-100">{plotData.title}</h3>
                    <span className="text-[11px] text-cyan-400 font-mono shrink-0">Live Data</span>
                  </div>

                  {/* Scatter & Linear Fit */}
                  {plotData.type === 'scatter_regression' && plotData.points && plotData.points.length > 0 && (() => {
                    const xs = plotData.points.map(p => p.x);
                    const ys = plotData.points.map(p => p.y);
                    const minX = Math.min(...xs);
                    const maxX = Math.max(...xs) === minX ? minX + 1 : Math.max(...xs);
                    const minY = Math.min(0, ...ys);
                    const maxY = Math.max(...ys) === minY ? minY + 1 : Math.max(...ys);
                    const toPctX = (x: number) => 8 + ((x - minX) / (maxX - minX)) * 84;
                    const toSvgY = (y: number) => 90 - ((y - minY) / (maxY - minY)) * 80;
                    return (
                      <div className="p-3 bg-[#0D131D] rounded-lg border border-slate-800 space-y-2">
                        <svg viewBox="0 0 100 100" className="w-full h-52 overflow-visible">
                          <line x1="8" y1="90" x2="96" y2="90" stroke="#334155" strokeWidth="0.6" />
                          <line x1="8" y1="8" x2="8" y2="90" stroke="#334155" strokeWidth="0.6" />
                          {plotData.line && (() => {
                            const y1 = plotData.line.slope * minX + plotData.line.intercept;
                            const y2 = plotData.line.slope * maxX + plotData.line.intercept;
                            return (
                              <line
                                x1={toPctX(minX)}
                                y1={toSvgY(y1)}
                                x2={toPctX(maxX)}
                                y2={toSvgY(y2)}
                                stroke="#10b981"
                                strokeWidth="1.2"
                                strokeDasharray="2 1.5"
                              />
                            );
                          })()}
                          {plotData.points.map((pt, idx) => (
                            <circle
                              key={idx}
                              cx={toPctX(pt.x)}
                              cy={toSvgY(pt.y)}
                              r="2.1"
                              fill="#38bdf8"
                              stroke="#0f172a"
                              strokeWidth="0.6"
                            >
                              <title>{`(${pt.x}, ${pt.y})`}</title>
                            </circle>
                          ))}
                        </svg>
                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 tabular-nums">
                          <span>{plotData.xlabel || 'X'}: {minX} – {maxX}</span>
                          {plotData.line && (
                            <span className="text-emerald-400 font-semibold">
                              y = {plotData.line.slope.toFixed(4)}x + {plotData.line.intercept.toFixed(2)}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Loss / Accuracy Convergence */}
                  {plotData.type === 'loss_curve' && plotData.epochs && plotData.epochs.length > 0 && (() => {
                    const eps = plotData.epochs;
                    const maxLoss = Math.max(1, ...eps.map(e => e.loss));
                    const lossPts = eps.map((e, i) => {
                      const x = 6 + (i / Math.max(1, eps.length - 1)) * 88;
                      const y = 88 - (e.loss / maxLoss) * 76;
                      return `${x},${y}`;
                    }).join(' ');
                    const accPts = eps.map((e, i) => {
                      const x = 6 + (i / Math.max(1, eps.length - 1)) * 88;
                      const y = 88 - (e.accuracy / 100) * 76;
                      return `${x},${y}`;
                    }).join(' ');
                    return (
                      <div className="p-3 bg-[#0D131D] rounded-lg border border-slate-800 space-y-2">
                        <svg viewBox="0 0 100 100" className="w-full h-48">
                          <line x1="6" y1="88" x2="94" y2="88" stroke="#334155" strokeWidth="0.6" />
                          <line x1="6" y1="10" x2="6" y2="88" stroke="#334155" strokeWidth="0.6" />
                          <polyline fill="none" stroke="#ef4444" strokeWidth="1.4" points={lossPts} />
                          <polyline fill="none" stroke="#10b981" strokeWidth="1.4" points={accPts} />
                        </svg>
                        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                          <span className="text-red-400">Loss (min {Math.min(...eps.map(e => e.loss)).toFixed(4)})</span>
                          <span className="text-emerald-400">Acc (max {Math.max(...eps.map(e => e.accuracy)).toFixed(1)}%)</span>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Confusion Matrix */}
                  {plotData.type === 'confusion_matrix' && plotData.matrix && (
                    <div className="p-4 bg-[#0D131D] rounded-lg border border-slate-800 space-y-3 font-mono tabular-nums">
                      <div className="grid grid-cols-2 gap-3 text-center">
                        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
                          <span className="text-[11px] text-slate-400 block">True Positive</span>
                          <span className="text-xl font-bold text-emerald-400">{plotData.matrix.tp}</span>
                        </div>
                        <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                          <span className="text-[11px] text-slate-400 block">False Positive</span>
                          <span className="text-xl font-bold text-slate-300">{plotData.matrix.fp}</span>
                        </div>
                        <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                          <span className="text-[11px] text-slate-400 block">False Negative</span>
                          <span className="text-xl font-bold text-slate-300">{plotData.matrix.fn}</span>
                        </div>
                        <div className="p-3 rounded-lg bg-cyan-500/10 border border-cyan-500/30">
                          <span className="text-[11px] text-slate-400 block">True Negative</span>
                          <span className="text-xl font-bold text-cyan-400">{plotData.matrix.tn}</span>
                        </div>
                      </div>
                      <div className="text-center text-xs text-emerald-300 font-semibold">
                        Model Accuracy: {plotData.matrix.accuracy}%
                      </div>
                    </div>
                  )}

                  {/* K-Means Clusters */}
                  {plotData.type === 'clusters' && plotData.points && plotData.points.length > 0 && (() => {
                    const maxX = Math.max(100, ...plotData.points.map(p => p.x));
                    const maxY = Math.max(100, ...plotData.points.map(p => p.y));
                    return (
                      <div className="p-3 bg-[#0D131D] rounded-lg border border-slate-800 space-y-2">
                        <div className="h-44 w-full relative border-b border-l border-slate-700">
                          {plotData.points.map((pt, idx) => {
                            const leftPct = (pt.x / maxX) * 84 + 6;
                            const bottomPct = (pt.y / maxY) * 80 + 8;
                            const color = pt.cluster === 1 ? 'bg-cyan-400' : pt.cluster === 2 ? 'bg-amber-400' : 'bg-emerald-400';
                            return (
                              <div
                                key={idx}
                                style={{ left: `${leftPct}%`, bottom: `${bottomPct}%` }}
                                className={`absolute w-3.5 h-3.5 rounded-full ${color} border border-slate-950 shadow`}
                                title={`${pt.label}: (${pt.x}, ${pt.y})`}
                              />
                            );
                          })}
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-300">
                          <span className="text-cyan-400">Tier 1</span>
                          <span className="text-amber-400">Tier 2</span>
                          <span className="text-emerald-400">Tier 3</span>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Dynamic Bar Chart */}
                  {plotData.type === 'bar_metrics' && plotData.bars && plotData.bars.length > 0 && (() => {
                    const maxVal = Math.max(1, ...plotData.bars.map(b => b.value));
                    return (
                      <div className="p-4 bg-[#0D131D] rounded-lg border border-slate-800 space-y-2.5 tabular-nums">
                        {plotData.bars.map((bar, idx) => (
                          <div key={idx} className="space-y-1">
                            <div className="flex items-center justify-between text-xs font-mono">
                              <span className="text-slate-300 truncate">{bar.label}</span>
                              <span className="text-emerald-400 font-semibold">{bar.value}</span>
                            </div>
                            <div className="h-2.5 w-full bg-slate-900 rounded overflow-hidden">
                              <div
                                className="h-full bg-emerald-500 rounded transition-all"
                                style={{ width: `${Math.max(4, Math.min(100, (bar.value / maxVal) * 100))}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500 space-y-2">
                  <BarChart2 className="w-7 h-7 mx-auto text-slate-600" />
                  <p className="text-xs">Run an ML, dictionary metric, or matplotlib.pyplot script to render live charts.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'variables' && (
            <div className="flex-1 p-4 overflow-y-auto space-y-3 font-mono text-xs scrollbar-thin">
              <span className="text-[11px] font-sans font-semibold text-slate-400 block">
                Live Namespace Memory
              </span>

              {variables.length > 0 ? (
                <div className="rounded-lg border border-slate-800 overflow-hidden bg-[#0D131D]">
                  <table className="w-full text-left border-collapse text-xs tabular-nums">
                    <thead>
                      <tr className="bg-slate-900/90 text-[11px] text-slate-400 border-b border-slate-800">
                        <th className="p-2 font-semibold">Name</th>
                        <th className="p-2 font-semibold">Type</th>
                        <th className="p-2 font-semibold">Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {variables.map((v, i) => (
                        <tr key={i} className="hover:bg-slate-800/40">
                          <td className="p-2 font-semibold text-cyan-400">{v.name}</td>
                          <td className="p-2 text-slate-400">{v.type}</td>
                          <td className="p-2 text-emerald-300 truncate max-w-[180px]" title={v.value}>{v.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-10 text-slate-500 font-sans">
                  Run your Python code to inspect live declared variables.
                </div>
              )}
            </div>
          )}

          {activeTab === 'notes' && (
            <SimulatorCourseNotes
              simulatorType="python_ml"
              documents={documents}
              darkMode={darkMode}
              surfaceTheme="dark"
              compactLayout={true}
              onApplySnippet={snippetCode => {
                setCode(snippetCode);
                setTerminalOutput('');
                setStderrOutput('');
                setExitCode(null);
                setPlotData(null);
                setVariables([]);
                setAiExplanation('');
                setAiSuggestion(null);
                setAiHybridNote('');
                setExecutionTimeMs(null);
                setTimeout(() => editorRef.current?.focus(), 40);
              }}
              onOpenLibrary={onOpenLibrary}
            />
          )}
        </div>
      </div>

      {/* Studio Footer */}
      <div className={`px-4 py-2 border-t flex flex-col sm:flex-row items-center justify-between text-xs gap-2 ${
        darkMode ? 'bg-[#111822] border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'
      }`}>
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
          <span>Native CPython Execution Ready</span>
        </div>
        <span className="text-[11px]">
          Tab to indent · Ctrl+Enter to run
        </span>
      </div>
    </div>
  );
}
