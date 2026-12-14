import React, { useState, useRef, useEffect } from 'react';
import {
  Play, RotateCcw, Copy, Check, Download, Sparkles, Terminal,
  AlertCircle, Code2, X, Maximize2, Minimize2, Binary, Sliders, Wand2, BookOpen
} from 'lucide-react';
import { CategoryName, Document } from '../types.js';
import SimulatorCourseNotes from './SimulatorCourseNotes.js';

export interface CProjectTemplate {
  id: string;
  title: string;
  category: string;
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  language: 'c' | 'cpp';
  standard: 'c11' | 'c99' | 'c17' | 'c++17' | 'c++20';
  code: string;
  stdinDefault?: string;
  argsDefault?: string;
  expectedOutputHint: string;
}

export const C_PROJECT_TEMPLATES: CProjectTemplate[] = [
  {
    id: 'c_fundamentals',
    title: '1. Pointers & Memory Arithmetic',
    category: 'Memory & Pointers',
    difficulty: 'Beginner',
    language: 'c',
    standard: 'c11',
    description: 'Inspect hexadecimal memory addresses, pointer dereferencing, and array walks.',
    expectedOutputHint: 'Prints variable values, RAM memory addresses (%p), and modified values.',
    code: `/*
 * JoshNet Elearning - C Programming Studio
 * Module: Pointers & Hexadecimal Memory Addresses
 */
#include <stdio.h>

int main() {
    int counter = 42;
    int *ptr = &counter;

    printf("=========================================\\n");
    printf("   C POINTER & MEMORY INSPECTOR          \\n");
    printf("=========================================\\n");
    printf("Original counter value: %d\\n", counter);
    printf("Physical Address (&counter): %p\\n", (void*)&counter);
    printf("Pointer holds (ptr):         %p\\n", (void*)ptr);
    printf("Dereferenced (*ptr):         %d\\n\\n", *ptr);

    *ptr = 100;
    printf("[MUTATION]: Modified via *ptr = 100\\n");
    printf("New counter value: %d\\n", counter);

    int numbers[4] = {10, 20, 30, 40};
    int *num_ptr = numbers;

    printf("\\n[ARRAY POINTER WALK]:\\n");
    for (int i = 0; i < 4; i++) {
        printf("Index %d: value = %d | Address = %p\\n", i, *(num_ptr + i), (void*)(num_ptr + i));
    }

    return 0;
}
`
  },
  {
    id: 'c_dynamic_mem',
    title: '2. Dynamic Heap (malloc & free)',
    category: 'Data Structures',
    difficulty: 'Intermediate',
    language: 'c',
    standard: 'c11',
    description: 'Allocate dynamic arrays on the Heap using malloc, resize with realloc, and free cleanly.',
    expectedOutputHint: 'Allocates heap memory, populates values, computes sum/average, and frees pointers.',
    code: `/*
 * JoshNet Elearning - Heap Memory Management
 */
#include <stdio.h>
#include <stdlib.h>

int main() {
    int initial_size = 5;
    printf("[HEAP ALLOC]: Allocating %d integers...\\n", initial_size);

    int *dynamic_arr = (int*)malloc(initial_size * sizeof(int));
    if (dynamic_arr == NULL) {
        fprintf(stderr, "Heap allocation failed!\\n");
        return 1;
    }

    printf("Heap Buffer Address: %p\\n\\n", (void*)dynamic_arr);
    for (int i = 0; i < initial_size; i++) {
        dynamic_arr[i] = (i + 1) * 10;
        printf("Element [%d] = %d at %p\\n", i, dynamic_arr[i], (void*)&dynamic_arr[i]);
    }

    int new_size = 8;
    int *temp = (int*)realloc(dynamic_arr, new_size * sizeof(int));
    if (temp == NULL) {
        free(dynamic_arr);
        return 1;
    }
    dynamic_arr = temp;
    dynamic_arr[5] = 60;
    dynamic_arr[6] = 70;
    dynamic_arr[7] = 80;

    int sum = 0;
    for (int i = 0; i < new_size; i++) sum += dynamic_arr[i];

    printf("\\nBuffer sum total: %d | Average: %.2f\\n", sum, (float)sum / new_size);

    free(dynamic_arr);
    dynamic_arr = NULL;
    printf("[CLEANUP]: Heap memory freed cleanly.\\n");
    return 0;
}
`
  },
  {
    id: 'c_linked_list',
    title: '3. Singly Linked List',
    category: 'Data Structures',
    difficulty: 'Intermediate',
    language: 'c',
    standard: 'c11',
    description: 'Dynamic linked list with node structs, tail insertion, and full memory cleanup.',
    expectedOutputHint: 'Constructs linked nodes, traverses pointers, and deallocates all heap blocks.',
    code: `/*
 * Singly Linked List with Dynamic Node Allocation
 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct Node {
    int student_id;
    char name[32];
    float gpa;
    struct Node *next;
} Node;

Node* create_node(int id, const char *name, float gpa) {
    Node *n = (Node*)malloc(sizeof(Node));
    if (!n) return NULL;
    n->student_id = id;
    strncpy(n->name, name, sizeof(n->name) - 1);
    n->name[sizeof(n->name) - 1] = '\\0';
    n->gpa = gpa;
    n->next = NULL;
    return n;
}

void insert_tail(Node **head_ref, int id, const char *name, float gpa) {
    Node *n = create_node(id, name, gpa);
    if (!n) return;
    if (*head_ref == NULL) {
        *head_ref = n;
        return;
    }
    Node *curr = *head_ref;
    while (curr->next != NULL) curr = curr->next;
    curr->next = n;
}

void print_list(Node *head) {
    printf("--- STUDENT LINKED LIST ---\\n");
    Node *curr = head;
    int count = 1;
    while (curr != NULL) {
        printf("Node %d [%p]: ID=%d | Name=%-10s | GPA=%.2f -> Next=%p\\n",
               count++, (void*)curr, curr->student_id, curr->name, curr->gpa, (void*)curr->next);
        curr = curr->next;
    }
    printf("NULL\\n");
}

void free_list(Node *head) {
    while (head != NULL) {
        Node *tmp = head;
        head = head->next;
        free(tmp);
    }
}

int main() {
    Node *head = NULL;
    insert_tail(&head, 101, "Joshua U.", 3.95f);
    insert_tail(&head, 102, "Sarah K.", 3.82f);
    insert_tail(&head, 103, "David M.", 3.65f);
    insert_tail(&head, 104, "Elena N.", 4.00f);
    print_list(head);
    free_list(head);
    printf("[CLEANUP]: All list nodes freed.\\n");
    return 0;
}
`
  },
  {
    id: 'c_sockets',
    title: '4. TCP Socket Programming',
    category: 'Networking',
    difficulty: 'Advanced',
    language: 'c',
    standard: 'c11',
    description: 'Configure AF_INET sockets, sockaddr_in structures, and network byte ordering.',
    expectedOutputHint: 'Creates TCP socket descriptor, packs IP binary address, and sets SO_REUSEADDR.',
    code: `/*
 * Systems & Network Programming in C (Berkeley Sockets)
 */
#include <stdio.h>
#include <string.h>
#include <unistd.h>
#include <sys/socket.h>
#include <netinet/in.h>
#include <arpa/inet.h>

int main() {
    int sock_fd = socket(AF_INET, SOCK_STREAM, 0);
    if (sock_fd < 0) {
        perror("Socket creation failed");
        return 1;
    }
    printf("1. Socket Created Successfully (FD: %d)\\n", sock_fd);

    struct sockaddr_in server_addr;
    memset(&server_addr, 0, sizeof(server_addr));
    server_addr.sin_family = AF_INET;
    server_addr.sin_port = htons(80);

    const char *target_ip = "192.168.1.1";
    if (inet_pton(AF_INET, target_ip, &server_addr.sin_addr) <= 0) {
        perror("Invalid IP address");
        close(sock_fd);
        return 1;
    }

    printf("2. Server Configured: IP=%s | Port=80 (net=0x%04x)\\n", target_ip, server_addr.sin_port);
    int opt = 1;
    if (setsockopt(sock_fd, SOL_SOCKET, SO_REUSEADDR, &opt, sizeof(opt)) == 0) {
        printf("3. SO_REUSEADDR Enabled\\n");
    }
    close(sock_fd);
    printf("4. Socket closed cleanly.\\n");
    return 0;
}
`
  },
  {
    id: 'c_process_fork',
    title: '5. OS Kernel: fork() & IPC Pipes',
    category: 'Operating Systems',
    difficulty: 'Advanced',
    language: 'c',
    standard: 'c11',
    description: 'Create Linux child processes with fork() and exchange messages through pipes.',
    expectedOutputHint: 'Forks child process, writes telemetry to pipefd[1], and reads in parent.',
    code: `/*
 * OS Process Creation: fork(), pipe(), waitpid()
 */
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <string.h>
#include <sys/wait.h>

int main() {
    int pipefd[2];
    char write_msg[] = "Telemetry message from child process!";
    char read_msg[128];

    if (pipe(pipefd) == -1) {
        perror("Pipe creation failed");
        return 1;
    }

    printf("[PARENT]: PID = %d | Forking child...\\n", getpid());
    fflush(stdout);

    pid_t pid = fork();
    if (pid < 0) return 1;

    if (pid == 0) {
        close(pipefd[0]);
        printf("[CHILD ]: PID = %d (Parent = %d)\\n", getpid(), getppid());
        write(pipefd[1], write_msg, strlen(write_msg) + 1);
        close(pipefd[1]);
        exit(0);
    } else {
        close(pipefd[1]);
        int status = 0;
        waitpid(pid, &status, 0);
        read(pipefd[0], read_msg, sizeof(read_msg));
        close(pipefd[0]);
        printf("[PARENT]: Received via IPC Pipe: \\"%s\\" (exit=%d)\\n", read_msg, WEXITSTATUS(status));
    }
    return 0;
}
`
  },
  {
    id: 'c_subnet_bitwise',
    title: '6. Bitwise CIDR Subnetting Engine',
    category: 'Networking',
    difficulty: 'Intermediate',
    language: 'c',
    standard: 'c11',
    description: 'Calculate network IDs, broadcast addresses, and host ranges using C bitmasks.',
    expectedOutputHint: 'Computes subnet mask, binary representation, and usable host boundaries.',
    code: `/*
 * Bitwise Calculations for IPv4 Subnetting
 */
#include <stdio.h>
#include <stdint.h>

void print_ip_bytes(uint32_t ip) {
    printf("%d.%d.%d.%d", (ip >> 24) & 0xFF, (ip >> 16) & 0xFF, (ip >> 8) & 0xFF, ip & 0xFF);
}

int main() {
    uint32_t ip = (192U << 24) | (168U << 16) | (10U << 8) | 130U;
    int cidr = 26;
    uint32_t mask = (cidr == 0) ? 0 : (~0U << (32 - cidr));
    uint32_t network = ip & mask;
    uint32_t broadcast = network | (~mask);

    printf("Input IP     : "); print_ip_bytes(ip); printf("/%d\\n", cidr);
    printf("Subnet Mask  : "); print_ip_bytes(mask); printf("\\n");
    printf("Network ID   : "); print_ip_bytes(network); printf("\\n");
    printf("Broadcast IP : "); print_ip_bytes(broadcast); printf("\\n");
    printf("First Usable : "); print_ip_bytes(network + 1); printf("\\n");
    printf("Last Usable  : "); print_ip_bytes(broadcast - 1); printf("\\n");
    printf("Usable Hosts : %u\\n", (1U << (32 - cidr)) - 2);
    return 0;
}
`
  },
  {
    id: 'cpp_stl',
    title: '7. C++17: STL Routing Table',
    category: 'C++ Systems',
    difficulty: 'Intermediate',
    language: 'cpp',
    standard: 'c++17',
    description: 'Modern C++17 using std::vector, structured bindings, and std::sort.',
    expectedOutputHint: 'Sorts routing table entries by prefix length using C++17 lambda comparator.',
    code: `/*
 * JoshNet Elearning - Modern C++17 Studio
 * Longest-Prefix Routing Table Sort with STL
 */
#include <iostream>
#include <vector>
#include <string>
#include <algorithm>

struct RouteEntry {
    std::string prefix;
    int cidr;
    std::string nextHop;
    int metric;
};

int main() {
    std::vector<RouteEntry> routes = {
        {"0.0.0.0", 0, "203.0.113.1", 20},
        {"192.168.10.0", 24, "10.0.0.2", 10},
        {"192.168.10.128", 25, "10.0.0.6", 5},
        {"10.0.0.0", 8, "Directly Connected", 0}
    };

    std::sort(routes.begin(), routes.end(), [](const RouteEntry& a, const RouteEntry& b) {
        return a.cidr > b.cidr;
    });

    std::cout << "=== Sorted IPv4 Routing Table (Longest Prefix First) ===\\n";
    for (const auto& r : routes) {
        std::cout << r.prefix << "/" << r.cidr
                  << " -> " << r.nextHop
                  << " (metric " << r.metric << ")\\n";
    }
    return 0;
}
`
  },
  {
    id: 'c_pthreads',
    title: '8. Multithreaded POSIX Pthreads',
    category: 'Operating Systems',
    difficulty: 'Advanced',
    language: 'c',
    standard: 'c11',
    description: 'Spawn concurrent POSIX worker threads synchronized with pthread_mutex_t.',
    expectedOutputHint: 'Runs 3 parallel worker threads accumulating a shared thread-safe counter.',
    code: `/*
 * JoshNet Elearning - POSIX Pthreads & Mutex Synchronization
 */
#include <stdio.h>
#include <pthread.h>

typedef struct {
    int worker_id;
    long long *shared_sum;
    pthread_mutex_t *lock;
} WorkerTask;

void* worker_fn(void *arg) {
    WorkerTask *task = (WorkerTask*)arg;
    long long local_total = 0;
    for (int i = 1; i <= 1000; i++) {
        local_total += task->worker_id * i;
    }
    pthread_mutex_lock(task->lock);
    *(task->shared_sum) += local_total;
    printf("[Worker %d] Added %lld to shared sum\\n", task->worker_id, local_total);
    pthread_mutex_unlock(task->lock);
    return NULL;
}

int main() {
    pthread_t threads[3];
    WorkerTask tasks[3];
    pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;
    long long shared_sum = 0;

    for (int i = 0; i < 3; i++) {
        tasks[i] = (WorkerTask){ .worker_id = i + 1, .shared_sum = &shared_sum, .lock = &lock };
        pthread_create(&threads[i], NULL, worker_fn, &tasks[i]);
    }
    for (int i = 0; i < 3; i++) {
        pthread_join(threads[i], NULL);
    }
    pthread_mutex_destroy(&lock);
    printf("Final Thread-Safe Sum: %lld\\n", shared_sum);
    return 0;
}
`
  }
];

interface CProgrammingIDEProps {
  darkMode?: boolean;
  onNavigateToTab?: (tab: string, category?: CategoryName, docId?: string, query?: string) => void;
  user?: any;
  documents?: Document[];
}

export default function CProgrammingIDE({
  darkMode = false,
  onNavigateToTab,
  user,
  documents = []
}: CProgrammingIDEProps) {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('c_fundamentals');
  const [code, setCode] = useState<string>(() => C_PROJECT_TEMPLATES[0].code);
  const [language, setLanguage] = useState<'c' | 'cpp'>('c');
  const [stdinInput, setStdinInput] = useState<string>('');
  const [cliArgs, setCliArgs] = useState<string>('');
  const [showStdin, setShowStdin] = useState<boolean>(false);
  const [standard, setStandard] = useState<string>('c11');
  const [optimization, setOptimization] = useState<'O0' | 'O1' | 'O2' | 'O3' | 'Os'>('O2');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isCompilingAssembly, setIsCompilingAssembly] = useState<boolean>(false);
  const [consoleOutput, setConsoleOutput] = useState<string>('');
  const [compilerWarnings, setCompilerWarnings] = useState<string>('');
  const [assemblyOutput, setAssemblyOutput] = useState<string>('');
  const [executionTime, setExecutionTime] = useState<number | null>(null);
  const [exitCode, setExitCode] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<'console' | 'assembly' | 'notes'>('console');
  const [cursorPos, setCursorPos] = useState<{ ln: number; col: number }>({ ln: 1, col: 1 });

  const [aiAnalysis, setAiAnalysis] = useState<string>('');
  const [aiSuggestion, setAiSuggestion] = useState<{ updatedCode: string; explanation: string; highlights: string[] } | null>(null);
  const [aiGoal, setAiGoal] = useState<string>('');
  const [showAiBar, setShowAiBar] = useState<boolean>(false);
  const [aiHybridNote, setAiHybridNote] = useState<string>('');
  const [hasRuntimeError, setHasRuntimeError] = useState<boolean>(false);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const consoleBottomRef = useRef<HTMLDivElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const outputPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    consoleBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [consoleOutput]);

  const updateCursorPosition = (el: HTMLTextAreaElement) => {
    const pos = el.selectionStart || 0;
    const before = el.value.slice(0, pos);
    const lines = before.split('\n');
    setCursorPos({ ln: lines.length, col: lines[lines.length - 1].length + 1 });
  };

  const handleSelectTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId);
    const tmpl = C_PROJECT_TEMPLATES.find(t => t.id === templateId);
    if (tmpl) {
      setCode(tmpl.code);
      setLanguage(tmpl.language);
      setStandard(tmpl.standard);
      setStdinInput(tmpl.stdinDefault || '');
      setCliArgs(tmpl.argsDefault || '');
      setConsoleOutput('');
      setCompilerWarnings('');
      setAssemblyOutput('');
      setExecutionTime(null);
      setExitCode(null);
      setAiAnalysis('');
      setAiSuggestion(null);
      setAiHybridNote('');
      setHasRuntimeError(false);
    }
  };

  const handleLanguageSwitch = (nextLang: 'c' | 'cpp') => {
    setLanguage(nextLang);
    setStandard(nextLang === 'cpp' ? 'c++17' : 'c11');
  };

  const compileAndRunSource = async (sourceCode: string) => {
    if (!sourceCode.trim() || isRunning) return;
    setIsRunning(true);
    setViewMode('console');
    setConsoleOutput(`Compiling with ${language === 'cpp' ? 'G++' : 'GCC'} (-std=${standard} -${optimization} -Wall -Wextra)...`);
    setCompilerWarnings('');
    setAiHybridNote('');
    setHasRuntimeError(false);
    setExecutionTime(null);
    setExitCode(null);

    const startTime = performance.now();
    try {
      const res = await fetch('/api/c/compile-and-run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: sourceCode,
          stdin: stdinInput,
          args: cliArgs,
          language,
          standard,
          optimization
        })
      });

      const data = await res.json();
      const elapsed = Math.round(performance.now() - startTime);

      if (!res.ok) {
        setConsoleOutput(`[ERROR ${res.status}]: ${data.error || 'Compilation service failed'}`);
        setExitCode(1);
        setHasRuntimeError(true);
        return;
      }

      if (data.aiNote) {
        setAiHybridNote(data.aiNote);
      }
      setExecutionTime(data.executionTimeMs !== undefined ? data.executionTimeMs : elapsed);
      const nextExit = data.exitCode !== undefined ? data.exitCode : (data.success ? 0 : 1);
      setExitCode(nextExit);

      if (data.compilerOutput && data.compilerOutput.trim()) {
        setCompilerWarnings(data.compilerOutput.trim());
      }

      if (data.stage === 'compilation' && !data.success) {
        setConsoleOutput(`[COMPILATION FAILED]:\n${data.compilerOutput || data.stderr}`);
        setHasRuntimeError(true);
      } else {
        let output = data.stdout || '';
        if (data.stderr && data.stderr.trim()) {
          output += (output ? '\n' : '') + `[STDERR]:\n${data.stderr}`;
        }
        if (!output) {
          output = `(Program exited cleanly with code ${data.exitCode ?? 0} and produced no stdout)`;
        }
        setConsoleOutput(output);
        setHasRuntimeError(nextExit !== 0);
      }
    } catch (err: any) {
      setConsoleOutput(`[CONNECTION ERROR]: Unable to reach compiler backend.\n${err.message}`);
      setExitCode(1);
      setHasRuntimeError(true);
    } finally {
      setIsRunning(false);
    }
  };

  const handleCompileAndRun = () => compileAndRunSource(code);

  const handleGenerateAssembly = async () => {
    setIsCompilingAssembly(true);
    setViewMode('assembly');
    setAssemblyOutput(`Generating x86_64 Intel disassembly (-std=${standard} -${optimization})...`);
    try {
      const res = await fetch('/api/c/assembly', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language, standard, optimization })
      });
      const data = await res.json();
      if (data.success && data.assembly) {
        setAssemblyOutput(data.assembly);
      } else {
        setAssemblyOutput(`[ASSEMBLY ERROR]:\n${data.error || 'Failed to produce assembly.'}`);
      }
    } catch (err: any) {
      setAssemblyOutput(`[ERROR]: ${err.message}`);
    } finally {
      setIsCompilingAssembly(false);
    }
  };

  const handleAnalyzeWithAI = async () => {
    if (!code.trim() || isAiLoading) return;
    setIsAiLoading(true);
    setAiAnalysis('');
    try {
      const res = await fetch('/api/ai/playground/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          category: language === 'cpp' ? 'C++ Systems' : 'C Programming',
          moduleName: 'Memory & Systems Architecture',
          language: language === 'cpp' ? 'C++ (G++)' : 'C (GCC)',
          userId: user?.id
        })
      });
      const data = await res.json();
      setAiAnalysis(data.aiExplanation || 'Analysis complete. Check pointer safety and bounds.');
    } catch (err: any) {
      setAiAnalysis(`AI Analysis temporarily unavailable: ${err.message}`);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleAiCodeAssist = async (mode: 'improve' | 'fix' | 'transform', customGoal?: string) => {
    if ((!code.trim() && !(customGoal || aiGoal).trim()) || isAiLoading) return;
    setIsAiLoading(true);
    setAiSuggestion(null);
    try {
      const errCtx = [compilerWarnings, hasRuntimeError ? consoleOutput : ''].filter(Boolean).join('\n');
      const res = await fetch('/api/ai/code-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          language: language === 'cpp' ? `C++ (${standard})` : `C (${standard})`,
          mode,
          errorOutput: mode === 'fix' ? errCtx : '',
          goal: customGoal !== undefined ? customGoal : aiGoal,
          userId: user?.id
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setAiAnalysis(data.error || 'JoshNet AI could not enhance the code right now.');
        return;
      }
      setAiSuggestion({
        updatedCode: data.updatedCode,
        explanation: data.explanation,
        highlights: data.highlights || []
      });
    } catch (err: any) {
      setAiAnalysis(`JoshNet AI unavailable right now: ${err.message}`);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleCompileAndRun();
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

  const handleDownloadFile = () => {
    const ext = language === 'cpp' ? 'cpp' : 'c';
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedTemplateId}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const lineCount = code.split('\n').length;
  const activeFileName = language === 'cpp' ? 'main.cpp' : 'main.c';

  return (
    <div className={`space-y-5 text-left ${isFullscreen ? 'fixed inset-0 z-50 p-4 overflow-y-auto ' + (darkMode ? 'bg-[#080C12]' : 'bg-slate-50') : 'pb-10'}`}>
      {/* Studio Header */}
      <div className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b ${
        darkMode ? 'border-slate-800' : 'border-slate-200'
      }`}>
        <div className="flex items-start gap-3">
          <div className={`p-2.5 rounded-lg shrink-0 ${darkMode ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-700'}`}>
            <Code2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className={`font-display text-2xl font-bold tracking-tight ${darkMode ? 'text-white' : 'text-slate-900'}`}>
              C &amp; C++ Systems Workbench
            </h1>
            <p className={`text-xs mt-1 ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              Native GCC / G++ 12.2 compilation · Pthreads &amp; STL · Intel x86_64 disassembly · JoshNet AI Code Assist
            </p>
          </div>
        </div>

        {/* Compiler Control Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <div className={`flex items-center p-0.5 rounded-lg border text-xs font-medium ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'
          }`}>
            <button
              type="button"
              onClick={() => handleLanguageSwitch('c')}
              className={`px-3 py-1.5 rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                language === 'c'
                  ? (darkMode ? 'bg-slate-800 text-blue-300 font-semibold' : 'bg-white text-slate-900 font-semibold shadow-xs')
                  : (darkMode ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900')
              }`}
            >
              C (GCC)
            </button>
            <button
              type="button"
              onClick={() => handleLanguageSwitch('cpp')}
              className={`px-3 py-1.5 rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                language === 'cpp'
                  ? (darkMode ? 'bg-slate-800 text-blue-300 font-semibold' : 'bg-white text-slate-900 font-semibold shadow-xs')
                  : (darkMode ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900')
              }`}
            >
              C++ (G++)
            </button>
          </div>

          <label htmlFor="c-std-select" className="sr-only">Compiler standard</label>
          <select
            id="c-std-select"
            value={standard}
            onChange={e => setStandard(e.target.value)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-medium cursor-pointer ${
              darkMode ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-300 text-slate-800'
            }`}
          >
            {language === 'c' ? (
              <>
                <option value="c11">C11</option>
                <option value="c99">C99</option>
                <option value="c17">C17</option>
                <option value="gnu11">GNU11</option>
              </>
            ) : (
              <>
                <option value="c++17">C++17</option>
                <option value="c++20">C++20</option>
                <option value="c++14">C++14</option>
                <option value="c++11">C++11</option>
              </>
            )}
          </select>

          <label htmlFor="c-opt-select" className="sr-only">Optimization level</label>
          <select
            id="c-opt-select"
            value={optimization}
            onChange={e => setOptimization(e.target.value as any)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-medium cursor-pointer ${
              darkMode ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-300 text-slate-800'
            }`}
          >
            <option value="O2">-O2</option>
            <option value="O0">-O0 (Debug)</option>
            <option value="O3">-O3</option>
            <option value="Os">-Os</option>
          </select>

          <button
            type="button"
            onClick={handleGenerateAssembly}
            disabled={isCompilingAssembly}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border whitespace-nowrap shrink-0 ${
              viewMode === 'assembly'
                ? 'bg-slate-800 text-cyan-300 border-cyan-500/40'
                : darkMode ? 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white' : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Binary className="w-3.5 h-3.5" />
            <span>{isCompilingAssembly ? 'Assembling...' : 'Assembly'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setViewMode('notes');
              setTimeout(() => outputPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border whitespace-nowrap shrink-0 ${
              viewMode === 'notes'
                ? 'bg-slate-800 text-emerald-300 border-emerald-500/40'
                : darkMode ? 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white' : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Course Notes</span>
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

          <button
            type="button"
            onClick={handleCompileAndRun}
            disabled={isRunning}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer text-white bg-brand-primary hover:bg-brand-primary-hover disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Play className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : 'fill-current'}`} />
            <span>{isRunning ? 'Compiling...' : 'Compile & Run'}</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Sidebar: Curriculum Templates + Quick Syntax Reference (4 cols -> 3 cols) */}
        <div className="lg:col-span-3 space-y-4">
          <div className={`p-4 rounded-xl border space-y-3 ${
            darkMode ? 'bg-[#0F1620] border-slate-800' : 'bg-white border-slate-200 shadow-xs'
          }`}>
            <div className="flex items-center justify-between">
              <h2 className={`text-xs font-semibold ${darkMode ? 'text-slate-200' : 'text-slate-900'}`}>
                Curriculum Labs
              </h2>
              <span className={`text-xs tabular-nums ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                {C_PROJECT_TEMPLATES.length} files
              </span>
            </div>

            <div className="space-y-1.5">
              {C_PROJECT_TEMPLATES.map(tmpl => {
                const isCurrent = tmpl.id === selectedTemplateId;
                return (
                  <button
                    key={tmpl.id}
                    type="button"
                    onClick={() => handleSelectTemplate(tmpl.id)}
                    className={`w-full text-left p-2.5 rounded-lg text-xs transition-colors cursor-pointer border ${
                      isCurrent
                        ? (darkMode ? 'bg-blue-500/15 border-blue-500/40 text-blue-200 font-semibold' : 'bg-blue-50 border-blue-300 text-blue-900 font-semibold')
                        : (darkMode ? 'bg-slate-900/50 border-slate-800/80 hover:bg-slate-800/70 text-slate-300' : 'bg-slate-50 border-slate-200/80 hover:bg-slate-100 text-slate-700')
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate">{tmpl.title}</span>
                      <span className={`text-[11px] font-mono shrink-0 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                        {tmpl.language.toUpperCase()}
                      </span>
                    </div>
                    <p className={`text-[11px] line-clamp-1 mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      {tmpl.description}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className={`pt-2 border-t space-y-2 ${darkMode ? 'border-slate-800' : 'border-slate-200'}`}>
              <button
                type="button"
                onClick={handleAnalyzeWithAI}
                disabled={isAiLoading}
                className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  darkMode
                    ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-100'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-900 text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span>{isAiLoading ? 'Analyzing Code...' : 'Explain Code'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleAiCodeAssist('improve')}
                disabled={isAiLoading}
                className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  darkMode
                    ? 'bg-emerald-950/40 hover:bg-emerald-900/50 border-emerald-500/30 text-emerald-300'
                    : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-800'
                }`}
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>{isAiLoading ? 'Working...' : 'Improve with AI'}</span>
              </button>
            </div>
          </div>

          {/* Compact Memory Reference */}
          <div className={`p-4 rounded-xl border space-y-2 text-xs ${
            darkMode ? 'bg-[#0F1620] border-slate-800' : 'bg-white border-slate-200 shadow-xs'
          }`}>
            <h3 className={`text-xs font-semibold ${darkMode ? 'text-slate-200' : 'text-slate-900'}`}>
              Memory &amp; Pointer Cheatsheet
            </h3>
            <div className="space-y-1.5 font-mono text-[11px]">
              {[
                { sym: '&var', desc: 'Memory address' },
                { sym: '*ptr', desc: 'Dereference value' },
                { sym: 'malloc(n)', desc: 'Allocate heap bytes' },
                { sym: 'free(ptr)', desc: 'Release heap memory' }
              ].map(row => (
                <div
                  key={row.sym}
                  className={`flex justify-between px-2.5 py-1.5 rounded-md ${
                    darkMode ? 'bg-slate-900 text-slate-300' : 'bg-slate-50 text-slate-700'
                  }`}
                >
                  <span className={darkMode ? 'text-cyan-400 font-semibold' : 'text-blue-700 font-semibold'}>{row.sym}</span>
                  <span className={darkMode ? 'text-slate-400' : 'text-slate-500'}>{row.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Code Editor & Multi-Tab Console (9 cols) */}
        <div className="lg:col-span-9 space-y-4">
          <div className={`rounded-xl border overflow-hidden bg-[#080C12] text-slate-100 ${
            darkMode ? 'border-slate-800' : 'border-slate-300 shadow-sm'
          }`}>
            {/* Editor Toolbar */}
            <div className="px-4 py-2.5 bg-[#0E141D] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3 font-mono">
                <span className="font-semibold text-emerald-400">{activeFileName}</span>
                <span className="text-slate-400 text-[11px] tabular-nums">
                  Ln {cursorPos.ln}, Col {cursorPos.col} · {lineCount} lines
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setShowAiBar(!showAiBar)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    showAiBar ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>AI Enhance</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowStdin(!showStdin)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    showStdin ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>stdin / argv</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyCode}
                  aria-label="Copy source code"
                  className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  title="Copy Code"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadFile}
                  aria-label="Download source file"
                  className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  title="Download Source"
                >
                  <Download className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectTemplate(selectedTemplateId)}
                  aria-label="Reset template code"
                  className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  title="Reset Template"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Optional JoshNet AI Enhance / Custom Goal Bar */}
            {showAiBar && (
              <div className="p-3 bg-[#0E141D] border-b border-slate-800 flex flex-wrap items-center gap-2 text-xs">
                <input
                  type="text"
                  aria-label="Ask JoshNet AI to enhance or build C/C++ code"
                  value={aiGoal}
                  onChange={e => setAiGoal(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAiCodeAssist(aiGoal.trim() ? 'transform' : 'improve');
                    }
                  }}
                  placeholder="Ask JoshNet AI (e.g. 'Add thread-safe queue and fix memory leaks')..."
                  className="flex-1 min-w-[220px] bg-[#06090F] border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="button"
                  onClick={() => handleAiCodeAssist(aiGoal.trim() ? 'transform' : 'improve')}
                  disabled={isAiLoading}
                  className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  {isAiLoading ? 'Enhancing...' : 'Upgrade Code'}
                </button>
              </div>
            )}

            {/* Stdin & Argv Drawer */}
            {showStdin && (
              <div className="p-3 bg-[#0E141D] border-b border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div>
                  <label htmlFor="c-stdin" className="block font-mono text-[11px] text-amber-300 mb-1">
                    stdin (supports multi-line scanf / fgets / cin)
                  </label>
                  <textarea
                    id="c-stdin"
                    rows={2}
                    placeholder="Enter input lines..."
                    value={stdinInput}
                    onChange={e => setStdinInput(e.target.value)}
                    className="w-full bg-[#06090F] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label htmlFor="c-argv" className="block font-mono text-[11px] text-cyan-300 mb-1">
                    argv (command-line arguments)
                  </label>
                  <input
                    id="c-argv"
                    type="text"
                    placeholder="arg1 arg2"
                    value={cliArgs}
                    onChange={e => setCliArgs(e.target.value)}
                    className="w-full bg-[#06090F] border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            )}

            {/* Code Editor Body */}
            <div className="relative flex min-h-[360px] max-h-[480px] overflow-hidden bg-[#080C12]">
              <div
                ref={gutterRef}
                aria-hidden="true"
                className="w-12 py-3 pr-2.5 bg-[#06090F] text-slate-600 font-mono text-xs select-none text-right shrink-0 border-r border-slate-800/80 overflow-hidden leading-6 tabular-nums"
              >
                {Array.from({ length: lineCount }).map((_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>

              <textarea
                aria-label="C and C++ source code editor"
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
                spellCheck={false}
                className="w-full p-3 bg-transparent text-slate-100 font-mono text-xs leading-6 focus:outline-none resize-none overflow-auto scrollbar-thin selection:bg-emerald-500/30 caret-emerald-400"
              />
            </div>
          </div>

          {aiSuggestion && (
            <div className={`p-4 rounded-xl border space-y-2.5 text-xs ${
              darkMode ? 'bg-emerald-950/25 border-emerald-500/30 text-slate-100' : 'bg-emerald-50 border-emerald-200 text-slate-900'
            }`}>
              <div className="flex items-center justify-between gap-2">
                <span className={`font-semibold flex items-center gap-1.5 ${darkMode ? 'text-emerald-300' : 'text-emerald-800'}`}>
                  <Wand2 className="w-4 h-4" /> JoshNet AI Code Upgrade Ready
                </span>
                <button type="button" onClick={() => setAiSuggestion(null)} className="cursor-pointer text-slate-400 hover:text-slate-600">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="leading-relaxed">{aiSuggestion.explanation}</p>
              {aiSuggestion.highlights.length > 0 && (
                <ul className="list-disc pl-5 space-y-0.5 text-[11px] opacity-90">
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
                  className={`px-3 py-1.5 rounded-lg font-semibold text-xs cursor-pointer whitespace-nowrap shrink-0 ${
                    darkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-100' : 'bg-white border border-slate-300 hover:bg-slate-100 text-slate-800'
                  }`}
                >
                  Apply to Editor
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = aiSuggestion.updatedCode;
                    setCode(next);
                    setAiSuggestion(null);
                    compileAndRunSource(next);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs cursor-pointer whitespace-nowrap shrink-0"
                >
                  Apply, Compile &amp; Run
                </button>
              </div>
            </div>
          )}

          {aiAnalysis && (
            <div className={`p-4 rounded-xl border space-y-2 text-xs ${
              darkMode ? 'bg-cyan-950/20 border-cyan-500/30 text-slate-200' : 'bg-cyan-50 border-cyan-200 text-slate-800'
            }`}>
              <div className="flex items-center justify-between">
                <span className={`font-semibold flex items-center gap-1.5 ${darkMode ? 'text-cyan-300' : 'text-cyan-800'}`}>
                  <Sparkles className="w-4 h-4" /> Code Analysis
                </span>
                <button type="button" onClick={() => setAiAnalysis('')} className="cursor-pointer text-slate-400 hover:text-slate-200">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="leading-relaxed whitespace-pre-wrap">{aiAnalysis}</div>
            </div>
          )}

          {compilerWarnings && (
            <div className={`p-3.5 rounded-xl border font-mono text-xs ${
              darkMode ? 'bg-amber-950/30 border-amber-500/30 text-amber-200' : 'bg-amber-50 border-amber-300 text-amber-900'
            }`}>
              <div className="font-sans font-semibold flex items-center gap-1.5 mb-1.5">
                <AlertCircle className="w-4 h-4 text-amber-500" />
                <span>Compiler Diagnostics (-Wall -Wextra)</span>
              </div>
              <pre className="whitespace-pre-wrap overflow-x-auto text-[11px]">{compilerWarnings}</pre>
            </div>
          )}

          {/* Output Terminal & Course Notes */}
          <div ref={outputPanelRef} className={`rounded-xl border overflow-hidden bg-[#080C12] text-slate-100 ${
            darkMode ? 'border-slate-800' : 'border-slate-300 shadow-sm'
          }`}>
            <div className="px-4 py-2 bg-[#0E141D] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div role="tablist" aria-label="C compiler output tabs" className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 overflow-x-auto scrollbar-thin">
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'console'}
                  onClick={() => setViewMode('console')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    viewMode === 'console' ? 'bg-slate-800 text-emerald-300 font-semibold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5" />
                  <span>Console Output</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'assembly'}
                  onClick={() => {
                    setViewMode('assembly');
                    if (!assemblyOutput) handleGenerateAssembly();
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    viewMode === 'assembly' ? 'bg-slate-800 text-cyan-300 font-semibold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Binary className="w-3.5 h-3.5" />
                  <span>x86_64 Assembly</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'notes'}
                  onClick={() => setViewMode('notes')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    viewMode === 'notes' ? 'bg-slate-800 text-cyan-300 font-semibold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Course Notes</span>
                </button>
              </div>

              <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                {executionTime !== null && <span className="text-slate-400">{executionTime} ms</span>}
                {exitCode !== null && (
                  <span className={exitCode === 0 ? 'text-emerald-400 font-semibold' : 'text-red-400 font-semibold'}>
                    exit {exitCode}
                  </span>
                )}
                {consoleOutput && (
                  <button
                    type="button"
                    onClick={() => {
                      setConsoleOutput('');
                      setCompilerWarnings('');
                      setExecutionTime(null);
                      setExitCode(null);
                    }}
                    aria-label="Clear console output"
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                    title="Clear Output"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {viewMode === 'console' && (
              <div className="p-4 bg-[#06090F] min-h-[170px] max-h-[320px] overflow-auto font-mono text-xs leading-relaxed text-emerald-300 space-y-2.5">
                {aiHybridNote && (
                  <div className="px-3 py-2 rounded-lg bg-indigo-950/40 border border-indigo-500/30 text-indigo-200 font-sans text-[11px] flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <span>{aiHybridNote}</span>
                  </div>
                )}
                {consoleOutput ? (
                  <pre className={`whitespace-pre-wrap ${hasRuntimeError ? 'text-red-300' : 'text-emerald-300'}`}>{consoleOutput}</pre>
                ) : (
                  <div className="text-slate-500 flex items-center gap-2 pt-2 font-sans">
                    <Terminal className="w-4 h-4" />
                    <span>Click Compile &amp; Run or press Ctrl+Enter to build and execute your program.</span>
                  </div>
                )}
                {hasRuntimeError && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => handleAiCodeAssist('fix')}
                      disabled={isAiLoading}
                      className="px-3 py-1.5 rounded-md bg-red-500/20 hover:bg-red-500/30 border border-red-400/40 text-red-100 font-sans text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>{isAiLoading ? 'Fixing...' : 'Fix with JoshNet AI'}</span>
                    </button>
                  </div>
                )}
                <div ref={consoleBottomRef} />
              </div>
            )}

            {viewMode === 'assembly' && (
              <div className="p-4 bg-[#06090F] min-h-[190px] max-h-[360px] overflow-auto font-mono text-xs text-cyan-200">
                <div className="text-[11px] text-slate-400 mb-2 border-b border-slate-800 pb-1.5 flex justify-between">
                  <span>Target: x86_64 ELF · Syntax: Intel (-masm=intel)</span>
                  <span>{language === 'cpp' ? 'G++ 12.2' : 'GCC 12.2'}</span>
                </div>
                <pre className="whitespace-pre-wrap">{assemblyOutput || 'Generating disassembly...'}</pre>
              </div>
            )}

            {viewMode === 'notes' && (
              <div className="h-[460px] flex flex-col overflow-hidden bg-[#080C12]">
                <SimulatorCourseNotes
                  simulatorType="c_cpp"
                  documents={documents}
                  darkMode={darkMode}
                  surfaceTheme="dark"
                  onApplySnippet={(snippetCode, lang) => {
                    if (lang === 'c' || lang === 'cpp') {
                      handleLanguageSwitch(lang);
                    }
                    setCode(snippetCode);
                    setConsoleOutput('');
                    setCompilerWarnings('');
                    setAssemblyOutput('');
                    setExecutionTime(null);
                    setExitCode(null);
                    setAiAnalysis('');
                    setAiSuggestion(null);
                    setHasRuntimeError(false);
                    setViewMode('console');
                  }}
                  onOpenLibrary={onNavigateToTab ? (cat, docId) => onNavigateToTab('documents', cat, docId) : undefined}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
