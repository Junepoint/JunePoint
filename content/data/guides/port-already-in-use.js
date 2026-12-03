module.exports = {
  "slug": "port-already-in-use",
  "title": "EADDRINUSE: Find the Process Holding Your Port",
  "h1": "Port already in use: find the process, then free the port",
  "eyebrow": "Troubleshooting",
  "description": "EADDRINUSE means a live process still owns the port. How to find it on Linux, macOS and Windows, kill it safely, and stop it coming back after a crash.",
  "standfirst": "One command names the process holding your port. The rest of this page covers why a crashed server keeps hold of it, when TIME_WAIT is genuinely to blame, and what to check when nothing shows up at all.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "kill process on port",
    "address already in use",
    "lsof port in use"
  ],
  "cardDesc": "Find what owns the port, kill it without collateral damage, and fix the crash pattern that revives it.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "`EADDRINUSE` means another socket is already bound to that address and port. The kernel closes every socket when a process exits, so either something is still running, or the address is in a timed-wait or reserved state. There is no third option.",
        "One command finds the owner: `ss -ltnp 'sport = :3000'` on Linux, `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS, `Get-NetTCPConnection -LocalPort 3000 -State Listen` on Windows.",
        "After a crash the culprit is almost always a surviving process rather than a stuck port. Watch-mode restarts, detached children and error handlers that keep the event loop alive account for most of it.",
        "TIME_WAIT only blocks a rebind when the listener did not set `SO_REUSEADDR`. Node, Go and most Python web servers set it for you. Raw socket code does not.",
        "Send SIGTERM before SIGKILL. `kill -9` skips cleanup, which is how you end up with stale Unix socket files and lockfiles to delete by hand."
      ]
    },
    {
      "t": "p",
      "x": "The error is not mysterious and the port is not broken. A `bind()` call failed because the kernel already has a socket on that address, and it is telling you so in the bluntest way available. The work is identifying which process, because the answer changes what you do next."
    },
    {
      "t": "h2",
      "x": "Find out what owns the port"
    },
    {
      "t": "p",
      "x": "Resist the urge to run a kill command first. You want the process name before you decide anything, partly because the owner is sometimes a container, a system service, or a second copy of the thing you are about to restart."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Linux: listening sockets on port 3000, with PID and command\nss -ltnp 'sport = :3000'\n\n# Older boxes without ss\nnetstat -ltnp | grep ':3000'\n\n# macOS, and Linux where lsof is installed\nlsof -nP -iTCP:3000 -sTCP:LISTEN\n\n# UDP services (DNS, StatsD, game servers) need a different flag\nss -lunp 'sport = :8125'"
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "Empty owner column means try sudo",
      "x": "Both `ss` and `lsof` print the PID and command only for processes your user owns. A listening socket with a blank process column is usually root's, or another user's. Rerun with `sudo` before concluding that nothing is there."
    },
    {
      "t": "code",
      "lang": "powershell",
      "x": "# PowerShell\nGet-NetTCPConnection -LocalPort 3000 -State Listen |\n  Select-Object LocalAddress, OwningProcess,\n    @{Name='Process'; Expression={ (Get-Process -Id $_.OwningProcess).ProcessName }}\n\n# cmd.exe\nnetstat -ano | findstr \":3000\" | findstr LISTENING\ntasklist /FI \"PID eq 12345\""
    },
    {
      "t": "h2",
      "x": "Kill it, in the right order"
    },
    {
      "t": "p",
      "x": "SIGTERM first. A web server that gets SIGTERM can drain in-flight requests, flush logs, close its database pool and unlink its socket file. SIGKILL gives it none of that, and you pay for the difference later when a stale `/tmp/app.sock` or a half-written lockfile stops the next start."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Ask politely\nkill 12345\n\n# Still alive a few seconds later? Then force it\nkill -9 12345\n\n# One-liner, restricted to listeners\nkill $(lsof -t -nP -iTCP:3000 -sTCP:LISTEN)\n\n# Linux shortcut, same caveat about scope\nfuser -k -TERM 3000/tcp"
    },
    {
      "t": "note",
      "kind": "danger",
      "title": "The popular one-liner is wider than it looks",
      "x": "`kill -9 $(lsof -t -i:3000)` matches every socket involving port 3000, including *outbound* connections to port 3000 from unrelated programs. On a machine where an editor, a browser tab or a CLI client is talking to something on that port, that command kills them too. Keep `-sTCP:LISTEN` in the expression so you only match the listener."
    },
    {
      "t": "p",
      "x": "On Windows the equivalents are `Stop-Process -Id 12345` or `taskkill /PID 12345 /F`. Convenience wrappers exist for Node projects, such as `npx kill-port 3000`, and they are fine for a dev machine. They are still a kill by port number, so they carry the same risk of hitting something you did not mean to hit."
    },
    {
      "t": "h2",
      "x": "Why it keeps happening after a crash"
    },
    {
      "t": "p",
      "x": "A crash does not leave the port behind. When a process exits, for any reason, the kernel closes its file descriptors, including listening sockets. So \"it crashed and now the port is stuck\" is nearly always a misreading of one of these four situations."
    },
    {
      "t": "h3",
      "x": "The process never actually died"
    },
    {
      "t": "p",
      "x": "This is the big one. A stack trace in your terminal is not an exit. If your code has a `process.on('uncaughtException')` handler, a `try/catch` around the wrong thing, or an unhandled rejection in a Node version that only warns, the server logs its failure and keeps the event loop alive with the listening socket still open. You see the error, assume the process is gone, start another one, and get `EADDRINUSE` from the healthy new instance. Check with `ps` before blaming anything else."
    },
    {
      "t": "h3",
      "x": "A child outlived its parent"
    },
    {
      "t": "p",
      "x": "Interrupting `npm run dev` sends SIGINT to the foreground process group, which usually takes the whole tree down. Usually. If the actual server was spawned detached, launched through a shell wrapper that exec'd oddly, or started by a task runner that forwards signals badly, the server process is reparented to init and carries on holding the port with no visible terminal attached to it. The same goes for killing a specific PID by hand: killing the wrapper does nothing to its children."
    },
    {
      "t": "h3",
      "x": "Something restarted it for you"
    },
    {
      "t": "p",
      "x": "`pm2`, `systemd` with `Restart=always`, Docker with `--restart unless-stopped`, Kubernetes, and your IDE's run configuration all exist to bring a crashed service back. They are doing their job. Killing the PID in that case buys you a second or two before the supervisor spawns a replacement, which looks exactly like a port that refuses to free. Stop the unit, not the process: `systemctl stop myapp`, `pm2 stop myapp`, `docker compose down`."
    },
    {
      "t": "h3",
      "x": "Two watchers, one port"
    },
    {
      "t": "p",
      "x": "Nodemon, `tsx watch`, `vite`, `air` and friends restart on file change. If a save lands while the previous instance is still shutting down, the new one tries to bind before the old one has closed its socket, and you get a transient `EADDRINUSE` that fixes itself on the next save. Two watchers running at once, often one in a forgotten terminal tab and one in the IDE, produce the version that never fixes itself. If the error appears on every single restart, suspect a shutdown path that hangs instead of a port that is held."
    },
    {
      "t": "h2",
      "x": "The TIME_WAIT question"
    },
    {
      "t": "p",
      "x": "TIME_WAIT is the state a TCP endpoint sits in after it closes a connection first, so that late duplicate packets cannot be mistaken for a new connection. On Linux the duration is a compile-time constant of 60 seconds and is not tunable through sysctl, whatever a Stack Overflow answer tells you about `tcp_fin_timeout` (that setting controls FIN_WAIT_2, which is a different thing)."
    },
    {
      "t": "p",
      "x": "Here is the part that matters: `SO_REUSEADDR` lets a new socket bind to an address that only has connections lingering in TIME_WAIT. It does not let you bind over an active listener. So if your port frees up on its own after about a minute, you have found a missing `SO_REUSEADDR`, not a kernel quirk. Node sets it for you on Linux and macOS through libuv, Go's `net` package sets it, and Python's `http.server` and Werkzeug set `allow_reuse_address`. Hand-rolled socket code does not."
    },
    {
      "t": "code",
      "lang": "python",
      "x": "import socket\n\ns = socket.socket()\ns.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)  # bind over TIME_WAIT\ns.bind((\"0.0.0.0\", 3000))\ns.listen()"
    },
    {
      "t": "note",
      "kind": "info",
      "title": "Windows is different on purpose",
      "x": "On Windows, `SO_REUSEADDR` historically allowed a second process to bind over an active listener and steal traffic, which is why portable runtimes do not set it there and why Windows offers `SO_EXCLUSIVEADDRUSE` instead. Advice copied from a Linux answer can be actively wrong on Windows."
    },
    {
      "t": "h2",
      "x": "The 0.0.0.0 versus [::] trap"
    },
    {
      "t": "p",
      "x": "Node's message ends in `:::3000`, which reads like a typo and is actually `::` (the IPv6 wildcard) followed by `:3000`. On Linux, `net.ipv6.bindv6only` defaults to 0, so a socket bound to `[::]:3000` also accepts IPv4 traffic. A process listening there will therefore block a second process trying to bind `0.0.0.0:3000`, even though `ss` shows the first one only under `tcp6`. People stare at that output and conclude the conflict is impossible."
    },
    {
      "t": "p",
      "x": "The rule works in the other direction too. A server bound to `127.0.0.1:3000` does not conflict with one bound to `10.0.0.5:3000`, because the address is part of the identity of the socket. If you need two instances on one machine and one port, give them different interfaces and skip the kill commands entirely."
    },
    {
      "t": "h2",
      "x": "When nothing is listening and bind still fails"
    },
    {
      "t": "p",
      "x": "You have checked with sudo, nothing owns the port, and `bind()` still returns `EADDRINUSE`. Work through these."
    },
    {
      "t": "ul",
      "items": [
        "**A different network namespace.** A Docker container publishing `-p 3000:3000` holds the port on the host through the daemon or a userland proxy, and the owning process may not look like your app at all. Run `docker ps --format '{{.Names}} {{.Ports}}'`. The daemon also fails earlier and differently, with `Bind for 0.0.0.0:3000 failed: port is already allocated`, before your code runs. Our notes on [containers that exit immediately](/guides/docker-container-exits-immediately/) cover the neighbouring failure where the container dies but the port looks busy.",
        "**A Windows reserved port range.** Hyper-V, WSL2 and Docker Desktop reserve blocks of ports for dynamic use, and reservations can grow after sleep or a bad shutdown. Nothing is listening and binds still fail.",
        "**macOS AirPlay Receiver.** Since macOS 12, the ControlCenter process listens on ports 5000 and 7000. Flask, Kestrel and anything else defaulting to 5000 collides with it. Turn AirPlay Receiver off in System Settings, under General, AirDrop and Handoff, or change your port.",
        "**A stale Unix socket file.** Binding a path, not a port, fails with `EADDRINUSE` when the file already exists, even if the process that made it is long gone. Confirm nothing is using it, then `rm /tmp/app.sock`. This is the most common thing `kill -9` leaves behind.",
        "**You are reading the wrong error.** Ports below 1024 give `EACCES`, not `EADDRINUSE`, unless the binary has `CAP_NET_BIND_SERVICE` or you are root. If the error is `EACCES` on port 80, no kill command will help."
      ]
    },
    {
      "t": "code",
      "lang": "powershell",
      "x": "# Windows: ranges the OS has reserved, where nothing appears to listen\nnetsh int ipv4 show excludedportrange protocol=tcp\n\n# Reclaim them (elevated). Restarting WinNAT releases its reservations.\nnet stop winnat\nnet start winnat\n\n# WSL2: full restart of the subsystem, releases its forwarded ports\nwsl --shutdown"
    },
    {
      "t": "h2",
      "x": "What the error looks like in each runtime"
    },
    {
      "t": "table",
      "head": [
        "Runtime",
        "Shape of the message",
        "Worth knowing"
      ],
      "rows": [
        [
          "Node.js",
          "`Error: listen EADDRINUSE: address already in use :::3000`",
          "Check `err.code`, not the message text. The `:::` is the IPv6 wildcard."
        ],
        [
          "Python",
          "`OSError: [Errno 98] Address already in use`",
          "Errno 98 on Linux, 48 on macOS. Same cause, different number."
        ],
        [
          "Go",
          "`listen tcp :8080: bind: address already in use`",
          "Wrapped in a `*net.OpError`; unwrap to a `syscall.Errno` to match on it."
        ],
        [
          "Java",
          "`java.net.BindException: Address already in use`",
          "Often buried several frames under a Spring Boot startup failure block."
        ],
        [
          "ASP.NET Core",
          "`Failed to bind to address http://127.0.0.1:5000: address already in use.`",
          "On macOS, suspect AirPlay before suspecting your own code."
        ],
        [
          "Docker",
          "`Bind for 0.0.0.0:8080 failed: port is already allocated`",
          "Comes from the daemon, so your container never starts and has no logs."
        ]
      ],
      "caption": "Exact wording shifts between versions and platforms. Treat these as patterns to grep for rather than strings to assert on."
    },
    {
      "t": "h2",
      "x": "Stop it recurring"
    },
    {
      "t": "p",
      "x": "Two changes remove most repeat offences: fail loudly with a useful message, and actually shut down when asked."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const http = require('node:http');\nconst PORT = Number(process.env.PORT ?? 3000);\nconst server = http.createServer(app);\n\nserver.on('error', (err) => {\n  if (err.code === 'EADDRINUSE') {\n    console.error(\n      `Port ${PORT} is already in use.\\n` +\n      `Owner: lsof -nP -iTCP:${PORT} -sTCP:LISTEN`\n    );\n    process.exit(1);\n  }\n  throw err;\n});\n\nserver.listen(PORT);\n\nfor (const signal of ['SIGINT', 'SIGTERM']) {\n  process.once(signal, () => {\n    server.close(() => process.exit(0));\n    // Keep-alive sockets will hold close() open forever otherwise.\n    server.closeAllConnections?.();\n    setTimeout(() => process.exit(1), 5000).unref();\n  });\n}"
    },
    {
      "t": "p",
      "x": "That `closeAllConnections` call is the fix for the restart loop that never clears. `server.close()` stops accepting new connections but waits for existing ones to end, and an idle HTTP keep-alive connection from your browser never ends on its own. The server sits there holding the port while your watcher tries to bind a new one. The method is available in reasonably recent Node releases (Node 18.2 and later, as of December 2026), so verify against your `node -v`; the optional call syntax above degrades quietly on older versions."
    },
    {
      "t": "p",
      "x": "For tests, stop hard-coding ports. Bind port 0, let the OS pick a free one, then read it back. Parallel test runners and CI agents make fixed ports a guaranteed flake."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const server = app.listen(0, () => {\n  const { port } = server.address();\n  baseUrl = `http://127.0.0.1:${port}`;\n});"
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "reusePort is not a free fix",
      "x": "Linux `SO_REUSEPORT` lets several sockets bind the same port and share incoming connections, and recent Node versions expose it as a `reusePort` option on `listen()` (verify support for your release). It does make `EADDRINUSE` go away. It also removes the guard that was telling you two copies of your app were running, and traffic then splits silently between them. Use it for intentional multi-process serving, not to silence this error."
    },
    {
      "t": "h2",
      "x": "A quick procedure"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Name the owner",
          "x": "Run the listener query for your platform, with sudo if the process column is blank. Note the command, not just the PID.",
          "code": "ss -ltnp 'sport = :3000' || lsof -nP -iTCP:3000 -sTCP:LISTEN"
        },
        {
          "title": "Decide whether a supervisor is involved",
          "x": "If the owner is managed by systemd, pm2, Docker or your IDE, stop the manager. Killing the PID directly just triggers a restart.",
          "code": "systemctl status myapp; pm2 list; docker ps"
        },
        {
          "title": "Terminate, then verify",
          "x": "SIGTERM, wait a couple of seconds, check again, and escalate to SIGKILL only if it is still listening.",
          "code": "kill 12345; sleep 2; ss -ltnp 'sport = :3000'"
        },
        {
          "title": "Clean up what SIGKILL skipped",
          "x": "If you had to force it, look for leftover socket files, PID files and lockfiles in the paths your app configures."
        },
        {
          "title": "Fix the cause, not the symptom",
          "x": "Repeat offences mean a shutdown path that hangs, a signal that is not forwarded, or an error handler keeping a dead process alive. One of those three."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "Docker container exits immediately",
          "desc": "The adjacent puzzle: the container is gone but the published port still looks taken.",
          "href": "/guides/docker-container-exits-immediately/",
          "eyebrow": "Guide"
        },
        {
          "title": "PostgreSQL connection refused",
          "desc": "The opposite error, layer by layer: nothing is listening where you expected.",
          "href": "/guides/postgres-connection-refused/",
          "eyebrow": "Guide"
        },
        {
          "title": "Node 'Cannot find module'",
          "desc": "Resolution failures that look like crashes and leave half-started processes behind.",
          "href": "/guides/cannot-find-module-node/",
          "eyebrow": "Guide"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How do I kill whatever is using port 3000?",
          "a": "Find it first: `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS or Linux, `ss -ltnp 'sport = :3000'` on Linux, `Get-NetTCPConnection -LocalPort 3000 -State Listen` on Windows. Then `kill <pid>`, and only use `kill -9` if it survives a few seconds. Avoid the common `kill -9 $(lsof -t -i:3000)` form, because it also matches outbound connections to that port from other programs."
        },
        {
          "q": "Why do I get EADDRINUSE when nothing is running?",
          "a": "Four usual answers. The process belongs to another user, so run your query with sudo. The port is held in another network namespace, typically a Docker container publishing it. The address is a Unix socket path and a stale socket file is in the way. Or you are on Windows, where Hyper-V and WSL reserve port ranges that nothing visibly listens on; check `netsh int ipv4 show excludedportrange protocol=tcp`."
        },
        {
          "q": "Does the port free itself eventually?",
          "a": "Only in the TIME_WAIT case, where it clears after about a minute on Linux. If a live process is listening, the port stays taken until that process exits, however long you wait. A port that frees after roughly 60 seconds is a signal in itself: the server is not setting `SO_REUSEADDR`."
        },
        {
          "q": "Why does nodemon say the port is in use on every restart?",
          "a": "The previous instance is not finishing its shutdown. In Node the usual reason is idle HTTP keep-alive connections, which keep `server.close()` from ever completing, so the old process holds the socket while the new one tries to bind. Close connections explicitly on SIGTERM and SIGINT, and add a timeout that forces an exit if close does not finish."
        },
        {
          "q": "Is it safe to use kill -9 on a stuck server?",
          "a": "It is safe for the machine and usually fine on a dev box, but the process gets no chance to clean up. Expect leftover Unix socket files, PID files and lockfiles, and in-flight requests dropped mid-response. On a database or anything with on-disk state, send SIGTERM and give it time before escalating."
        },
        {
          "q": "Why is port 5000 already in use on my Mac?",
          "a": "Since macOS 12, the AirPlay Receiver feature listens on ports 5000 and 7000 as part of ControlCenter. It affects Flask and ASP.NET Core defaults in particular. Either disable AirPlay Receiver in System Settings under General, AirDrop and Handoff, or move your app to another port, which is the less disruptive choice."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-03",
  "updated": "2026-12-03",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/"
  ]
};
