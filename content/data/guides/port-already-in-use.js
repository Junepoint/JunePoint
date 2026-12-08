module.exports = {
  "slug": "port-already-in-use",
  "title": "EADDRINUSE: Find and Free a Port That Is In Use",
  "h1": "Port already in use: find the process, then free the port",
  "eyebrow": "Troubleshooting",
  "description": "EADDRINUSE means something is already bound to that port. Find the owning process on Linux, macOS or Windows, then stop it cleanly.",
  "standfirst": "The error is not a mystery: some live process holds the address you asked for. Identify it first, stop it in the right order, then fix the crash path that left it running.",
  "keywords": [
    "eaddrinuse",
    "address already in use",
    "kill process on port",
    "find process using port",
    "port 3000 in use"
  ],
  "cardDesc": "Identify the process holding a port, stop it in the right order, and stop crashes from leaving orphans.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "`EADDRINUSE` always means the same thing: a socket is already bound to that address and port. Find the owner before you kill anything.",
        "Linux: `ss -ltnp | grep ':3000'`. macOS: `lsof -nP -iTCP:3000 -sTCP:LISTEN`. Windows: `netstat -ano | findstr :3000`.",
        "Send `SIGTERM` first and give it a few seconds. `kill -9` skips shutdown handlers and orphans child processes, which is often what created the problem.",
        "After a crash the usual culprit is an orphaned child or a watcher that respawned, not a socket stuck in `TIME_WAIT`.",
        "A bind failure on port 5000 on macOS is usually AirPlay Receiver. A bind failure below port 1024 is `EACCES`, which is a different problem."
      ]
    },
    {
      "t": "h2",
      "x": "Read the error before you act on it"
    },
    {
      "t": "p",
      "x": "Every runtime reports the same kernel error, `EADDRINUSE`, in its own wording. The useful part is the address, not the message."
    },
    {
      "t": "code",
      "lang": "text",
      "x": "# Node\nError: listen EADDRINUSE: address already in use :::3000\n\n# Python (Linux; errno is 48 on macOS, 10048 on Windows)\nOSError: [Errno 98] Address already in use\n\n# Go\nlisten tcp :8080: bind: address already in use\n\n# Java\njava.net.BindException: Address already in use"
    },
    {
      "t": "p",
      "x": "Look closely at the host part. `:::3000` means the wildcard address, so the bind covers every interface. `127.0.0.1:3000` means loopback only. That distinction matters because a wildcard listener and a specific-address listener on the same port conflict with each other: if something holds `0.0.0.0:3000`, you cannot bind `127.0.0.1:3000`, and the reverse is also true. Two processes can share a port only when both set `SO_REUSEPORT`, which almost nothing does by accident."
    },
    {
      "t": "h2",
      "x": "Find the process that owns the port"
    },
    {
      "t": "p",
      "x": "Ask the kernel which process holds the listening socket. Do not guess from your shell history."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Linux: listening TCP sockets, numeric ports, with the owning process\nss -ltnp | grep ':3000'\n\n# Filter in ss itself, and use sudo to see other users' processes\nsudo ss -ltnp 'sport = :3000'\n\n# macOS and Linux: listeners only, no DNS or service-name lookups\nlsof -nP -iTCP:3000 -sTCP:LISTEN\n\n# Everything touching the port, including established connections\nlsof -nP -i :3000\n\n# Linux fallback when lsof is not installed\nsudo fuser -v 3000/tcp"
    },
    {
      "t": "code",
      "lang": "powershell",
      "x": "# Windows PowerShell: the owning PID, then the process behind it\nGet-NetTCPConnection -LocalPort 3000 -State Listen |\n  Select-Object LocalAddress, LocalPort, OwningProcess\n\nGet-Process -Id (Get-NetTCPConnection -LocalPort 3000 -State Listen).OwningProcess\n\n# cmd.exe equivalent\nnetstat -ano | findstr :3000\ntasklist /FI \"PID eq 1234\""
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Why the PID column is sometimes blank",
      "x": "`ss` and `netstat` only show process details for sockets you are allowed to see. An empty PID column on Linux usually means the socket belongs to another user, including a container or a system service, so rerun with `sudo`. On macOS, `lsof` needs root to show other users' processes too."
    },
    {
      "t": "table",
      "head": [
        "Task",
        "Linux",
        "macOS",
        "Windows"
      ],
      "rows": [
        [
          "Who listens on 3000",
          "`ss -ltnp 'sport = :3000'`",
          "`lsof -nP -iTCP:3000 -sTCP:LISTEN`",
          "`Get-NetTCPConnection -LocalPort 3000`"
        ],
        [
          "Ask it to stop",
          "`kill <pid>`",
          "`kill <pid>`",
          "`Stop-Process -Id <pid>`"
        ],
        [
          "Force it to stop",
          "`kill -9 <pid>`",
          "`kill -9 <pid>`",
          "`taskkill /PID <pid> /F`"
        ],
        [
          "Kill by port directly",
          "`sudo fuser -k 3000/tcp`",
          "`npx kill-port 3000`",
          "`npx kill-port 3000`"
        ],
        [
          "Include child processes",
          "`kill -- -<pgid>`",
          "`pkill -P <pid>`",
          "`taskkill /PID <pid> /T /F`"
        ]
      ],
      "caption": "Equivalent commands per platform. Replace 3000 with your port."
    },
    {
      "t": "h2",
      "x": "Stop it without making things worse"
    },
    {
      "t": "p",
      "x": "Check what you are about to kill. A PID that turns out to be Postgres, a shared Redis instance or a colleague's tunnel deserves a second look, and the elapsed-time column is a good hint: a process that has been up for three weeks is not your dev server."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# 1. Identify it properly: parent, owner, uptime, full command line\nps -p 48213 -o pid,ppid,user,etime,command\n\n# 2. Ask it to shut down\nkill 48213              # SIGTERM\n\n# 3. Wait a couple of seconds, then verify the port is free\nss -ltnp | grep ':3000'\n\n# 4. Only now, if it is still bound\nkill -9 48213           # SIGKILL\n\n# Shortcut for a dev server you are certain about\nnpx kill-port 3000"
    },
    {
      "t": "p",
      "x": "The order is not ceremony. `SIGTERM` gives the process a chance to run its shutdown path: flush writes, drain in-flight requests, remove a PID or lock file, stop its own children. `SIGKILL` cannot be caught, so none of that happens. Children get reparented to `init` and keep running, which means a hasty `kill -9` on a wrapper script is a common way to create the exact orphan you will be hunting ten seconds later."
    },
    {
      "t": "note",
      "kind": "danger",
      "title": "Do not SIGKILL a database backend",
      "x": "Sending `SIGKILL` to a PostgreSQL backend makes the postmaster assume shared memory is corrupt. It terminates every other session with `WARNING:  terminating connection because of crash of another server process` and enters recovery. Stop the server with `pg_ctl stop` or your service manager instead. The same caution applies to any process holding mutable state that something else reads."
    },
    {
      "t": "h2",
      "x": "Why the port is still busy after a crash"
    },
    {
      "t": "p",
      "x": "This is the part that feels supernatural: the app crashed, the terminal came back, and the port is still taken. In nearly every case the listener never died. Something else did."
    },
    {
      "t": "ul",
      "items": [
        "**The wrapper died, the server did not.** `npm run dev` spawns a shell, which spawns Node. Killing the npm process, or closing its terminal pane, can leave the Node process holding the socket. `ps -ef | grep node` usually finds it immediately.",
        "**A watcher respawned it.** `nodemon`, `vite`, `tsx watch` and `concurrently` restart on file changes. If the old instance exited slowly or not at all, the new one hits `EADDRINUSE` and you see the error from a process that is, confusingly, your own tooling.",
        "**A detached or double-forked child survived.** Ctrl-C sends `SIGINT` to the foreground process group only. Anything started with `&`, `nohup`, `setsid` or `detached: true` is outside that group and keeps running.",
        "**A debugger is holding it.** A process paused on a breakpoint still owns its sockets. So does one stopped with Ctrl-Z, which is suspended rather than terminated; `jobs` and `fg` will show it.",
        "**A supervisor restarted it.** systemd with `Restart=always`, pm2, supervisord and Kubernetes all exist to bring your service back. Check `systemctl status myapp` or `pm2 list` before blaming anything else.",
        "**A container publishes the port.** Docker holds the host port through its own proxy process, so `lsof` points at `docker-proxy` or `com.docker.backend` rather than your code."
      ]
    },
    {
      "t": "p",
      "x": "One thing that is *not* a cause: a defunct process. If `ps` shows `<defunct>`, the process has already exited and the kernel released its file descriptors. A zombie holds a slot in the process table and nothing else, so look at its parent, which is the process that has failed to reap it and may well be the one still listening."
    },
    {
      "t": "h3",
      "x": "TIME_WAIT, and why it is rarely your problem"
    },
    {
      "t": "p",
      "x": "The usual folk explanation is `TIME_WAIT`: the kernel keeps a closed connection around so late packets do not land on a new one. On Linux that wait is a compile-time 60 seconds. It is real, and it is almost never why your server will not start."
    },
    {
      "t": "p",
      "x": "`TIME_WAIT` applies to connections, not listening sockets, and only to whichever side closed first. A server that accepted a thousand requests may leave a thousand `TIME_WAIT` entries on port 3000, yet a fresh listener can still bind, because `SO_REUSEADDR` permits a bind when the only conflicting sockets are in that state. Node sets `SO_REUSEADDR` for you through libuv. Python's `http.server.HTTPServer` sets it, while a bare `socket.bind` does not, which is why hand-rolled socket code is where you actually meet this."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Separate the two cases: is there a LISTEN, or only TIME_WAIT?\nss -tan | grep ':3000'\n\n# LISTEN    0 511 0.0.0.0:3000  0.0.0.0:*       <- a live listener, kill it\n# TIME-WAIT 0 0   10.0.0.4:3000 10.0.0.9:51234  <- harmless leftovers"
    },
    {
      "t": "p",
      "x": "If you see a `LISTEN` line, your port is genuinely held and no amount of waiting will help. If you see only `TIME-WAIT` and the bind still fails, set `SO_REUSEADDR` in your own code rather than lowering kernel timeouts. Tuning `net.ipv4.tcp_fin_timeout` is cargo-culted advice here; it governs `FIN_WAIT_2`, not `TIME_WAIT`, so it does not do what the blog posts claim."
    },
    {
      "t": "h2",
      "x": "When it is not your process at all"
    },
    {
      "t": "p",
      "x": "Three cases waste a lot of time because the port looks free and the bind still fails."
    },
    {
      "t": "p",
      "x": "**Port 5000 on macOS.** Recent macOS versions run AirPlay Receiver on ports 5000 and 7000, owned by Control Center. `lsof` shows a process named something like `ControlCe`, and killing it accomplishes nothing because launchd restarts it. Turn AirPlay Receiver off in System Settings, under General, or move your app to another port. Flask's old default of 5000 is why this trips up so many Python tutorials."
    },
    {
      "t": "p",
      "x": "**Ports below 1024.** These are privileged. Binding one as a normal user gives you `EACCES`, not `EADDRINUSE`, and the fix is a capability (`setcap cap_net_bind_service=+ep`), a reverse proxy, or a port redirect, not a kill command."
    },
    {
      "t": "p",
      "x": "**Reserved ranges on Windows.** Hyper-V and WSL reserve blocks of dynamic ports, and anything inside a reserved block fails to bind even though nothing is listening. Check them before you go hunting for a process."
    },
    {
      "t": "code",
      "lang": "powershell",
      "x": "# Which TCP ranges are already excluded from use?\nnetsh interface ipv4 show excludedportrange protocol=tcp\n\n# Ranges reserved for dynamic allocation\nnetsh interface ipv4 show dynamicport tcp"
    },
    {
      "t": "h2",
      "x": "Docker and Compose"
    },
    {
      "t": "p",
      "x": "Docker reports the conflict in its own words, usually ending in `Bind for 0.0.0.0:3000 failed: port is already allocated`. The port may be held by another container, by a stale container from a previous Compose run, or by a process on the host."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Which container published this host port?\ndocker ps --filter \"publish=3000\"\n\n# Include stopped containers; a stale one can still own the mapping\ndocker ps -a --filter \"publish=3000\"\n\n# Clear a previous Compose run properly\ndocker compose down --remove-orphans\n\n# Change the host side only; the container keeps its own port\n# ports: [\"3001:3000\"]"
    },
    {
      "t": "p",
      "x": "Never kill `docker-proxy` directly. The daemon owns it, will not notice it is gone in any useful way, and the container's networking is left inconsistent. Stop the container instead. If a container that will not stay up is part of the same mess, the symptoms overlap with those in [Docker container exits immediately](/guides/docker-container-exits-immediately/)."
    },
    {
      "t": "h2",
      "x": "Make the next crash clean up after itself"
    },
    {
      "t": "p",
      "x": "A server that handles its termination signals releases the port on the way out, and a dev loop that stops cleanly does not need this article twice a week. The pattern is small."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const server = app.listen(3000);\n\nfunction shutdown(signal) {\n  return () => {\n    console.log(`${signal} received, draining`);\n\n    // Stop accepting, then wait for in-flight requests\n    server.close((err) => {\n      process.exit(err ? 1 : 0);\n    });\n\n    // Keep-alive sockets will otherwise hold close() open\n    server.closeIdleConnections?.();\n\n    // Do not hang forever on a stuck request\n    setTimeout(() => process.exit(1), 10000).unref();\n  };\n}\n\nprocess.on('SIGINT', shutdown('SIGINT'));   // Ctrl-C\nprocess.on('SIGTERM', shutdown('SIGTERM')); // docker stop, systemd, k8s"
    },
    {
      "t": "p",
      "x": "`closeIdleConnections` is a relatively recent addition to Node's HTTP server, so the optional-call syntax above keeps the code working on older runtimes; check the documentation for your version rather than assuming. Two details are easy to miss. First, `server.close()` waits for open connections, and HTTP keep-alive means browsers hold sockets open for a while, which is why a graceful shutdown can appear to hang for no reason. Second, inside Docker, `SIGTERM` reaches PID 1 only; if your container starts the app through a shell, the signal stops at the shell. Use the exec form of `CMD`, or an init process, so your code actually receives it."
    },
    {
      "t": "p",
      "x": "The other half of the fix is not caring which port you get. For tests and ephemeral services, bind port 0 and let the kernel assign a free one."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "// Port 0 means \"any free port\"; read back what you actually got\nconst server = app.listen(0, () => {\n  const { port } = server.address();\n  console.log(`listening on http://127.0.0.1:${port}`);\n});"
    },
    {
      "t": "p",
      "x": "That removes a whole class of flaky test failures, the kind where two suites running in parallel fight over a hard-coded port. For a dev server you need at a known address, read the port from the environment with a default (`process.env.PORT || 3000`) so you can step around a conflict without editing code."
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How do I find what process is using port 3000?",
          "a": "On Linux, run ss -ltnp 'sport = :3000', adding sudo if the PID column is empty. On macOS, run lsof -nP -iTCP:3000 -sTCP:LISTEN. On Windows, run Get-NetTCPConnection -LocalPort 3000 in PowerShell, or netstat -ano | findstr :3000 in cmd, then look up the PID with Get-Process or tasklist."
        },
        {
          "q": "Why does port 3000 stay in use after I stop the server?",
          "a": "Because the listener usually did not stop. The most common causes are a Node process that outlived the npm or shell wrapper you killed, a watcher such as nodemon that respawned, a detached child outside the terminal's process group, a process suspended with Ctrl-Z, or a supervisor like systemd or pm2 restarting the service. Check ps -ef for your runtime before assuming anything exotic."
        },
        {
          "q": "Is it safe to use kill -9 on a process holding a port?",
          "a": "For a local dev server, usually yes. For anything holding state, no. SIGKILL cannot be caught, so the process skips its shutdown path: no flushed writes, no removed lock files, no stopping of its own children, which then survive as orphans. Send SIGTERM first, wait a few seconds, and escalate only if the port is still bound."
        },
        {
          "q": "What does EADDRINUSE actually mean?",
          "a": "It is the POSIX error returned by bind() when the requested address and port combination is already taken. Errno 98 on Linux, 48 on macOS, 10048 on Windows. It refers to the address as well as the port, which is why a wildcard listener on 0.0.0.0:3000 blocks a bind to 127.0.0.1:3000 and vice versa."
        },
        {
          "q": "Why can I not use port 5000 on my Mac?",
          "a": "AirPlay Receiver listens on ports 5000 and 7000 on recent macOS versions, owned by Control Center. Killing that process does not help because launchd restarts it. Disable AirPlay Receiver in System Settings under General, or run your app on a different port. This is the usual reason a Flask tutorial fails on a Mac and works everywhere else."
        },
        {
          "q": "Does TIME_WAIT cause address already in use?",
          "a": "Rarely. TIME_WAIT applies to closed connections rather than listening sockets, and SO_REUSEADDR lets a new listener bind despite them. Node sets that option by default; a raw socket.bind in Python does not. Run ss -tan | grep ':3000' and check whether there is a real LISTEN line. If there is, a process is holding the port and waiting will not free it."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "Docker container exits immediately",
          "desc": "Exit codes, PID 1 and the logs that tell you why a container stopped.",
          "href": "/guides/docker-container-exits-immediately/",
          "eyebrow": "Guide"
        },
        {
          "title": "PostgreSQL connection refused",
          "desc": "Work through process, port, listen_addresses and pg_hba.conf in order.",
          "href": "/guides/postgres-connection-refused/",
          "eyebrow": "Guide"
        },
        {
          "title": "Node 'Cannot find module'",
          "desc": "How Node resolves a specifier, and where ESM and CommonJS diverge.",
          "href": "/guides/cannot-find-module-node/",
          "eyebrow": "Guide"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-08",
  "updated": "2026-12-08",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/",
    "/reviews/best-crm-for-small-business/"
  ]
};
