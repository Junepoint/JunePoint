module.exports = {
  "slug": "port-already-in-use",
  "title": "EADDRINUSE: Find and Kill the Process on a Port",
  "h1": "Port already in use: finding the process and freeing the port",
  "eyebrow": "Troubleshooting",
  "description": "Port already in use? Find the process holding it with lsof, ss or netstat, kill it safely, and stop orphaned servers coming back after a crash.",
  "standfirst": "One command per platform to identify what owns the port, the reasons a dead server still holds one, and why the usual TIME_WAIT explanation is mostly wrong for Node.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "kill process on port",
    "address already in use",
    "lsof port 3000"
  ],
  "cardDesc": "Identify the process holding a port, kill it safely, and stop orphans surviving a crash.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Find the listener, do not guess: `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS and Linux, `Get-NetTCPConnection -LocalPort 3000 -State Listen` on Windows.",
        "After a crash the port is almost always held by a live orphaned process, usually a forked worker or a child of a dead watcher, not by a lingering socket.",
        "`SIGTERM` first, `SIGKILL` only if it ignores you. A `kill -9` on a database or a language server costs more than the thirty seconds it saves.",
        "TIME_WAIT rarely explains `EADDRINUSE` in Node, because libuv sets `SO_REUSEADDR` on the listening socket for you. It does explain it in plain C and in Python's `socketserver.TCPServer`.",
        "Some ports are taken by things you never started: AirPlay Receiver on macOS port 5000, Hyper-V reserved ranges on Windows, `docker-proxy` on any host running containers."
      ]
    },
    {
      "t": "p",
      "x": "The error text varies by runtime but means one thing: something already owns the address and port you asked the kernel for."
    },
    {
      "t": "code",
      "lang": "text",
      "x": "Node:   Error: listen EADDRINUSE: address already in use :::3000\nPython: OSError: [Errno 98] Address already in use\nGo:     listen tcp :8080: bind: address already in use\nJava:   java.net.BindException: Address already in use"
    },
    {
      "t": "p",
      "x": "Errno 98 is Linux. On macOS and the BSDs the same condition is errno 48, so a search for \"Errno 48\" and a search for \"Errno 98\" land on the same problem. In Node the thrown error carries `code: 'EADDRINUSE'`, `syscall: 'listen'` and the port in `err.port`, which is what you should branch on in code rather than matching the message string."
    },
    {
      "t": "h2",
      "x": "Step one: find out what owns it"
    },
    {
      "t": "p",
      "x": "Every fix starts with a PID. Pick the row for your platform."
    },
    {
      "t": "table",
      "head": [
        "Platform",
        "Find the listener",
        "Notes"
      ],
      "rows": [
        [
          "macOS",
          "`lsof -nP -iTCP:3000 -sTCP:LISTEN`",
          "`-n` skips DNS, `-P` skips port name lookup, both make it much faster"
        ],
        [
          "Linux",
          "`ss -ltnp 'sport = :3000'`",
          "`ss` ships with iproute2 and is present where `lsof` often is not, such as slim containers"
        ],
        [
          "Linux (alt)",
          "`fuser -n tcp 3000`",
          "Prints bare PIDs; `fuser -k -n tcp 3000` kills them, which is blunter than it looks"
        ],
        [
          "Windows (PowerShell)",
          "`Get-NetTCPConnection -LocalPort 3000 -State Listen`",
          "Gives `OwningProcess`; pipe it into `Get-Process -Id` for a name"
        ],
        [
          "Windows (cmd)",
          "`netstat -ano | findstr :3000`",
          "Last column is the PID; `findstr :3000` also matches 13000 and 30001"
        ],
        [
          "Any, inside Docker",
          "`docker ps --format '{{.Names}}\\t{{.Ports}}'`",
          "A published container port is held by `docker-proxy` or dockerd, not by your app"
        ]
      ],
      "caption": "Identify the process before killing anything. Substitute your own port for 3000."
    },
    {
      "t": "p",
      "x": "Two details matter in the `lsof` invocation. Without `-sTCP:LISTEN` you also match every *client* socket connected to port 3000, which on a dev machine includes your browser, your editor's preview pane and anything else holding an open connection to the old server. That is why the widely copied one-liner `kill -9 $(lsof -t -i:3000)` is worse than its reputation: it can take out a browser or an unrelated service that merely talked to the port. Narrow the query first, read the output, then kill."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Look first\nlsof -nP -iTCP:3000 -sTCP:LISTEN\n# COMMAND   PID  USER   FD   TYPE DEVICE SIZE/OFF NODE NAME\n# node    48213 june   23u  IPv6 0x...      0t0  TCP *:3000 (LISTEN)\n\n# Ask politely\nkill 48213\n\n# Still there after a couple of seconds? Then force it\nkill -9 48213\n\n# Linux one-liner that only targets listeners\nss -ltnp 'sport = :3000'"
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "Avoid killall node",
      "x": "`killall node` and `pkill -f node` do not stop at your API server. They also reach TypeScript language servers, ESLint daemons, Electron helpers and any other Node process on the box, including a long-running migration. The PID you looked up is the one to kill."
    },
    {
      "t": "h2",
      "x": "Why a crashed server still holds the port"
    },
    {
      "t": "p",
      "x": "Nine times in ten, the port is held because something is still alive. The parent you watched die was not the thing listening."
    },
    {
      "t": "ul",
      "items": [
        "**Orphaned children.** A watcher such as nodemon, `next dev`, `vite`, `tsx watch` or a shell wrapper spawns the real server as a child. Kill the parent with `SIGKILL` and the child is reparented to init and keeps its socket. Your terminal is free, the port is not.",
        "**Cluster and worker processes.** With `cluster` or a worker pool, the primary distributes an inherited listening socket. If the primary dies abruptly, each worker still has a file descriptor for that socket, and the port stays bound until the last one exits.",
        "**A detached or backgrounded run.** `npm start &` followed by closing the terminal, or `spawn(..., { detached: true })`, outlives the session that started it.",
        "**Docker.** `docker run -p 3000:3000` keeps the host port bound for as long as the container exists in a running state, which survives your editor restarting. See our notes on [containers that exit immediately](/guides/docker-container-exits-immediately/) for the adjacent failure.",
        "**A debugger or test runner holding the inspector port.** Port 9229 in particular tends to stay claimed by a VS Code debug session that never attached."
      ]
    },
    {
      "t": "p",
      "x": "The practical test takes one command. If `lsof` or `ss` names a PID, the port is held by a live process and no amount of waiting will free it. If both come back empty and the bind still fails, then you are in the smaller category of problems covered in the next two sections."
    },
    {
      "t": "h2",
      "x": "The TIME_WAIT explanation is usually wrong"
    },
    {
      "t": "p",
      "x": "The standard internet answer is that the socket sits in `TIME_WAIT` for a minute or two after close, so you must wait it out. That is a real TCP state, and the duration is typically twice the maximum segment lifetime, commonly around 60 seconds on Linux and not tunable through a simple sysctl in the way people assume. But it is the wrong diagnosis for most modern servers, for a specific reason: `SO_REUSEADDR` exists precisely to let a listening socket bind while old connections to that address linger in `TIME_WAIT`, and libuv sets it by default on Unix platforms, so every Node server gets it without asking. Go's `net.Listen` behaves the same way."
    },
    {
      "t": "p",
      "x": "So when do you actually hit it? When the server does not set the option."
    },
    {
      "t": "code",
      "lang": "python",
      "x": "import socketserver\n\n# socketserver.TCPServer defaults allow_reuse_address to False.\n# Restart this within the TIME_WAIT window and you get Errno 98/48.\nclass Handler(socketserver.BaseRequestHandler):\n    def handle(self):\n        self.request.sendall(b\"ok\")\n\n# The fix, before instantiating the server:\nsocketserver.TCPServer.allow_reuse_address = True\n\nwith socketserver.TCPServer((\"127.0.0.1\", 9000), Handler) as srv:\n    srv.serve_forever()"
    },
    {
      "t": "p",
      "x": "`http.server.HTTPServer` sets `allow_reuse_address = True` for you, which is why a plain `python -m http.server` restarts cleanly and a hand-rolled `TCPServer` does not. Hand-written C and some JVM configurations have the same gap. If restarting your own service fails for about a minute and then succeeds, that is the genuine `TIME_WAIT` case, and the fix is the socket option, not a sleep."
    },
    {
      "t": "note",
      "kind": "info",
      "title": "SO_REUSEADDR is not SO_REUSEPORT",
      "x": "On Linux, `SO_REUSEADDR` lets you bind over sockets in `TIME_WAIT`. It does not let two live processes listen on the same port. That is `SO_REUSEPORT`, a separate option, which load-balances new connections across the listeners. Setting the first one will never silence an `EADDRINUSE` caused by a running process."
    },
    {
      "t": "h2",
      "x": "Ports taken by something you did not start"
    },
    {
      "t": "p",
      "x": "A few ports are claimed by the operating system or its services, and no amount of searching your own project will explain them."
    },
    {
      "t": "ul",
      "items": [
        "**macOS port 5000 and port 7000.** AirPlay Receiver binds both. This landed in macOS Monterey and has shipped in later releases too, so Flask's default port is unusable out of the box on a Mac. Turn it off under System Settings, General, AirDrop & Handoff, AirPlay Receiver, or just move your app to 5001. Verify the exact menu path on your own version, since Apple reshuffles System Settings between releases.",
        "**Windows Hyper-V reserved ranges.** If WSL2, Docker Desktop or Windows Sandbox is enabled, Hyper-V reserves blocks of dynamic ports and your bind fails with nothing visible in `netstat`. Run `netsh interface ipv4 show excludedportrange protocol=tcp` as administrator. If your port falls inside a listed range, pick another port or reserve yours explicitly with `netsh int ipv4 add excludedportrange`.",
        "**Ports below 1024.** Binding 80 or 443 as a non-root user raises `EACCES`, not `EADDRINUSE`. Different error, different cause, often confused in bug reports.",
        "**IPv6 dual-stack overlap.** A server bound to `::` with `IPV6_V6ONLY` off covers IPv4 as well, so a second process trying `0.0.0.0:3000` collides with it even though the two addresses look unrelated. Node binding to `:::3000` is this case; the triple colon in the error message is `::` plus the port separator, not a typo."
      ]
    },
    {
      "t": "h2",
      "x": "Make restarts clean instead of fighting them"
    },
    {
      "t": "p",
      "x": "If you restart a service dozens of times a day, the durable fix is a shutdown path that actually closes the listener and takes its children with it."
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Handle the signals your supervisor actually sends",
          "x": "Ctrl+C sends `SIGINT`. Docker, systemd and most orchestrators send `SIGTERM` and give you a grace period before `SIGKILL`. Handle both, and keep the handler short: close the server, drain, exit.",
          "code": "const server = app.listen(3000);\n\nfunction shutdown(signal) {\n  console.log(`${signal} received, closing`);\n  server.close(() => process.exit(0));\n  // Do not hang forever on a stuck keep-alive connection\n  setTimeout(() => process.exit(1), 5000).unref();\n}\n\nfor (const sig of ['SIGINT', 'SIGTERM']) {\n  process.on(sig, () => shutdown(sig));\n}"
        },
        {
          "title": "Close keep-alive sockets, not just the listener",
          "x": "`server.close()` stops accepting new connections but waits for existing ones. Browsers hold keep-alive connections open, so the callback may never fire. On Node 18.2 and later, `server.closeAllConnections()` or `server.closeIdleConnections()` ends the wait. Check your Node version before relying on either.",
          "code": "server.close(() => process.exit(0));\nserver.closeIdleConnections();\n// Last resort for in-flight requests you are willing to drop:\n// server.closeAllConnections();"
        },
        {
          "title": "Kill the process group, not the process",
          "x": "If you spawn children, start them in their own process group and signal the whole group, so an abrupt parent death cannot leave a listener behind.",
          "code": "const child = spawn('node', ['worker.js'], { detached: true });\n// Negative PID targets the group\nprocess.on('exit', () => { try { process.kill(-child.pid, 'SIGTERM'); } catch {} });"
        },
        {
          "title": "Let the OS pick a port for tests",
          "x": "Hard-coded ports are the main source of `EADDRINUSE` in CI, where suites run in parallel. Listen on port 0 and read the assigned port back.",
          "code": "const server = app.listen(0, () => {\n  const { port } = server.address();\n  console.log(`test server on ${port}`);\n});"
        }
      ]
    },
    {
      "t": "h2",
      "x": "When to just change the port"
    },
    {
      "t": "p",
      "x": "Freeing a port is satisfying, and sometimes it is the wrong move. If the owner is Postgres, Redis, a VPN client or anything else you did not start for this task, moving your own app is faster and safer. `PORT=3001 npm run dev` costs nothing. Reserve the kill for processes you recognise as your own stale run, and be especially careful with database ports: a `SIGKILL` on Postgres mid-write means recovery on next start, and recovery that fails looks a lot like the symptoms in our guide to [connection refused on PostgreSQL](/guides/postgres-connection-refused/)."
    },
    {
      "t": "p",
      "x": "Configuration drift is the other half of this. Teams that pin every service to 3000 by convention end up with three services that cannot run together. Put the port in an env var with a sane default, document the allocation in the README, and pick non-adjacent numbers so a mistyped digit does not silently hit a teammate's service."
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "A one-line port check",
      "x": "`node -e \"require('net').createServer().listen(3000, () => process.exit(0)).on('error', e => { console.log(e.code); process.exit(1); })\"` tells you whether a port is bindable from the same user and stack your app will use, which occasionally differs from what `lsof` implies."
    },
    {
      "t": "h2",
      "x": "A short diagnostic order"
    },
    {
      "t": "ol",
      "items": [
        "Read the error for the address. `:::3000` is IPv6 dual-stack, `0.0.0.0:3000` is all IPv4 interfaces, `127.0.0.1:3000` is loopback only. The address narrows the search.",
        "List listeners on that port with `lsof -sTCP:LISTEN` or `ss -ltnp`. If you get a PID, you have your answer.",
        "No PID? Check `docker ps` for a published port, then the OS-level claims: AirPlay on macOS, Hyper-V excluded ranges on Windows.",
        "Still nothing, and the bind succeeds after about a minute? That is `TIME_WAIT`, so set `SO_REUSEADDR` in the server rather than waiting.",
        "Before killing, identify the owner. If it is not yours, change your port instead."
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How do I find what is using port 3000?",
          "a": "On macOS or Linux run `lsof -nP -iTCP:3000 -sTCP:LISTEN`, or `ss -ltnp 'sport = :3000'` on Linux where lsof is missing. On Windows use `Get-NetTCPConnection -LocalPort 3000 -State Listen` in PowerShell, or `netstat -ano | findstr :3000` in cmd, then look up the PID with `tasklist` or `Get-Process`. You may need sudo or an elevated shell to see processes owned by another user."
        },
        {
          "q": "Why is the port still in use after I stopped the server?",
          "a": "Usually because you stopped the wrong process. Dev watchers such as nodemon, vite and next dev spawn the real server as a child; killing the parent abruptly orphans the child, which keeps the socket. Cluster workers behave the same way. Check for a live PID on the port before assuming the socket is lingering, because a lingering socket is the rarer case."
        },
        {
          "q": "Is it safe to kill the process on a port?",
          "a": "It is safe if you know what the process is. Look at the command name in the lsof or netstat output first. Killing your own stale dev server is fine. Killing Postgres, Redis, a VPN agent or a language server with `-9` can mean data recovery on restart or a confused editor, and `killall node` reaches far beyond the one process you meant. Send SIGTERM first and keep SIGKILL for processes that ignore it."
        },
        {
          "q": "Why does port 5000 say address already in use on my Mac?",
          "a": "AirPlay Receiver binds ports 5000 and 7000. It has been enabled by default since macOS Monterey, which is why Flask and other tools that default to 5000 fail immediately on a Mac. Disable AirPlay Receiver in System Settings under General, AirDrop & Handoff, or move your app to another port. Confirm the setting path on your macOS version, since Apple moves these panes around."
        },
        {
          "q": "Do I need to wait 60 seconds for TIME_WAIT to clear?",
          "a": "Almost never for Node or Go servers, because the runtime sets SO_REUSEADDR on the listening socket, which exists specifically to allow rebinding while old connections sit in TIME_WAIT. If your restart really does succeed after about a minute, the server is not setting that option; Python's socketserver.TCPServer is the classic example, and the fix is `allow_reuse_address = True`, not a sleep."
        },
        {
          "q": "What is the difference between EADDRINUSE and EACCES on a port?",
          "a": "EADDRINUSE means something already holds the address and port. EACCES means the OS refused you permission to bind it, typically because the port is below 1024 and you are not root, or because a Windows reserved range covers it. They need completely different fixes, so read the error code rather than the prose."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "Docker Container Exits Immediately",
          "desc": "The adjacent problem: the container that frees your port by dying before it serves anything.",
          "href": "/guides/docker-container-exits-immediately/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "PostgreSQL Connection Refused",
          "desc": "Work through the layers in order when a database port answers with nothing instead of a conflict.",
          "href": "/guides/postgres-connection-refused/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "Node Cannot Find Module",
          "desc": "The other startup failure that stops a dev server before it ever reaches listen().",
          "href": "/guides/cannot-find-module-node/",
          "eyebrow": "Troubleshooting"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-16",
  "updated": "2026-12-16",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/"
  ]
};
