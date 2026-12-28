module.exports = {
  "slug": "port-already-in-use",
  "title": "Port Already in Use: Find and Kill the Process",
  "h1": "EADDRINUSE: find what owns the port and take it back",
  "eyebrow": "Troubleshooting",
  "description": "Identify the process holding a TCP port on macOS, Linux and Windows, kill it safely, and understand why a port stays bound after a crash.",
  "standfirst": "Something is already bound to that address and port. Find out what, decide whether it should die, then stop it cleanly rather than reaching straight for kill -9.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "kill process on port",
    "address already in use",
    "find process using port"
  ],
  "cardDesc": "Locate the process bound to a port, stop it without orphaning its children, and fix the crash pattern that caused it.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "`EADDRINUSE` means a socket is already bound to that address and port combination. It is not a firewall, DNS or permissions problem.",
        "Identify the owner first: `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS and Linux, `netstat -ano | findstr :3000` on Windows.",
        "After a crash, the usual cause is an orphaned child process that outlived the parent you killed, not a socket stuck in `TIME_WAIT`.",
        "Send `SIGTERM` and give the process a second to close. `kill -9` skips every cleanup handler and can leave behind the very children that hold the port.",
        "If nothing at all appears to be listening, suspect a dual-stack IPv6 bind, a published container port, or a reserved port range on Windows."
      ]
    },
    {
      "t": "h2",
      "x": "Read the error first, because it names the address"
    },
    {
      "t": "p",
      "x": "The address in the message is the single most useful piece of information you have, and most people skip past it. `:::3000` is not the same as `127.0.0.1:3000`. The first is a wildcard IPv6 bind, which on most systems also covers IPv4 through mapped addresses, so it collides with anything already holding `0.0.0.0:3000`. The second is loopback only. A process bound to loopback will happily coexist with a process bound to a specific LAN address on the same port number, and that asymmetry explains a lot of confusing reports where the port is in use for one service and free for another."
    },
    {
      "t": "table",
      "head": [
        "Runtime",
        "What the failure looks like"
      ],
      "rows": [
        [
          "Node.js",
          "`Error: listen EADDRINUSE: address already in use :::3000`"
        ],
        [
          "Python",
          "`OSError: [Errno 98] Address already in use` (errno 48 on macOS and BSD)"
        ],
        [
          "Go",
          "`listen tcp :8080: bind: address already in use`"
        ],
        [
          "JVM",
          "`java.net.BindException: Address already in use`"
        ],
        [
          "nginx",
          "`nginx: [emerg] bind() to 0.0.0.0:80 failed (98: Address already in use)`"
        ],
        [
          "Docker",
          "`Bind for 0.0.0.0:8080 failed: port is already allocated`"
        ]
      ],
      "caption": "The wording differs, the syscall does not. All of these are a failed bind(2)."
    },
    {
      "t": "note",
      "kind": "info",
      "title": "EADDRINUSE is not EACCES",
      "x": "Trying to bind a port below 1024 as a non-root user gives you `EACCES`, or `Permission denied`, not `EADDRINUSE`. If you see a permission error on port 80 or 443, nothing is holding the port. You need a capability, a reverse proxy in front, or a higher port number."
    },
    {
      "t": "h2",
      "x": "Find the process that owns the port"
    },
    {
      "t": "p",
      "x": "Three tools cover almost every Unix-like machine. Use whichever is installed."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# macOS and Linux, listeners only, no name resolution (faster, clearer)\nlsof -nP -iTCP:3000 -sTCP:LISTEN\n\n# Linux: ss is usually present even when lsof is not.\n# Process names for other users' sockets require privileges.\nsudo ss -lptn 'sport = :3000'\n\n# Quick and dirty: which PIDs touch this port at all?\nfuser 3000/tcp\n\n# Once you have a PID, find out what it actually is before killing it\nps -p 48219 -o pid,ppid,user,etime,command"
    },
    {
      "t": "p",
      "x": "That last command matters more than it looks. A bare PID tells you nothing. The parent PID tells you whether this is an orphan that got reparented to init, the elapsed time tells you whether it predates your last crash, and the full command line usually tells you immediately whether this is your dev server, a leftover test runner, or something you genuinely did not want to kill, like a database or a VPN helper."
    },
    {
      "t": "code",
      "lang": "powershell",
      "x": "# Windows, PowerShell\nGet-NetTCPConnection -LocalPort 3000 -State Listen |\n  Select-Object LocalAddress, LocalPort, OwningProcess\n\n# Resolve the PID to something human-readable\nGet-Process -Id 14820 | Format-List Id, ProcessName, Path, StartTime\n\n# Older shells, or cmd.exe\nnetstat -ano | findstr :3000"
    },
    {
      "t": "h2",
      "x": "Stop it in the right order"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Ask politely",
          "x": "`SIGTERM` is the default signal and gives the process a chance to close its listener, flush logs and shut down its own children. Most well-behaved servers exit within a second.",
          "code": "kill 48219"
        },
        {
          "title": "Check whether it actually went",
          "x": "Do not assume. Re-run the lookup. If the PID is gone but the port is still held, you are looking at a second process, which is the common case with watchers and process managers.",
          "code": "lsof -nP -iTCP:3000 -sTCP:LISTEN"
        },
        {
          "title": "Escalate only if it hangs",
          "x": "`SIGKILL` cannot be caught, so the process dies with its file descriptors open and its children orphaned. The kernel releases the socket, but any child that inherited the listening descriptor keeps the port bound.",
          "code": "kill -9 48219"
        },
        {
          "title": "Kill the tree, not the leaf",
          "x": "When a supervisor spawned the server, signal the process group instead. The negative PID targets the whole group, which is what you usually wanted in the first place.",
          "code": "kill -TERM -48219   # note the leading minus: process group"
        }
      ]
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "Two shortcuts worth knowing, and their cost",
      "x": "`fuser -k 3000/tcp` sends `SIGKILL` by default, with no warning. Use `fuser -k -TERM 3000/tcp` if you want a clean exit. And `killall node` or `pkill -f node` will cheerfully take down every Node process you own, including the editor language server and the unrelated job you forgot was running. Targeting a PID is slower to type and much harder to regret."
    },
    {
      "t": "h2",
      "x": "Why the port is still held after a crash"
    },
    {
      "t": "p",
      "x": "Here is the part that surprises people: a crash does not leave the port bound. When a process dies, for any reason, the kernel closes its descriptors and releases the socket. If the port is still occupied, something is still alive. The question is what."
    },
    {
      "t": "h3",
      "x": "An orphaned child inherited the socket"
    },
    {
      "t": "p",
      "x": "This is the most common answer by a wide margin. File descriptors survive `fork()`. If your dev server spawned a worker, a build watcher or a child via `child_process.spawn`, that child holds a copy of the listening descriptor. Kill the parent with `-9` and the parent is gone, but the child is reparented to init and carries on holding the port. The elapsed time from `ps` gives it away, because the orphan is usually older than your most recent start attempt."
    },
    {
      "t": "h3",
      "x": "A watcher restarted it faster than you killed it"
    },
    {
      "t": "p",
      "x": "`nodemon`, `tsx watch`, `air`, `cargo watch` and friends exist to restart your process. If the old instance has not finished releasing the port when the new one boots, you get `EADDRINUSE` on startup, often intermittently, and often only on a slower machine or a cold cache. The restart then loops. Watch the timestamps: a bind failure that appears roughly half a second after a file save is a race, not a stale process."
    },
    {
      "t": "h3",
      "x": "You detached it and forgot"
    },
    {
      "t": "p",
      "x": "A `&` in a shell that you later closed, a `nohup`, a tmux pane you detached three days ago, a `docker run -d` from last week. These all look like nothing is running, because nothing is running in the terminal in front of you. The container case is worth checking explicitly, since `lsof` will point at `docker-proxy` or at nothing obvious at all depending on your networking mode."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Is a container publishing it?\ndocker ps --format 'table {{.Names}}\\t{{.Ports}}'\n\n# Compose projects you may have forgotten\ndocker compose ls\n\n# Release it\ndocker stop <name>"
    },
    {
      "t": "h2",
      "x": "The TIME_WAIT answer is usually wrong"
    },
    {
      "t": "p",
      "x": "Search for this error and you will be told, repeatedly, that the socket is stuck in `TIME_WAIT` for up to two minutes and you simply have to wait. That explanation is mostly folklore for the case you are actually in."
    },
    {
      "t": "p",
      "x": "`TIME_WAIT` applies to the connections that were accepted on the listener, not to the listening socket itself. The side that closes first holds the four-tuple for a while so that late duplicate packets cannot be mistaken for a new connection. Rebinding a listener while old accepted connections linger in `TIME_WAIT` is exactly what `SO_REUSEADDR` permits, and Node, Go and most server frameworks set that option on the listening socket by default. So on Linux and macOS, with a normal server, lingering `TIME_WAIT` entries do not block a restart."
    },
    {
      "t": "p",
      "x": "When waiting does appear to fix it, something else was usually happening: the orphan finally exited, or a watcher's restart race resolved itself. If you want to confirm, look at the state column. `LISTEN` means a live process owns the port. A screen full of `TIME_WAIT` with no `LISTEN` line means the port is free and your problem is somewhere else."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Linux: show states, not just listeners\nss -tan 'sport = :3000'\n\n# macOS\nnetstat -an | grep 3000"
    },
    {
      "t": "note",
      "kind": "danger",
      "title": "Do not tune the kernel to fix a dev server",
      "x": "Advice to set `net.ipv4.tcp_tw_reuse`, or to lower `tcp_fin_timeout`, turns up constantly in these threads. Those settings exist for high-volume connection churn on busy servers and carry real trade-offs with NAT and duplicate segments. They are the wrong tool for a port that will not free up on a laptop, and `net.ipv4.tcp_tw_recycle` was removed from Linux years ago precisely because it broke clients behind NAT."
    },
    {
      "t": "h2",
      "x": "Nothing is listening and the bind still fails"
    },
    {
      "t": "p",
      "x": "When the lookup comes back empty, work through these. Each one produces the same error from a different cause."
    },
    {
      "t": "ul",
      "items": [
        "**You looked as the wrong user.** `lsof` and `ss` hide process details for sockets you do not own. Re-run with `sudo` before concluding the port is free.",
        "**An IPv6 wildcard bind is in the way.** A process on `[::]:3000` generally blocks `0.0.0.0:3000` as well, because the dual-stack listener accepts IPv4-mapped addresses. Check both families, not just the one your error quoted.",
        "**macOS AirPlay Receiver takes 5000 and 7000.** Since macOS Monterey, the Control Center process binds these, which breaks the long-standing Flask and .NET default of port 5000. You can turn AirPlay Receiver off in System Settings under General and AirDrop & Handoff, or simply move your app's port. Verify the location in your own macOS version, since Apple moves these panels between releases.",
        "**Windows reserves ranges you cannot see.** Hyper-V, WSL2 and Docker Desktop claim dynamic port blocks. Run `netsh interface ipv4 show excludedportrange protocol=tcp` in an elevated prompt. If your port sits inside an excluded range, no process owns it and no amount of killing will help. Reserve your port explicitly or pick one outside the ranges.",
        "**You are looking in the wrong namespace.** Inside a container, a VM or a WSL distribution, the port table is not the host's. Check from whichever side is doing the bind."
      ]
    },
    {
      "t": "h2",
      "x": "Make it stop happening"
    },
    {
      "t": "p",
      "x": "Killing the process is the fix for today. Handling signals is the fix for the rest of the month. The pattern below closes the listener on `SIGINT` and `SIGTERM`, and sets a hard deadline so a stuck keep-alive connection cannot hold the shutdown open forever."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const server = app.listen(process.env.PORT || 3000)\n\nlet shuttingDown = false\n\nfunction shutdown(signal) {\n  if (shuttingDown) return\n  shuttingDown = true\n  console.log(`${signal} received, closing listener`)\n\n  server.close((err) => {\n    process.exit(err ? 1 : 0)\n  })\n\n  // Idle keep-alive sockets keep server.close() pending.\n  // closeAllConnections() is available from Node 18.2.0 onward.\n  if (typeof server.closeAllConnections === 'function') {\n    server.closeAllConnections()\n  }\n\n  // Last resort, so a hung handler cannot block forever.\n  setTimeout(() => process.exit(1), 10_000).unref()\n}\n\nfor (const signal of ['SIGINT', 'SIGTERM']) {\n  process.on(signal, () => shutdown(signal))\n}"
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Registering a handler makes Ctrl-C your responsibility",
      "x": "Once you listen for `SIGINT`, the default behaviour of exiting is gone. If your handler never reaches `process.exit`, Ctrl-C will appear to do nothing and you will be back here looking for the PID. The timeout in the example above is the safety net for exactly that."
    },
    {
      "t": "p",
      "x": "For test suites, stop fighting over fixed ports entirely. Binding to port `0` asks the kernel for any free port, and you read back which one you got. Parallel test workers then cannot collide by construction, which removes a whole category of flaky CI failures that look like timeouts but are really bind errors swallowed by a framework."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const server = app.listen(0, () => {\n  const { port } = server.address()\n  baseUrl = `http://127.0.0.1:${port}`\n})"
    },
    {
      "t": "p",
      "x": "Two smaller habits help as well. Bind dev servers to `127.0.0.1` rather than `0.0.0.0` unless you specifically need access from another device, which narrows the collision surface and keeps your work off the coffee shop network. And if you use a process manager in development, let it own the lifecycle: `docker compose down`, `pm2 delete`, or stopping the tmux session is more reliable than hunting individual PIDs, because those tools know about the children you cannot see."
    },
    {
      "t": "cards",
      "items": [
        {
          "eyebrow": "Guide",
          "title": "PostgreSQL connection refused",
          "desc": "The mirror image of this problem: nothing is listening where you expected it to be. Check each layer in order.",
          "href": "/guides/postgres-connection-refused/"
        },
        {
          "eyebrow": "Guide",
          "title": "Docker containers that exit immediately",
          "desc": "Why a container stops the moment it starts, and how to read its exit code instead of guessing.",
          "href": "/guides/docker-container-exits-immediately/"
        },
        {
          "eyebrow": "Guide",
          "title": "Diagnosing CORS errors",
          "desc": "Once the server is finally listening, this is often the next thing the browser complains about.",
          "href": "/guides/fix-cors-errors/"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How do I kill the process using port 3000?",
          "a": "Find the PID with `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS or Linux, then `kill <pid>`. On Windows, use `netstat -ano | findstr :3000` and `taskkill /PID <pid>`. Check what the process is with `ps -p <pid> -o command` before killing it, because the port number alone does not tell you whether it belongs to your dev server or to something you depend on."
        },
        {
          "q": "What does EADDRINUSE actually mean?",
          "a": "The `bind()` syscall failed because another socket is already bound to that address and port pair. The address half matters: `127.0.0.1:8080` and `192.168.1.10:8080` are different bindings, while a wildcard bind on `0.0.0.0` or `::` conflicts with all of them. Node, Go, Python and the JVM all surface the same underlying error with different wording."
        },
        {
          "q": "Why is the port still in use after I pressed Ctrl-C?",
          "a": "Almost always because a child process survived. Ctrl-C sends `SIGINT` to the foreground process group, but a detached child, or one spawned by a watcher, may not be in that group, and it inherited a copy of the listening socket. Look for a process whose elapsed time is older than your last start attempt. A second possibility is that your own `SIGINT` handler registered and then never called `process.exit`."
        },
        {
          "q": "Is it safe to use kill -9?",
          "a": "It works, and it is sometimes necessary, but it is the wrong first move. `SIGKILL` cannot be caught, so the process skips its shutdown path entirely: no flushed writes, no closed database connections, and no cleanup of its children. Those orphaned children are a frequent cause of the port still being held after you thought you had freed it. Try `kill` first and escalate only if the process ignores it."
        },
        {
          "q": "Why does macOS say port 5000 is in use when nothing is running?",
          "a": "AirPlay Receiver binds ports 5000 and 7000 on recent macOS versions, which collides with the historical Flask and ASP.NET default. `lsof -nP -iTCP:5000 -sTCP:LISTEN` will show a Control Center process rather than anything of yours. Either disable AirPlay Receiver in System Settings or move your application to another port. Check the current settings path for your macOS release, as Apple has relocated this option between versions."
        },
        {
          "q": "How do I stop tests from colliding on the same port?",
          "a": "Bind to port `0` and let the kernel assign a free one, then read `server.address().port` to build your request URLs. This removes the fixed-port assumption that breaks as soon as tests run in parallel or two branches build at once on the same CI machine. It is a smaller change than it sounds, and it usually deletes a retry loop somewhere."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-28",
  "updated": "2026-12-28",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/"
  ]
};
