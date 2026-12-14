import React, { useState, useRef, useEffect } from 'react';
import {
  Terminal, RotateCcw, Folder, File, ChevronRight,
  CheckCircle, Maximize2, Minimize2,
  Cpu, HardDrive, Activity, Edit3, X, Plus, Trash2, ArrowUp
} from 'lucide-react';
import { CategoryName, Document } from '../types.js';
import SimulatorCourseNotes from './SimulatorCourseNotes.js';

interface FileNode {
  name: string;
  type: 'file' | 'dir';
  content?: string;
  compiledC?: { code: string; language: 'c' | 'cpp'; stdout: string; stderr: string; exitCode: number };
  permissions: string;
  owner: string;
  group: string;
  size: number;
  mtime: string;
  children?: Record<string, FileNode>;
}

interface ProcessItem {
  pid: number;
  user: string;
  cpu: number;
  mem: number;
  vsz: number;
  rss: number;
  stat: string;
  time: string;
  command: string;
}

interface CommandHistoryItem {
  id: string;
  command: string;
  output: string;
  user: string;
  cwd: string;
  timestamp: string;
  isError?: boolean;
}

interface VirtualState {
  fs: FileNode;
  cwd: string;
  user: 'student' | 'root';
  env: Record<string, string>;
  processes: ProcessItem[];
  packages: string[];
  services: Record<string, 'active' | 'inactive'>;
  enteredCommands: string[];
  openedNano?: { path: string; name: string; content: string } | null;
  cleared?: boolean;
}

const INITIAL_PROCESSES: ProcessItem[] = [
  { pid: 1, user: 'root', cpu: 0.1, mem: 0.4, vsz: 168400, rss: 12480, stat: 'Ss', time: '0:03', command: '/sbin/init' },
  { pid: 320, user: 'root', cpu: 0.0, mem: 0.2, vsz: 84200, rss: 6240, stat: 'Ss', time: '0:00', command: '/lib/systemd/systemd-journald' },
  { pid: 780, user: 'root', cpu: 0.0, mem: 0.1, vsz: 14200, rss: 3120, stat: 'Ss', time: '0:00', command: '/usr/sbin/cron -f' },
  { pid: 910, user: 'root', cpu: 0.0, mem: 0.3, vsz: 72100, rss: 8400, stat: 'Ss', time: '0:01', command: 'sshd: /usr/sbin/sshd -D' },
  { pid: 1412, user: 'root', cpu: 0.2, mem: 0.8, vsz: 142000, rss: 18400, stat: 'Ss', time: '0:02', command: 'nginx: master process /usr/sbin/nginx' },
  { pid: 1413, user: 'nginx', cpu: 0.4, mem: 0.6, vsz: 144500, rss: 14200, stat: 'S', time: '0:05', command: 'nginx: worker process' },
  { pid: 1840, user: 'student', cpu: 0.1, mem: 0.3, vsz: 22400, rss: 5120, stat: 'Ss', time: '0:01', command: '-bash' },
  { pid: 2104, user: 'student', cpu: 0.8, mem: 1.2, vsz: 88200, rss: 24500, stat: 'S', time: '0:04', command: 'python3 /home/student/health_check.py --monitor' },
];

const INITIAL_PACKAGES = ['coreutils', 'bash', 'grep', 'sed', 'systemd', 'nginx', 'python3', 'gcc', 'g++', 'make', 'build-essential', 'curl', 'openssh-server'];

function createDefaultFilesystem(): FileNode {
  return {
    name: '/',
    type: 'dir',
    permissions: 'drwxr-xr-x',
    owner: 'root',
    group: 'root',
    size: 4096,
    mtime: 'Sep 29 07:00',
    children: {
      bin: {
        name: 'bin',
        type: 'dir',
        permissions: 'drwxr-xr-x',
        owner: 'root',
        group: 'root',
        size: 4096,
        mtime: 'Sep 29 07:00',
        children: {
          bash: { name: 'bash', type: 'file', permissions: '-rwxr-xr-x', owner: 'root', group: 'root', size: 1248000, mtime: 'Sep 29 07:00' },
          sh: { name: 'sh', type: 'file', permissions: '-rwxr-xr-x', owner: 'root', group: 'root', size: 132000, mtime: 'Sep 29 07:00' },
          ls: { name: 'ls', type: 'file', permissions: '-rwxr-xr-x', owner: 'root', group: 'root', size: 142000, mtime: 'Sep 29 07:00' },
          cat: { name: 'cat', type: 'file', permissions: '-rwxr-xr-x', owner: 'root', group: 'root', size: 48000, mtime: 'Sep 29 07:00' },
          grep: { name: 'grep', type: 'file', permissions: '-rwxr-xr-x', owner: 'root', group: 'root', size: 215000, mtime: 'Sep 29 07:00' },
          pwd: { name: 'pwd', type: 'file', permissions: '-rwxr-xr-x', owner: 'root', group: 'root', size: 38000, mtime: 'Sep 29 07:00' },
          mkdir: { name: 'mkdir', type: 'file', permissions: '-rwxr-xr-x', owner: 'root', group: 'root', size: 76000, mtime: 'Sep 29 07:00' },
          rm: { name: 'rm', type: 'file', permissions: '-rwxr-xr-x', owner: 'root', group: 'root', size: 72000, mtime: 'Sep 29 07:00' },
          cp: { name: 'cp', type: 'file', permissions: '-rwxr-xr-x', owner: 'root', group: 'root', size: 148000, mtime: 'Sep 29 07:00' },
          mv: { name: 'mv', type: 'file', permissions: '-rwxr-xr-x', owner: 'root', group: 'root', size: 138000, mtime: 'Sep 29 07:00' },
          echo: { name: 'echo', type: 'file', permissions: '-rwxr-xr-x', owner: 'root', group: 'root', size: 34000, mtime: 'Sep 29 07:00' },
          touch: { name: 'touch', type: 'file', permissions: '-rwxr-xr-x', owner: 'root', group: 'root', size: 78000, mtime: 'Sep 29 07:00' },
          ps: { name: 'ps', type: 'file', permissions: '-rwxr-xr-x', owner: 'root', group: 'root', size: 134000, mtime: 'Sep 29 07:00' },
          top: { name: 'top', type: 'file', permissions: '-rwxr-xr-x', owner: 'root', group: 'root', size: 182000, mtime: 'Sep 29 07:00' },
          df: { name: 'df', type: 'file', permissions: '-rwxr-xr-x', owner: 'root', group: 'root', size: 98000, mtime: 'Sep 29 07:00' },
          free: { name: 'free', type: 'file', permissions: '-rwxr-xr-x', owner: 'root', group: 'root', size: 42000, mtime: 'Sep 29 07:00' },
          uname: { name: 'uname', type: 'file', permissions: '-rwxr-xr-x', owner: 'root', group: 'root', size: 35000, mtime: 'Sep 29 07:00' },
          whoami: { name: 'whoami', type: 'file', permissions: '-rwxr-xr-x', owner: 'root', group: 'root', size: 32000, mtime: 'Sep 29 07:00' },
          gcc: { name: 'gcc', type: 'file', permissions: '-rwxr-xr-x', owner: 'root', group: 'root', size: 1240000, mtime: 'Sep 29 07:00' },
          python3: { name: 'python3', type: 'file', permissions: '-rwxr-xr-x', owner: 'root', group: 'root', size: 5800000, mtime: 'Sep 29 07:00' },
        }
      },
      etc: {
        name: 'etc',
        type: 'dir',
        permissions: 'drwxr-xr-x',
        owner: 'root',
        group: 'root',
        size: 4096,
        mtime: 'Sep 29 07:00',
        children: {
          'os-release': {
            name: 'os-release',
            type: 'file',
            permissions: '-rw-r--r--',
            owner: 'root',
            group: 'root',
            size: 260,
            mtime: 'Sep 29 07:00',
            content: 'NAME="Ubuntu"\nVERSION="24.04.1 LTS (Noble Numbat)"\nID=ubuntu\nID_LIKE=debian\nPRETTY_NAME="Ubuntu 24.04.1 LTS"\nVERSION_ID="24.04"\nHOME_URL="https://www.ubuntu.com/"'
          },
          hostname: {
            name: 'hostname',
            type: 'file',
            permissions: '-rw-r--r--',
            owner: 'root',
            group: 'root',
            size: 15,
            mtime: 'Sep 29 07:00',
            content: 'joshnet-srv01\n'
          },
          hosts: {
            name: 'hosts',
            type: 'file',
            permissions: '-rw-r--r--',
            owner: 'root',
            group: 'root',
            size: 180,
            mtime: 'Sep 29 07:00',
            content: '127.0.0.1\tlocalhost\n127.0.1.1\tjoshnet-srv01\n192.168.1.1\tgateway.corp.local\n192.168.1.100\tdns.corp.local\n'
          },
          passwd: {
            name: 'passwd',
            type: 'file',
            permissions: '-rw-r--r--',
            owner: 'root',
            group: 'root',
            size: 890,
            mtime: 'Sep 29 07:00',
            content: 'root:x:0:0:root:/root:/bin/bash\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\nbin:x:2:2:bin:/bin:/usr/sbin/nologin\nsys:x:3:3:sys:/dev:/usr/sbin/nologin\nstudent:x:1000:1000:Student Joshua,,,:/home/student:/bin/bash\nnginx:x:101:101:nginx web server:/nonexistent:/bin/false\nsshd:x:102:65534::/run/sshd:/usr/sbin/nologin\n'
          },
          nginx: {
            name: 'nginx',
            type: 'dir',
            permissions: 'drwxr-xr-x',
            owner: 'root',
            group: 'root',
            size: 4096,
            mtime: 'Sep 29 07:00',
            children: {
              'nginx.conf': {
                name: 'nginx.conf',
                type: 'file',
                permissions: '-rw-r--r--',
                owner: 'root',
                group: 'root',
                size: 640,
                mtime: 'Sep 29 07:00',
                content: 'user nginx;\nworker_processes auto;\npid /run/nginx.pid;\n\nevents {\n    worker_connections 1024;\n}\n\nhttp {\n    sendfile on;\n    tcp_nopush on;\n    types_hash_max_size 2048;\n\n    server {\n        listen 80 default_server;\n        listen [::]:80 default_server;\n        server_name joshnet.internal;\n        root /var/www/html;\n        index index.html;\n\n        location / {\n            try_files $uri $uri/ =404;\n        }\n    }\n}\n'
              }
            }
          }
        }
      },
      var: {
        name: 'var',
        type: 'dir',
        permissions: 'drwxr-xr-x',
        owner: 'root',
        group: 'root',
        size: 4096,
        mtime: 'Sep 29 07:00',
        children: {
          log: {
            name: 'log',
            type: 'dir',
            permissions: 'drwxrwxr-x',
            owner: 'root',
            group: 'syslog',
            size: 4096,
            mtime: 'Sep 29 07:00',
            children: {
              syslog: {
                name: 'syslog',
                type: 'file',
                permissions: '-rw-r-----',
                owner: 'syslog',
                group: 'adm',
                size: 2480,
                mtime: 'Sep 29 07:22',
                content: `Sep 29 07:15:01 joshnet-srv01 CRON[1204]: (root) CMD (test -x /usr/sbin/anacron || ( cd / && run-parts --report /etc/cron.daily ))
Sep 29 07:18:22 joshnet-srv01 systemd[1]: Started Nginx High-Performance Web Server.
Sep 29 07:22:45 joshnet-srv01 sshd[1450]: Accepted publickey for student from 192.168.1.55 port 54220 ssh2
Sep 29 07:35:10 joshnet-srv01 kernel: [ 45.221] eth0: link up, 1000Mbps, full-duplex, lpa 0x05E1
Sep 29 07:40:02 joshnet-srv01 systemd[1]: Starting Network Time Synchronization...
Sep 29 07:40:05 joshnet-srv01 systemd[1]: Started Network Time Synchronization.
Sep 29 07:44:11 joshnet-srv01 sudo: student : TTY=pts/0 ; PWD=/home/student ; USER=root ; COMMAND=/bin/systemctl status nginx`
              },
              nginx: {
                name: 'nginx',
                type: 'dir',
                permissions: 'drwxr-x---',
                owner: 'www-data',
                group: 'adm',
                size: 4096,
                mtime: 'Sep 29 07:20',
                children: {
                  'access.log': {
                    name: 'access.log',
                    type: 'file',
                    permissions: '-rw-r-----',
                    owner: 'www-data',
                    group: 'adm',
                    size: 1540,
                    mtime: 'Sep 29 07:28',
                    content: `192.168.1.45 - - [29/Sep/2026:07:20:12 +0000] "GET /index.html HTTP/1.1" 200 4523 "-" "Mozilla/5.0"
192.168.1.60 - - [29/Sep/2026:07:21:04 +0000] "GET /api/v1/health HTTP/1.1" 200 128 "-" "curl/8.5.0"
192.168.1.99 - - [29/Sep/2026:07:22:31 +0000] "GET /admin/config.php HTTP/1.1" 404 196 "-" "Python-urllib/3.10"
192.168.1.99 - - [29/Sep/2026:07:22:35 +0000] "GET /wp-login.php HTTP/1.1" 404 196 "-" "Python-urllib/3.10"
192.168.1.55 - - [29/Sep/2026:07:25:50 +0000] "GET /styles.css HTTP/1.1" 200 8920 "http://joshnet.internal/" "Mozilla/5.0"
192.168.1.88 - - [29/Sep/2026:07:27:14 +0000] "POST /api/telemetry HTTP/1.1" 201 44 "-" "IoT-Sensor-ESP32"
192.168.1.99 - - [29/Sep/2026:07:28:02 +0000] "GET /.env HTTP/1.1" 404 196 "-" "Python-urllib/3.10"`
                  },
                  'error.log': {
                    name: 'error.log',
                    type: 'file',
                    permissions: '-rw-r-----',
                    owner: 'www-data',
                    group: 'adm',
                    size: 620,
                    mtime: 'Sep 29 07:28',
                    content: `2026/09/29 07:22:31 [error] 1413#1413: *14 open() "/var/www/html/admin/config.php" failed (2: No such file or directory), client: 192.168.1.99, server: joshnet.internal
2026/09/29 07:22:35 [error] 1413#1413: *15 open() "/var/www/html/wp-login.php" failed (2: No such file or directory), client: 192.168.1.99, server: joshnet.internal
2026/09/29 07:28:02 [error] 1413#1413: *18 open() "/var/www/html/.env" failed (2: No such file or directory), client: 192.168.1.99, server: joshnet.internal`
                  }
                }
              }
            }
          },
          www: {
            name: 'www',
            type: 'dir',
            permissions: 'drwxr-xr-x',
            owner: 'root',
            group: 'root',
            size: 4096,
            mtime: 'Sep 29 07:00',
            children: {
              html: {
                name: 'html',
                type: 'dir',
                permissions: 'drwxr-xr-x',
                owner: 'root',
                group: 'root',
                size: 4096,
                mtime: 'Sep 29 07:00',
                children: {
                  'index.html': {
                    name: 'index.html',
                    type: 'file',
                    permissions: '-rw-r--r--',
                    owner: 'root',
                    group: 'root',
                    size: 340,
                    mtime: 'Sep 29 07:00',
                    content: '<!DOCTYPE html>\n<html>\n<head><title>JoshNet Elearning Enterprise Web Node</title></head>\n<body>\n<h1>Nginx Web Server is Active</h1>\n<p>Ubuntu 24.04 LTS host node 01</p>\n</body>\n</html>'
                  }
                }
              }
            }
          }
        }
      },
      home: {
        name: 'home',
        type: 'dir',
        permissions: 'drwxr-xr-x',
        owner: 'root',
        group: 'root',
        size: 4096,
        mtime: 'Sep 29 07:00',
        children: {
          student: {
            name: 'student',
            type: 'dir',
            permissions: 'drwxr-xr-x',
            owner: 'student',
            group: 'student',
            size: 4096,
            mtime: 'Sep 29 07:25',
            children: {
              'welcome.txt': {
                name: 'welcome.txt',
                type: 'file',
                permissions: '-rw-r--r--',
                owner: 'student',
                group: 'student',
                size: 512,
                mtime: 'Sep 29 07:00',
                content: `========================================================
 Welcome to the JoshNet Elearning Linux OS Terminal!
 Operating System: Ubuntu 24.04 LTS (x86_64 Linux 6.8)
========================================================

Standard Linux commands and live compilers are ready:
  - ls -la                  List files and permissions
  - cd /var/log && pwd      Chain commands with && or ;
  - cat welcome.txt         Display file content
  - ./backup.sh             Execute a bash shell script
  - python3 health_check.py Run Python scripts on CPython
  - gcc main.c -o main && ./main  Compile and execute real C code
  - ps aux | grep nginx     Inspect processes with pipes
  - ip addr                 Inspect network interfaces
  - help                    View full command reference
`
              },
              'main.c': {
                name: 'main.c',
                type: 'file',
                permissions: '-rw-r--r--',
                owner: 'student',
                group: 'student',
                size: 260,
                mtime: 'Sep 29 07:20',
                content: `#include <stdio.h>\n\nint main() {\n    printf("=========================================\\n");\n    printf("   Hello from C on Ubuntu Linux 24.04!   \\n");\n    printf("=========================================\\n");\n    printf("Compiled natively with GCC (x86_64)\\n");\n    return 0;\n}\n`
              },
              'backup.sh': {
                name: 'backup.sh',
                type: 'file',
                permissions: '-rwxr-xr-x',
                owner: 'student',
                group: 'student',
                size: 280,
                mtime: 'Sep 29 07:10',
                content: `#!/bin/bash
TARGET="/home/student/projects"
ARCHIVE="/tmp/backup_2026.tar.gz"
echo "[BACKUP]: Initializing daily filesystem backup..."
echo "[BACKUP]: Target directory: $TARGET"
echo "[BACKUP]: Archiving stream into $ARCHIVE"
echo "[BACKUP]: Verifying SHA256 integrity hash: 8f9b4c2... OK"
echo "[SUCCESS]: Backup completed successfully. 42KB compressed."
`
              },
              'health_check.py': {
                name: 'health_check.py',
                type: 'file',
                permissions: '-rwxr-xr-x',
                owner: 'student',
                group: 'student',
                size: 460,
                mtime: 'Sep 29 07:15',
                content: `import platform

print("[DIAGNOSTIC]: Starting Linux Server Health Check...")
print(f"  - Runtime Architecture: {platform.machine()} ({platform.system()})")
print("  - CPU Cores: 4 vCPUs @ 2.80GHz (Load: 0.12)")
print("  - Memory: 2.3 GB / 8.0 GB Used (5.7 GB Free)")
print("  - Storage: /dev/sda1 18 GB / 50 GB Used (36%)")
print("  - Network: eth0 link up, 1000Mbps full-duplex")
print("  - Daemons: nginx (active), sshd (active), cron (active)")
print("[DIAGNOSTIC]: All systems operational and within tolerances.")
`
              },
              projects: {
                name: 'projects',
                type: 'dir',
                permissions: 'drwxr-xr-x',
                owner: 'student',
                group: 'student',
                size: 4096,
                mtime: 'Sep 29 07:10',
                children: {
                  'server_config.json': {
                    name: 'server_config.json',
                    type: 'file',
                    permissions: '-rw-r--r--',
                    owner: 'student',
                    group: 'student',
                    size: 195,
                    mtime: 'Sep 29 07:10',
                    content: '{\n  "environment": "production",\n  "node": "joshnet-01",\n  "port": 8080,\n  "max_clients": 500,\n  "ssl_enabled": true\n}\n'
                  },
                  'README.md': {
                    name: 'README.md',
                    type: 'file',
                    permissions: '-rw-r--r--',
                    owner: 'student',
                    group: 'student',
                    size: 120,
                    mtime: 'Sep 29 07:10',
                    content: '# Networking Lab Projects\nStudent hands-on workspace for bash scripts, python daemons, and system configurations.\n'
                  }
                }
              }
            }
          }
        }
      },
      tmp: {
        name: 'tmp',
        type: 'dir',
        permissions: 'drwxrwxrwt',
        owner: 'root',
        group: 'root',
        size: 4096,
        mtime: 'Sep 29 07:00',
        children: {
          'session_cache.tmp': {
            name: 'session_cache.tmp',
            type: 'file',
            permissions: '-rw-rw-r--',
            owner: 'student',
            group: 'student',
            size: 64,
            mtime: 'Sep 29 07:05',
            content: 'session_token=usr_student_active_session_4982\n'
          }
        }
      }
    }
  };
}

function splitTopLevelChains(input: string): Array<{ segment: string; op: '&&' | '||' | ';' | null }> {
  const parts: Array<{ segment: string; op: '&&' | '||' | ';' | null }> = [];
  let current = '';
  let quote: '"' | "'" | null = null;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      if (ch === quote && input[i - 1] !== '\\') quote = null;
      current += ch;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === '&' && input[i + 1] === '&') {
      parts.push({ segment: current.trim(), op: '&&' });
      current = '';
      i++;
      continue;
    }
    if (ch === '|' && input[i + 1] === '|') {
      parts.push({ segment: current.trim(), op: '||' });
      current = '';
      i++;
      continue;
    }
    if (ch === ';') {
      parts.push({ segment: current.trim(), op: ';' });
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim()) {
    parts.push({ segment: current.trim(), op: null });
  }
  return parts;
}

function splitTopLevelPipes(input: string): string[] {
  const segments: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      if (ch === quote && input[i - 1] !== '\\') quote = null;
      current += ch;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === '|') {
      segments.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim()) segments.push(current.trim());
  return segments;
}

function splitTopLevelRedirection(input: string): { cmdPart: string; filePart: string; append: boolean } | null {
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      if (ch === quote && input[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '>') {
      const append = input[i + 1] === '>';
      const cmdPart = input.slice(0, i).trim();
      const filePart = input.slice(i + (append ? 2 : 1)).trim();
      return { cmdPart, filePart, append };
    }
  }
  return null;
}

function tokenizeArgs(cmdStr: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;

  for (let i = 0; i < cmdStr.length; i++) {
    const ch = cmdStr[i];
    if (quote) {
      if (ch === quote && cmdStr[i - 1] !== '\\') {
        quote = null;
      } else {
        current += ch;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
      continue;
    }
    current += ch;
  }
  if (current.length > 0) tokens.push(current);
  return tokens;
}

function expandVariables(str: string, env: Record<string, string>): string {
  return str
    .replace(/\$\{([A-Za-z_][A-Za-z0-9_]*)\}/g, (_, k) => env[k] ?? '')
    .replace(/\$([A-Za-z_][A-Za-z0-9_]*)/g, (_, k) => env[k] ?? '');
}

function applyChmodMode(currentPerm: string, mode: string): string {
  if (/^[0-7]{3}$/.test(mode)) {
    const digits = mode.split('').map(d => parseInt(d, 10));
    const triad = (n: number) => `${n & 4 ? 'r' : '-'}${n & 2 ? 'w' : '-'}${n & 1 ? 'x' : '-'}`;
    const prefix = currentPerm[0] === 'd' ? 'd' : '-';
    return prefix + triad(digits[0]) + triad(digits[1]) + triad(digits[2]);
  }
  if (mode === '+x' || mode === 'a+x' || mode === 'u+x') {
    const chars = currentPerm.split('');
    chars[3] = 'x';
    if (mode !== 'u+x') {
      chars[6] = 'x';
      chars[9] = 'x';
    }
    return chars.join('');
  }
  if (mode === '-x') {
    const chars = currentPerm.split('');
    chars[3] = '-';
    chars[6] = '-';
    chars[9] = '-';
    return chars.join('');
  }
  return currentPerm;
}

export default function LinuxSimulator({
  darkMode = true,
  embedded = false,
  documents = [],
  onOpenLibrary,
  onClose
}: {
  darkMode?: boolean;
  embedded?: boolean;
  documents?: Document[];
  onOpenLibrary?: (category?: CategoryName, docId?: string) => void;
  onClose?: () => void;
}) {
  const [fs, setFs] = useState<FileNode>(createDefaultFilesystem);
  const [cwd, setCwd] = useState<string>('/home/student');
  const [currentUser, setCurrentUser] = useState<'student' | 'root'>('student');
  const [envVars, setEnvVars] = useState<Record<string, string>>({
    USER: 'student',
    HOME: '/home/student',
    SHELL: '/bin/bash',
    PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
    TERM: 'xterm-256color'
  });
  const [commandInput, setCommandInput] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  const [history, setHistory] = useState<CommandHistoryItem[]>([
    {
      id: 'init-1',
      command: 'uname -a',
      output: 'Linux joshnet-srv01 6.8.0-31-generic #31-Ubuntu SMP PREEMPT_DYNAMIC x86_64 GNU/Linux',
      user: 'student',
      cwd: '/home/student',
      timestamp: '07:20:00'
    },
    {
      id: 'init-2',
      command: 'cat /home/student/welcome.txt',
      output: `========================================================\n Welcome to the JoshNet Elearning Linux OS Terminal!\n Operating System: Ubuntu 24.04 LTS (x86_64 Linux 6.8)\n========================================================\nType 'help' to see available commands, or switch to Guided Labs for hands-on tasks.`,
      user: 'student',
      cwd: '/home/student',
      timestamp: '07:20:01'
    }
  ]);
  const [commandHistoryIndex, setCommandHistoryIndex] = useState<number>(-1);
  const [enteredCommands, setEnteredCommands] = useState<string[]>(['uname -a', 'cat /home/student/welcome.txt']);
  const [processes, setProcesses] = useState<ProcessItem[]>(INITIAL_PROCESSES);
  const [installedPackages, setInstalledPackages] = useState<string[]>(INITIAL_PACKAGES);
  const [servicesStatus, setServicesStatus] = useState<Record<string, 'active' | 'inactive'>>({
    nginx: 'active',
    sshd: 'active',
    cron: 'active',
    mysql: 'inactive'
  });

  // UI & Explorer state
  const [viewTab, setViewTab] = useState<'terminal' | 'files' | 'processes' | 'scenarios' | 'notes'>('terminal');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [editingFile, setEditingFile] = useState<{ path: string; name: string; content: string } | null>(null);
  const [newItemName, setNewItemName] = useState('');
  const [scenarioCompleted, setScenarioCompleted] = useState<Record<string, boolean>>({});

  const terminalEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  useEffect(() => {
    if (viewTab === 'terminal') {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [viewTab]);

  // Synchronous path resolver operating against any cwd
  const resolvePathWith = (targetPath: string, fromPath: string, activeUser: 'student' | 'root'): string => {
    let cleanTarget = (targetPath || '').trim();
    if (!cleanTarget) return fromPath;
    const homeDir = activeUser === 'root' ? '/root' : '/home/student';
    if (cleanTarget === '~' || cleanTarget.startsWith('~/')) {
      cleanTarget = `/home/student${cleanTarget.slice(1)}`;
      if (activeUser === 'root') cleanTarget = `/home/student${cleanTarget.slice('/home/student'.length)}`;
    }
    const homeBase = homeDir === '/root' ? '/home/student' : homeDir;
    void homeBase;

    const parts = cleanTarget.startsWith('/')
      ? cleanTarget.split('/').filter(Boolean)
      : [...fromPath.split('/').filter(Boolean), ...cleanTarget.split('/').filter(Boolean)];

    const resolved: string[] = [];
    for (const part of parts) {
      if (part === '.') continue;
      if (part === '..') {
        if (resolved.length > 0) resolved.pop();
      } else {
        resolved.push(part);
      }
    }
    return '/' + resolved.join('/');
  };

  const findNodeIn = (path: string, rootFs: FileNode): FileNode | null => {
    if (path === '/' || path === '') return rootFs;
    const parts = path.split('/').filter(Boolean);
    let curr: FileNode = rootFs;
    for (const part of parts) {
      if (curr.type !== 'dir' || !curr.children || !curr.children[part]) {
        return null;
      }
      curr = curr.children[part];
    }
    return curr;
  };

  const ensureDirRecursive = (path: string, rootFs: FileNode, owner: string): FileNode | null => {
    const parts = path.split('/').filter(Boolean);
    let curr = rootFs;
    for (const part of parts) {
      if (!curr.children) curr.children = {};
      if (!curr.children[part]) {
        curr.children[part] = {
          name: part,
          type: 'dir',
          permissions: 'drwxr-xr-x',
          owner,
          group: owner,
          size: 4096,
          mtime: new Date().toTimeString().slice(0, 5),
          children: {}
        };
      } else if (curr.children[part].type !== 'dir') {
        return null;
      }
      curr = curr.children[part];
    }
    return curr;
  };

  const cloneNode = (node: FileNode): FileNode => JSON.parse(JSON.stringify(node));

  const runPipeFilter = (cmdSegment: string, stdinText: string): { output: string; isError?: boolean } => {
    const tokens = tokenizeArgs(cmdSegment);
    const cmd = tokens[0];
    const args = tokens.slice(1);
    const lines = stdinText.length > 0 ? stdinText.split('\n') : [];

    if (cmd === 'grep') {
      const ignoreCase = args.includes('-i');
      const invertMatch = args.includes('-v');
      const countOnly = args.includes('-c');
      const withNumbers = args.includes('-n');
      const cleanArgs = args.filter(a => !a.startsWith('-'));
      const pattern = cleanArgs[0] || '';
      if (!pattern) return { output: 'grep: missing pattern', isError: true };
      const matched: string[] = [];
      lines.forEach((line, idx) => {
        const hit = ignoreCase ? line.toLowerCase().includes(pattern.toLowerCase()) : line.includes(pattern);
        if (invertMatch ? !hit : hit) {
          matched.push(withNumbers ? `${idx + 1}:${line}` : line);
        }
      });
      return { output: countOnly ? `${matched.length}` : matched.join('\n') };
    }
    if (cmd === 'wc') {
      const lineCount = stdinText ? stdinText.split('\n').filter(Boolean).length : 0;
      const wordCount = stdinText ? stdinText.trim().split(/\s+/).filter(Boolean).length : 0;
      const byteCount = stdinText.length;
      if (args.includes('-l')) return { output: `${lineCount}` };
      if (args.includes('-w')) return { output: `${wordCount}` };
      if (args.includes('-c')) return { output: `${byteCount}` };
      return { output: `  ${lineCount}   ${wordCount}   ${byteCount}` };
    }
    if (cmd === 'head' || cmd === 'tail') {
      let n = 10;
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '-n' && args[i + 1]) n = parseInt(args[i + 1], 10) || 10;
        else if (/^-\d+$/.test(args[i])) n = parseInt(args[i].slice(1), 10) || 10;
      }
      if (cmd === 'head') return { output: lines.slice(0, n).join('\n') };
      return { output: lines.slice(Math.max(0, lines.length - n)).join('\n') };
    }
    if (cmd === 'sort') {
      const rev = args.includes('-r');
      const numeric = args.includes('-n');
      const uniq = args.includes('-u');
      const arr = [...lines].sort((a, b) => numeric ? (parseFloat(a) - parseFloat(b)) : a.localeCompare(b));
      if (rev) arr.reverse();
      return { output: (uniq ? Array.from(new Set(arr)) : arr).join('\n') };
    }
    if (cmd === 'uniq') {
      const out: string[] = [];
      for (const l of lines) {
        if (out[out.length - 1] !== l) out.push(l);
      }
      return { output: out.join('\n') };
    }
    if (cmd === 'cat') {
      return { output: stdinText };
    }
    return { output: `bash: ${cmd}: command not supported after pipe`, isError: true };
  };

  // Run one atomic command synchronously or asynchronously against mutable VirtualState
  const executeAtomicCommand = async (cmdStr: string, state: VirtualState): Promise<{ output: string; isError?: boolean }> => {
    const trimmed = cmdStr.trim();
    if (!trimmed || trimmed.startsWith('#')) return { output: '' };

    // Handle inline assignment e.g. FOO=bar
    const assignMatch = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (assignMatch) {
      const val = expandVariables(assignMatch[2].replace(/^['"]|['"]$/g, ''), state.env);
      state.env[assignMatch[1]] = val;
      return { output: '' };
    }

    const tokens = tokenizeArgs(trimmed);
    if (tokens.length === 0) return { output: '' };

    const cmd = tokens[0];
    const args = tokens.slice(1).map(a => expandVariables(a, { ...state.env, PWD: state.cwd, USER: state.user }));
    const timeLabel = new Date().toTimeString().slice(0, 5);

    switch (cmd) {
      case 'clear': {
        state.cleared = true;
        return { output: '' };
      }

      case 'help': {
        return {
          output: `JoshNet Linux Terminal Emulator (Ubuntu 24.04.1 LTS)
Available Commands:
  Files & Dirs   : ls, cd, pwd, cat, mkdir (-p), touch, rm (-rf), cp (-r), mv, tree, find, stat
  Text & Logs    : echo, printf, grep (-i/-v/-n/-c), head, tail, wc, sort, uniq, nano
  Permissions    : chmod (+x, 755, 644), chown, whoami, id, sudo, su, exit
  System         : ps, top, kill, df, free, uptime, uname, hostname, date, env, export, history, neofetch
  Network & Svc  : ip (addr/route), ifconfig, ss, netstat, ping, curl, dig, systemctl, service, apt
  Real Compilers : gcc / g++ <file.c> -o <out>, python3 <file.py | -c "...">, bash <script.sh>
  Shell Features : Chaining (&&, ||, ;), Pipes (|), Redirection (> and >>), Tab completion, Up/Down`
        };
      }

      case 'pwd':
        return { output: state.cwd };

      case 'whoami':
        return { output: state.user };

      case 'id':
        return state.user === 'root'
          ? { output: 'uid=0(root) gid=0(root) groups=0(root)' }
          : { output: 'uid=1000(student) gid=1000(student) groups=1000(student),4(adm),24(cdrom),27(sudo),30(dip),46(plugdev)' };

      case 'hostname':
        return { output: 'joshnet-srv01' };

      case 'date':
        return { output: new Date().toUTCString() };

      case 'uptime':
        return { output: ` ${timeLabel}:32 up 4 days,  2:14,  1 user,  load average: 0.14, 0.08, 0.05` };

      case 'env':
        return {
          output: Object.entries({ ...state.env, PWD: state.cwd, USER: state.user })
            .map(([k, v]) => `${k}=${v}`)
            .join('\n')
        };

      case 'export': {
        if (!args[0]) return { output: 'export: usage: export VAR=value' };
        const m = args[0].match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
        if (m) state.env[m[1]] = m[2];
        return { output: '' };
      }

      case 'history':
        return { output: state.enteredCommands.map((c, idx) => `${String(idx + 1).padStart(4)}  ${c}`).join('\n') };

      case 'which': {
        if (!args[0]) return { output: '', isError: true };
        const binNode = findNodeIn(`/bin/${args[0]}`, state.fs);
        if (binNode) return { output: `/usr/bin/${args[0]}` };
        const known = ['cd', 'pwd', 'export', 'sudo', 'systemctl', 'apt', 'ip', 'ss', 'curl', 'ping', 'g++', 'neofetch', 'nano', 'find', 'head', 'tail', 'wc', 'sort', 'uniq', 'stat'];
        if (known.includes(args[0])) return { output: `/usr/bin/${args[0]}` };
        return { output: `${args[0]} not found`, isError: true };
      }

      case 'uname': {
        if (args.includes('-a')) return { output: 'Linux joshnet-srv01 6.8.0-31-generic #31-Ubuntu SMP PREEMPT_DYNAMIC x86_64 GNU/Linux' };
        if (args.includes('-r')) return { output: '6.8.0-31-generic' };
        if (args.includes('-m')) return { output: 'x86_64' };
        return { output: 'Linux' };
      }

      case 'cd': {
        const target = args[0] || '~';
        const newPath = resolvePathWith(target, state.cwd, state.user);
        const node = findNodeIn(newPath, state.fs);
        if (!node) return { output: `bash: cd: ${target}: No such file or directory`, isError: true };
        if (node.type !== 'dir') return { output: `bash: cd: ${target}: Not a directory`, isError: true };
        state.cwd = newPath;
        state.env.PWD = newPath;
        return { output: '' };
      }

      case 'ls': {
        let showHidden = false;
        let showLong = false;
        let showHuman = false;
        const pathArgs: string[] = [];
        for (const arg of args) {
          if (arg.startsWith('-')) {
            if (arg.includes('a')) showHidden = true;
            if (arg.includes('l')) showLong = true;
            if (arg.includes('h')) showHuman = true;
          } else {
            pathArgs.push(arg);
          }
        }
        const targetPath = resolvePathWith(pathArgs[0] || '.', state.cwd, state.user);
        const node = findNodeIn(targetPath, state.fs);
        if (!node) return { output: `ls: cannot access '${pathArgs[0] || '.'}': No such file or directory`, isError: true };
        if (node.type === 'file') {
          return showLong
            ? { output: `${node.permissions} 1 ${node.owner} ${node.group} ${node.size} ${node.mtime} ${node.name}` }
            : { output: node.name };
        }
        const entries = Object.values(node.children || {});
        const filtered = showHidden ? entries : entries.filter(e => !e.name.startsWith('.'));
        if (filtered.length === 0) return { output: '' };
        if (showLong) {
          const totalBlocks = Math.ceil(filtered.reduce((acc, f) => acc + f.size, 0) / 1024);
          const lines = [`total ${totalBlocks}`];
          filtered.forEach(item => {
            const sizeStr = showHuman && item.size > 1024 ? `${Math.round(item.size / 1024)}K` : `${item.size}`;
            lines.push(`${item.permissions} 1 ${item.owner} ${item.group} ${sizeStr.padStart(6)} ${item.mtime} ${item.name}${item.type === 'dir' ? '/' : ''}`);
          });
          return { output: lines.join('\n') };
        }
        return { output: filtered.map(e => e.name + (e.type === 'dir' ? '/' : '')).join('   ') };
      }

      case 'cat': {
        if (args.length === 0) return { output: 'cat: missing file operand', isError: true };
        const outputs: string[] = [];
        for (const fp of args.filter(a => !a.startsWith('-'))) {
          const node = findNodeIn(resolvePathWith(fp, state.cwd, state.user), state.fs);
          if (!node) return { output: `cat: ${fp}: No such file or directory`, isError: true };
          if (node.type === 'dir') return { output: `cat: ${fp}: Is a directory`, isError: true };
          outputs.push(node.content ?? '');
        }
        return { output: outputs.join('\n') };
      }

      case 'stat': {
        if (!args[0]) return { output: 'stat: missing operand', isError: true };
        const target = resolvePathWith(args[0], state.cwd, state.user);
        const node = findNodeIn(target, state.fs);
        if (!node) return { output: `stat: cannot stat '${args[0]}': No such file or directory`, isError: true };
        return {
          output: `  File: ${target}\n  Size: ${node.size}\tType: ${node.type === 'dir' ? 'directory' : 'regular file'}\nAccess: (${node.permissions})  Uid: (${node.owner})  Gid: (${node.group})\nModify: ${node.mtime}`
        };
      }

      case 'grep': {
        const ignoreCase = args.includes('-i');
        const invertMatch = args.includes('-v');
        const withNumbers = args.includes('-n');
        const countOnly = args.includes('-c');
        const positional = args.filter(a => !a.startsWith('-'));
        if (positional.length < 2) return { output: 'usage: grep [OPTION]... PATTERN FILE...', isError: true };
        const [pattern, ...fileArgs] = positional;
        const outLines: string[] = [];
        for (const fp of fileArgs) {
          const node = findNodeIn(resolvePathWith(fp, state.cwd, state.user), state.fs);
          if (!node) return { output: `grep: ${fp}: No such file or directory`, isError: true };
          if (node.type === 'dir') return { output: `grep: ${fp}: Is a directory`, isError: true };
          const fileLines = (node.content || '').split('\n');
          fileLines.forEach((line, idx) => {
            const hit = ignoreCase ? line.toLowerCase().includes(pattern.toLowerCase()) : line.includes(pattern);
            if (invertMatch ? !hit : hit) {
              const prefix = fileArgs.length > 1 ? `${fp}:` : '';
              outLines.push(withNumbers ? `${prefix}${idx + 1}:${line}` : `${prefix}${line}`);
            }
          });
        }
        return { output: countOnly ? `${outLines.length}` : outLines.join('\n') };
      }

      case 'head':
      case 'tail': {
        let n = 10;
        const files: string[] = [];
        for (let i = 0; i < args.length; i++) {
          if (args[i] === '-n' && args[i + 1]) { n = parseInt(args[++i], 10) || 10; }
          else if (/^-\d+$/.test(args[i])) { n = parseInt(args[i].slice(1), 10) || 10; }
          else files.push(args[i]);
        }
        if (files.length === 0) return { output: `${cmd}: missing file operand`, isError: true };
        const node = findNodeIn(resolvePathWith(files[0], state.cwd, state.user), state.fs);
        if (!node || node.type === 'dir') return { output: `${cmd}: cannot open '${files[0]}'`, isError: true };
        const lines = (node.content || '').split('\n');
        return { output: cmd === 'head' ? lines.slice(0, n).join('\n') : lines.slice(Math.max(0, lines.length - n)).join('\n') };
      }

      case 'wc': {
        const files = args.filter(a => !a.startsWith('-'));
        if (files.length === 0) return { output: 'wc: missing file operand', isError: true };
        const node = findNodeIn(resolvePathWith(files[0], state.cwd, state.user), state.fs);
        if (!node || node.type === 'dir') return { output: `wc: ${files[0]}: invalid file`, isError: true };
        const txt = node.content || '';
        const l = txt ? txt.split('\n').length : 0;
        const w = txt.trim() ? txt.trim().split(/\s+/).length : 0;
        const c = txt.length;
        if (args.includes('-l')) return { output: `${l} ${files[0]}` };
        if (args.includes('-w')) return { output: `${w} ${files[0]}` };
        if (args.includes('-c')) return { output: `${c} ${files[0]}` };
        return { output: ` ${l}  ${w} ${c} ${files[0]}` };
      }

      case 'sort': {
        const files = args.filter(a => !a.startsWith('-'));
        if (files.length === 0) return { output: 'sort: missing file operand', isError: true };
        const node = findNodeIn(resolvePathWith(files[0], state.cwd, state.user), state.fs);
        if (!node || node.type === 'dir') return { output: `sort: ${files[0]}: No such file`, isError: true };
        const lines = (node.content || '').split('\n').sort();
        if (args.includes('-r')) lines.reverse();
        return { output: lines.join('\n') };
      }

      case 'echo':
      case 'printf':
        return { output: args.join(' ').replace(/\\n/g, '\n').replace(/\\t/g, '\t') };

      case 'mkdir': {
        const pFlag = args.some(a => a === '-p' || a === '-pv');
        const dirArgs = args.filter(a => !a.startsWith('-'));
        if (dirArgs.length === 0) return { output: 'mkdir: missing operand', isError: true };
        for (const dirArg of dirArgs) {
          const targetPath = resolvePathWith(dirArg, state.cwd, state.user);
          if (pFlag) {
            const ok = ensureDirRecursive(targetPath, state.fs, state.user);
            if (!ok) return { output: `mkdir: cannot create directory '${dirArg}': File exists`, isError: true };
          } else {
            const parentPath = targetPath.substring(0, targetPath.lastIndexOf('/')) || '/';
            const newDirName = targetPath.substring(targetPath.lastIndexOf('/') + 1);
            const parentNode = findNodeIn(parentPath, state.fs);
            if (!parentNode || parentNode.type !== 'dir') {
              return { output: `mkdir: cannot create directory '${dirArg}': No such file or directory`, isError: true };
            }
            if (!parentNode.children) parentNode.children = {};
            if (parentNode.children[newDirName]) {
              return { output: `mkdir: cannot create directory '${dirArg}': File exists`, isError: true };
            }
            parentNode.children[newDirName] = {
              name: newDirName,
              type: 'dir',
              permissions: 'drwxr-xr-x',
              owner: state.user,
              group: state.user,
              size: 4096,
              mtime: `Sep 29 ${timeLabel}`,
              children: {}
            };
          }
        }
        return { output: '' };
      }

      case 'touch': {
        if (args.length === 0) return { output: 'touch: missing file operand', isError: true };
        for (const fp of args.filter(a => !a.startsWith('-'))) {
          const targetPath = resolvePathWith(fp, state.cwd, state.user);
          const parentPath = targetPath.substring(0, targetPath.lastIndexOf('/')) || '/';
          const baseName = targetPath.substring(targetPath.lastIndexOf('/') + 1);
          const parentNode = findNodeIn(parentPath, state.fs);
          if (!parentNode || parentNode.type !== 'dir') {
            return { output: `touch: cannot touch '${fp}': No such file or directory`, isError: true };
          }
          if (!parentNode.children) parentNode.children = {};
          if (parentNode.children[baseName]) {
            parentNode.children[baseName].mtime = `Sep 29 ${timeLabel}`;
          } else {
            parentNode.children[baseName] = {
              name: baseName,
              type: 'file',
              permissions: '-rw-r--r--',
              owner: state.user,
              group: state.user,
              size: 0,
              content: '',
              mtime: `Sep 29 ${timeLabel}`
            };
          }
        }
        return { output: '' };
      }

      case 'cp': {
        const recursive = args.some(a => a === '-r' || a === '-R' || a === '-a');
        const paths = args.filter(a => !a.startsWith('-'));
        if (paths.length < 2) return { output: 'cp: missing destination file operand', isError: true };
        const srcPath = resolvePathWith(paths[0], state.cwd, state.user);
        const dstPath = resolvePathWith(paths[1], state.cwd, state.user);
        const srcNode = findNodeIn(srcPath, state.fs);
        if (!srcNode) return { output: `cp: cannot stat '${paths[0]}': No such file or directory`, isError: true };
        if (srcNode.type === 'dir' && !recursive) return { output: `cp: -r not specified; omitting directory '${paths[0]}'`, isError: true };

        const existingDst = findNodeIn(dstPath, state.fs);
        const copied = cloneNode(srcNode);
        if (existingDst && existingDst.type === 'dir') {
          if (!existingDst.children) existingDst.children = {};
          existingDst.children[copied.name] = copied;
        } else {
          const parentPath = dstPath.substring(0, dstPath.lastIndexOf('/')) || '/';
          const baseName = dstPath.substring(dstPath.lastIndexOf('/') + 1);
          const parentNode = findNodeIn(parentPath, state.fs);
          if (!parentNode || parentNode.type !== 'dir') return { output: `cp: cannot create '${paths[1]}': No such file or directory`, isError: true };
          copied.name = baseName;
          if (!parentNode.children) parentNode.children = {};
          parentNode.children[baseName] = copied;
        }
        return { output: '' };
      }

      case 'mv': {
        const paths = args.filter(a => !a.startsWith('-'));
        if (paths.length < 2) return { output: 'mv: missing destination file operand', isError: true };
        const srcPath = resolvePathWith(paths[0], state.cwd, state.user);
        const dstPath = resolvePathWith(paths[1], state.cwd, state.user);
        const srcNode = findNodeIn(srcPath, state.fs);
        if (!srcNode) return { output: `mv: cannot stat '${paths[0]}': No such file or directory`, isError: true };
        const srcParentPath = srcPath.substring(0, srcPath.lastIndexOf('/')) || '/';
        const srcBase = srcPath.substring(srcPath.lastIndexOf('/') + 1);
        const srcParent = findNodeIn(srcParentPath, state.fs);

        const existingDst = findNodeIn(dstPath, state.fs);
        const moved = cloneNode(srcNode);
        if (existingDst && existingDst.type === 'dir') {
          if (!existingDst.children) existingDst.children = {};
          existingDst.children[moved.name] = moved;
        } else {
          const parentPath = dstPath.substring(0, dstPath.lastIndexOf('/')) || '/';
          const baseName = dstPath.substring(dstPath.lastIndexOf('/') + 1);
          const parentNode = findNodeIn(parentPath, state.fs);
          if (!parentNode || parentNode.type !== 'dir') return { output: `mv: cannot move to '${paths[1]}': No such file or directory`, isError: true };
          moved.name = baseName;
          if (!parentNode.children) parentNode.children = {};
          parentNode.children[baseName] = moved;
        }
        if (srcParent?.children) delete srcParent.children[srcBase];
        return { output: '' };
      }

      case 'rm': {
        const recursive = args.some(a => a === '-r' || a === '-rf' || a === '-R' || a === '-fr');
        const force = args.some(a => a === '-f' || a === '-rf' || a === '-fr');
        const targetNames = args.filter(a => !a.startsWith('-'));
        if (targetNames.length === 0) return { output: 'rm: missing operand', isError: true };
        for (const tn of targetNames) {
          const target = resolvePathWith(tn, state.cwd, state.user);
          if (target === '/' || target === '/bin' || target === '/etc') {
            return { output: `rm: refusing to operate recursively on protected system path '${target}'`, isError: true };
          }
          const parentPath = target.substring(0, target.lastIndexOf('/')) || '/';
          const baseName = target.substring(target.lastIndexOf('/') + 1);
          const targetNode = findNodeIn(target, state.fs);
          if (!targetNode) {
            if (force) continue;
            return { output: `rm: cannot remove '${tn}': No such file or directory`, isError: true };
          }
          if (targetNode.type === 'dir' && !recursive) {
            return { output: `rm: cannot remove '${tn}': Is a directory`, isError: true };
          }
          const p = findNodeIn(parentPath, state.fs);
          if (p?.children) delete p.children[baseName];
        }
        return { output: '' };
      }

      case 'find': {
        const searchRoot = resolvePathWith(args[0] && !args[0].startsWith('-') ? args[0] : '.', state.cwd, state.user);
        const nameIdx = args.indexOf('-name');
        const pattern = nameIdx !== -1 && args[nameIdx + 1] ? args[nameIdx + 1].replace(/\*/g, '') : '';
        const rootNode = findNodeIn(searchRoot, state.fs);
        if (!rootNode) return { output: `find: '${args[0]}': No such file or directory`, isError: true };
        const results: string[] = [];
        const walk = (n: FileNode, currPath: string) => {
          if (!pattern || n.name.includes(pattern)) results.push(currPath);
          if (n.type === 'dir' && n.children) {
            for (const child of Object.values(n.children)) {
              walk(child, currPath === '/' ? `/${child.name}` : `${currPath}/${child.name}`);
            }
          }
        };
        walk(rootNode, searchRoot);
        return { output: results.join('\n') };
      }

      case 'tree': {
        const target = resolvePathWith(args[0] || '.', state.cwd, state.user);
        const node = findNodeIn(target, state.fs);
        if (!node) return { output: `tree: '${args[0] || '.'}': No such file or directory`, isError: true };
        const renderTree = (n: FileNode, prefix = ''): string[] => {
          const lines: string[] = [];
          const entries = Object.values(n.children || {});
          entries.forEach((e, idx) => {
            const isLast = idx === entries.length - 1;
            lines.push(`${prefix}${isLast ? '└── ' : '├── '}${e.name}${e.type === 'dir' ? '/' : ''}`);
            if (e.type === 'dir') {
              lines.push(...renderTree(e, prefix + (isLast ? '    ' : '│   ')));
            }
          });
          return lines;
        };
        return { output: [target, ...renderTree(node)].join('\n') };
      }

      case 'chmod': {
        if (args.length < 2) return { output: 'chmod: missing operand', isError: true };
        const mode = args[0];
        const targetPath = resolvePathWith(args[1], state.cwd, state.user);
        const node = findNodeIn(targetPath, state.fs);
        if (!node) return { output: `chmod: cannot access '${args[1]}': No such file or directory`, isError: true };
        node.permissions = applyChmodMode(node.permissions, mode);
        return { output: '' };
      }

      case 'chown': {
        if (args.length < 2) return { output: 'chown: missing operand', isError: true };
        if (state.user !== 'root') return { output: `chown: changing ownership of '${args[1]}': Operation not permitted`, isError: true };
        const [newOwner, newGroup] = args[0].split(':');
        const targetNode = findNodeIn(resolvePathWith(args[1], state.cwd, state.user), state.fs);
        if (!targetNode) return { output: `chown: cannot access '${args[1]}': No such file or directory`, isError: true };
        if (newOwner) targetNode.owner = newOwner;
        if (newGroup) targetNode.group = newGroup;
        return { output: '' };
      }

      case 'ps': {
        if (args.includes('aux') || args.includes('-ef')) {
          const header = 'USER       PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND';
          const rows = state.processes.map(p =>
            `${p.user.padEnd(8)} ${p.pid.toString().padStart(5)}  ${p.cpu.toFixed(1)}  ${p.mem.toFixed(1)} ${p.vsz.toString().padStart(6)} ${p.rss.toString().padStart(5)} ?        ${p.stat.padEnd(4)} 07:15   ${p.time.padStart(4)} ${p.command}`
          );
          return { output: [header, ...rows].join('\n') };
        }
        return { output: `  PID TTY          TIME CMD\n 1840 pts/0    00:00:01 bash\n 2410 pts/0    00:00:00 ps` };
      }

      case 'top':
      case 'htop': {
        return {
          output: `top - ${timeLabel}:10 up 4 days,  2:14,  1 user,  load average: 0.12, 0.08, 0.05
Tasks:  ${state.processes.length} total,   1 running,   ${Math.max(1, state.processes.length - 1)} sleeping,   0 stopped,   0 zombie
%Cpu(s):  2.4 us,  1.1 sy,  0.0 ni, 96.2 id,  0.2 wa,  0.0 hi,  0.1 si
MiB Mem :   8192.0 total,   5640.2 free,   2240.8 used,    311.0 buff/cache
MiB Swap:   2048.0 total,   2048.0 free,      0.0 used.   5720.5 avail Mem

  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
` + state.processes.slice(0, 6).map(p =>
            `${String(p.pid).padStart(5)} ${p.user.padEnd(9)} 20   0  ${String(p.vsz).padStart(6)} ${String(p.rss).padStart(6)}   8200 S   ${p.cpu.toFixed(1)}   ${p.mem.toFixed(1)}   0:${p.time} ${p.command.split(' ')[0]}`
          ).join('\n')
        };
      }

      case 'kill': {
        const cleanArgs = args.filter(a => !a.startsWith('-'));
        if (cleanArgs.length === 0) return { output: 'kill: usage: kill [-9] <pid>', isError: true };
        const pid = parseInt(cleanArgs[0], 10);
        if (isNaN(pid)) return { output: `kill: ${cleanArgs[0]}: invalid PID`, isError: true };
        const proc = state.processes.find(p => p.pid === pid);
        if (!proc) return { output: `kill: (${pid}) - No such process`, isError: true };
        if (proc.pid === 1) return { output: `kill: (${pid}) - Operation not permitted (init PID 1 protected)`, isError: true };
        state.processes = state.processes.filter(p => p.pid !== pid);
        return { output: `[SYSTEM]: Process ${pid} (${proc.command}) terminated.` };
      }

      case 'df': {
        return {
          output: `Filesystem     1K-blocks     Used Available Use% Mounted on
/dev/sda1       52428800 18874368  33554432  36% /
tmpfs            4194304        0   4194304   0% /dev/shm
tmpfs            1048576      128   1048448   1% /run
/dev/sda2        1048576   124928    923648  12% /boot`
        };
      }

      case 'free': {
        return {
          output: `               total        used        free      shared  buff/cache   available
Mem:            8192        2240        5640          32         312        5720
Swap:           2048           0        2048`
        };
      }

      case 'systemctl':
      case 'service': {
        const action = args[0];
        const serviceName = args[1] || 'nginx';
        if (action === 'list-units') {
          return {
            output: Object.entries(state.services)
              .map(([name, st]) => `  ${name}.service   loaded ${st === 'active' ? 'active running' : 'inactive dead'}   ${name} daemon`)
              .join('\n')
          };
        }
        if (action === 'status') {
          const isActive = state.services[serviceName] === 'active';
          return {
            output: `${isActive ? '●' : '○'} ${serviceName}.service - System Service Daemon
     Loaded: loaded (/lib/systemd/system/${serviceName}.service; enabled)
     Active: ${isActive ? 'active (running)' : 'inactive (dead)'} since Sun 2026-09-29 07:18:22 UTC
   Main PID: 1412 (${serviceName})
     Memory: 32.6M`
          };
        }
        if (action === 'restart' || action === 'start') {
          state.services[serviceName] = 'active';
          return { output: `[OK] Service '${serviceName}' ${action === 'start' ? 'started' : 'restarted'} successfully.` };
        }
        if (action === 'stop') {
          state.services[serviceName] = 'inactive';
          return { output: `[OK] Service '${serviceName}' stopped.` };
        }
        return { output: `systemctl: usage: systemctl [status|start|stop|restart|list-units] <service>` };
      }

      case 'ifconfig':
      case 'ip': {
        if (args[0] === 'route' || args[0] === 'r') {
          return {
            output: `default via 192.168.1.1 dev eth0 proto dhcp metric 100\n192.168.1.0/24 dev eth0 proto kernel scope link src 192.168.1.105 metric 100`
          };
        }
        return {
          output: `eth0: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500
        inet 192.168.1.105  netmask 255.255.255.0  broadcast 192.168.1.255
        inet6 fe80::5054:ff:fe12:3456/64  scopeid 0x20<link>
        ether 52:54:00:12:34:56  txqueuelen 1000  (Ethernet)
        RX packets 145902  bytes 128491024 (128.4 MB)
        TX packets 98402   bytes 89201402 (89.2 MB)

lo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536
        inet 127.0.0.1  netmask 255.0.0.0
        inet6 ::1/128  scopeid 0x10<host>
        loop  txqueuelen 1000  (Local Loopback)`
        };
      }

      case 'ss':
      case 'netstat': {
        return {
          output: `Netid  State   Recv-Q  Send-Q   Local Address:Port    Peer Address:Port  Process
tcp    LISTEN  0       511      0.0.0.0:80             0.0.0.0:*          users:(("nginx",pid=1412,fd=6))
tcp    LISTEN  0       128      0.0.0.0:22             0.0.0.0:*          users:(("sshd",pid=910,fd=3))
tcp    LISTEN  0       128         [::]:80                [::]:*          users:(("nginx",pid=1412,fd=7))`
        };
      }

      case 'curl': {
        const url = args.find(a => !a.startsWith('-')) || 'http://localhost';
        if (url.includes('localhost') || url.includes('127.0.0.1') || url.includes('joshnet.internal')) {
          if (state.services.nginx !== 'active') {
            return { output: `curl: (7) Failed to connect to ${url}: Connection refused`, isError: true };
          }
          const idxFile = findNodeIn('/var/www/html/index.html', state.fs);
          return { output: idxFile?.content || '<h1>200 OK</h1>' };
        }
        return { output: `HTTP/1.1 200 OK\nServer: joshnet-gateway\nContent-Type: text/html; charset=UTF-8\n\n<!doctype html><html><body>Reachable endpoint: ${url}</body></html>` };
      }

      case 'ping': {
        const cleanHosts = args.filter(a => !a.startsWith('-') && !/^\d+$/.test(a));
        const host = cleanHosts[0] || '8.8.8.8';
        return {
          output: `PING ${host} (${host}) 56(84) bytes of data.
64 bytes from ${host}: icmp_seq=1 ttl=118 time=12.4 ms
64 bytes from ${host}: icmp_seq=2 ttl=118 time=11.8 ms
64 bytes from ${host}: icmp_seq=3 ttl=118 time=13.1 ms
64 bytes from ${host}: icmp_seq=4 ttl=118 time=12.0 ms

--- ${host} ping statistics ---
4 packets transmitted, 4 received, 0% packet loss, time 3004ms
rtt min/avg/max/mdev = 11.821/12.332/13.104/0.490 ms`
        };
      }

      case 'dig':
      case 'nslookup': {
        const host = args[0] || 'joshnet.internal';
        return {
          output: `Server:\t\t192.168.1.100\nAddress:\t192.168.1.100#53\n\nName:\t${host}\nAddress: 192.168.1.105`
        };
      }

      case 'apt':
      case 'apt-get': {
        const sub = args[0];
        if (sub === 'update') {
          return {
            output: `Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease
Get:2 http://archive.ubuntu.com/ubuntu noble-updates InRelease [126 kB]
Reading package lists... Done
All ${state.packages.length} packages are up to date.`
          };
        }
        if (sub === 'install') {
          const pkg = args.find(a => a !== 'install' && !a.startsWith('-'));
          if (!pkg) return { output: 'apt: missing package name', isError: true };
          if (state.user !== 'root') {
            return { output: 'E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Are you root? Try: sudo apt install ' + pkg, isError: true };
          }
          if (!state.packages.includes(pkg)) state.packages.push(pkg);
          return { output: `Reading package lists... Done\nUnpacking ${pkg} (amd64)...\nSetting up ${pkg} ... Done.` };
        }
        if (sub === 'list') {
          return { output: state.packages.map(p => `${p}/noble,now amd64 [installed]`).join('\n') };
        }
        return { output: 'apt: usage: apt [update | install <pkg> | list]' };
      }

      case 'sudo': {
        if (args.length === 0) return { output: 'usage: sudo <command>' };
        if (args[0] === '-s' || args[0] === 'su' || args[0] === '-i') {
          state.user = 'root';
          state.env.USER = 'root';
          return { output: '[sudo]: root shell opened.' };
        }
        const prevUser = state.user;
        state.user = 'root';
        const res = await executeAtomicCommand(args.join(' '), state);
        state.user = prevUser;
        return res;
      }

      case 'su':
        state.user = 'root';
        state.env.USER = 'root';
        return { output: 'Switched to root.' };

      case 'exit':
        if (state.user === 'root') {
          state.user = 'student';
          state.env.USER = 'student';
          return { output: 'exit: returned to student shell' };
        }
        return { output: 'Active web session cannot exit. Type clear to reset output.' };

      case 'gcc':
      case 'g++':
      case 'cc': {
        if (args.length === 0) return { output: `${cmd}: fatal error: no input files\ncompilation terminated.`, isError: true };
        if (args.includes('--version') || args.includes('-v')) {
          return { output: `${cmd} (Debian 12.2.0) 12.2.0\nCopyright (C) 2022 Free Software Foundation, Inc.` };
        }
        let outputBin = 'a.out';
        const oIdx = args.indexOf('-o');
        if (oIdx !== -1 && args[oIdx + 1]) outputBin = args[oIdx + 1];
        const sourceFile = args.find(a => a.endsWith('.c') || a.endsWith('.cpp') || a.endsWith('.cc') || (!a.startsWith('-') && a !== outputBin));
        if (!sourceFile) return { output: `${cmd}: fatal error: no input source file specified.`, isError: true };
        const fileNode = findNodeIn(resolvePathWith(sourceFile, state.cwd, state.user), state.fs);
        if (!fileNode || fileNode.type === 'dir') {
          return { output: `${cmd}: error: ${sourceFile}: No such file or directory\ncompilation terminated.`, isError: true };
        }

        const sourceCode = fileNode.content || '';
        const lang: 'c' | 'cpp' = cmd === 'g++' || sourceFile.endsWith('.cpp') ? 'cpp' : 'c';
        try {
          const resp = await fetch('/api/c/compile-and-run', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: sourceCode, language: lang })
          });
          const data = await resp.json();
          if (data.stage === 'compilation' && !data.success) {
            return { output: data.compilerOutput || data.stderr || 'Compilation failed.', isError: true };
          }
          const outPath = resolvePathWith(outputBin, state.cwd, state.user);
          const outParentPath = outPath.substring(0, outPath.lastIndexOf('/')) || '/';
          const outName = outPath.substring(outPath.lastIndexOf('/') + 1);
          const outParent = findNodeIn(outParentPath, state.fs);
          if (outParent && outParent.type === 'dir') {
            if (!outParent.children) outParent.children = {};
            outParent.children[outName] = {
              name: outName,
              type: 'file',
              permissions: '-rwxr-xr-x',
              owner: state.user,
              group: state.user,
              size: 16840,
              mtime: `Sep 29 ${timeLabel}`,
              content: data.stdout || '',
              compiledC: {
                code: sourceCode,
                language: lang,
                stdout: data.stdout || '',
                stderr: data.stderr || '',
                exitCode: data.exitCode ?? 0
              }
            };
          }
          const warnText = data.compilerOutput ? `${data.compilerOutput.trim()}\n` : '';
          return { output: `${warnText}[${cmd.toUpperCase()}]: Compiled '${sourceFile}' -> '${outputBin}' (ELF x86_64). Run ./${outputBin}` };
        } catch (err: any) {
          return { output: `${cmd}: compiler service unavailable (${err.message})`, isError: true };
        }
      }

      case 'python3':
      case 'python': {
        if (args.length === 0) {
          return { output: `Python 3.11.2 (JoshNet Runtime)\nRun a file: python3 health_check.py   or inline: python3 -c "print(2+2)"` };
        }
        if (args.includes('--version') || args.includes('-V')) {
          return { output: 'Python 3.11.2' };
        }
        let scriptCode = '';
        let scriptArgs = '';
        if (args[0] === '-c' && args[1]) {
          scriptCode = args.slice(1).join(' ');
        } else {
          const scriptPath = resolvePathWith(args[0], state.cwd, state.user);
          const node = findNodeIn(scriptPath, state.fs);
          if (!node) return { output: `python3: can't open file '${args[0]}': [Errno 2] No such file or directory`, isError: true };
          if (node.type === 'dir') return { output: `python3: error: '${args[0]}' is a directory`, isError: true };
          scriptCode = node.content || '';
          scriptArgs = args.slice(1).join(' ');
        }
        try {
          const resp = await fetch('/api/python/run', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: scriptCode, args: scriptArgs })
          });
          const data = await resp.json();
          const outParts = [data.stdout, data.stderr].filter(Boolean);
          return { output: outParts.join('\n'), isError: data.exitCode !== 0 };
        } catch (err: any) {
          return { output: `python3 runtime error: ${err.message}`, isError: true };
        }
      }

      case 'bash':
      case 'sh': {
        if (args.length === 0) return { output: '' };
        const scriptPath = resolvePathWith(args[0], state.cwd, state.user);
        const node = findNodeIn(scriptPath, state.fs);
        if (!node || node.type === 'dir') return { output: `bash: ${args[0]}: No such file or directory`, isError: true };
        return await executeBashScript(node.content || '', state);
      }

      case 'make':
        return { output: "make: Nothing to be done for 'all'. Targets are up to date." };

      case 'neofetch': {
        return {
          output: `       _,met$$$$$gg.          ${state.user}@joshnet-srv01
    ,g$$$$$$$$$$$$$$$P.       ----------------------
  ,g$$P"        """Y$$.".     OS: Ubuntu 24.04.1 LTS x86_64
 ,$$P'              \`$$$.    Host: JoshNet Cloud Node
',$$P       ,ggs.     \`$$b:  Kernel: 6.8.0-31-generic
\`d$$'     ,$P"'   .    $$$   Uptime: 4 days, 2 hours, 14 mins
 $$P      d$'     ,    $$P    Packages: ${state.packages.length} (dpkg)
 $$:      $$.   -    ,d$$'    Shell: bash 5.2.21
 $$;      Y$b._   _,d$P'      Terminal: xterm-256color
 Y$$.    \`."Y$$$$P"'          CPU: AMD EPYC 7763 (4) @ 2.800GHz
  \`$$b      "-.__             Memory: 2240MiB / 8192MiB (27%)
   \`Y$$                       Disk (/): 18G / 50G (36%)`
        };
      }

      case 'nano': {
        const filePath = resolvePathWith(args[0] || 'untitled.txt', state.cwd, state.user);
        const node = findNodeIn(filePath, state.fs);
        state.openedNano = {
          path: filePath,
          name: args[0] || 'untitled.txt',
          content: node?.content || ''
        };
        return { output: `[NANO]: Opened editor for ${args[0] || 'untitled.txt'}` };
      }

      default: {
        // Support invoking executables inside cwd or absolute path (e.g. ./backup.sh, ./main, /home/student/backup.sh)
        if (cmd.startsWith('./') || cmd.startsWith('/') || cmd.endsWith('.sh') || cmd.endsWith('.out')) {
          const targetPath = resolvePathWith(cmd, state.cwd, state.user);
          const node = findNodeIn(targetPath, state.fs);
          if (!node) return { output: `bash: ${cmd}: No such file or directory`, isError: true };
          if (node.type === 'dir') return { output: `bash: ${cmd}: Is a directory`, isError: true };
          if (!node.permissions.includes('x')) {
            return { output: `bash: ${cmd}: Permission denied (run 'chmod +x ${node.name}' first)`, isError: true };
          }
          if (node.compiledC) {
            const combined = [node.compiledC.stdout, node.compiledC.stderr].filter(Boolean).join('\n');
            return { output: combined || '(Binary finished with exit code 0)', isError: node.compiledC.exitCode !== 0 };
          }
          if (cmd.endsWith('.py') || (node.content || '').startsWith('#!/usr/bin/env python')) {
            const resp = await fetch('/api/python/run', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ code: node.content || '' })
            });
            const data = await resp.json();
            return { output: [data.stdout, data.stderr].filter(Boolean).join('\n'), isError: data.exitCode !== 0 };
          }
          return await executeBashScript(node.content || '', state);
        }

        return { output: `bash: ${cmd}: command not found. Type 'help' to view available commands.`, isError: true };
      }
    }
  };

  const executeBashScript = async (scriptText: string, state: VirtualState): Promise<{ output: string; isError?: boolean }> => {
    const lines = scriptText.split('\n');
    const outputs: string[] = [];
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const res = await runSegmentWithPipesAndRedirect(line, state);
      if (res.output) outputs.push(res.output);
      if (res.isError) return { output: outputs.join('\n'), isError: true };
    }
    return { output: outputs.join('\n') };
  };

  const runSegmentWithPipesAndRedirect = async (segment: string, state: VirtualState): Promise<{ output: string; isError?: boolean }> => {
    const redir = splitTopLevelRedirection(segment);
    if (redir) {
      if (!redir.cmdPart || !redir.filePart) {
        return { output: 'bash: syntax error near unexpected token `>`', isError: true };
      }
      const leftRes = await runPipeChain(redir.cmdPart, state);
      if (leftRes.isError) return leftRes;
      const targetFilePath = resolvePathWith(expandVariables(redir.filePart, state.env), state.cwd, state.user);
      const parentPath = targetFilePath.substring(0, targetFilePath.lastIndexOf('/')) || '/';
      const fileName = targetFilePath.substring(targetFilePath.lastIndexOf('/') + 1);
      const parentNode = findNodeIn(parentPath, state.fs);
      if (!parentNode || parentNode.type !== 'dir') {
        return { output: `bash: ${redir.filePart}: No such file or directory`, isError: true };
      }
      if (!parentNode.children) parentNode.children = {};
      const existing = parentNode.children[fileName];
      const textToWrite = leftRes.output;
      if (existing) {
        existing.content = redir.append ? ((existing.content ? existing.content + '\n' : '') + textToWrite) : textToWrite;
        existing.size = existing.content.length;
        existing.mtime = `Sep 29 ${new Date().toTimeString().slice(0, 5)}`;
      } else {
        parentNode.children[fileName] = {
          name: fileName,
          type: 'file',
          permissions: '-rw-r--r--',
          owner: state.user,
          group: state.user,
          size: textToWrite.length,
          mtime: `Sep 29 ${new Date().toTimeString().slice(0, 5)}`,
          content: textToWrite
        };
      }
      return { output: '' };
    }
    return await runPipeChain(segment, state);
  };

  const runPipeChain = async (expr: string, state: VirtualState): Promise<{ output: string; isError?: boolean }> => {
    const pipeline = splitTopLevelPipes(expr);
    if (pipeline.length <= 1) {
      return await executeAtomicCommand(expr, state);
    }
    let intermediate = await executeAtomicCommand(pipeline[0], state);
    if (intermediate.isError) return intermediate;
    let buf = intermediate.output;
    for (let i = 1; i < pipeline.length; i++) {
      const res = runPipeFilter(pipeline[i], buf);
      if (res.isError) return res;
      buf = res.output;
    }
    return { output: buf };
  };

  const checkScenarioGoals = (cmd: string) => {
    const c = cmd.toLowerCase();
    if (c.includes('access.log') && c.includes('grep 404')) {
      setScenarioCompleted(prev => ({ ...prev, log_forensics: true }));
    }
    if (c.includes('chmod +x') && c.includes('backup.sh')) {
      setScenarioCompleted(prev => ({ ...prev, chmod_lab: true }));
    }
    if (c.includes('systemctl status nginx') || c.includes('systemctl restart nginx')) {
      setScenarioCompleted(prev => ({ ...prev, service_mgmt: true }));
    }
    if (c.includes('ps aux') || c.includes('top')) {
      setScenarioCompleted(prev => ({ ...prev, process_mgmt: true }));
    }
    if (c.includes('pwd') && c.includes('cd')) {
      setScenarioCompleted(prev => ({ ...prev, navigation: true }));
    }
    if (c.includes('gcc') && c.includes('main.c')) {
      setScenarioCompleted(prev => ({ ...prev, c_build: true }));
    }
  };

  // Master Shell Execution Entrypoint (supports &&, ||, ;, |, >, >>, and live C/Python)
  const executeCommandLine = async (cmdLine: string) => {
    const trimmed = cmdLine.trim();
    if (!trimmed) return;

    const updatedCommands = [...enteredCommands, trimmed];
    setEnteredCommands(updatedCommands);
    setCommandHistoryIndex(-1);
    setIsExecuting(true);

    const startUser = currentUser;
    const startCwd = cwd;

    const workingState: VirtualState = {
      fs: cloneNode(fs),
      cwd,
      user: currentUser,
      env: { ...envVars },
      processes: [...processes],
      packages: [...installedPackages],
      services: { ...servicesStatus },
      enteredCommands: updatedCommands,
      openedNano: null,
      cleared: false
    };

    const chains = splitTopLevelChains(trimmed);
    const collectedOutputs: string[] = [];
    let lastError = false;

    for (let i = 0; i < chains.length; i++) {
      const { segment, op } = chains[i];
      const res = await runSegmentWithPipesAndRedirect(segment, workingState);
      if (res.output) collectedOutputs.push(res.output);
      lastError = Boolean(res.isError);

      if (op === '&&' && lastError) break;
      if (op === '||' && !lastError) break;
    }

    setFs(workingState.fs);
    setCwd(workingState.cwd);
    setCurrentUser(workingState.user);
    setEnvVars(workingState.env);
    setProcesses(workingState.processes);
    setInstalledPackages(workingState.packages);
    setServicesStatus(workingState.services);
    if (workingState.openedNano) setEditingFile(workingState.openedNano);

    if (workingState.cleared) {
      setHistory([]);
    } else {
      setHistory(prev => [
        ...prev,
        {
          id: `cmd-${Date.now()}-${Math.random()}`,
          command: trimmed,
          output: collectedOutputs.join('\n'),
          user: startUser,
          cwd: startCwd,
          timestamp: new Date().toLocaleTimeString(),
          isError: lastError
        }
      ]);
    }

    checkScenarioGoals(trimmed);
    setIsExecuting(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !isExecuting) {
      executeCommandLine(commandInput);
      setCommandInput('');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (enteredCommands.length === 0) return;
      const nextIndex = commandHistoryIndex === -1 ? enteredCommands.length - 1 : Math.max(0, commandHistoryIndex - 1);
      setCommandHistoryIndex(nextIndex);
      setCommandInput(enteredCommands[nextIndex] || '');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (enteredCommands.length === 0 || commandHistoryIndex === -1) return;
      const nextIndex = commandHistoryIndex + 1;
      if (nextIndex >= enteredCommands.length) {
        setCommandHistoryIndex(-1);
        setCommandInput('');
      } else {
        setCommandHistoryIndex(nextIndex);
        setCommandInput(enteredCommands[nextIndex] || '');
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const tokens = commandInput.split(' ');
      const lastToken = tokens[tokens.length - 1];
      if (tokens.length === 1) {
        const availableCmds = ['ls', 'cd', 'pwd', 'cat', 'mkdir', 'touch', 'rm', 'cp', 'mv', 'grep', 'head', 'tail', 'wc', 'sort', 'find', 'ps', 'top', 'df', 'free', 'ip', 'ss', 'curl', 'ping', 'systemctl', 'gcc', 'python3', 'bash', 'neofetch', 'chmod', 'nano', 'clear', 'help'];
        const matched = availableCmds.find(c => c.startsWith(lastToken));
        if (matched) setCommandInput(matched + ' ');
      } else {
        const currentNode = findNodeIn(cwd, fs);
        if (currentNode?.children) {
          const files = Object.keys(currentNode.children);
          const matched = files.find(f => f.startsWith(lastToken));
          if (matched) {
            tokens[tokens.length - 1] = matched;
            setCommandInput(tokens.join(' '));
          }
        }
      }
    }
  };

  const handleResetOS = () => {
    setFs(createDefaultFilesystem());
    setCwd('/home/student');
    setCurrentUser('student');
    setProcesses(INITIAL_PROCESSES);
    setInstalledPackages(INITIAL_PACKAGES);
    setServicesStatus({ nginx: 'active', sshd: 'active', cron: 'active', mysql: 'inactive' });
    setHistory([
      {
        id: `reset-${Date.now()}`,
        command: 'reboot --reset-fs',
        output: 'System reset completed. Ubuntu 24.04 virtual filesystem reloaded.',
        user: 'system',
        cwd: '/home/student',
        timestamp: new Date().toLocaleTimeString()
      }
    ]);
  };

  const saveNanoFile = () => {
    if (!editingFile) return;
    const target = resolvePathWith(editingFile.path, cwd, currentUser);
    const parentPath = target.substring(0, target.lastIndexOf('/')) || '/';
    const baseName = target.substring(target.lastIndexOf('/') + 1);
    const cloned = cloneNode(fs);
    const p = findNodeIn(parentPath, cloned);
    if (p && p.type === 'dir') {
      if (!p.children) p.children = {};
      if (p.children[baseName]) {
        p.children[baseName].content = editingFile.content;
        p.children[baseName].size = editingFile.content.length;
        p.children[baseName].mtime = `Sep 29 ${new Date().toTimeString().slice(0, 5)}`;
      } else {
        p.children[baseName] = {
          name: baseName,
          type: 'file',
          permissions: '-rw-r--r--',
          owner: currentUser,
          group: currentUser,
          size: editingFile.content.length,
          mtime: `Sep 29 ${new Date().toTimeString().slice(0, 5)}`,
          content: editingFile.content
        };
      }
      setFs(cloned);
    }
    setHistory(prev => [
      ...prev,
      {
        id: `save-${Date.now()}`,
        command: `nano ${editingFile.name}`,
        output: `[NANO]: Saved '${editingFile.name}' (${editingFile.content.length} bytes).`,
        user: currentUser,
        cwd,
        timestamp: new Date().toLocaleTimeString()
      }
    ]);
    setEditingFile(null);
  };

  const promptSymbol = currentUser === 'root' ? '#' : '$';
  const displayCwd = cwd.replace('/home/student', '~');

  return (
    <div className={`rounded-xl border transition-all overflow-hidden flex flex-col ${
      isFullscreen ? 'fixed inset-4 z-50 shadow-2xl' : 'w-full'
    } ${
      darkMode ? 'bg-[#0B1117] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-sm'
    }`}>
      {/* Studio Title & Segmented Control Bar */}
      <div className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-3 ${
        darkMode ? 'bg-[#111822] border-slate-800' : 'bg-slate-50 border-slate-200'
      }`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className={`p-2 rounded-lg shrink-0 ${darkMode ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-700'}`}>
            <Terminal className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className={`font-display text-sm font-bold truncate ${darkMode ? 'text-slate-100' : 'text-slate-900'}`}>
              Ubuntu Linux Workbench
            </h2>
            <div className={`flex items-center gap-2 text-xs tabular-nums ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              <span>Ubuntu 24.04 LTS</span>
              <span aria-hidden="true">·</span>
              <span>x86_64</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">joshnet-srv01</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div
            role="tablist"
            aria-label="Linux simulator views"
            className={`flex items-center p-1 rounded-lg border text-xs font-medium ${
              darkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'
            }`}
          >
            {([
              { id: 'terminal', label: 'Terminal' },
              { id: 'files', label: 'Filesystem' },
              { id: 'processes', label: `Processes (${processes.length})` },
              { id: 'scenarios', label: 'Guided Labs' },
              { id: 'notes', label: 'Course Notes' }
            ] as const).map(tab => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={viewTab === tab.id}
                onClick={() => setViewTab(tab.id)}
                className={`px-3 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewTab === tab.id
                    ? (darkMode ? 'bg-slate-800 text-emerald-300 font-semibold' : 'bg-white text-slate-900 font-semibold shadow-xs')
                    : (darkMode ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className={`p-2 rounded-lg border transition-colors cursor-pointer shrink-0 ${
              darkMode ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white' : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={handleResetOS}
            aria-label="Reset virtual filesystem"
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              darkMode ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-amber-300' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Linux Simulator"
              className="p-2 rounded-lg bg-red-500/10 border border-red-500/30 text-red-500 hover:bg-red-500/20 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Quick Command Strip */}
      <div className={`px-4 py-2 border-b flex items-center justify-between gap-4 overflow-x-auto scrollbar-thin text-xs ${
        darkMode ? 'bg-[#0E151E] border-slate-800/80' : 'bg-slate-100/70 border-slate-200'
      }`}>
        <div className="flex items-center gap-1.5 font-mono shrink-0">
          <span className={`text-[11px] font-sans font-medium mr-1 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
            Quick Run:
          </span>
          {[
            { label: 'ls -la', cmd: 'ls -la' },
            { label: 'ps aux', cmd: 'ps aux' },
            { label: 'ip addr', cmd: 'ip addr' },
            { label: 'df -h', cmd: 'df -h' },
            { label: './backup.sh', cmd: './backup.sh' },
            { label: 'python3 health_check.py', cmd: 'python3 health_check.py' },
            { label: 'gcc main.c -o main && ./main', cmd: 'gcc main.c -o main && ./main' },
            { label: 'systemctl status nginx', cmd: 'systemctl status nginx' },
            { label: 'neofetch', cmd: 'neofetch' }
          ].map(btn => (
            <button
              key={btn.cmd}
              type="button"
              onClick={() => {
                executeCommandLine(btn.cmd);
                setViewTab('terminal');
              }}
              className={`px-2.5 py-1 rounded-md border text-[11px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                darkMode
                  ? 'bg-slate-900 border-slate-800 text-slate-300 hover:border-emerald-500/40 hover:text-emerald-300'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-500/50 hover:text-emerald-700'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className={`flex items-center gap-2 text-[11px] font-mono shrink-0 ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
          <span>{currentUser}</span>
          <span aria-hidden="true">·</span>
          <span className={darkMode ? 'text-cyan-400' : 'text-cyan-700 font-semibold'}>{displayCwd}</span>
        </div>
      </div>

      {/* Main Viewport Stage */}
      <div className="flex-1 min-h-[480px] max-h-[640px] flex flex-col overflow-hidden bg-[#080C12] text-slate-100">
        {viewTab === 'terminal' && (
          <div
            onClick={() => inputRef.current?.focus()}
            className="flex-1 p-4 sm:p-5 font-mono text-xs overflow-y-auto space-y-3 cursor-text scrollbar-thin"
          >
            {history.map(item => (
              <div key={item.id} className="space-y-1">
                {item.command && (
                  <div className="flex flex-wrap items-center gap-1.5 text-slate-400">
                    <span className="text-emerald-400 font-semibold">{item.user}@joshnet-srv01</span>
                    <span className="text-slate-600">:</span>
                    <span className="text-cyan-400 font-semibold">{item.cwd.replace('/home/student', '~')}</span>
                    <span className="text-emerald-400 font-semibold">{item.user === 'root' ? '#' : '$'}</span>
                    <span className="text-slate-100">{item.command}</span>
                  </div>
                )}
                {item.output && (
                  <pre className={`whitespace-pre-wrap leading-relaxed pl-2 ${
                    item.isError ? 'text-red-400' : 'text-slate-300'
                  }`}>
                    {item.output}
                  </pre>
                )}
              </div>
            ))}

            {/* Active Command Line */}
            <div className="flex items-center gap-1.5 pt-1">
              <span className="text-emerald-400 font-semibold shrink-0">{currentUser}@joshnet-srv01</span>
              <span className="text-slate-600 shrink-0">:</span>
              <span className="text-cyan-400 font-semibold shrink-0">{displayCwd}</span>
              <span className="text-emerald-400 font-semibold shrink-0">{promptSymbol}</span>
              <input
                ref={inputRef}
                type="text"
                aria-label="Linux command input"
                disabled={isExecuting}
                value={commandInput}
                onChange={e => setCommandInput(e.target.value)}
                onKeyDown={handleKeyDown}
                className="flex-1 bg-transparent text-white focus:outline-none font-mono text-xs caret-emerald-400 min-w-0"
                placeholder={isExecuting ? 'Executing command...' : 'Type a Linux command (ls, cd, grep, gcc, python3, help)...'}
                autoFocus
                spellCheck={false}
              />
            </div>
            <div ref={terminalEndRef} />
          </div>
        )}

        {viewTab === 'files' && (
          <div className="p-5 flex-1 overflow-y-auto font-mono text-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Folder className="w-4 h-4 text-cyan-400" />
                <span className="font-semibold text-slate-100">Linux Filesystem Explorer</span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newItemName}
                  onChange={e => setNewItemName(e.target.value)}
                  placeholder="new_file.c or folder"
                  className="px-2.5 py-1 rounded-md bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newItemName.trim()) return;
                    const name = newItemName.trim();
                    executeCommandLine(`touch "${name}"`);
                    setNewItemName('');
                  }}
                  className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-sans font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3 h-3" /> File
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!newItemName.trim()) return;
                    const name = newItemName.trim();
                    executeCommandLine(`mkdir -p "${name}"`);
                    setNewItemName('');
                  }}
                  className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-sans font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3 h-3" /> Folder
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="col-span-1 p-3 rounded-lg bg-[#0D131D] border border-slate-800 space-y-1.5 max-h-[380px] overflow-y-auto">
                <span className="text-[11px] font-sans font-semibold text-slate-400 block mb-2">Quick Directories</span>
                {['/', '/bin', '/etc', '/etc/nginx', '/var/log', '/var/log/nginx', '/var/www/html', '/home/student', '/home/student/projects', '/tmp'].map(dirPath => (
                  <button
                    key={dirPath}
                    type="button"
                    onClick={() => setCwd(dirPath)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-md flex items-center justify-between transition-colors cursor-pointer ${
                      cwd === dirPath ? 'bg-cyan-500/15 text-cyan-300 font-semibold' : 'hover:bg-slate-800/70 text-slate-300'
                    }`}
                  >
                    <span className="truncate">{dirPath}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  </button>
                ))}
              </div>

              <div className="col-span-2 p-4 rounded-lg bg-[#0D131D] border border-slate-800 space-y-3 max-h-[380px] overflow-y-auto">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {cwd !== '/' && (
                      <button
                        type="button"
                        onClick={() => setCwd(resolvePathWith('..', cwd, currentUser))}
                        className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                        title="Parent Directory"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <span className="text-xs font-semibold text-slate-200">{cwd}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setViewTab('terminal');
                      executeCommandLine(`ls -la ${cwd}`);
                    }}
                    className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-[11px] font-sans text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Inspect in Terminal
                  </button>
                </div>

                <div className="space-y-1">
                  {Object.values(findNodeIn(cwd, fs)?.children || {}).map(item => (
                    <div
                      key={item.name}
                      className="p-2 rounded-md hover:bg-slate-800/60 border border-transparent hover:border-slate-800 flex items-center justify-between transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (item.type === 'dir') {
                            setCwd(resolvePathWith(item.name, cwd, currentUser));
                          } else {
                            setEditingFile({
                              path: cwd === '/' ? `/${item.name}` : `${cwd}/${item.name}`,
                              name: item.name,
                              content: item.content || ''
                            });
                          }
                        }}
                        className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                      >
                        {item.type === 'dir' ? (
                          <Folder className="w-4 h-4 text-cyan-400 shrink-0" />
                        ) : (
                          <File className="w-4 h-4 text-emerald-400 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-200 truncate">{item.name}</p>
                          <p className="text-[11px] text-slate-500">{item.permissions} · {item.owner}:{item.group}</p>
                        </div>
                      </button>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-[11px] text-slate-500 tabular-nums">{item.size} B</span>
                        {cwd.startsWith('/home') || cwd.startsWith('/tmp') ? (
                          <button
                            type="button"
                            onClick={() => executeCommandLine(`rm -rf "${item.name}"`)}
                            aria-label={`Delete ${item.name}`}
                            className="p-1 text-slate-500 hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {viewTab === 'processes' && (
          <div className="p-5 flex-1 overflow-y-auto font-mono text-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-400" />
                <span className="font-semibold text-slate-100">Active Linux Processes</span>
              </div>
              <span className="text-xs text-slate-400 tabular-nums">{processes.length} active</span>
            </div>

            <div className="rounded-lg border border-slate-800 overflow-hidden bg-[#0D131D]">
              <table className="w-full text-left border-collapse tabular-nums">
                <thead>
                  <tr className="bg-slate-900/90 text-[11px] text-slate-400 border-b border-slate-800">
                    <th className="p-2.5 font-semibold">PID</th>
                    <th className="p-2.5 font-semibold">User</th>
                    <th className="p-2.5 font-semibold">CPU %</th>
                    <th className="p-2.5 font-semibold">Mem %</th>
                    <th className="p-2.5 font-semibold">Command</th>
                    <th className="p-2.5 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-xs">
                  {processes.map(p => (
                    <tr key={p.pid} className="hover:bg-slate-800/40">
                      <td className="p-2.5 font-semibold text-cyan-400">{p.pid}</td>
                      <td className="p-2.5 text-slate-300">{p.user}</td>
                      <td className="p-2.5 text-slate-400">{p.cpu.toFixed(1)}%</td>
                      <td className="p-2.5 text-slate-400">{p.mem.toFixed(1)}%</td>
                      <td className="p-2.5 text-emerald-300 truncate max-w-[240px]">{p.command}</td>
                      <td className="p-2.5 text-right">
                        {p.pid !== 1 ? (
                          <button
                            type="button"
                            onClick={() => {
                              executeCommandLine(`kill ${p.pid}`);
                              setViewTab('terminal');
                            }}
                            className="px-2.5 py-1 rounded text-[11px] font-semibold bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 cursor-pointer"
                          >
                            Terminate
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-500">System Init</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {viewTab === 'scenarios' && (
          <div className="p-5 flex-1 overflow-y-auto space-y-4 font-sans">
            <div>
              <h3 className="font-display font-bold text-base text-slate-100">Guided Linux Lab Missions</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Execute multi-step command pipelines, log audits, permission controls, and native GCC builds.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {[
                {
                  id: 'navigation',
                  title: '1. Filesystem Navigation & Audit',
                  desc: 'Navigate to /var/log, inspect current path, and list files with chained commands.',
                  cmd: 'cd /var/log && pwd && ls -la'
                },
                {
                  id: 'log_forensics',
                  title: '2. Nginx Access Log Forensics',
                  desc: 'Filter 404 client error requests from Nginx logs using grep pipelines.',
                  cmd: 'cat /var/log/nginx/access.log | grep 404'
                },
                {
                  id: 'chmod_lab',
                  title: '3. Script Permissions & Execution',
                  desc: 'Ensure backup.sh is executable and execute the bash backup workflow.',
                  cmd: 'chmod +x /home/student/backup.sh && /home/student/backup.sh'
                },
                {
                  id: 'service_mgmt',
                  title: '4. Systemd Service Control',
                  desc: 'Verify Nginx service daemon health via systemctl.',
                  cmd: 'systemctl status nginx'
                },
                {
                  id: 'c_build',
                  title: '5. Native GCC Compilation in Terminal',
                  desc: 'Compile main.c into an ELF binary using GCC and execute it.',
                  cmd: 'gcc /home/student/main.c -o /home/student/main && /home/student/main'
                },
                {
                  id: 'process_mgmt',
                  title: '6. Process & Hardware Telemetry',
                  desc: 'Inspect running daemons and system specifications.',
                  cmd: 'ps aux && neofetch'
                }
              ].map(scenario => {
                const isDone = scenarioCompleted[scenario.id];
                return (
                  <div
                    key={scenario.id}
                    className={`p-4 rounded-lg border transition-colors ${
                      isDone ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-[#0D131D] border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <h4 className="font-semibold text-slate-100">{scenario.title}</h4>
                      <span className={`text-xs font-medium ${isDone ? 'text-emerald-400' : 'text-slate-400'}`}>
                        {isDone ? 'Completed' : 'Ready'}
                      </span>
                    </div>
                    <p className="text-slate-400 text-xs leading-relaxed mb-3">{scenario.desc}</p>
                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-800">
                      <code className="text-[11px] font-mono text-cyan-300 truncate">{scenario.cmd}</code>
                      <button
                        type="button"
                        onClick={() => {
                          executeCommandLine(scenario.cmd);
                          setViewTab('terminal');
                        }}
                        className="px-3 py-1.5 rounded-md bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0"
                      >
                        Run Lab
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {viewTab === 'notes' && (
          <SimulatorCourseNotes
            simulatorType="linux"
            documents={documents}
            darkMode={darkMode}
            surfaceTheme="dark"
            onApplySnippet={cmd => {
              setViewTab('terminal');
              executeCommandLine(cmd);
            }}
            onOpenLibrary={onOpenLibrary}
          />
        )}
      </div>

      {/* Nano Modal Editor */}
      {editingFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="w-full max-w-2xl bg-[#111822] border border-slate-700 rounded-xl shadow-2xl overflow-hidden font-mono text-xs flex flex-col max-h-[85vh]">
            <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
              <span className="font-semibold text-emerald-400 flex items-center gap-2">
                <Edit3 className="w-3.5 h-3.5" /> GNU nano — {editingFile.name}
              </span>
              <button
                type="button"
                onClick={() => setEditingFile(null)}
                aria-label="Close file editor"
                className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <textarea
              value={editingFile.content}
              onChange={e => setEditingFile({ ...editingFile, content: e.target.value })}
              onKeyDown={e => {
                if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 's' || e.key.toLowerCase() === 'o')) {
                  e.preventDefault();
                  saveNanoFile();
                } else if (e.key === 'Escape') {
                  setEditingFile(null);
                }
              }}
              rows={16}
              className="p-4 bg-[#080C12] text-slate-100 font-mono text-xs leading-relaxed focus:outline-none resize-none scrollbar-thin"
              placeholder="Write file contents..."
            />

            <div className="p-3 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-3">
              <span className="text-[11px] text-slate-400 truncate">{editingFile.path}</span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingFile(null)}
                  className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveNanoFile}
                  className="px-4 py-1.5 rounded-md bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-semibold cursor-pointer"
                >
                  Save File (Ctrl+O)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Clean Studio Footer */}
      <div className={`px-4 py-2 border-t flex flex-col sm:flex-row items-center justify-between text-xs gap-2 tabular-nums ${
        darkMode ? 'bg-[#111822] border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'
      }`}>
        <div className="flex items-center gap-3 font-mono text-[11px]">
          <span className="flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-emerald-500" /> 4 vCPU
          </span>
          <span aria-hidden="true">·</span>
          <span className="flex items-center gap-1.5">
            <HardDrive className="w-3.5 h-3.5 text-cyan-500" /> 8.0 GB RAM
          </span>
          <span aria-hidden="true" className="hidden md:inline">·</span>
          <span className="hidden md:inline">/bin/bash</span>
        </div>

        <span className="text-[11px]">
          Enter to run · Tab to autocomplete · Up/Down for command history
        </span>
      </div>
    </div>
  );
}
