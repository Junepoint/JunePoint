module.exports = {
  "slug": "port-already-in-use",
  "title": "EADDRINUSE: Find and Free a Port Already in Use",
  "h1": "Port already in use: diagnosing EADDRINUSE",
  "eyebrow": "Troubleshooting",
  "description": "EADDRINUSE means something is still listening on your port. Find the owning process, end it safely, and fix the crash patterns that leave a port held.",
  "standfirst": "The kernel refused your bind() because that address and port are taken. Identify the owner before you kill it, and understand why the port stays busy after a crash.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "kill process on port",
    "address already in use",
    "lsof port"
  ],
  "cardDesc": "Locate the process holding a port, end it cleanly, and fix the crash patterns that leave it bound.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Nearly every EADDRINUSE is a process that is still alive. Find it with `lsof -nP -iTCP:3000 -sTCP:LISTEN` or `ss -ltnp` before you kill anything.",
        "`TIME_WAIT` is usually a red herring for server sockets. Node and most frameworks set `SO_REUSEADDR`, so a closed connection sitting in `TIME_WAIT` does not normally block a fresh `listen()`.",
        "After a crash, the usual culprit is a surviving child process, a detached process that inherited the listening file descriptor, or a signal that never reached the server.",
        "A wildcard listener on `0.0.0.0` or `::` conflicts with a loopback listener on the same port. Two listeners on genuinely different addresses do not conflict.",
        "Sometimes nothing owns the port: Windows and WSL reserve ranges for Hyper-V, and recent macOS versions use ports you may expect to be free."
      ]
    },
    {
      "t": "h2",
      "x": "Read the error before you kill anything"
    },
    {
      "t": "p",
      "x": "The error tells you the port and the address family, and both are useful. A Node server that cannot bind prints a message of this shape:"
    },
    {
      "t": "code",
      "lang": "text",
      "x": "Error: listen EADDRINUSE: address already in use :::3000"
    },
    {
      "t": "p",
      "x": "The attached error object carries the details you actually want:"
    },
    {
      "t": "code",
      "lang": "text",
      "x": "{\n  code: 'EADDRINUSE',\n  errno: -98,\n  syscall: 'listen',\n  address: '::',\n  port: 3000\n}"
    },
    {
      "t": "p",
      "x": "`errno: -98` is Linux. On macOS the same condition reports `-48`, because the two kernels number their error codes differently. Python reports it as `OSError: [Errno 98] Address already in use`, Go as `listen tcp :3000: bind: address already in use`. Different wording, identical cause: the kernel will not give you an address that is already claimed."
    },
    {
      "t": "p",
      "x": "The `address` field is the part people skim past. `::` is the IPv6 wildcard, `0.0.0.0` is the IPv4 wildcard, and `127.0.0.1` is loopback only. A server bound to a wildcard address has effectively claimed the port on every interface, so a second server asking for `127.0.0.1:3000` will be refused even though it wanted a narrower binding. The reverse also holds, and it is the more confusing direction: a small helper bound to loopback can block your main app from taking the wildcard. If you have two things that genuinely need port 3000, binding them to distinct addresses works, which is why `127.0.0.1:3000` and `127.0.0.2:3000` can coexist on Linux."
    },
    {
      "t": "h2",
      "x": "Find the process that owns the port"
    },
    {
      "t": "p",
      "x": "Ask the operating system directly. Guessing at `pkill node` is how you kill a build, an editor language server and an unrelated service in one stroke."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# macOS and Linux: only the listening socket, numeric output, no DNS lookups\nlsof -nP -iTCP:3000 -sTCP:LISTEN\n\n# Linux, usually already installed where lsof is not\nss -ltnp 'sport = :3000'\n\n# Blunt but effective; prints the PIDs holding tcp/3000\nfuser -n tcp 3000"
    },
    {
      "t": "code",
      "lang": "powershell",
      "x": "# Windows PowerShell\nGet-NetTCPConnection -LocalPort 3000 -State Listen |\n  Select-Object LocalAddress, OwningProcess\n\nGet-Process -Id <pid>\n\n# cmd.exe equivalent\nnetstat -ano | findstr :3000\ntasklist /fi \"pid eq <pid>\""
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "Why the popular one-liner misfires",
      "x": "`kill -9 $(lsof -t -i:3000)` circulates widely and it is sloppier than it looks. Without `-sTCP:LISTEN` it also matches *clients* with an open connection to that port, so a browser tab or a `curl` that is still attached gets returned in the same list. On a developer laptop that is often harmless. Run it on a shared host and you may terminate something you never intended to touch. Narrow the query, read the result, then act."
    },
    {
      "t": "p",
      "x": "`ss` and `lsof` show the command name, which is usually enough to recognise. When it is not, read the full command line with `ps -p <pid> -o pid,ppid,etime,command`. Two fields there pay for themselves. `ppid` tells you whether this is a stray child of a dead parent, and `etime` tells you how long it has been running, which distinguishes the server you started two minutes ago from the one that has been quietly holding the port since Tuesday."
    },
    {
      "t": "h2",
      "x": "End it, but start with SIGTERM"
    },
    {
      "t": "p",
      "x": "Reach for `kill <pid>` first. That sends `SIGTERM`, which a well-behaved server catches so it can finish in-flight requests, flush logs, close database handles and remove any Unix socket files it created. `kill -9` sends `SIGKILL`, which cannot be caught: the process stops mid-instruction and its cleanup code never runs. For a stateless dev server that difference is academic. For anything holding a write transaction or a lock file it is not, and the mess becomes your next problem."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "kill 48213            # SIGTERM, the polite request\nsleep 2\nlsof -nP -iTCP:3000 -sTCP:LISTEN   # still there?\nkill -9 48213         # only now\n\n# Whole process group, when a supervisor keeps respawning the child\nkill -TERM -<pgid>"
    },
    {
      "t": "p",
      "x": "If the process reappears within a second of being killed, something is restarting it. Common suspects are `nodemon`, `pm2`, a `docker compose` service with `restart: unless-stopped`, a systemd unit with `Restart=always`, or a VS Code task you forgot about. Killing the child will never win that race. Stop the supervisor: `pm2 delete <name>`, `docker compose down`, `systemctl stop <unit>`."
    },
    {
      "t": "h2",
      "x": "Why a crash leaves the port busy"
    },
    {
      "t": "p",
      "x": "This is the part that feels like a haunting. The process is gone from your terminal, the shell prompt is back, and yet the port is still claimed. A few mechanisms produce that, and they call for different fixes."
    },
    {
      "t": "h3",
      "x": "A child process outlived its parent"
    },
    {
      "t": "p",
      "x": "If your server spawned workers, a build watcher or a bundler, those are separate processes. Killing the parent orphans them, it does not end them. An orphaned child that inherited the listening socket keeps the port bound, gets re-parented to init, and becomes invisible in any job listing you check. `ps -ef --forest` or `pstree -p` makes the surviving branch obvious. A cluster-mode Node app is the textbook case: the primary dies, the workers carry on serving."
    },
    {
      "t": "h3",
      "x": "The signal never arrived"
    },
    {
      "t": "p",
      "x": "Closing a terminal window, losing an SSH session, or hitting Ctrl-C while a `SIGINT` handler is blocked can all leave the process running. Ctrl-C deserves specific blame here. It only signals the foreground process group of that terminal, so anything started with `&`, under `nohup`, or inside a detached multiplexer pane is untouched. The server did not crash at all in that case. You just stopped watching it."
    },
    {
      "t": "h3",
      "x": "A descriptor is held by something unrelated"
    },
    {
      "t": "p",
      "x": "File descriptors survive `fork()`. If your server forked a long-lived helper before binding, or a shell script launched it and then started something else, that second process holds a duplicate of the listening socket. The port stays bound for as long as *any* descriptor referring to it is open, which is why `lsof` sometimes names a process that looks like it has nothing to do with your app. Trust the output. It is reporting a real reference."
    },
    {
      "t": "h2",
      "x": "The TIME_WAIT explanation is usually wrong"
    },
    {
      "t": "p",
      "x": "Search this error and you will be told that `TIME_WAIT` is holding your port, and that you should wait 60 seconds or lower `net.ipv4.tcp_fin_timeout`. For a dev server, that advice is almost always a misdiagnosis, and acting on it wastes the minute you spend waiting."
    },
    {
      "t": "p",
      "x": "Here is the distinction. `TIME_WAIT` applies to a *connection*, identified by the full four-tuple of local address, local port, remote address and remote port. Your listening socket is a different thing: it has no remote end. A socket in `TIME_WAIT` from a connection that was served on port 3000 does prevent a plain `bind()` to that port on some systems, which is exactly the problem `SO_REUSEADDR` exists to solve. Node sets it by default on servers created through `net`, `http` and therefore Express. Python's `http.server` and Flask's development server set it too, as do most frameworks you are likely to be running."
    },
    {
      "t": "p",
      "x": "So when your Node server reports EADDRINUSE, `SO_REUSEADDR` was already applied and the port was still refused. That means a live socket in `LISTEN` state, which means a live process. Verify it in one command rather than theorising: if `ss -tan | grep :3000` shows `TIME_WAIT` rows and no `LISTEN` row, the port is genuinely free and your error came from somewhere else. If it shows `LISTEN`, go back and find the owner."
    },
    {
      "t": "note",
      "kind": "danger",
      "title": "Do not set SO_REUSEPORT to get around this",
      "x": "`SO_REUSEPORT` lets several processes bind the same port and have the kernel load-balance across them. That is a legitimate deployment technique and a terrible debugging tool. Switch it on to silence EADDRINUSE and your requests are split between the new server and the stale one you never found, non-deterministically. You will chase phantom bugs where half your requests hit code that no longer exists on disk."
    },
    {
      "t": "h2",
      "x": "When nothing owns the port"
    },
    {
      "t": "p",
      "x": "Occasionally `lsof` and `ss` come back empty and the bind still fails. Three environments account for most of those."
    },
    {
      "t": "table",
      "head": [
        "Environment",
        "What happens",
        "How to check"
      ],
      "rows": [
        [
          "Windows and WSL2",
          "Hyper-V reserves dynamic port ranges for NAT. Ports inside a reserved range cannot be bound and show no owning process.",
          "`netsh interface ipv4 show excludedportrange protocol=tcp` in an elevated prompt"
        ],
        [
          "macOS",
          "AirPlay Receiver and Control Center listen on ports developers commonly pick, including 5000 and 7000. Reported from Monterey onward; verify on your own version.",
          "`lsof -nP -iTCP:5000 -sTCP:LISTEN`, then System Settings if the owner is `ControlCenter`"
        ],
        [
          "Containers",
          "A published port is held by the Docker proxy or the runtime, not by your application, so host tools name a process you do not recognise.",
          "`docker ps --format '{{.Names}}\\t{{.Ports}}'`"
        ],
        [
          "Privileged ports",
          "Binding below 1024 as a non-root user fails with EACCES, not EADDRINUSE. Different error, often confused with this one.",
          "Read the `code` field on the error, not just the message"
        ]
      ],
      "caption": "Cases where the port is unavailable without a visible owner. Platform behaviour changes between releases, so confirm on yours."
    },
    {
      "t": "p",
      "x": "The Hyper-V case is the one that burns the most time, because it appears to be random. Reservations shift after a reboot, so a port that worked yesterday is refused today with nothing listening on it. Picking a port outside the excluded ranges is the practical fix. Containers are a close second for confusion, and they overlap with the failure modes in [Docker container exits immediately](/guides/docker-container-exits-immediately/): a container that keeps restarting can briefly hold a published port each time it comes back."
    },
    {
      "t": "h2",
      "x": "Stop it happening again"
    },
    {
      "t": "p",
      "x": "A server with no `error` handler turns a recoverable condition into an unhandled exception and a stack trace nobody reads. Fail with a sentence that says what to do instead."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const port = Number(process.env.PORT ?? 3000)\nconst server = app.listen(port, () => {\n  console.log(`listening on http://localhost:${port}`)\n})\n\nserver.on('error', (err) => {\n  if (err.code === 'EADDRINUSE') {\n    console.error(`Port ${port} is in use. Find the owner with:`)\n    console.error(`  lsof -nP -iTCP:${port} -sTCP:LISTEN`)\n    process.exit(1)\n  }\n  throw err\n})"
    },
    {
      "t": "p",
      "x": "Then make shutdown reliable, so the next restart is clean. Handle both signals, close the server, and keep a timer as the backstop for a close that hangs on a keep-alive connection. Note the `unref()`: without it, the timer itself keeps the event loop alive and you have reinvented the problem."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const shutdown = (signal) => {\n  console.log(`${signal} received, closing`)\n  server.close(() => process.exit(0))\n\n  // Node 18.2+ : drop idle keep-alive sockets so close() can finish\n  server.closeIdleConnections?.()\n\n  setTimeout(() => {\n    console.error('close timed out, forcing exit')\n    process.exit(1)\n  }, 5000).unref()\n}\n\nfor (const signal of ['SIGINT', 'SIGTERM']) {\n  process.on(signal, () => shutdown(signal))\n}"
    },
    {
      "t": "ul",
      "items": [
        "**Let the OS choose in tests.** Bind to port `0` and read `server.address().port`. Parallel test runs then never collide, and no cleanup step can leave a fixed port bound.",
        "**Give each project a distinct port.** Three services all defaulting to 3000 guarantees a weekly collision. Put the port in `.env` and commit a documented `.env.example`.",
        "**In containers, change the host side only.** `-p 3001:3000` moves the published port without touching application config.",
        "**Add a `predev` script that checks the port.** Cheaper than reading a stack trace, and it can print the owning PID before anything starts.",
        "**Treat a restart loop as the real bug.** If you free the same port daily, shutdown is broken. Fix that rather than the symptom."
      ]
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Unix sockets fail differently",
      "x": "If your server listens on a filesystem path rather than a TCP port, EADDRINUSE means a stale socket file is sitting there after an unclean exit. No process owns it. Deleting the file with `rm /tmp/app.sock` resolves it, which is also why killing with `SIGKILL` costs you something: a `SIGTERM` handler would have unlinked it on the way out."
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How do I kill whatever is using port 3000?",
          "a": "Identify it first with `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS or Linux, or `Get-NetTCPConnection -LocalPort 3000 -State Listen` on Windows. Then send `SIGTERM` with `kill <pid>` and give it a second or two. Use `kill -9` only if the process is still there afterwards, since `SIGKILL` skips every cleanup handler the program has."
        },
        {
          "q": "Why does the port stay in use after I closed the terminal?",
          "a": "Closing a terminal does not reliably end what it started. Processes launched in the background, under `nohup`, or inside a detached tmux or screen session keep running, and so do child processes orphaned when the parent exits. Ctrl-C only signals the foreground process group, which is why background workers survive it. Look for the owner by PID rather than assuming it died with the window."
        },
        {
          "q": "Is TIME_WAIT causing my EADDRINUSE error?",
          "a": "Probably not. Node, Flask, Python's `http.server` and most other frameworks set `SO_REUSEADDR` on listening sockets by default, which is precisely what allows a rebind while old connections sit in `TIME_WAIT`. Run `ss -tan | grep :3000`: if there is a `LISTEN` row, a live process holds the port and `TIME_WAIT` is irrelevant. If there is no `LISTEN` row, the port is free and your error has another source."
        },
        {
          "q": "What does ':::3000' mean in the error message?",
          "a": "It is the IPv6 wildcard address `::` followed by the port, so the conflicting socket is bound to every interface rather than to one specific address. That matters because a wildcard binding blocks narrower ones on the same port and vice versa. An error naming `127.0.0.1` instead means only loopback is affected, and binding to a specific external address may still succeed."
        },
        {
          "q": "Nothing shows up in lsof but the port is still in use. What now?",
          "a": "On Windows or WSL2, check for a Hyper-V reservation with `netsh interface ipv4 show excludedportrange protocol=tcp` in an elevated prompt; reserved ranges hold ports with no process attached and shift after a reboot. On macOS, system services such as AirPlay Receiver occupy ports including 5000 and 7000 on recent versions. Also confirm the error code is really `EADDRINUSE` and not `EACCES`, which is what you get binding below port 1024 without privileges."
        },
        {
          "q": "How do I avoid port conflicts in my test suite?",
          "a": "Bind to port `0` and let the kernel assign a free one, then read the real port back from `server.address().port` and pass it to your test client. Tests can run in parallel safely, and a crashed test run cannot leave a well-known port occupied for the next one. Hardcoding a port and cleaning up afterwards only works when cleanup always runs, which is the assumption that breaks first."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "Docker container exits immediately",
          "desc": "Published ports, restart loops and why a container stops as soon as PID 1 does.",
          "href": "/guides/docker-container-exits-immediately/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "PostgreSQL connection refused",
          "desc": "The other half of the port problem: when nothing is listening where you expect.",
          "href": "/guides/postgres-connection-refused/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "Node 'Cannot find module'",
          "desc": "Resolution order, ESM against CommonJS, and the path cases that really cause it.",
          "href": "/guides/cannot-find-module-node/",
          "eyebrow": "Troubleshooting"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-23",
  "updated": "2026-12-23",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/",
    "/reviews/best-crm-for-small-business/"
  ]
};
