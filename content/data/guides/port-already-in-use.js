module.exports = {
  "slug": "port-already-in-use",
  "title": "EADDRINUSE: Find the Process Holding Your Port",
  "h1": "Port already in use: find the owner and free it",
  "eyebrow": "Troubleshooting",
  "description": "EADDRINUSE means a live process already holds the port. Find the owner, kill it safely, and fix the crash pattern that keeps leaving it behind.",
  "standfirst": "The port is not haunted. A process still owns the socket, and after a crash it is usually a child that inherited the listener. Here is how to find it and shut it down cleanly.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "kill process on port",
    "address already in use",
    "lsof port 3000"
  ],
  "cardDesc": "Find the process holding a port, kill it in the right order, and see why a crash leaves the socket bound.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "`EADDRINUSE` is not a hint. Something already holds a listening socket on that address and port, and the kernel refused your `bind()`.",
        "Find the owner by port: `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS and Linux, `netstat -ano | findstr :3000` on Windows.",
        "Send `SIGTERM` before `SIGKILL`. A `kill -9` on a parent can leave a child still holding the socket it inherited.",
        "After a crash the cause is usually a surviving process, not the socket sitting in `TIME_WAIT`.",
        "If nothing seems to own the port, check Docker port publishing, a Windows excluded port range, or macOS AirPlay Receiver on 5000 and 7000."
      ]
    },
    {
      "t": "h2",
      "x": "What the error actually says"
    },
    {
      "t": "p",
      "x": "Every runtime reports the same refused syscall, dressed differently."
    },
    {
      "t": "code",
      "lang": "text",
      "x": "# Node (Express, Fastify, Vite, anything built on net.Server)\nError: listen EADDRINUSE: address already in use :::3000\n\n# Python\nOSError: [Errno 98] Address already in use\n\n# Go\nlisten tcp :8080: bind: address already in use\n\n# Spring Boot\nWeb server failed to start. Port 8080 was already in use.\n\n# nginx\nnginx: [emerg] bind() to 0.0.0.0:80 failed (98: Address already in use)"
    },
    {
      "t": "p",
      "x": "Errno 98 is Linux. On macOS and the BSDs the same condition is errno 48, so `[Errno 48]` and `errno: -48` mean exactly what `98` means on a Linux box. Node hangs the useful detail off the error object: `code: 'EADDRINUSE'`, `syscall: 'listen'`, `address: '::'`, `port: 3000`. That `:::3000` in the message is the IPv6 wildcard address, which is what Node binds when you pass it only a port number."
    },
    {
      "t": "p",
      "x": "Two neighbouring errors are worth separating out now, because they send you somewhere else entirely. `EACCES` on a low port is a privilege problem rather than a contention problem: ports below 1024 need root or a granted capability, and nothing is using the port at all. `EADDRNOTAVAIL` means the address does not exist on this machine, which is nearly always a stale IP left in a config file."
    },
    {
      "t": "h2",
      "x": "Find the process that owns the port"
    },
    {
      "t": "p",
      "x": "Search by port. Searching by process name is the mistake that costs the afternoon, because the thing holding 3000 is often not the thing you think you started."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# macOS and Linux: the listener only, numeric output, no DNS lookups\nlsof -nP -iTCP:3000 -sTCP:LISTEN\n\n# Linux: same question, with the owning process\nsudo ss -lptn 'sport = :3000'\n\n# Older boxes without ss\nsudo netstat -tulpn | grep ':3000'\n\n# Look at the family tree before you kill anything\nps -o pid,ppid,pgid,user,command -p 12345"
    },
    {
      "t": "p",
      "x": "`-sTCP:LISTEN` is the part that earns its keep. Plain `lsof -i :3000` also lists every established connection *to* port 3000, so on a busy machine you scroll through client sockets hunting for the one line marked `(LISTEN)`. Note the `sudo` on the other two: without it, `ss` and `netstat` still show the socket but print no PID for processes owned by another user, which reads as if the port were held by nobody."
    },
    {
      "t": "code",
      "lang": "powershell",
      "x": "# Windows: the last column is the PID\nnetstat -ano | findstr :3000\n\n# Same answer, with a process name attached\nGet-Process -Id (Get-NetTCPConnection -LocalPort 3000 -State Listen).OwningProcess\n\n# Then stop it\ntaskkill /PID 12345 /F"
    },
    {
      "t": "p",
      "x": "`npx kill-port 3000` wraps all of this and works on all three platforms. It is useful in a `package.json` script and a poor habit at the terminal, because it tells you nothing about what it just killed."
    },
    {
      "t": "h2",
      "x": "Kill it in the right order"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Identify, then look up",
          "x": "Take the PID from the commands above and ask what it is. A parent PID of `1` means the process was orphaned, so whatever shell or supervisor started it is already gone.",
          "code": "ps -o pid,ppid,pgid,command -p 12345"
        },
        {
          "title": "Ask politely first",
          "x": "`kill` with no flag sends `SIGTERM`. A server with a shutdown handler closes its listener, drains in-flight requests and exits, releasing the port and flushing whatever it was writing.",
          "code": "kill 12345"
        },
        {
          "title": "Verify the port is free",
          "x": "Re-run the query. An empty result is the only proof worth having. `lsof` exits non-zero when it matches nothing, which makes this scriptable.",
          "code": "lsof -nP -iTCP:3000 -sTCP:LISTEN || echo 'port 3000 is free'"
        },
        {
          "title": "Escalate only if it ignores you",
          "x": "`SIGKILL` cannot be caught or blocked. The kernel tears the process down and closes its descriptors, so the port does come back, but no application code runs on the way out.",
          "code": "kill -9 12345"
        },
        {
          "title": "Sweep up the children",
          "x": "Still held? Signal the process group instead of the process, by passing the negated PGID. That reaches every worker a dev server spawned, which is the usual survivor.",
          "code": "kill -TERM -12300   # the leading minus makes 12300 a PGID, not a PID"
        }
      ]
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "kill -9 is not free",
      "x": "`SIGKILL` skips every cleanup path: no flushed logs, no rolled-back transactions, no removed PID or unix socket files, no signal passed to children. Inside a container, PID 1 is usually your app, so killing it ends the container. Reach for `-9` after `SIGTERM` has demonstrably failed, not before."
    },
    {
      "t": "h2",
      "x": "Why a crash leaves the port busy"
    },
    {
      "t": "p",
      "x": "A crash does not hold a port. A living process does. Nearly every post-crash case fits one of four shapes."
    },
    {
      "t": "h3",
      "x": "A child inherited the listening socket"
    },
    {
      "t": "p",
      "x": "File descriptors survive `fork`. When a parent opens a listening socket and forks workers, each worker holds a copy of that descriptor, and the port stays bound while any single one of them lives. This is deliberate: it is how `cluster` in Node, Gunicorn's worker model and Puma's clustered mode all share one port. It is also why killing the parent can leave the port occupied. The orphaned worker gets reparented to `init`, keeps listening quite happily, and has no visible relationship to the command you remember typing."
    },
    {
      "t": "h3",
      "x": "Ctrl+C reached the wrapper, not the server"
    },
    {
      "t": "p",
      "x": "`npm run dev` is a shell, running a script, starting your server. `Ctrl+C` sends `SIGINT` to the terminal's foreground process group, and most of the time that is enough. It stops being enough when a layer in the middle spawns something detached, when a script traps or ignores signals, or when you close the window instead of interrupting: the hangup may never reach a process that has already moved itself into its own process group. The parent exits, the grandchild carries on, and the port goes with the grandchild."
    },
    {
      "t": "h3",
      "x": "A supervisor restarted into itself"
    },
    {
      "t": "p",
      "x": "`nodemon`, `ts-node-dev`, `air` and `watchexec` all restart on file change. If the new process calls `bind()` before the old one has released the socket, it hits `EADDRINUSE` and either dies or thrashes, depending on configuration. The tell is a run of identical errors about a second apart. Most watchers expose a signal and a delay for exactly this, and `nodemon --signal SIGTERM --delay 500ms` is the usual shape of the fix."
    },
    {
      "t": "h3",
      "x": "The crash was in a thread, not the process"
    },
    {
      "t": "p",
      "x": "An unhandled rejection, a panicking worker thread or a failed background job can print a stack trace that looks fatal while the process stays up, event loop intact, listener still bound. Your logs say the app died. `ps` says otherwise. Trust `ps`."
    },
    {
      "t": "h2",
      "x": "TIME_WAIT: what it explains and what it does not"
    },
    {
      "t": "p",
      "x": "`TIME_WAIT` is where a TCP endpoint waits after closing a connection first, long enough for delayed duplicate segments from that connection to drain out of the network. It applies to connected sockets, identified by a full four-tuple of local address, local port, remote address and remote port. A listening socket never enters `TIME_WAIT`."
    },
    {
      "t": "p",
      "x": "That distinction decides whether any of it is your problem. `SO_REUSEADDR` lets a new listener bind a local port while old connections from the previous instance linger in `TIME_WAIT`, and Node, Go's `net.Listen`, nginx and most modern servers set it on your behalf. That is why a restarted Express app on a busy port comes straight back up. Hand-written Python sockets are the common exception: `socket.socket()` gives you the bare default, and `socketserver.TCPServer` sets `allow_reuse_address = False`, though `http.server.HTTPServer` overrides it to true. If you wrote the `bind()` call, you own the option."
    },
    {
      "t": "code",
      "lang": "python",
      "x": "import socket\n\nsock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)\nsock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)\nsock.bind((\"0.0.0.0\", 8000))\nsock.listen(128)"
    },
    {
      "t": "note",
      "kind": "danger",
      "title": "Do not set tcp_tw_recycle",
      "x": "`net.ipv4.tcp_tw_recycle` is the most-copied answer to `TIME_WAIT` questions and one of the worst. It silently broke connections from clients behind NAT by rejecting their out-of-order timestamps, and it was removed from Linux in 4.12, so on a current kernel the knob does not exist. `net.ipv4.tcp_tw_reuse` is a different and safer setting, and it governs outgoing connections rather than your ability to bind a listener. The `TIME_WAIT` duration on Linux is a compile-time constant of 60 seconds with no sysctl to shorten it."
    },
    {
      "t": "h2",
      "x": "When nothing appears to own the port"
    },
    {
      "t": "p",
      "x": "Sometimes `lsof` comes back empty and the bind still fails. These are the usual explanations, in rough order of how often they turn up."
    },
    {
      "t": "table",
      "head": [
        "Symptom",
        "Likely cause",
        "What to run"
      ],
      "rows": [
        [
          "`lsof` empty, Docker installed",
          "A container publishes the port. The listener is `docker-proxy` or a kernel NAT rule, not your app.",
          "`docker ps --filter publish=3000`"
        ],
        [
          "Windows, no owning PID",
          "Hyper-V or WSL2 reserved a dynamic port range covering yours.",
          "`netsh int ipv4 show excludedportrange protocol=tcp`"
        ],
        [
          "macOS, port 5000 or 7000",
          "AirPlay Receiver listens there. The owner shows up as `ControlCe`.",
          "`lsof -nP -iTCP:5000 -sTCP:LISTEN`"
        ],
        [
          "Linux, socket visible, PID blank",
          "The process belongs to another user or another namespace.",
          "`sudo ss -lptn 'sport = :3000'`"
        ],
        [
          "Works on IPv4, fails on IPv6",
          "An existing listener holds the `::` wildcard, which also covers IPv4 unless `bindv6only` is set.",
          "`ss -lntp | grep 3000`"
        ],
        [
          "systemd service, instant failure",
          "A socket unit holds the port and hands it to the service.",
          "`systemctl list-sockets`"
        ]
      ],
      "caption": "Ports that look unowned. Verify the macOS and Windows behaviour on your own version before acting, since both have shifted across releases."
    },
    {
      "t": "p",
      "x": "On Windows, stopping and restarting the NAT driver from an elevated prompt releases reservations it is holding, which is the standard move when a port disappears into an excluded range. It interrupts Docker Desktop and WSL2 networking while it happens, so do it between tasks rather than mid-deploy. On macOS, AirPlay Receiver is turned off in System Settings, under General and then AirDrop & Handoff on recent versions; moving your dev server off 5000 is usually less work than fighting the platform for it."
    },
    {
      "t": "code",
      "lang": "powershell",
      "x": "# Run elevated. Frees ports held by the Hyper-V and WSL2 dynamic reservation.\nnet stop winnat\nnet start winnat\n\n# Confirm your port is no longer inside an excluded range\nnetsh int ipv4 show excludedportrange protocol=tcp"
    },
    {
      "t": "h2",
      "x": "Stop it from recurring"
    },
    {
      "t": "p",
      "x": "Three habits remove most of these incidents."
    },
    {
      "t": "ul",
      "items": [
        "**Handle the shutdown signals.** A server that closes its listener on `SIGTERM` and `SIGINT` releases the port on the way out, which turns a race into a clean restart.",
        "**Make the port configurable, and bind to `0` in tests.** Port `0` asks the kernel for any free port. That deletes the whole failure class from parallel test runs and from two branches of one service running side by side.",
        "**Keep a single supervisor.** Two watchers on the same project, or a watcher plus a manually started process, will fight over the port indefinitely. Check for a stray `npm run dev` in another tab before you debug anything else."
      ]
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const server = app.listen(Number(process.env.PORT) || 3000);\n\nfunction shutdown() {\n  // Node 18.2+: idle keep-alive sockets would otherwise hold close() open\n  server.closeIdleConnections?.();\n  server.close(() => process.exit(0));\n  // Bound the wait for in-flight requests, then stop waiting.\n  setTimeout(() => process.exit(1), 5000).unref();\n}\n\nprocess.on('SIGINT', shutdown);\nprocess.on('SIGTERM', shutdown);"
    },
    {
      "t": "p",
      "x": "`server.close()` refuses new connections and waits for existing ones, so one keep-alive client can outlast your patience. `closeIdleConnections()` and `closeAllConnections()` arrived in Node 18.2, and the optional call above is simply a no-op on older runtimes. The unreferenced timer is the backstop. A bounded wait then an exit is better than a process that will not die, because that process is the thing holding your port tomorrow morning."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "// In tests: let the kernel choose, then read back what it chose.\nconst server = app.listen(0, () => {\n  const { port } = server.address();\n  console.log(`listening on http://127.0.0.1:${port}`);\n});"
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Check the obvious thing last, and first",
      "x": "Before any of this, confirm the error is current. A scrollback buffer showing `EADDRINUSE` from four minutes ago has sent plenty of people hunting a process that exited long before they started looking."
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "Docker container exits immediately",
          "desc": "The other half of this story: a container whose main process dies on startup.",
          "href": "/guides/docker-container-exits-immediately/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "PostgreSQL connection refused",
          "desc": "The opposite symptom, nothing listening at all, diagnosed layer by layer.",
          "href": "/guides/postgres-connection-refused/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "JavaScript async/await",
          "desc": "Why an unhandled rejection can log like a crash while the process stays up.",
          "href": "/guides/javascript-async-await-explained/",
          "eyebrow": "Guide"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How do I find out what is using port 3000?",
          "a": "Run `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS or Linux, or `netstat -ano | findstr :3000` on Windows. Both hand you a PID. Look that PID up with `ps -p <pid> -o command` or `Get-Process -Id <pid>` before killing it, because the answer is sometimes a container, a system service, or a second copy of your own dev server."
        },
        {
          "q": "Why is the port still in use after I pressed Ctrl+C?",
          "a": "Because something other than the process you interrupted holds the listening socket. Usually that is a child or worker which inherited the descriptor and was reparented when its parent exited. Find it by port, signal the process group rather than the single PID, and add `SIGINT` and `SIGTERM` handlers so the next shutdown closes the listener itself."
        },
        {
          "q": "Is kill -9 safe to use on a stuck server?",
          "a": "It frees the port, and it costs you every cleanup step the process would have run: buffered logs, open transactions, temp and socket files, signals to children. Try a plain `kill` first and give it a second or two. Keep `-9` for a process that has already ignored `SIGTERM`."
        },
        {
          "q": "How long does a port stay in TIME_WAIT?",
          "a": "On Linux it is 60 seconds, fixed at compile time, with no sysctl to shorten it. BSD and macOS derive the value from `net.inet.tcp.msl`. It rarely matters for a server restart, because listening sockets do not enter `TIME_WAIT` and most runtimes set `SO_REUSEADDR` so lingering connections cannot block a fresh bind."
        },
        {
          "q": "Nothing shows up in lsof but the bind still fails. What now?",
          "a": "Check Docker with `docker ps --filter publish=3000`, re-run `lsof` under `sudo` in case the owner belongs to another user, then look for reserved ranges on Windows with `netsh int ipv4 show excludedportrange protocol=tcp`. Also make sure you are not comparing an IPv4 query against an IPv6 wildcard listener, since `ss -lntp` shows both."
        },
        {
          "q": "Why do I get EACCES instead of EADDRINUSE on port 80?",
          "a": "They are different failures. `EACCES` means the port is privileged: on Linux anything below 1024 needs root or the `CAP_NET_BIND_SERVICE` capability, and nothing is occupying the port. Bind a high port behind a reverse proxy, or grant the capability to the binary, rather than running the whole app as root."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-11-30",
  "updated": "2026-11-30",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/"
  ]
};
