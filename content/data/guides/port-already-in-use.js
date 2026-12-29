module.exports = {
  "slug": "port-already-in-use",
  "title": "EADDRINUSE: Find and Kill the Process on a Port",
  "h1": "Port already in use: diagnosing EADDRINUSE",
  "eyebrow": "Troubleshooting",
  "description": "Why EADDRINUSE happens, how to find the exact process holding a port on Linux, macOS and Windows, and why a crash so often leaves the port claimed.",
  "standfirst": "The commands that identify the real owner of a port, the right order to stop it, and the reason a dead terminal does not always mean a dead server.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "kill process on port",
    "address already in use",
    "lsof port"
  ],
  "cardDesc": "Find the process holding a port, stop it safely, and understand why crashes leave ports claimed.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "The port is almost always still held by a live process, not by lingering kernel state. Identify the PID before you kill anything.",
        "Linux: `ss -ltnp 'sport = :3000'`. macOS: `lsof -nP -iTCP:3000 -sTCP:LISTEN`. Windows: `Get-NetTCPConnection -LocalPort 3000 -State Listen`.",
        "Send SIGTERM first. `kill -9` skips cleanup handlers and can leave stale lock files and orphaned children behind.",
        "After a crash the usual culprit is a child process that outlived its parent: a watcher's worker, one branch of a multi-command runner, a container you forgot was running.",
        "TIME_WAIT is rarely the cause. Node, Go and most server frameworks already set `SO_REUSEADDR` on listening sockets.",
        "`EACCES` and Docker's `port is already allocated` are different errors with different fixes."
      ]
    },
    {
      "t": "h2",
      "x": "What the error actually means"
    },
    {
      "t": "p",
      "x": "A server calls `bind()` to claim an address and port pair, then `listen()` to start accepting connections. If the kernel already holds a socket bound to a conflicting address, `bind()` fails immediately with `EADDRINUSE`: errno 98 on Linux, errno 48 on macOS. Nothing has been attempted over the network at that point. This is a local bookkeeping refusal, which is useful to know, because it rules out firewalls, DNS and the remote end entirely."
    },
    {
      "t": "p",
      "x": "Each runtime wraps the same errno in its own wording:"
    },
    {
      "t": "code",
      "lang": "text",
      "x": "# Node.js\nError: listen EADDRINUSE: address already in use :::3000\n  code: 'EADDRINUSE',\n  errno: -98,\n  syscall: 'listen',\n  address: '::',\n  port: 3000\n\n# Python\nOSError: [Errno 98] Address already in use\n\n# Go\nlisten tcp :8080: bind: address already in use\n\n# Docker (a different error, see below)\nError response from daemon: driver failed programming external\nconnectivity on endpoint web: Bind for 0.0.0.0:3000 failed:\nport is already allocated"
    },
    {
      "t": "p",
      "x": "Read the `address` field. `:::3000` is the IPv6 wildcard, and on a dual-stack machine with the default `bindv6only` setting it also covers IPv4. `0.0.0.0:3000` is the IPv4 wildcard. A wildcard bind conflicts with every specific address on that port, so a service quietly listening on `127.0.0.1:3000` will block your attempt to bind `0.0.0.0:3000`. Two *specific* addresses are a different story. One process on `127.0.0.1:3000` and another on `192.168.1.10:3000` coexist happily, which is occasionally a deliberate trick and more often a source of confusion when one of your lookup commands only inspects one of them."
    },
    {
      "t": "h2",
      "x": "Find the process holding the port"
    },
    {
      "t": "p",
      "x": "Do this first. Every shortcut that kills by port number is a wrapper around one of these commands, and the wrapper hides the one piece of information you need, which is what the process actually is."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Linux: the most direct answer. -l listening, -t tcp, -n numeric, -p process\nss -ltnp 'sport = :3000'\n\n# macOS and Linux: listening TCP sockets on port 3000 only\nlsof -nP -iTCP:3000 -sTCP:LISTEN\n\n# Linux fallback when ss and lsof are both absent\nfuser -v 3000/tcp\n\n# Windows PowerShell\nGet-NetTCPConnection -LocalPort 3000 -State Listen |\n  Select-Object LocalAddress, OwningProcess\nGet-Process -Id 12345\n\n# Windows cmd\nnetstat -ano | findstr :3000\ntasklist /FI \"PID eq 12345\""
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "An empty result does not mean an empty port",
      "x": "`ss -p` and `lsof` only show you process names for sockets your user owns. If a port looks free but the bind still fails, re-run with `sudo` before concluding anything. The other common reason for a blank result is that the listener lives in a different network namespace, which is exactly what a Docker container or a WSL2 virtual machine is."
    },
    {
      "t": "table",
      "head": [
        "Task",
        "Linux",
        "macOS",
        "Windows (PowerShell)"
      ],
      "rows": [
        [
          "Who is listening",
          "ss -ltnp 'sport = :3000'",
          "lsof -nP -iTCP:3000 -sTCP:LISTEN",
          "Get-NetTCPConnection -LocalPort 3000"
        ],
        [
          "PID to full command",
          "ps -p PID -o args=",
          "ps -p PID -o args=",
          "Get-Process -Id PID | Format-List Path"
        ],
        [
          "Find the parent",
          "ps -o ppid= -p PID",
          "ps -o ppid= -p PID",
          "Get-CimInstance Win32_Process -Filter \"ProcessId=PID\""
        ],
        [
          "Ask it to stop",
          "kill PID",
          "kill PID",
          "Stop-Process -Id PID"
        ],
        [
          "Force it to stop",
          "kill -9 PID",
          "kill -9 PID",
          "Stop-Process -Id PID -Force"
        ],
        [
          "Elevation needed",
          "To see other users' process names",
          "To see other users' sockets",
          "To touch other sessions"
        ]
      ],
      "caption": "The same five questions, per platform. Substitute your own port and PID."
    },
    {
      "t": "h2",
      "x": "Stop it in the right order"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Get the PID, then get the command line",
          "x": "A PID on its own tells you nothing about whether killing it is safe. The full argument list usually identifies the thing instantly, and `etime` tells you whether this is the process you started four seconds ago or something that has been running since Tuesday.",
          "code": "ps -o pid,ppid,user,etime,args -p 12345"
        },
        {
          "title": "Check the parent before you kill the child",
          "x": "If the parent is a watcher, a supervisor or `systemd`, killing the child just means something restarts it a second later and you get the same error again. Stop the supervisor instead.",
          "code": "ps -o pid,args -p $(ps -o ppid= -p 12345)"
        },
        {
          "title": "Send SIGTERM and give it a moment",
          "x": "A plain `kill` sends SIGTERM, which lets the process run its shutdown handlers: close the listening socket, flush writes, remove lock files. Most well-behaved servers exit in well under a second.",
          "code": "kill 12345\nsleep 1\nkill -0 12345 2>/dev/null && echo \"still alive\" || echo \"gone\""
        },
        {
          "title": "Escalate only if it ignored you",
          "x": "SIGKILL cannot be caught, so nothing gets cleaned up. That is fine for a dev server and genuinely bad for a database. Be sure which one you have.",
          "code": "kill -9 12345"
        },
        {
          "title": "Confirm the port is actually free",
          "x": "Sockets owned by a killed process are released by the kernel as the process is reaped. If the port is still listed afterwards, you killed the wrong PID, or a supervisor already started a replacement.",
          "code": "ss -ltnp 'sport = :3000'"
        }
      ]
    },
    {
      "t": "note",
      "kind": "danger",
      "title": "Two ways to make this much worse",
      "x": "Piping lsof straight into kill, as in `lsof -ti:3000 | xargs kill -9`, will cheerfully destroy a real database or an SSH tunnel if you mistyped the port. And inside a container, the listener is frequently PID 1: killing it ends the container, which may be the intended outcome or may be a production incident. Look at the command line first, every time."
    },
    {
      "t": "h2",
      "x": "Why it happens after a crash"
    },
    {
      "t": "p",
      "x": "This is the part that feels like the machine is lying to you. The app crashed, the terminal printed a stack trace, the prompt came back, and the port is still taken. There are four common explanations and they are all mundane."
    },
    {
      "t": "h3",
      "x": "An orphaned child outlived its parent"
    },
    {
      "t": "p",
      "x": "File watchers, task runners and process managers spawn the actual server as a child. When the parent dies badly, the child is reparented to `init` and keeps running, keeps its file descriptors, and keeps the listening socket. The trace you read belonged to the parent. The socket belongs to a process that is still perfectly healthy and now has no visible connection to your terminal. `ps -o ppid= -p PID` returning `1` is the giveaway."
    },
    {
      "t": "h3",
      "x": "Ctrl+C did not reach the process you think it did"
    },
    {
      "t": "p",
      "x": "Ctrl+C sends SIGINT to the terminal's foreground process group. It does not reach anything started with `&`, anything under `nohup`, anything that called `setsid`, or a child that put itself in a new process group. It also achieves nothing if your code registers a SIGINT handler that logs a friendly shutdown message and then never calls `exit`. That last case is common and easy to miss, because you see the shutdown log and assume shutdown happened."
    },
    {
      "t": "h3",
      "x": "Keep-alive connections holding the socket open"
    },
    {
      "t": "p",
      "x": "`server.close()` stops accepting new connections but waits for existing ones to finish. A browser tab holding an idle keep-alive connection, or an open server-sent-events stream, will keep the process alive and the port bound for as long as the client keeps it. The process looks hung. It is actually waiting politely."
    },
    {
      "t": "h3",
      "x": "A container or VM is still publishing the port"
    },
    {
      "t": "p",
      "x": "Docker's `port is already allocated` is a message from the daemon, not from your program, and it means the host-side port mapping is taken. The culprit is usually a stopped-but-not-removed container being restarted, or a second `docker run` with the same `-p`. `docker ps -a` and `docker port <name>` are the tools here, not `lsof`. If the container exits the instant you start it and takes the port with it on the way, see [Docker container exits immediately](/guides/docker-container-exits-immediately/)."
    },
    {
      "t": "h2",
      "x": "The TIME_WAIT answer is usually wrong"
    },
    {
      "t": "p",
      "x": "Search for this error and you will be told to wait sixty seconds for TIME_WAIT to expire. Be skeptical. TIME_WAIT applies to the four-tuple of a closed connection, not to a listening socket, and `SO_REUSEADDR` exists precisely so that a listener can rebind while old connections are still draining. Node sets it by default. So does Go's `net.Listen`. So do most frameworks built on top of them."
    },
    {
      "t": "p",
      "x": "Python's `socket` module is the notable exception you are likely to meet, because a raw `socket()` with no options set will refuse to rebind, and this is the real reason the advice persists. The fix is one line, not a minute of waiting:"
    },
    {
      "t": "code",
      "lang": "python",
      "x": "import socket\n\ns = socket.socket(socket.AF_INET, socket.SOCK_STREAM)\ns.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)\ns.bind((\"0.0.0.0\", 8000))\ns.listen()\n\n# http.server already does this via allow_reuse_address = True"
    },
    {
      "t": "p",
      "x": "`SO_REUSEPORT` is a different option and not a substitute. It lets several processes bind the same port deliberately so the kernel can load-balance across them, which is how multi-worker servers share a socket. Set it by accident and your error turns into something worse than a crash: two servers running at once, each answering a random half of your requests, with no error message at all."
    },
    {
      "t": "h2",
      "x": "Errors that look like this but are not"
    },
    {
      "t": "ul",
      "items": [
        "**`EACCES` on a low port.** Binding below 1024 needs elevation. On Linux, prefer `setcap 'cap_net_bind_service=+ep'` on the binary, or a reverse proxy, over running the whole server as root.",
        "**`EADDRNOTAVAIL`.** You asked for an address this machine does not have. Typically a hardcoded LAN IP after the network changed, or a container referring to the host's address.",
        "**Windows reserved ranges.** Hyper-V and WSL2 reserve blocks of ephemeral ports at boot, and a bind into one of them fails with an access error rather than a conflict. `netsh interface ipv4 show excludedportrange protocol=tcp` lists them. Nothing is listening; the range is simply spoken for.",
        "**A port that is free but unreachable.** If the bind succeeded and the client still cannot connect, the problem moved elsewhere. Work outward from the process, as in [PostgreSQL connection refused](/guides/postgres-connection-refused/)."
      ]
    },
    {
      "t": "h2",
      "x": "Make it stop happening"
    },
    {
      "t": "p",
      "x": "Two changes remove most of these incidents. Shut down properly on a signal, and stop hardcoding ports in tests."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const server = app.listen(process.env.PORT || 3000)\n\nlet shuttingDown = false\nfor (const signal of ['SIGINT', 'SIGTERM']) {\n  process.on(signal, () => {\n    // Second Ctrl+C means the user is out of patience.\n    if (shuttingDown) process.exit(1)\n    shuttingDown = true\n\n    server.close(() => process.exit(0))\n\n    // Idle keep-alive sockets will otherwise hold the port.\n    // Available from Node 18.2 onward; verify on your runtime.\n    server.closeAllConnections?.()\n\n    // Backstop, so a stuck handler cannot wedge the port forever.\n    setTimeout(() => process.exit(1), 5000).unref()\n  })\n}"
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Port 0 in tests",
      "x": "Asking the kernel for port 0 gets you an arbitrary free port, which you then read back from `server.address().port`. Parallel test runs stop colliding, and a leaked test server can no longer block your dev server. The same applies to Docker: `-p 3000` without a host port publishes to a random host port, visible in `docker port`."
    },
    {
      "t": "p",
      "x": "One habit is worth more than any of this tooling. When the error appears, resist the reflex to kill by port and spend the five seconds it takes to read the command line of the process holding it. Roughly half the time it is a second copy of your own app, and the real bug is whatever started it twice."
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "Docker container exits immediately",
          "desc": "Exit codes, PID 1 and why the container is gone before you can inspect it.",
          "href": "/guides/docker-container-exits-immediately/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "PostgreSQL connection refused",
          "desc": "Check each layer in order: process, listen address, pg_hba, firewall.",
          "href": "/guides/postgres-connection-refused/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "Node 'Cannot find module'",
          "desc": "How Node resolution actually works, and where ESM and CommonJS diverge.",
          "href": "/guides/cannot-find-module-node/",
          "eyebrow": "Troubleshooting"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How do I kill whatever is using port 3000?",
          "a": "Find it first: `ss -ltnp 'sport = :3000'` on Linux, `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS. Check the command line with `ps -p PID -o args=`, then `kill PID`. Only use `kill -9` if SIGTERM was ignored. On Windows, `Get-NetTCPConnection -LocalPort 3000 -State Listen` gives you the owning PID for `Stop-Process`."
        },
        {
          "q": "Why is the port still in use after I pressed Ctrl+C?",
          "a": "Ctrl+C only signals the terminal's foreground process group. A child spawned by a watcher or task runner, anything started with `&`, and anything that called `setsid` never receives it. It also does nothing if your signal handler logs a message but never exits. Check whether a process with parent PID 1 is still listening."
        },
        {
          "q": "Do I need to wait for TIME_WAIT to clear before restarting?",
          "a": "Almost never. TIME_WAIT applies to closed connections, not to the listening socket, and `SO_REUSEADDR` lets a server rebind while old connections drain. Node and Go set it by default. A raw Python socket does not, which is where most of this advice comes from, and one `setsockopt` call fixes it."
        },
        {
          "q": "Is npx kill-port safe to use?",
          "a": "It is a convenience wrapper around the same lookup commands, and it force-kills by default. That is acceptable for a dev server and a poor idea for anything holding state, because a mistyped port number will take down whatever is actually there. It also hides the identity of the process, which is usually the most useful clue you have."
        },
        {
          "q": "Why does the bind fail when lsof shows nothing on the port?",
          "a": "Three usual reasons. You lack permission to see another user's socket, so try `sudo`. The listener is in a different network namespace, which means a container or a WSL2 VM. Or on Windows the port sits inside a Hyper-V reserved range, which you can list with `netsh interface ipv4 show excludedportrange protocol=tcp`."
        },
        {
          "q": "Can two processes listen on the same port at once?",
          "a": "Yes, in two cases. They can bind different specific addresses, such as `127.0.0.1:3000` and `192.168.1.10:3000`. Or they can both set `SO_REUSEPORT` and let the kernel distribute connections between them, which is how multi-worker servers share a socket. Setting that option unintentionally produces no error and very strange behavior."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-29",
  "updated": "2026-12-29",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/"
  ]
};
