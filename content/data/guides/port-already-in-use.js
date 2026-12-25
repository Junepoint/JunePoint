module.exports = {
  "slug": "port-already-in-use",
  "title": "Port Already in Use: Find and Kill the Process",
  "h1": "EADDRINUSE: find what owns the port, then take it back",
  "eyebrow": "Troubleshooting",
  "description": "Find the process holding a busy TCP port on Linux, macOS and Windows, kill it safely, and understand why a port stays taken after a crash.",
  "standfirst": "A port is taken because some process still has a socket bound to it. Identify that process before you kill anything, because the fastest fix is often the one that takes down your database.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "kill process on port",
    "address already in use",
    "lsof port"
  ],
  "cardDesc": "Identify the process holding a TCP port, kill it without collateral damage, and fix the orphaned children behind repeat offences.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "`EADDRINUSE` means another socket is already bound to that address and port. It is a fact about the operating system, not about your code.",
        "Identify the owner first: `ss -ltnp` on Linux, `lsof -nP -iTCP:<port> -sTCP:LISTEN` on macOS, `Get-NetTCPConnection` on Windows.",
        "Send `SIGTERM` before `SIGKILL`. A dev server killed with `-9` leaves behind lock files, stale sockets and sometimes its own children.",
        "After a crash the usual culprit is an orphaned child process, not the TCP `TIME_WAIT` state. Most servers already set `SO_REUSEADDR`, which makes `TIME_WAIT` a non-issue for a listening socket.",
        "If nothing appears to own the port, suspect a container publishing it, another user's process, or a platform service such as macOS AirPlay Receiver on 5000 and 7000."
      ]
    },
    {
      "t": "h2",
      "x": "What the error actually says"
    },
    {
      "t": "p",
      "x": "Every runtime reports the same kernel refusal in its own dialect. Recognising the variants saves you from searching for the wrong string."
    },
    {
      "t": "code",
      "lang": "text",
      "x": "# Node.js\nError: listen EADDRINUSE: address already in use :::3000\n\n# Python, including the Flask and Django dev servers (Linux errno 98, macOS errno 48)\nOSError: [Errno 98] Address already in use\n\n# Java, including Spring Boot\njava.net.BindException: Address already in use\n\n# Docker, when publishing a host port\nBind for 0.0.0.0:8080 failed: port is already allocated"
    },
    {
      "t": "p",
      "x": "Read the address part, not just the port number. Node's `:::3000` is the IPv6 wildcard `::`, which on most systems also accepts IPv4 traffic through a dual-stack socket. `0.0.0.0:3000` is the IPv4 wildcard. `127.0.0.1:3000` is loopback only. Two servers can sometimes coexist on one port if they bind genuinely different addresses, and the exact rules differ between Linux and the BSD-derived stack in macOS. Treat the wildcard as greedy and check which address the existing listener holds before you assume a conflict is impossible."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "EACCES is a different problem",
      "x": "`listen EACCES: permission denied` is not a busy port. On Linux and macOS it usually means a non-root process tried to bind a port below 1024. On Windows it often means the port falls inside a range reserved by WinNAT or Hyper-V, which you can inspect with `netsh int ipv4 show excludedportrange protocol=tcp`. Killing processes will not help in either case."
    },
    {
      "t": "h2",
      "x": "Find the process that owns the port"
    },
    {
      "t": "p",
      "x": "Do this before anything else. The command differs by platform, and on Linux the older `netstat` is often not installed at all."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Linux: listening TCP sockets with the owning process\nss -ltnp | grep ':3000'\n\n# Linux: filter in ss itself (quotes matter)\nss -ltnp 'sport = :3000'\n\n# macOS and Linux\nlsof -nP -iTCP:3000 -sTCP:LISTEN\n\n# Owned by another user? You will see nothing without root.\nsudo lsof -nP -iTCP:3000 -sTCP:LISTEN\n\n# Windows, PowerShell\nGet-Process -Id (Get-NetTCPConnection -LocalPort 3000 -State Listen).OwningProcess\n\n# Windows, cmd\nnetstat -ano | findstr :3000\ntasklist /FI \"PID eq 1234\""
    },
    {
      "t": "p",
      "x": "The silent-failure case trips people up constantly. `lsof` and `ss` only show process details for sockets you are allowed to inspect, so a port held by root or by another user on a shared box looks unowned. If the bind keeps failing while the listing comes back empty, rerun the command with `sudo` before you conclude the port is free."
    },
    {
      "t": "p",
      "x": "Note the full command line of whatever you find, not just the PID. `node` could be your dev server, a language server, a background worker or the editor extension that restarts itself the moment you kill it. The `-f` output of `ps -fp <pid>` tells you which."
    },
    {
      "t": "h2",
      "x": "Kill it without collateral damage"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Ask politely first",
          "x": "A plain `kill` sends `SIGTERM`, which lets the process run its shutdown handlers, flush logs, close database connections and remove its PID file. Most well-behaved servers exit within a second.",
          "code": "kill 12345"
        },
        {
          "title": "Escalate only if it ignores you",
          "x": "`SIGKILL` cannot be caught, so nothing gets cleaned up. It is the right tool for a wedged process and the wrong first move for anything stateful.",
          "code": "kill -9 12345"
        },
        {
          "title": "Use the port-targeted shortcuts carefully",
          "x": "These resolve the port to a PID and kill in one step. Convenient on a laptop, risky on a shared or production host, because you are killing by port rather than by identity.",
          "code": "# Linux\nfuser -k 3000/tcp\n\n# macOS and Linux\nkill $(lsof -t -iTCP:3000 -sTCP:LISTEN)\n\n# Windows\ntaskkill /PID 12345 /F"
        },
        {
          "title": "Confirm the port is actually free",
          "x": "A supervisor may restart the process immediately, which looks identical to the kill having failed. Check twice, a few seconds apart.",
          "code": "ss -ltnp | grep ':3000' || echo 'port 3000 is free'"
        }
      ]
    },
    {
      "t": "note",
      "kind": "danger",
      "title": "Do not kill by name",
      "x": "`pkill -f node` and `killall node` end every matching process on the machine. That can include an editor's language server, an unrelated project's worker, or a teammate's session on a shared host. Kill the PID you identified."
    },
    {
      "t": "h2",
      "x": "Why the port stays taken after a crash"
    },
    {
      "t": "p",
      "x": "This is the part most answers get wrong. The popular explanation is TCP's `TIME_WAIT` state, where a closed connection lingers for roughly twice the maximum segment lifetime so late packets cannot be mistaken for part of a new connection. That is real, and it is usually not your problem. Listening sockets in Node, Python's `http.server`, Go's `net/http` and most other servers are created with `SO_REUSEADDR`, which exists precisely so a restart can rebind a port that has connections sitting in `TIME_WAIT`. If `TIME_WAIT` were the cause, waiting a minute would fix it. If waiting does not fix it, something is still alive."
    },
    {
      "t": "p",
      "x": "What usually survives a crash is a child. Dev tooling is full of parent-and-child arrangements: a watcher that spawns the server, a test runner that spawns a fixture, a package script that spawns a build and a server together. When the parent dies suddenly, or when you close a terminal without a clean shutdown, those children are reparented to init rather than killed. They keep running, they keep the socket, and `ps` shows them with an unfamiliar parent PID."
    },
    {
      "t": "p",
      "x": "A second pattern is file descriptor inheritance. A child process started by a server inherits the listening socket by default. Kill the server and the port stays bound by the child, which may be doing nothing useful at all. This is also why a half-dead process group can hold a port while the process you remember starting is long gone."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# What is the parent of the process holding the port?\nps -o pid,ppid,pgid,user,args -p 12345\n\n# Kill the whole process group instead of one process.\n# The negative sign means \"process group\"; get the PGID from the command above.\nkill -TERM -12345\n\n# Orphans show PPID 1 on Linux, or 1 on macOS where launchd adopts them\nps -eo pid,ppid,args | awk '$2 == 1 && /node/'"
    },
    {
      "t": "p",
      "x": "Third, and least satisfying: the process is alive but stuck. A Node server that received `SIGTERM` and called `server.close()` waits for in-flight requests to finish. Keep-alive connections from a browser tab, an open SSE stream or a websocket will hold it open indefinitely unless the code destroys idle sockets. The process looks hung. The port looks stuck. Both are the same bug, in your shutdown handler."
    },
    {
      "t": "h2",
      "x": "When nothing owns the port"
    },
    {
      "t": "p",
      "x": "If the port is busy and the listing is genuinely empty even with root, work through these."
    },
    {
      "t": "table",
      "head": [
        "Situation",
        "Symptom",
        "Check"
      ],
      "rows": [
        [
          "A container publishes the port",
          "Docker reports that the port is already allocated, and the host shows `docker-proxy` or nothing obvious",
          "`docker ps --format '{{.Names}} {{.Ports}}'`"
        ],
        [
          "macOS AirPlay Receiver",
          "Ports 5000 and 7000 are taken on a fresh Mac, often blamed on a dead Flask server",
          "System Settings, General, AirDrop & Handoff, then turn off AirPlay Receiver"
        ],
        [
          "WSL2 and Windows share localhost",
          "A Linux listener collides with a Windows one, or vice versa",
          "Run the listing commands on both sides, and check `netsh interface portproxy show all`"
        ],
        [
          "Windows reserved range",
          "`EACCES` or socket access errors rather than `EADDRINUSE`, often after a reboot",
          "`netsh int ipv4 show excludedportrange protocol=tcp`"
        ],
        [
          "A supervisor restarts it instantly",
          "The PID changes every time you look",
          "`systemctl status <unit>`, or check pm2, supervisord or your IDE's run configuration"
        ],
        [
          "Your own app binds twice",
          "Failure on startup with no external process involved",
          "Search for duplicate `listen` calls, a second import of the server module, or a cluster worker count above one"
        ]
      ],
      "caption": "Causes that are not a stray dev server"
    },
    {
      "t": "h2",
      "x": "Make it stop happening"
    },
    {
      "t": "p",
      "x": "Killing the process is a fix for today. Three changes reduce how often you have to."
    },
    {
      "t": "p",
      "x": "Handle shutdown properly. The server should stop accepting connections, close idle sockets, and exit even if something refuses to finish. A hard timeout is not a hack here, it is the correct behaviour for a process that has been told to go away."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const server = app.listen(port);\n\n// Node 18.2+ exposes closeAllConnections / closeIdleConnections\nfunction shutdown(signal) {\n  console.log(`${signal} received, closing server`);\n  server.close(() => process.exit(0));\n  server.closeIdleConnections();\n\n  // Backstop: do not hang forever waiting for a stuck request\n  setTimeout(() => {\n    console.error('Forcing exit after 10s');\n    server.closeAllConnections();\n    process.exit(1);\n  }, 10_000).unref();\n}\n\nfor (const signal of ['SIGINT', 'SIGTERM']) {\n  process.on(signal, () => shutdown(signal));\n}"
    },
    {
      "t": "p",
      "x": "Make the port configurable and fail loudly. Reading `process.env.PORT` with a sensible default lets you sidestep a collision in seconds while you investigate the real cause. Resist the temptation to retry on the next port automatically in development, because a server that silently moves to 3001 produces a far more confusing afternoon than one that refuses to start."
    },
    {
      "t": "p",
      "x": "Keep children on a leash. If your dev script spawns processes, run them in a process group you can signal as a unit, or use a tool that already does it, such as `concurrently`, `npm-run-all` or a `Procfile` runner. In Docker, remember that an exiting container releases its published ports, so a published-port conflict usually means a container is still running rather than that the host is confused."
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "A shell function beats memorising flags",
      "x": "Something like `port() { lsof -nP -iTCP:\"$1\" -sTCP:LISTEN; }` in your shell profile turns the diagnosis into `port 3000`. Keep the kill as a separate, deliberate step rather than folding it into the same function."
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How do I find out what is using port 3000?",
          "a": "On Linux, `ss -ltnp | grep ':3000'`. On macOS, `lsof -nP -iTCP:3000 -sTCP:LISTEN`. On Windows PowerShell, `Get-Process -Id (Get-NetTCPConnection -LocalPort 3000 -State Listen).OwningProcess`. If the output is empty but binding still fails, rerun with `sudo` or as an administrator, because you cannot see sockets owned by other users without elevated privileges."
        },
        {
          "q": "Is it safe to use kill -9 on the process holding a port?",
          "a": "It is safe for a stateless dev server and risky for anything that writes data. `SIGKILL` cannot be caught, so the process gets no chance to flush buffers, close database connections or remove lock files. Send a plain `kill` first and wait a couple of seconds. Reserve `-9` for a process that has demonstrably ignored `SIGTERM`."
        },
        {
          "q": "Why is the port still in use after I stopped the server?",
          "a": "Almost always because a child process is still running and still holds the socket. Check the parent of whatever owns the port with `ps -o pid,ppid,pgid,args -p <pid>`, and kill the process group rather than the single PID. TCP `TIME_WAIT` gets blamed for this, but servers that set `SO_REUSEADDR`, which is the common default, can rebind a port despite connections in that state."
        },
        {
          "q": "What is using port 5000 on my Mac?",
          "a": "On recent macOS versions, AirPlay Receiver listens on 5000 and 7000. It is a system service, so `lsof` without `sudo` may not reveal it clearly. Turn it off in System Settings under General, AirDrop & Handoff, or move your app to another port. Check the current location of that setting against your macOS version, since Apple has moved it between releases."
        },
        {
          "q": "Does changing the port count as fixing it?",
          "a": "As a temporary unblock, yes, and it is often the right call when you are mid-task. It is not a fix if the port keeps getting taken, because that points at orphaned processes or a supervisor you do not know about. A port that is occupied by something you cannot name is worth five minutes of investigation."
        },
        {
          "q": "How do I kill the process on a port in Windows?",
          "a": "Find the PID with `netstat -ano | findstr :3000`, confirm what it is with `tasklist /FI \"PID eq <pid>\"`, then run `taskkill /PID <pid> /F`. In PowerShell, `Stop-Process -Id (Get-NetTCPConnection -LocalPort 3000 -State Listen).OwningProcess` does the same. An elevated prompt is needed for processes you do not own."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "Docker container exits immediately",
          "desc": "Exit codes, PID 1 and reading logs from a container that is already gone.",
          "href": "/guides/docker-container-exits-immediately/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "PostgreSQL connection refused",
          "desc": "The layered check that separates a dead service from a listen address or firewall problem.",
          "href": "/guides/postgres-connection-refused/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "Node: Cannot find module",
          "desc": "Why resolution fails, and how ESM and CommonJS disagree about what a path means.",
          "href": "/guides/cannot-find-module-node/",
          "eyebrow": "Troubleshooting"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-25",
  "updated": "2026-12-25",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/"
  ]
};
