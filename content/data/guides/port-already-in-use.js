module.exports = {
  "slug": "port-already-in-use",
  "title": "EADDRINUSE: Find and Kill the Process on a Port",
  "h1": "Port already in use: find the process, then fix the cause",
  "eyebrow": "Troubleshooting",
  "description": "Find what is holding a TCP port on macOS, Linux and Windows, kill it safely, and stop EADDRINUSE from coming back after every crash.",
  "standfirst": "EADDRINUSE almost always means a live process still owns the socket, usually an orphan of the server you thought you stopped. Here is how to identify it, end it cleanly, and keep it from happening again.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "kill process on port",
    "address already in use",
    "lsof port"
  ],
  "cardDesc": "Identify the process holding a port, end it safely, and stop orphaned servers from reclaiming it.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "`EADDRINUSE` is the kernel refusing a `bind()` call because another socket already owns that address and port. It is not a bug in your framework.",
        "Identify the owner before you kill anything: `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS, `ss -ltnp 'sport = :3000'` on Linux, `Get-NetTCPConnection -LocalPort 3000 -State Listen` on Windows.",
        "After a crash, the usual culprit is an orphaned child process that inherited the listening socket, not the parent you killed.",
        "`TIME_WAIT` rarely blocks a restart in Node, because libuv sets `SO_REUSEADDR`. In plain Python socket code it very much does.",
        "Send `SIGTERM` first. `kill -9` leaves children, temp files and sockets behind, which is how you end up back here tomorrow.",
        "If nothing is listening and the bind still fails, suspect a reserved port range (Windows, WSL2) or a wildcard versus loopback address clash."
      ]
    },
    {
      "t": "h2",
      "x": "Read the error, then name the owner"
    },
    {
      "t": "p",
      "x": "Node prints the address it tried to claim, and that detail matters more than people realize:"
    },
    {
      "t": "code",
      "lang": "text",
      "x": "Error: listen EADDRINUSE: address already in use :::3000\n    at Server.setupListenHandle [as _listen2] (node:net:1872:16)\n    ...\n  code: 'EADDRINUSE',\n  errno: -48,\n  syscall: 'listen',\n  address: '::',\n  port: 3000"
    },
    {
      "t": "p",
      "x": "`:::3000` is the IPv6 wildcard, meaning every interface. Had the code called `app.listen(3000, '127.0.0.1')` the address would read `127.0.0.1`. The distinction decides whether a conflict is even possible: a process bound to `127.0.0.1:3000` will block a later attempt to bind the wildcard on the same port, while two processes can happily bind `127.0.0.1:3000` and `192.168.1.10:3000` at the same time. Python reports the same condition as `OSError: [Errno 98] Address already in use` on Linux, and errno 48 on macOS, because the errno numbers differ per platform. Docker surfaces it as a daemon bind failure containing the substring `address already in use`. The surrounding wording has changed between engine versions, so match on that fragment rather than on a whole sentence you found in a bug report."
    },
    {
      "t": "p",
      "x": "One quick exclusion. If the port is below 1024 and you are not root, the failure will be `EACCES`, not `EADDRINUSE`. Those two get muddled constantly, and they have nothing to do with each other."
    },
    {
      "t": "h2",
      "x": "The commands, by platform"
    },
    {
      "t": "table",
      "head": [
        "Platform",
        "List the listener",
        "End it"
      ],
      "rows": [
        [
          "macOS",
          "`lsof -nP -iTCP:3000 -sTCP:LISTEN`",
          "`kill <pid>`, then `kill -9 <pid>` if it ignores you"
        ],
        [
          "Linux",
          "`ss -ltnp \"sport = :3000\"`",
          "`kill <pid>` or `fuser -k 3000/tcp`"
        ],
        [
          "Windows (cmd)",
          "`netstat -ano | findstr :3000`",
          "`taskkill /PID <pid>`, add `/F` to force"
        ],
        [
          "Windows (PowerShell)",
          "`Get-NetTCPConnection -LocalPort 3000 -State Listen`",
          "`Stop-Process -Id <pid>`"
        ],
        [
          "Docker",
          "`docker ps --filter publish=3000`",
          "`docker stop <container>`"
        ]
      ],
      "caption": "Replace 3000 with your port. On macOS and Linux you may need sudo to see processes owned by another user."
    },
    {
      "t": "p",
      "x": "`ss` is the one to reach for on modern Linux. `netstat` still works where it is installed, but it has been deprecated in favor of `ss` across most distributions for years, and `ss` is noticeably faster on a busy host. The flags are worth memorizing: `-l` listening, `-t` TCP, `-n` numeric so it does not try to resolve names, `-p` the owning process."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Linux: who owns port 3000?\nss -ltnp 'sport = :3000'\n# LISTEN 0 511 *:3000 *:* users:((\"node\",pid=48213,fd=22))\n\n# macOS or Linux, where lsof is available\nlsof -nP -iTCP:3000 -sTCP:LISTEN\n\n# Look at the process before you kill it.\nps -o pid,ppid,user,etime,command -p 48213\n\n# Polite first, forceful second.\nkill 48213\nsleep 2\nkill -0 48213 2>/dev/null && kill -9 48213"
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "Look before you kill",
      "x": "Running `ps` on the PID takes five seconds and saves you from killing something you needed. Port 5432 is probably your real Postgres instance. Port 3306 is probably MySQL. A one-liner like `lsof -ti:3000 | xargs kill -9` is fine on a laptop and genuinely risky on a shared host, because it force-kills whatever answers, with no chance for that process to flush state."
    },
    {
      "t": "h2",
      "x": "Why the port is still held after a crash"
    },
    {
      "t": "p",
      "x": "This is the part that confuses people, because the terminal looks idle. You pressed Ctrl+C, the shell gave you a prompt back, and the port is still gone. Four explanations cover nearly every case."
    },
    {
      "t": "h3",
      "x": "1. An orphaned child inherited the socket"
    },
    {
      "t": "p",
      "x": "A forked or spawned child process inherits its parent's open file descriptors, including the listening socket. Kill the parent and the child keeps that socket open, now reparented to init or to your session leader. Dev tooling makes this common: a file watcher restarts your server, the old instance is slow to die, and a replacement is launched while the original still holds a reference to the socket. Ctrl+C sends `SIGINT` to the foreground process group, so a child that detached itself or ignores `SIGINT` survives it. This is also why `kill -9` on the parent is the worst of the available options. `SIGKILL` cannot be caught, so the parent never gets a chance to shut its children down, and they are precisely the processes holding your port."
    },
    {
      "t": "h3",
      "x": "2. The process is wedged, not dead"
    },
    {
      "t": "p",
      "x": "A server stuck in a blocking call, a deadlocked thread, or a debugger paused at a breakpoint still owns its sockets. It will not log anything, and it will not show up in whatever tab you were watching. Process state `D` on Linux, uninterruptible sleep, usually disk or network I/O, is the giveaway: a process in that state will not respond even to `SIGKILL` until the I/O completes."
    },
    {
      "t": "h3",
      "x": "3. Something else was always on that port"
    },
    {
      "t": "p",
      "x": "Port 5000 on macOS is the classic trap. AirPlay Receiver listens there on recent macOS versions, so a tutorial that says `flask run` and nothing else fails on a Mac for reasons that have nothing to do with Flask. You can switch it off in System Settings, in the AirDrop and Handoff section, or just use another port. That holds as of December 2026; Apple moves these settings between releases, so check your own System Settings rather than trusting the path printed here."
    },
    {
      "t": "h3",
      "x": "4. Nothing is listening and it still fails"
    },
    {
      "t": "p",
      "x": "On Windows, Hyper-V and WSL2 reserve blocks of dynamic ports, and a bind inside a reserved range fails even though no process is listening. The ranges change after a reboot, which is why the problem seems to come and go at random:"
    },
    {
      "t": "code",
      "lang": "powershell",
      "x": "netsh int ipv4 show excludedportrange protocol=tcp\n\n# If your port falls inside a reserved block, restarting the NAT\n# driver releases the current reservations (run as Administrator):\nnet stop winnat\nnet start winnat"
    },
    {
      "t": "p",
      "x": "On Linux and macOS the equivalent surprise is socket activation. With `systemd` or `launchd`, the init system holds the listening socket and starts your service on demand. Nothing obvious shows up in `ps`, yet the port is owned. `ss -ltnp` will point at the init process, which is the clue you need."
    },
    {
      "t": "h2",
      "x": "TIME_WAIT: usually not your problem"
    },
    {
      "t": "p",
      "x": "The folk explanation for EADDRINUSE is `TIME_WAIT`, the state a socket sits in after close so that late duplicate packets cannot be delivered to a new connection. It is mostly a red herring for web developers, and the reason is worth knowing."
    },
    {
      "t": "p",
      "x": "`TIME_WAIT` applies to connection endpoints, not to the listening socket itself, and `SO_REUSEADDR` tells the kernel to permit a bind over addresses stuck in that state. libuv sets `SO_REUSEADDR` on TCP sockets, so Node, Deno and Bun servers restart cleanly. Go's `net.Listen` does the same. If a Node app reports EADDRINUSE, a live process is holding the port. Stop hunting for lingering kernel state and go find that process."
    },
    {
      "t": "p",
      "x": "Plain Python socket code is the common exception, because it sets no such option for you. `socketserver.TCPServer` leaves `allow_reuse_address` false, which is exactly why restarting a hand-rolled Python server shortly after killing it can fail while the Node equivalent does not. `http.server.HTTPServer` overrides it to true, which is why the standard library web server behaves better than your own. In your own code, set it explicitly:"
    },
    {
      "t": "code",
      "lang": "python",
      "x": "import socket\n\nsrv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)\nsrv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)\nsrv.bind((\"127.0.0.1\", 8000))\nsrv.listen(128)\n\n# With socketserver, set the class attribute before instantiating:\n# class MyServer(socketserver.TCPServer):\n#     allow_reuse_address = True"
    },
    {
      "t": "note",
      "kind": "info",
      "title": "SO_REUSEADDR is not SO_REUSEPORT",
      "x": "`SO_REUSEPORT` lets several processes bind the same port at once and has the kernel load-balance between them. Set it by accident and you get a worse bug than EADDRINUSE: the server starts with no error at all, and some share of your requests is served by a stale process you forgot was running."
    },
    {
      "t": "h2",
      "x": "Stop it happening again"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Handle the termination signals",
          "x": "Close the listener on `SIGTERM` and `SIGINT`, let in-flight requests drain, then exit. Without this your process depends on being killed, and a killed process cannot tidy up after itself.",
          "code": "const server = app.listen(port);\n\nfor (const signal of ['SIGTERM', 'SIGINT']) {\n  process.once(signal, () => {\n    server.close(() => process.exit(0));\n    // Node 18.2 and later: drop idle keep-alive sockets that would\n    // otherwise hold the server open. Confirm against your runtime\n    // version; accurate as of December 2026.\n    server.closeAllConnections?.();\n    setTimeout(() => process.exit(1), 5000).unref();\n  });\n}"
        },
        {
          "title": "Propagate signals to children",
          "x": "If you spawn workers, forward the signal and wait for them to go. In Docker, check that your entrypoint does not swallow signals: a shell-form `CMD` runs your process under `/bin/sh -c`, which does not forward `SIGTERM` to it. Use exec form, or `docker run --init`.",
          "code": "# Signals reach the process. Good.\nCMD [\"node\", \"server.js\"]\n\n# Signals reach /bin/sh and stop there. Bad.\nCMD node server.js"
        },
        {
          "title": "Let tests pick their own port",
          "x": "Binding port 0 asks the kernel for any free port, which removes a whole class of flaky parallel-test failures. Read the real port back after the listener is up.",
          "code": "const server = app.listen(0, () => {\n  const { port } = server.address();\n  console.log(`listening on ${port}`);\n});"
        },
        {
          "title": "Make the port configurable",
          "x": "Read `process.env.PORT` with a sensible default instead of hardcoding one. It costs a line, and it turns a collision into a flag you pass rather than a code edit you have to remember to revert."
        },
        {
          "title": "Tear down the whole stack, not one container",
          "x": "`docker compose down` releases published ports; stopping a single service leaves its siblings bound. A stopped container holds no ports, but a crash-looping one grabs them again every few seconds, which looks exactly like a kill that did not work."
        }
      ]
    },
    {
      "t": "p",
      "x": "That last point generalizes. Before you kill anything, ask whether a supervisor will immediately restart it. `systemd` units with `Restart=always`, Kubernetes pods, `pm2`, and Docker's `--restart unless-stopped` all bring the process straight back. Stop the supervisor, not the child."
    },
    {
      "t": "h2",
      "x": "A short diagnostic order"
    },
    {
      "t": "ol",
      "items": [
        "Read the address in the error. Wildcard or one specific interface? Which port, really, after the environment variables are applied?",
        "Find the listener with `ss -ltnp`, `lsof` or `Get-NetTCPConnection`. If there is no listener, skip to step five.",
        "Run `ps` on the PID. Decide whether this is your orphan or someone else's database.",
        "`kill` it, wait, confirm the port is free, and only then escalate to `kill -9`.",
        "No listener? Check Windows excluded port ranges, socket activation, and whether a container or VM is publishing the port from another network namespace.",
        "Fix the shutdown path, so that you are not doing all of this again next week."
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "eyebrow": "Troubleshooting",
          "title": "Docker Container Exits Immediately",
          "desc": "The other half of the signal-handling story: why PID 1 stops, and what the exit code tells you.",
          "href": "/guides/docker-container-exits-immediately/"
        },
        {
          "eyebrow": "Troubleshooting",
          "title": "PostgreSQL Connection Refused",
          "desc": "The opposite failure: nothing is listening where you expected something to be.",
          "href": "/guides/postgres-connection-refused/"
        },
        {
          "eyebrow": "Guide",
          "title": "Node 'Cannot find module'",
          "desc": "Another Node startup failure with a misleading message, traced through the resolution algorithm.",
          "href": "/guides/cannot-find-module-node/"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How do I kill the process using port 3000?",
          "a": "On macOS or Linux, find it with `lsof -nP -iTCP:3000 -sTCP:LISTEN`, check it with `ps -p <pid>`, then run `kill <pid>`. On Windows, `netstat -ano | findstr :3000` prints the PID in the last column and `taskkill /PID <pid> /F` ends it. The popular one-liner `lsof -ti:3000 | xargs kill -9` works, but it skips the step where you confirm what you are about to kill."
        },
        {
          "q": "What does EADDRINUSE actually mean?",
          "a": "The kernel rejected your `bind()` call because another socket already owns that combination of IP address and port. It is an ordinary operating system error that Node passes through verbatim, and it is the same condition Python reports as `OSError: [Errno 98] Address already in use` on Linux."
        },
        {
          "q": "Why is the port still in use after I pressed Ctrl+C?",
          "a": "Ctrl+C sends `SIGINT` to the foreground process group. A child that detached itself, ignores `SIGINT`, or is wedged in a blocking call keeps running, and it inherited the listening socket from its parent. Find the surviving PID with `ss -ltnp` or `lsof` rather than waiting for the port to free itself."
        },
        {
          "q": "Does TIME_WAIT cause address already in use?",
          "a": "Rarely, in practice. `SO_REUSEADDR` allows a bind over sockets in `TIME_WAIT`, and Node, Go and most server libraries set it by default. Plain Python socket code and `socketserver.TCPServer` do not, so there `TIME_WAIT` really can block a restart for a minute or two. For a Node app, assume a live process instead."
        },
        {
          "q": "Can two processes listen on the same port?",
          "a": "Yes, in three cases: they bind different IP addresses on the same port number, they use different protocols (TCP 53 and UDP 53 are separate sockets), or they both set `SO_REUSEPORT` and let the kernel distribute incoming connections. The last case confuses people because nothing errors out."
        },
        {
          "q": "Why does port 5000 fail on my Mac?",
          "a": "AirPlay Receiver listens on port 5000 on recent macOS versions, so Flask's default conflicts with it out of the box. Turn AirPlay Receiver off in System Settings under AirDrop and Handoff, or run on another port with `flask run -p 5001`. Checked December 2026; verify the setting's location for your own macOS version."
        },
        {
          "q": "Nothing is listening but the bind still fails. Now what?",
          "a": "On Windows, run `netsh int ipv4 show excludedportrange protocol=tcp` to see ranges reserved by Hyper-V or WSL2, and restart the `winnat` service to release them. Elsewhere, look for `systemd` socket activation or `launchd` holding the socket, and for a container or VM publishing the port from a different network namespace."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-07",
  "updated": "2026-12-07",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/"
  ]
};
