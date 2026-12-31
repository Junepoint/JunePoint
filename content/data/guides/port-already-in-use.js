module.exports = {
  "slug": "port-already-in-use",
  "title": "Port Already in Use: Fixing EADDRINUSE",
  "h1": "Why the port is already in use, and how to free it",
  "eyebrow": "Troubleshooting",
  "description": "Find the process holding a port with lsof, ss or netstat, end it without collateral damage, and understand why a crashed server keeps the port bound.",
  "standfirst": "The port is nearly always held by a live process, not by a lingering socket. Identify it, stop it cleanly, then fix the restart pattern that caused it.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "kill process on port",
    "address already in use",
    "lsof port 3000"
  ],
  "cardDesc": "Identify the process holding a port, end it without collateral damage, and fix the crash pattern that keeps it bound.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "`EADDRINUSE` means something is already bound to that address and port combination. Usually it is your own server from the previous run.",
        "Identify the holder before you kill anything: `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS, `ss -ltnp 'sport = :3000'` on Linux, `Get-NetTCPConnection -LocalPort 3000` on Windows.",
        "`TIME_WAIT` is the most popular explanation and usually the wrong one. Node sets `SO_REUSEADDR` on listening sockets, so a connection in `TIME_WAIT` does not normally block a rebind.",
        "After a crash, suspect an orphaned child process that inherited the listening socket, or a supervisor that restarted before the old process finished dying.",
        "`kill -9` frees the port fastest and teaches you nothing. Send `SIGTERM` first, because what happens next tells you whether your shutdown handling works."
      ]
    },
    {
      "t": "h2",
      "x": "Read the error properly first"
    },
    {
      "t": "p",
      "x": "Every runtime reports this condition differently, and each one carries a detail worth reading: the address it tried to bind. That address is not decoration. Binding `0.0.0.0:3000` conflicts with a process on `127.0.0.1:3000`, because the wildcard covers the loopback interface too. The reverse is not symmetrical. A process bound to `192.168.1.10:3000` leaves `127.0.0.1:3000` free, which is why a service can look available to your browser and refuse to start anyway."
    },
    {
      "t": "code",
      "lang": "text",
      "x": "# Node, on Linux. The ::: prefix means it tried to bind every interface over IPv6.\nError: listen EADDRINUSE: address already in use :::3000\n  errno: -98,\n  code: 'EADDRINUSE',\n  syscall: 'listen',\n  address: '::',\n  port: 3000\n\n# The same error on macOS, where EADDRINUSE is 48 rather than 98\n  errno: -48,\n\n# Python\nOSError: [Errno 98] Address already in use\n\n# Go\nlisten tcp :8080: bind: address already in use\n\n# nginx\nnginx: [emerg] bind() to 0.0.0.0:80 failed (98: Address already in use)\n\n# Docker, which checks the host side before the container ever starts\nBind for 0.0.0.0:8080 failed: port is already allocated"
    },
    {
      "t": "note",
      "kind": "info",
      "title": "EADDRINUSE is not EACCES",
      "x": "If the port is below 1024 and you are not root, the error is `EACCES`, not `EADDRINUSE`. Nothing is holding the port; the kernel will not let you have it. On Windows the same `EACCES` turns up for ports inside a reserved exclusion range, which is a separate problem covered further down."
    },
    {
      "t": "h2",
      "x": "Find the process holding the port"
    },
    {
      "t": "table",
      "head": [
        "Platform",
        "Command",
        "Notes"
      ],
      "rows": [
        [
          "macOS",
          "`lsof -nP -iTCP:3000 -sTCP:LISTEN`",
          "`-n` skips DNS lookups and `-P` skips service-name lookups, both of which make the output slower and stranger. Without `-sTCP:LISTEN` you also get every established connection to that port."
        ],
        [
          "Linux",
          "`ss -ltnp 'sport = :3000'`",
          "`-p` shows the owning PID only for your own processes unless you run it with `sudo`. `ss` ships in `iproute2` and has replaced `netstat` on most distributions."
        ],
        [
          "Linux (fallback)",
          "`fuser 3000/tcp`",
          "Prints the PIDs and nothing else. Available where `lsof` is not installed, which is most slim containers."
        ],
        [
          "Windows (PowerShell)",
          "`Get-NetTCPConnection -LocalPort 3000 -State Listen`",
          "Take `OwningProcess` from the output and pass it to `Get-Process -Id`. The connection object alone does not name the program."
        ],
        [
          "Windows (cmd)",
          "`netstat -ano | findstr :3000`",
          "The last column is the PID. Resolve it with `tasklist /FI \"PID eq 1234\"`. Note that `findstr :3000` also matches `:30000`, so read the whole line."
        ],
        [
          "Docker",
          "`docker ps --format '{{.Names}} {{.Ports}}'`",
          "A published container port is held by `dockerd` or a proxy helper, so host-level tools name Docker rather than your service."
        ]
      ],
      "caption": "Listener lookup by platform. Run one of these before any kill command."
    },
    {
      "t": "p",
      "x": "One habit saves a lot of confusion here. Resolve the PID to a full command line before acting on it, because PIDs get recycled and stale terminal scrollback is not evidence. `ps -p 48213 -o pid,ppid,user,etime,command` gives you the owner, the parent and how long it has been running. If the parent PID is `1`, the process has been orphaned: whatever started it is gone, and the kernel reparented it to init. That is the signature of the crash case."
    },
    {
      "t": "h2",
      "x": "End it without collateral damage"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Ask it to stop",
          "x": "A plain `kill` sends `SIGTERM`. A well-behaved server closes its listener, finishes in-flight requests and exits. Give it a second or two, then look again.",
          "code": "kill 48213\nss -ltnp 'sport = :3000'"
        },
        {
          "title": "If it ignores you, escalate",
          "x": "`SIGKILL` cannot be caught, so the process gets no chance to flush logs, remove a PID file, close a database handle or stop its own children. The port comes back immediately. Everything the process was in the middle of does not.",
          "code": "kill -9 48213"
        },
        {
          "title": "Kill the tree, not the leaf",
          "x": "Dev servers spawn children, and killing the parent can leave the child holding the socket. Find the process group and signal all of it. The leading `-` on the group ID is what makes `kill` treat it as a group rather than a PID.",
          "code": "ps -o pgid= -p 48213 | tr -d ' '   # => 48210\nkill -TERM -48210"
        },
        {
          "title": "Confirm the port is actually free",
          "x": "Check that the listener is gone rather than assuming it. Re-running your start command and reading the next error is slower and noisier than one `lsof` call.",
          "code": "lsof -nP -iTCP:3000 -sTCP:LISTEN || echo 'port 3000 is free'"
        }
      ]
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "Two shortcuts that bite",
      "x": "`pkill -f node` matches every Node process on the machine, including your editor's language server, a running test watcher and anything else that happens to have `node` in its command line. Use it and you will spend the next ten minutes wondering why your IDE stopped working. The second one is worse: never `kill -9` a PostgreSQL backend. The postmaster treats an uncontrolled backend death as possible shared-memory corruption and terminates every other backend to run crash recovery. Stop the server properly with `pg_ctl stop` or your service manager. See [PostgreSQL connection refused](/guides/postgres-connection-refused/) for what the aftermath looks like."
    },
    {
      "t": "p",
      "x": "`npx kill-port 3000` and `fuser -k 3000/tcp` both work, and both are blunt instruments. They signal whatever is on the port without showing you what that is first. On a laptop running one project, fine. On a machine where port 5432 might be a container, a Homebrew service or a colleague's SSH tunnel, look before you fire."
    },
    {
      "t": "h2",
      "x": "Why a crash leaves the port bound"
    },
    {
      "t": "p",
      "x": "When a process dies, the kernel closes its file descriptors, and that includes the listening socket. A genuinely dead server never holds a port. Something is still alive. Four explanations account for nearly every case."
    },
    {
      "t": "h3",
      "x": "A child process inherited the socket"
    },
    {
      "t": "p",
      "x": "`fork` and `spawn` hand open file descriptors to the child by default. If your dev setup is a wrapper starting a wrapper starting your app, and the top of that chain crashes or gets `SIGKILL`ed, the bottom of it keeps running with the listener still open. Process managers, task runners and anything that shells out to a start script all create this shape. The orphan shows a parent PID of `1`, so the `ps` check above finds it in one command."
    },
    {
      "t": "h3",
      "x": "The restart beat the shutdown"
    },
    {
      "t": "p",
      "x": "File watchers restart on change, and a restart is two operations: stop the old process, start the new one. If the stop step does not wait for the old process to release the socket, the new one races it and loses. You see this as an `EADDRINUSE` that appears only on the second or third save, then clears itself on the next one. The cause is almost always a shutdown handler that takes longer than the supervisor's grace period."
    },
    {
      "t": "h3",
      "x": "It is still shutting down"
    },
    {
      "t": "p",
      "x": "This one surprises people who did everything right. `server.close()` stops accepting new connections, but it does not complete until existing connections end, and an HTTP keep-alive connection from an idle browser tab can hold one open for a minute or more. Your process is not hung and it is not leaking. It is waiting, exactly as documented. Node added `closeIdleConnections()` and `closeAllConnections()` on the HTTP server in version 18.2 for this reason. Check the docs for your own runtime before relying on a version number quoted anywhere, including here."
    },
    {
      "t": "h3",
      "x": "TIME_WAIT, and why it is usually innocent"
    },
    {
      "t": "p",
      "x": "The standard advice blames `TIME_WAIT` and tells you to wait sixty seconds. It is a poor fit for the symptom. `TIME_WAIT` applies to a closed connection's four-tuple of local address, local port, remote address and remote port, so it is the accepted connections that linger, not the listener. Rebinding a port that has sockets in `TIME_WAIT` requires `SO_REUSEADDR`, and libuv sets that option on TCP servers, which covers Node out of the box. Go's `net.Listen` and Python's `http.server.HTTPServer` set it too, though a bare `socketserver.TCPServer` leaves `allow_reuse_address` off. If you hit `EADDRINUSE` from a Node process immediately after killing the previous one, the odds that `TIME_WAIT` is responsible are low. Look for a live process instead."
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "SO_REUSEPORT is a different thing, and it is sneakier",
      "x": "`SO_REUSEADDR` lets you rebind around dead sockets. `SO_REUSEPORT`, on Linux, lets two live processes bind the same port and has the kernel balance connections between them. No error is raised. Half your requests go to the old build and half to the new one, which presents as an impossible bug where a fix works intermittently. Few frameworks enable it by default, but some server flags and reverse proxy configurations do."
    },
    {
      "t": "h3",
      "x": "It was never your process"
    },
    {
      "t": "p",
      "x": "Some ports are already spoken for by the operating system. On macOS, AirPlay Receiver listens on port 5000 and Control Center uses 7000, which is why a Flask app on its default port stopped working for a lot of people after an OS upgrade. Turn AirPlay Receiver off in System Settings, or move your app. On Windows, Hyper-V and WSL2 reserve blocks inside the dynamic port range, and a port in one of those blocks fails with a permission error rather than a busy one. List the reservations before you start guessing."
    },
    {
      "t": "code",
      "lang": "powershell",
      "x": "# Windows: show the TCP ranges that are excluded from use\nnetsh interface ipv4 show excludedportrange protocol=tcp\n\n# And the dynamic range those reservations are carved out of\nnetsh int ipv4 show dynamicport tcp"
    },
    {
      "t": "h2",
      "x": "Make it stop happening"
    },
    {
      "t": "p",
      "x": "There is an honest caveat to graceful shutdown. If you register no signal handler at all, Node's default behaviour on `SIGINT` is to terminate immediately, and the OS reclaims the port. The trouble usually arrives with the handler. Someone adds a `SIGTERM` listener to drain a queue, that listener never resolves, and now Ctrl+C does nothing while the port stays held. A handler needs a deadline."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const server = app.listen(port, () => console.log(`listening on ${port}`));\n\nfunction shutdown(signal) {\n  console.log(`${signal} received, closing server`);\n\n  server.close(() => process.exit(0));\n\n  // Idle keep-alive sockets would otherwise hold close() open.\n  // Added in Node 18.2, so it is guarded for older versions.\n  server.closeIdleConnections?.();\n\n  // The deadline that stops a stuck handler from holding the port.\n  setTimeout(() => {\n    console.error('graceful shutdown timed out, forcing exit');\n    process.exit(1);\n  }, 8000).unref();\n}\n\nfor (const signal of ['SIGINT', 'SIGTERM']) {\n  process.once(signal, () => shutdown(signal));\n}"
    },
    {
      "t": "p",
      "x": "For tests, and for anything that runs more than one copy of itself, stop picking a port at all. Bind to `0`, let the kernel assign a free one, then read it back off the server. Parallel test workers on fixed ports are a recurring source of flaky CI runs that look like race conditions in application code."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "// Port 0 means \"any free port\". Read the real one back after listen.\nconst server = app.listen(0, () => {\n  const { port } = server.address();\n  console.log(`test server on http://127.0.0.1:${port}`);\n});"
    },
    {
      "t": "ul",
      "items": [
        "**Bind to loopback in development.** `app.listen(3000, '127.0.0.1')` keeps your dev server off the local network and narrows the set of things that can collide with it.",
        "**Give the supervisor room.** If your shutdown drains for eight seconds, a watcher configured to restart after two will always collide with itself.",
        "**Use high, unusual ports.** `3000`, `5000`, `8000` and `8080` are the most contested numbers on any developer machine. Picking `4317` for one project and `7421` for another costs nothing.",
        "**In Docker, publish deliberately.** `-p 127.0.0.1:5432:5432` binds the host side to loopback only. See [why a container exits immediately](/guides/docker-container-exits-immediately/) for the case where the port is fine and the process is not."
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "Docker container exits immediately",
          "desc": "When the port is free and the container still will not stay up.",
          "href": "/guides/docker-container-exits-immediately/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "PostgreSQL connection refused",
          "desc": "The opposite symptom: nothing is listening where you expect it.",
          "href": "/guides/postgres-connection-refused/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "Node 'Cannot find module'",
          "desc": "The other error that greets you on a fresh start command.",
          "href": "/guides/cannot-find-module-node/",
          "eyebrow": "Troubleshooting"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How do I kill whatever is running on port 3000?",
          "a": "On macOS or Linux, `lsof -ti tcp:3000 -sTCP:LISTEN` prints the PID on its own, so `kill $(lsof -ti tcp:3000 -sTCP:LISTEN)` ends it. On Windows, find the PID with `netstat -ano | findstr :3000` and run `taskkill /PID 1234 /F`. Check what the PID belongs to first with `ps -p <pid> -o command`, especially for database and infrastructure ports."
        },
        {
          "q": "Why is the port still in use after I pressed Ctrl+C?",
          "a": "Ctrl+C sends `SIGINT` to the foreground process group, and something in that group either ignored it or is still shutting down. The two usual causes are a child process that outlived its parent, which you can spot by a parent PID of 1, and a `server.close()` waiting on an idle keep-alive connection. If the process is genuinely gone, the kernel has already released the socket."
        },
        {
          "q": "Do I have to wait for TIME_WAIT to expire?",
          "a": "Almost never. `TIME_WAIT` holds a closed connection's four-tuple, not the listening port, and rebinding past it only needs `SO_REUSEADDR`, which libuv sets for Node TCP servers and which Go and Python's `http.server` also set. If you are told to wait sixty seconds, check for a live listener first. You will usually find one."
        },
        {
          "q": "What is the difference between EADDRINUSE and EACCES on a port?",
          "a": "`EADDRINUSE` means another socket already owns that address and port. `EACCES` means the kernel refused the bind: a port under 1024 without privileges on Unix, or a port inside a Hyper-V or WSL2 exclusion range on Windows. The second is a permission problem, so killing processes will not help."
        },
        {
          "q": "Why can two processes sometimes bind the same port with no error?",
          "a": "`SO_REUSEPORT` on Linux allows it by design, and the kernel then distributes incoming connections between the listeners. That is useful for zero-downtime restarts and multi-worker servers. It is also miserable to debug by accident, because requests split between an old and a new process with no error logged anywhere."
        },
        {
          "q": "How do I find which Docker container holds a port?",
          "a": "`docker ps --format '{{.Names}} {{.Ports}}'` shows the published ports per container. Host tools such as `lsof` and `ss` name `dockerd` or a proxy helper rather than your service, because the host side of the mapping belongs to Docker. A Compose stack left running from another project is a frequent cause."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-31",
  "updated": "2026-12-31",
  "author": "jackson",
  "related": []
};
