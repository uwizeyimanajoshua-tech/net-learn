import { CategoryName } from '../types.js';

export type SimulatorTrack = 'c_cpp' | 'linux' | 'python_ml';

export interface NoteDefinitionItem {
  term: string;
  explanation: string;
}

export interface NoteSyntaxItem {
  syntax: string;
  purpose: string;
}

export interface SimulatorNoteChapter {
  id: string;
  unit: string;
  title: string;
  subtitle: string;
  summary: string;
  keyConcepts: NoteDefinitionItem[];
  syntaxReference: NoteSyntaxItem[];
  commonMistakes: string[];
  example: {
    title: string;
    description: string;
    language: 'c' | 'cpp' | 'bash' | 'python';
    code: string;
  };
}

export interface SimulatorCurriculumMeta {
  trackTitle: string;
  courseCode: string;
  primaryCategory: CategoryName;
  matchingCategories: string[];
  applyActionLabel: string;
  chapters: SimulatorNoteChapter[];
}

export const SIMULATOR_COURSE_NOTES: Record<SimulatorTrack, SimulatorCurriculumMeta> = {
  c_cpp: {
    trackTitle: 'C & C++ Systems Programming Notes',
    courseCode: 'C/C++ Systems Track',
    primaryCategory: 'C Programming',
    matchingCategories: ['C Programming', 'Programming'],
    applyActionLabel: 'Load in Editor',
    chapters: [
      {
        id: 'c-unit-01',
        unit: '01',
        title: 'Program Structure, Types & Memory Layout',
        subtitle: 'Compilation stages, primitive sizes, stack vs. heap allocation, and formatted I/O',
        summary:
          'A C program transitions through preprocessing (#include/#define), compilation to assembly, assembly to object code, and linking into an ELF binary. Local variables live on the stack with automatic scope, whereas explicitly allocated buffers live on the heap.',
        keyConcepts: [
          { term: 'Stack Frame', explanation: 'Fast, fixed-lifetime memory automatically pushed when entering a function and popped on return.' },
          { term: 'Heap Segment', explanation: 'Dynamic memory pool managed manually via malloc(), calloc(), realloc(), and free().' },
          { term: 'sizeof Operator', explanation: 'Compile-time operator returning byte width of a type or variable in size_t (%zu).' },
          { term: 'Format Specifiers', explanation: '%d (int), %ld (long), %zu (size_t), %.2f (float/double), %s (char*), %p (pointer address).' }
        ],
        syntaxReference: [
          { syntax: '#include <stdio.h>', purpose: 'Include standard input/output declarations (printf, scanf, fgets).' },
          { syntax: 'int main(int argc, char *argv[])', purpose: 'Entry point receiving argument count and CLI argument strings.' },
          { syntax: 'sizeof(arr) / sizeof(arr[0])', purpose: 'Compute number of elements in a statically declared C array.' },
          { syntax: 'gcc -Wall -Wextra -std=c11 main.c -o main', purpose: 'Compile with strict warnings enabled using the C11 standard.' }
        ],
        commonMistakes: [
          'Printing size_t with %d instead of %zu triggers compiler format warnings on 64-bit systems.',
          'Using scanf("%s", buf) without a width limit risks buffer overflow; prefer fgets() or "%63s".',
          'Forgetting return 0; in older C standards leaves an indeterminate shell exit status.'
        ],
        example: {
          title: 'Memory Size & CLI Argument Inspector',
          description: 'Inspect byte sizes of core C types and formatted array layout.',
          language: 'c',
          code: `#include <stdio.h>
#include <stdint.h>

int main(void) {
    int values[] = {10, 20, 30, 40, 50};
    size_t count = sizeof(values) / sizeof(values[0]);

    printf("=== C Type Widths (64-bit x86_64) ===\\n");
    printf("char     : %zu byte\\n", sizeof(char));
    printf("int      : %zu bytes\\n", sizeof(int));
    printf("int64_t  : %zu bytes\\n", sizeof(int64_t));
    printf("double   : %zu bytes\\n", sizeof(double));
    printf("void*    : %zu bytes\\n\\n", sizeof(void *));

    printf("Array holds %zu integers (%zu total bytes)\\n", count, sizeof(values));
    for (size_t i = 0; i < count; i++) {
        printf("values[%zu] = %d at %p\\n", i, values[i], (void *)&values[i]);
    }
    return 0;
}`
        }
      },
      {
        id: 'c-unit-02',
        unit: '02',
        title: 'Pointers & Dynamic Heap Memory',
        subtitle: 'Address-of (&), dereference (*), pointer arithmetic, and leak-free allocation',
        summary:
          'Pointers store virtual memory addresses rather than direct values, enabling zero-copy function parameters, dynamic data structures, and direct hardware/OS interfacing. Every malloc() or calloc() call must pair with NULL-checking and a single free().',
        keyConcepts: [
          { term: 'Address-of (&x)', explanation: 'Evaluates to the memory address where variable x resides.' },
          { term: 'Dereference (*ptr)', explanation: 'Reads or writes the value stored at the memory address held by ptr.' },
          { term: 'Pointer Arithmetic', explanation: 'Adding +1 to an int* advances by sizeof(int) bytes (typically 4 bytes), not 1 byte.' },
          { term: 'Dangling Pointer', explanation: 'A pointer referencing already freed memory; always set ptr = NULL after free(ptr).' }
        ],
        syntaxReference: [
          { syntax: 'int *p = &x;', purpose: 'Declare integer pointer initialized with the address of x.' },
          { syntax: 'int *arr = calloc(n, sizeof(int));', purpose: 'Allocate n zero-initialized integers on the heap.' },
          { syntax: 'if (!arr) return 1;', purpose: 'Verify heap allocation succeeded before dereferencing.' },
          { syntax: 'free(arr); arr = NULL;', purpose: 'Release heap memory cleanly and eliminate dangling references.' }
        ],
        commonMistakes: [
          'Dereferencing an uninitialized or NULL pointer causes an immediate segmentation fault (SIGSEGV).',
          'Returning the address of a local stack array leads to undefined behavior after the function exits.',
          'Forgetting free() inside early-return error paths leaks memory over long-running processes.'
        ],
        example: {
          title: 'Swap by Pointer & Dynamic Buffer',
          description: 'Mutate caller variables through pointers and manage a heap-allocated array safely.',
          language: 'c',
          code: `#include <stdio.h>
#include <stdlib.h>

static void swap_ints(int *a, int *b) {
    int tmp = *a;
    *a = *b;
    *b = tmp;
}

int main(void) {
    int x = 14, y = 99;
    swap_ints(&x, &y);
    printf("After swap: x=%d, y=%d\\n", x, y);

    size_t n = 5;
    int *buf = calloc(n, sizeof(int));
    if (!buf) {
        fprintf(stderr, "Allocation failed\\n");
        return 1;
    }

    for (size_t i = 0; i < n; i++) {
        *(buf + i) = (int)((i + 1) * 10);
        printf("*(buf + %zu) = %d (addr=%p)\\n", i, buf[i], (void *)(buf + i));
    }

    free(buf);
    buf = NULL;
    return 0;
}`
        }
      },
      {
        id: 'c-unit-03',
        unit: '03',
        title: 'Strings, Structs & Linked Data',
        subtitle: 'Null-terminated strings, composite structs, typedef aliases, and arrow (->) syntax',
        summary:
          'C strings are contiguous byte arrays terminated by a null byte (\\0). Structs group heterogeneous fields into a single contiguous record ideal for network packet headers, OS control blocks, and linked lists.',
        keyConcepts: [
          { term: 'Null Terminator (\\0)', explanation: 'Sentinel zero byte marking the end of every valid C string in <string.h>.' },
          { term: 'struct Layout', explanation: 'Groups related fields; compiler may insert alignment padding between members.' },
          { term: 'Arrow Operator (->)', explanation: 'Shorthand for (*ptr).field when accessing a struct member through a pointer.' }
        ],
        syntaxReference: [
          { syntax: 'typedef struct { char host[32]; int port; } Endpoint;', purpose: 'Define a reusable network endpoint structure type.' },
          { syntax: 'snprintf(buf, sizeof(buf), "%s:%d", host, port);', purpose: 'Format strings safely without exceeding buffer bounds.' },
          { syntax: 'ep->port = 443;', purpose: 'Update struct field through a pointer to Endpoint.' }
        ],
        commonMistakes: [
          'Allocating strlen(s) bytes instead of strlen(s) + 1 forgets room for the trailing \\0 terminator.',
          'Comparing two C strings with str1 == str2 compares memory addresses instead of contents; use strcmp(str1, str2) == 0.'
        ],
        example: {
          title: 'Struct Inventory & String Formatting',
          description: 'Store router interfaces in a struct array and inspect via struct pointers.',
          language: 'c',
          code: `#include <stdio.h>
#include <string.h>

typedef struct {
    char iface[16];
    char ipv4[20];
    int mtu;
    int up;
} NetInterface;

static void print_iface(const NetInterface *nic) {
    printf("%-8s | IP: %-15s | MTU: %4d | State: %s\\n",
           nic->iface, nic->ipv4, nic->mtu, nic->up ? "UP" : "DOWN");
}

int main(void) {
    NetInterface list[3] = {
        {"eth0", "192.168.10.2", 1500, 1},
        {"eth1", "10.0.4.18", 9000, 1},
        {"wlan0", "172.16.0.12", 1500, 0}
    };

    for (size_t i = 0; i < 3; i++) {
        print_iface(&list[i]);
    }
    return 0;
}`
        }
      },
      {
        id: 'c-unit-04',
        unit: '04',
        title: 'POSIX Threads & Mutex Synchronization',
        subtitle: 'Concurrent execution, shared counter race conditions, and critical-section locks',
        summary:
          'POSIX pthreads allow a single process to execute multiple threads across CPU cores sharing the same heap and global variables. Without mutexes or atomics, concurrent increments cause lost updates due to non-atomic read-modify-write cycles.',
        keyConcepts: [
          { term: 'pthread_t', explanation: 'Opaque thread identifier handle initialized by pthread_create().' },
          { term: 'Race Condition', explanation: 'Non-deterministic corruption when multiple threads mutate shared state unsynchronized.' },
          { term: 'pthread_mutex_t', explanation: 'Mutual exclusion lock guaranteeing only one thread enters a critical section at a time.' }
        ],
        syntaxReference: [
          { syntax: 'pthread_create(&tid, NULL, worker_fn, arg);', purpose: 'Spawn a new thread running worker_fn(arg).' },
          { syntax: 'pthread_join(tid, NULL);', purpose: 'Block the calling thread until tid terminates.' },
          { syntax: 'pthread_mutex_lock(&lock); ... pthread_mutex_unlock(&lock);', purpose: 'Protect shared state updates inside a critical section.' }
        ],
        commonMistakes: [
          'Returning from main() without calling pthread_join() terminates active worker threads abruptly.',
          'Locking two mutexes in inconsistent order across threads introduces deadlocks.'
        ],
        example: {
          title: 'Thread-Safe Counter with Mutex',
          description: 'Run 4 concurrent worker threads safely accumulating a shared total.',
          language: 'c',
          code: `#include <stdio.h>
#include <pthread.h>

static long shared_total = 0;
static pthread_mutex_t total_lock = PTHREAD_MUTEX_INITIALIZER;

static void *worker(void *arg) {
    int id = *(int *)arg;
    for (int i = 0; i < 25000; i++) {
        pthread_mutex_lock(&total_lock);
        shared_total++;
        pthread_mutex_unlock(&total_lock);
    }
    printf("Worker %d finished\\n", id);
    return NULL;
}

int main(void) {
    pthread_t threads[4];
    int ids[4] = {1, 2, 3, 4};

    for (int i = 0; i < 4; i++) {
        pthread_create(&threads[i], NULL, worker, &ids[i]);
    }
    for (int i = 0; i < 4; i++) {
        pthread_join(threads[i], NULL);
    }

    printf("Expected: 100000 | Actual: %ld\\n", shared_total);
    return 0;
}`
        }
      },
      {
        id: 'c-unit-05',
        unit: '05',
        title: 'Modern C++: STL Containers & RAII',
        subtitle: 'std::vector, std::unordered_map, smart pointers, and deterministic cleanup',
        summary:
          'Modern C++ replaces raw new/delete pairs and fixed C arrays with RAII (Resource Acquisition Is Initialization), std::vector, std::string, and smart pointers so memory and file handles release deterministically when objects go out of scope.',
        keyConcepts: [
          { term: 'RAII', explanation: 'Binding resource lifetime to stack object scope so destructors run automatically.' },
          { term: 'std::vector<T>', explanation: 'Contiguous dynamically resized array supporting bounds checking and STL algorithms.' },
          { term: 'std::unique_ptr<T>', explanation: 'Zero-overhead owning smart pointer that automatically deletes its heap object.' }
        ],
        syntaxReference: [
          { syntax: 'std::vector<int> nums = {4, 1, 9};', purpose: 'Create dynamic vector with automatic memory management.' },
          { syntax: 'std::sort(nums.begin(), nums.end());', purpose: 'Sort elements in O(N log N) using <algorithm>.' },
          { syntax: 'auto node = std::make_unique<Packet>(...);', purpose: 'Allocate heap object safely without manual delete.' }
        ],
        commonMistakes: [
          'Passing large std::vector by value copies the entire buffer; pass const std::vector<T>& instead.',
          'Erasing elements while iterating by index without updating the iterator skips elements.'
        ],
        example: {
          title: 'C++ STL Telemetry Aggregator',
          description: 'Sort latency samples and group status codes cleanly in C++17.',
          language: 'cpp',
          code: `#include <algorithm>
#include <iostream>
#include <map>
#include <numeric>
#include <vector>

int main() {
    std::vector<double> latencies = {18.4, 12.1, 45.8, 15.0, 22.7};
    std::sort(latencies.begin(), latencies.end());

    double sum = std::accumulate(latencies.begin(), latencies.end(), 0.0);
    double avg = sum / latencies.size();

    std::cout << "Sorted latencies (ms): ";
    for (double v : latencies) std::cout << v << " ";
    std::cout << "\\nMin: " << latencies.front()
              << " ms | Max: " << latencies.back()
              << " ms | Avg: " << avg << " ms\\n";

    std::map<int, int> httpCounts = {{200, 142}, {404, 7}, {502, 2}};
    for (const auto &[code, count] : httpCounts) {
        std::cout << "HTTP " << code << " -> " << count << " hits\\n";
    }
    return 0;
}`
        }
      }
    ]
  },

  linux: {
    trackTitle: 'Linux Server Administration Notes',
    courseCode: 'NITLS 501 · Linux OS',
    primaryCategory: 'Linux',
    matchingCategories: ['Linux', 'Networking', 'Cyber Security'],
    applyActionLabel: 'Run in Terminal',
    chapters: [
      {
        id: 'linux-unit-01',
        unit: '01',
        title: 'Filesystem Hierarchy & Core Navigation',
        subtitle: 'Understanding /, /etc, /var/log, /home, relative vs. absolute paths, and shell state',
        summary:
          'Unlike drive-letter systems, Linux unifies all storage devices beneath a single root directory (/). Every configuration file lives under /etc, runtime logs accumulate in /var/log, and student or user workspaces reside under /home.',
        keyConcepts: [
          { term: '/etc', explanation: 'Host-specific system configuration directory (Nginx configs, passwd, hosts, systemd units).' },
          { term: '/var/log', explanation: 'Rotating system and daemon logs essential for troubleshooting and security audits.' },
          { term: 'Absolute vs Relative Path', explanation: 'Absolute paths start at / (e.g. /var/log); relative paths resolve from cwd (e.g. ./projects).' },
          { term: '~ (Tilde) & ..', explanation: '~ expands to current user home (/home/student); .. refers to parent directory.' }
        ],
        syntaxReference: [
          { syntax: 'pwd', purpose: 'Print full path of the current working directory.' },
          { syntax: 'ls -la /var/log', purpose: 'Long listing showing hidden files, permissions, owner, and sizes.' },
          { syntax: 'cd /etc/nginx && ls -l', purpose: 'Change directory and list contents sequentially if successful.' },
          { syntax: 'find /home/student -name "*.c"', purpose: 'Search directory tree for files matching a pattern.' }
        ],
        commonMistakes: [
          'Confusing /root (superuser home directory) with / (filesystem root).',
          'Forgetting quotes around filenames containing spaces inside shell commands.'
        ],
        example: {
          title: 'Inspect Root Tree & Student Workspace',
          description: 'List top-level FHS directories and inspect the student workspace layout.',
          language: 'bash',
          code: 'pwd && ls -la / && ls -la /home/student'
        }
      },
      {
        id: 'linux-unit-02',
        unit: '02',
        title: 'Users, Ownership & File Permissions',
        subtitle: 'Decoding rwx permission triads, octal chmod modes (755 / 644), and root elevation',
        summary:
          'Linux enforces discretionary access control across three permission classes: User (owner), Group, and Others. Each class toggles Read (4), Write (2), and Execute (1) bits, displayed in 10-character mode strings like -rwxr-xr-x.',
        keyConcepts: [
          { term: 'Octal Mode 755', explanation: 'Owner rwx (4+2+1=7), Group r-x (5), Others r-x (5). Standard for scripts and directories.' },
          { term: 'Octal Mode 644', explanation: 'Owner rw- (6), Group r-- (4), Others r-- (4). Standard for configuration and text files.' },
          { term: 'Execute Bit (x)', explanation: 'Required on scripts to run directly (./script.sh) and on directories to cd into them.' },
          { term: 'sudo / su', explanation: 'Temporarily elevates privilege to root for system package or service administration.' }
        ],
        syntaxReference: [
          { syntax: 'chmod +x backup.sh', purpose: 'Add execute permission so backup.sh can run directly.' },
          { syntax: 'chmod 640 secrets.conf', purpose: 'Restrict file to owner read/write and group read-only.' },
          { syntax: 'chown student:student app.py', purpose: 'Change file owner and primary group.' },
          { syntax: 'whoami && id', purpose: 'Display active username and UID/GID memberships.' }
        ],
        commonMistakes: [
          'Applying chmod 777 on production files grants write access to every local user.',
          'Running ./script.sh without setting +x results in "Permission denied".'
        ],
        example: {
          title: 'Grant Execute Bit & Run Shell Script',
          description: 'Set executable permissions on backup.sh and execute it.',
          language: 'bash',
          code: 'chmod +x /home/student/backup.sh && ls -l /home/student/backup.sh && /home/student/backup.sh'
        }
      },
      {
        id: 'linux-unit-03',
        unit: '03',
        title: 'Text Processing, Pipes & Redirection',
        subtitle: 'Chaining stdout into grep, sorting/counting lines, and persisting command output',
        summary:
          'The Unix philosophy chains focused text utilities together using pipes (|), sending the standard output of one command directly into the standard input of the next for rapid log triage and automation.',
        keyConcepts: [
          { term: 'Pipe (|)', explanation: 'Connects stdout of the left command directly into stdin of the right command.' },
          { term: 'Redirect (> vs >>)', explanation: '> overwrites a target file; >> appends new lines without erasing existing logs.' },
          { term: 'grep Pattern Filtering', explanation: 'Scans text streams line-by-line and prints lines matching a substring or pattern.' }
        ],
        syntaxReference: [
          { syntax: 'cat /var/log/nginx/access.log | grep 404', purpose: 'Filter HTTP 404 Not Found events from Nginx logs.' },
          { syntax: 'head -n 5 file.txt / tail -n 10 file.txt', purpose: 'Inspect the beginning or end of a text file.' },
          { syntax: 'wc -l /var/log/nginx/access.log', purpose: 'Count total lines (requests) recorded in a log file.' },
          { syntax: 'echo "check ok" >> health.log', purpose: 'Append a timestamped status note to a log file.' }
        ],
        commonMistakes: [
          'Accidentally running > instead of >> overwrites and erases critical config or log history.',
          'Chaining unnecessary cat calls before grep when grep supports file paths directly.'
        ],
        example: {
          title: 'Audit Nginx 404 Log Entries',
          description: 'Count total requests and filter all HTTP 404 events from Nginx access logs.',
          language: 'bash',
          code: 'wc -l /var/log/nginx/access.log && cat /var/log/nginx/access.log | grep 404'
        }
      },
      {
        id: 'linux-unit-04',
        unit: '04',
        title: 'Processes, Daemons & Systemd Services',
        subtitle: 'Monitoring CPU/RAM via ps aux, sending termination signals, and managing nginx/sshd',
        summary:
          'Every running program on Linux is tracked by a numeric PID under PID 1 (systemd). Administrators inspect resource utilization with ps aux, terminate hung tasks with kill, and control background daemons with systemctl.',
        keyConcepts: [
          { term: 'PID 1 (systemd)', explanation: 'Root init daemon responsible for starting, supervising, and restarting OS services.' },
          { term: 'SIGTERM vs SIGKILL', explanation: 'kill PID sends graceful SIGTERM (15); kill -9 PID forces immediate kernel termination.' },
          { term: 'systemctl Lifecycle', explanation: 'Controls service start, stop, restart, and live status inspection.' }
        ],
        syntaxReference: [
          { syntax: 'ps aux', purpose: 'Snapshot all running processes with PID, user, %CPU, %MEM, and command.' },
          { syntax: 'systemctl status nginx', purpose: 'Check whether the Nginx web server daemon is active.' },
          { syntax: 'systemctl restart nginx', purpose: 'Reload daemon configuration cleanly.' },
          { syntax: 'kill 1042', purpose: 'Send termination signal to process ID 1042.' }
        ],
        commonMistakes: [
          'Running kill -9 before trying a clean SIGTERM skips database/socket cleanup hooks.',
          'Editing /etc/nginx configuration without restarting or reloading the daemon leaves old rules active.'
        ],
        example: {
          title: 'Inspect Processes & Web Server Status',
          description: 'List active processes and verify Nginx daemon health.',
          language: 'bash',
          code: 'ps aux && systemctl status nginx'
        }
      },
      {
        id: 'linux-unit-05',
        unit: '05',
        title: 'Networking, Compilers & System Telemetry',
        subtitle: 'Inspecting IPv4 interfaces, testing connectivity, checking disk capacity, and running GCC/Python',
        summary:
          'Linux servers double as network routers and developer workstations. Built-in CLI tools inspect IP addressing (ip addr), measure packet reachability (ping), check storage headroom (df -h), and compile native C or Python tooling.',
        keyConcepts: [
          { term: 'CIDR Notation (/24)', explanation: 'Defines subnet mask prefix length alongside interface IPv4 address (e.g. 192.168.1.10/24).' },
          { term: 'df -h', explanation: 'Reports mounted filesystem usage in human-readable KB/MB/GB units.' },
          { term: 'Native Toolchain', explanation: 'Ubuntu servers natively run gcc for C binaries and python3 for automation scripts.' }
        ],
        syntaxReference: [
          { syntax: 'ip addr', purpose: 'Display active network interfaces (lo, eth0), MAC addresses, and IPs.' },
          { syntax: 'df -h && free -m', purpose: 'Audit available disk space and RAM usage.' },
          { syntax: 'gcc main.c -o main && ./main', purpose: 'Compile and run a C source file right in the Linux terminal.' },
          { syntax: 'python3 health_check.py', purpose: 'Execute a Python diagnostic script.' }
        ],
        commonMistakes: [
          'Leaving /var or / disk partitions at 100% capacity causes logging and database daemons to stall.',
          'Using legacy ifconfig syntax on modern Ubuntu 24.04 servers instead of ip addr.'
        ],
        example: {
          title: 'System Network & Native C Build Check',
          description: 'Inspect IP addresses, disk usage, and compile main.c directly in bash.',
          language: 'bash',
          code: 'ip addr && df -h && gcc /home/student/main.c -o /home/student/main && /home/student/main'
        }
      }
    ]
  },

  python_ml: {
    trackTitle: 'Python & Machine Learning Notes',
    courseCode: 'NITML 501 · Python & ML',
    primaryCategory: 'Machine Learning',
    matchingCategories: ['Machine Learning', 'AI', 'Artificial Intelligence', 'Programming'],
    applyActionLabel: 'Load in Editor',
    chapters: [
      {
        id: 'py-unit-01',
        unit: '01',
        title: 'Python Core Syntax & Data Structures',
        subtitle: 'Lists, dictionaries, comprehensions, functions, and clean numerical formatting',
        summary:
          'Python uses significant indentation instead of braces to delimit blocks. Lists store ordered sequences, dictionaries map keys to values in O(1) average lookup time, and list comprehensions express concise transformations.',
        keyConcepts: [
          { term: 'Dynamic Typing', explanation: 'Variables bind references to runtime objects (int, float, list, dict) without static type declarations.' },
          { term: 'List Comprehension', explanation: '[expr for x in iterable if cond] builds transformed lists cleanly in one line.' },
          { term: 'f-Strings', explanation: 'f"{val:.2f}" formats expressions directly inside string literals with precision specifiers.' }
        ],
        syntaxReference: [
          { syntax: 'def compute_mean(values): return sum(values) / len(values)', purpose: 'Define a reusable Python function.' },
          { syntax: 'squares = [x ** 2 for x in range(1, 6)]', purpose: 'Generate [1, 4, 9, 16, 25] using a list comprehension.' },
          { syntax: 'metrics = {"acc": 0.94, "f1": 0.92}', purpose: 'Store key-value pairs in a Python dictionary.' }
        ],
        commonMistakes: [
          'Mixing tabs and spaces raises IndentationError; always configure 4-space indentation.',
          'Using a mutable list as a default function argument shares state across calls.'
        ],
        example: {
          title: 'Sensor Stream Filtering & Statistics',
          description: 'Filter noisy readings with comprehensions and summarize mean, min, and max.',
          language: 'python',
          code: `readings = [22.4, 23.1, -99.0, 24.8, 25.0, 23.9, 120.5, 24.2]
valid = [r for r in readings if 0 <= r <= 60]

mean_temp = sum(valid) / len(valid)
variance = sum((x - mean_temp) ** 2 for x in valid) / len(valid)
std_dev = variance ** 0.5

print(f"Raw count   : {len(readings)}")
print(f"Valid count : {len(valid)} -> {valid}")
print(f"Mean temp   : {mean_temp:.2f} C")
print(f"Std dev     : {std_dev:.3f} C")`
        }
      },
      {
        id: 'py-unit-02',
        unit: '02',
        title: 'NumPy Arrays & Pandas DataFrames',
        subtitle: 'Vectorized matrix math, broadcasting, summary statistics, and feature selection',
        summary:
          'Python loops are slow for large numerical datasets; NumPy stores typed contiguous arrays backed by C routines, while Pandas provides labeled tabular DataFrames for cleaning, slicing, and exploratory data analysis (EDA).',
        keyConcepts: [
          { term: 'Vectorization', explanation: 'Applying element-wise math across whole NumPy arrays without explicit Python for-loops.' },
          { term: 'Shape & Axis', explanation: '2D feature matrices use shape (n_samples, n_features); axis=0 reduces across rows.' },
          { term: 'Pandas DataFrame', explanation: 'Columnar table supporting df.describe(), missing-value filtering, and feature extraction.' }
        ],
        syntaxReference: [
          { syntax: 'X = np.array([[1, 2], [3, 4]], dtype=float)', purpose: 'Construct a 2D numerical feature matrix.' },
          { syntax: 'X_norm = (X - X.mean(axis=0)) / X.std(axis=0)', purpose: 'Standardize each feature column to mean 0 and unit variance.' },
          { syntax: 'df[["latency_ms", "pkt_loss"]].values', purpose: 'Extract feature columns as a NumPy matrix for scikit-learn.' }
        ],
        commonMistakes: [
          'Forgetting to reshape a 1D feature vector with .reshape(-1, 1) before passing it to scikit-learn.',
          'Confusing axis=0 (column-wise aggregation) with axis=1 (row-wise aggregation).'
        ],
        example: {
          title: 'NumPy Feature Matrix Standardization',
          description: 'Compute column means, standard deviations, and Z-score normalized features.',
          language: 'python',
          code: `import numpy as np

# Rows: server samples | Cols: [CPU %, Mem GB, Latency ms]
X = np.array([
    [25.0, 2.1, 12.0],
    [40.0, 3.8, 18.5],
    [78.0, 6.4, 42.0],
    [90.0, 7.2, 65.0]
])

means = X.mean(axis=0)
stds = X.std(axis=0)
X_z = (X - means) / stds

print("Feature means :", np.round(means, 2))
print("Feature stds  :", np.round(stds, 2))
print("\\nZ-score Standardized Matrix:")
print(np.round(X_z, 3))`
        }
      },
      {
        id: 'py-unit-03',
        unit: '03',
        title: 'Supervised Learning: Regression & Splitting',
        subtitle: 'Train/test split discipline, feature scaling, linear regression, MSE, and R-squared',
        summary:
          'Supervised learning maps input features X to known targets y. Evaluating on an unseen test set via train_test_split verifies generalization rather than memorization of training noise.',
        keyConcepts: [
          { term: 'Train / Test Split', explanation: 'Reserves 20%-30% of labeled samples unseen during fitting to measure true generalization.' },
          { term: 'Data Leakage', explanation: 'Never fit scalers or encoders on the full dataset before splitting; fit on X_train only.' },
          { term: 'R^2 & MSE', explanation: 'Mean Squared Error measures average squared error; R^2=1.0 indicates a perfect linear fit.' }
        ],
        syntaxReference: [
          { syntax: 'X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.25, random_state=42)', purpose: 'Create reproducible train and test partitions.' },
          { syntax: 'model = LinearRegression().fit(X_tr, y_tr)', purpose: 'Fit ordinary least squares weights and bias.' },
          { syntax: 'r2_score(y_te, preds)', purpose: 'Score explained variance on unseen test targets.' }
        ],
        commonMistakes: [
          'Calling scaler.fit_transform(X_test) instead of scaler.transform(X_test) leaks test statistics.',
          'Measuring accuracy/MSE only on training data hides severe overfitting.'
        ],
        example: {
          title: 'Linear Regression & Residual Check',
          description: 'Train a regression model relating network load to response latency and inspect plot.',
          language: 'python',
          code: `import numpy as np
import matplotlib.pyplot as plt
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_squared_error, r2_score

load_pct = np.array([[10], [20], [30], [40], [50], [60], [70], [80], [90]])
latency_ms = np.array([11.2, 14.8, 19.1, 22.9, 28.4, 32.0, 38.5, 44.1, 49.2])

model = LinearRegression()
model.fit(load_pct, latency_ms)
preds = model.predict(load_pct)

print(f"Slope     : {model.coef_[0]:.3f} ms per % load")
print(f"Intercept : {model.intercept_:.3f} ms")
print(f"MSE       : {mean_squared_error(latency_ms, preds):.3f}")
print(f"R2 Score  : {r2_score(latency_ms, preds):.4f}")

plt.scatter(load_pct.ravel(), latency_ms)
plt.plot(load_pct.ravel(), preds)
plt.title("Server Load (%) vs Response Latency (ms)")
plt.xlabel("CPU Load (%)")
plt.ylabel("Latency (ms)")
plt.show()`
        }
      },
      {
        id: 'py-unit-04',
        unit: '04',
        title: 'Classification, Clustering & Evaluation',
        subtitle: 'Logistic regression decision boundaries, precision/recall, confusion matrices, and K-Means',
        summary:
          'Classification predicts discrete labels (e.g. normal vs. anomaly traffic) and relies on confusion matrices (TP, FP, FN, TN) rather than raw accuracy alone. Unsupervised K-Means discovers natural clusters when labels are absent.',
        keyConcepts: [
          { term: 'Confusion Matrix', explanation: 'Breaks predictions into True Positives, False Positives, False Negatives, and True Negatives.' },
          { term: 'Accuracy Trap', explanation: 'On 98% normal vs 2% anomaly data, always guessing normal gets 98% accuracy yet misses every attack.' },
          { term: 'K-Means Clustering', explanation: 'Iteratively assigns points to K nearest centroids and updates centroid coordinates.' }
        ],
        syntaxReference: [
          { syntax: 'clf = LogisticRegression().fit(X_train_s, y_train)', purpose: 'Train binary/multiclass probabilistic linear classifier.' },
          { syntax: 'confusion_matrix(y_test, preds)', purpose: 'Compute TP/FP/FN/TN classification breakdown.' },
          { syntax: 'KMeans(n_clusters=3, random_state=42).fit(X)', purpose: 'Partition unlabeled vectors into 3 clusters.' }
        ],
        commonMistakes: [
          'Running distance-based algorithms like K-Means or LogisticRegression without feature scaling.',
          'Ignoring False Negatives in cybersecurity or medical diagnostics.'
        ],
        example: {
          title: 'Network Anomaly Classification & Plot',
          description: 'Classify healthy vs. degraded links with StandardScaler + LogisticRegression.',
          language: 'python',
          code: `import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix

# Features: [latency_ms, packet_loss_pct]
X = np.array([
    [12, 0.1], [15, 0.2], [18, 0.1], [22, 0.3], [14, 0.0], [19, 0.2],
    [85, 4.5], [95, 6.0], [110, 8.2], [75, 5.1], [105, 7.0], [88, 4.8]
])
y = np.array([0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1])

X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.33, random_state=42)
scaler = StandardScaler()
X_tr_s = scaler.fit_transform(X_tr)
X_te_s = scaler.transform(X_te)

clf = LogisticRegression().fit(X_tr_s, y_tr)
preds = clf.predict(X_te_s)

print(f"Test Accuracy: {accuracy_score(y_te, preds) * 100:.1f}%")
print("Predictions  :", preds.tolist())
print("Confusion Matrix:\\n", confusion_matrix(y_te, preds))`
        }
      },
      {
        id: 'py-unit-05',
        unit: '05',
        title: 'Training Diagnostics & Visualization',
        subtitle: 'Plotting loss convergence curves, comparing model metrics, and debugging convergence',
        summary:
          'Visualizing training loss and accuracy per epoch reveals immediately whether gradient descent is converging smoothly, stalling due to a tiny learning rate, or diverging from an overly aggressive step size.',
        keyConcepts: [
          { term: 'Epoch', explanation: 'One complete pass through the entire training dataset.' },
          { term: 'Learning Rate (lr)', explanation: 'Controls parameter update step size opposite the loss gradient.' },
          { term: 'Convergence Curve', explanation: 'Steady downward loss coupled with rising validation accuracy signals healthy optimization.' }
        ],
        syntaxReference: [
          { syntax: 'plt.plot(epochs, losses)', purpose: 'Plot training loss over epochs in the simulator Plots tab.' },
          { syntax: 'plt.bar(labels, scores)', purpose: 'Compare model evaluation metrics side by side.' },
          { syntax: 'plt.show()', purpose: 'Render interactive SVG chart in the simulator visualization panel.' }
        ],
        commonMistakes: [
          'Forgetting plt.show() prevents the simulator visualization pane from receiving the plot payload.',
          'Setting too high a learning rate causes gradient updates to overshoot and loss to explode.'
        ],
        example: {
          title: 'Gradient Descent Convergence Plot',
          description: 'Simulate training loss decay over 10 epochs and inspect the interactive chart.',
          language: 'python',
          code: `import matplotlib.pyplot as plt

epochs = list(range(1, 11))
loss = [0.92, 0.71, 0.54, 0.41, 0.31, 0.24, 0.19, 0.15, 0.12, 0.10]

for e, l in zip(epochs, loss):
    print(f"Epoch {e:02d} -> Loss: {l:.4f}")

plt.plot(epochs, loss)
plt.title("Model Training Loss Curve")
plt.xlabel("Epoch")
plt.ylabel("Cross-Entropy Loss")
plt.show()`
        }
      }
    ]
  }
};
