module.exports = {
  "slug": "port-already-in-use",
  "title": "EADDRINUSE: Find and Free a Port Already in Use",
  "h1": "EADDRINUSE: who has the port, and why your crash left it behind",
  "eyebrow": "Troubleshooting",
  "description": "Identify the process holding a port with lsof, ss or netstat, stop it safely, and understand why a crashed server leaves the socket bound.",
  "standfirst": "The port is rarely the problem. Find the process that owns the socket, stop it in the right order, then fix the reason your last run left it running.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "kill process on port",
    "address already in use",
    "find process using port"
  ],
  "cardDesc": "Find the process holding a bound port, stop it without killing your editor, and stop it recurring.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "`EADDRINUSE` means a socket is already bound to that exact address and port. Identify the owner before you kill anything.",
        "Linux and macOS: `lsof -nP -iTCP:3000 -sTCP:LISTEN`. Linux without lsof: `ss -lptn 'sport = :3000'`. Windows: `netstat -ano | findstr :3000`.",
        "After a crash the usual culprit is an orphaned child process, not the kernel holding the port open.",
        "`TIME_WAIT` almost never blocks a server that sets `SO_REUSEADDR`, and most modern runtimes set it by default.",
        "If genuinely nothing is listening, suspect a reserved port range, a published container port, or a system service you did not know about."
      ]
    },
    {
      "t": "h2",
      "x": "Find the process that owns the socket"
    },
    {
      "t": "p",
      "x": "Start by asking the kernel who holds the listening socket. The one-liner that circulates most widely, `lsof -i :3000`, is broader than people assume: it matches any socket whose local *or* remote port is 3000, so your browser, a `curl` left running, or a test runner with an open connection all show up alongside the actual server. Narrow it."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# macOS and Linux: listening sockets only, no DNS or service-name lookups\nlsof -nP -iTCP:3000 -sTCP:LISTEN\n\n# Linux without lsof installed\nss -lptn 'sport = :3000'\n\n# Older systems\nnetstat -tulpn | grep ':3000'\n\n# Once you have a PID, see what it actually is and who started it\nps -o pid,ppid,user,etime,command -p 12345"
    },
    {
      "t": "p",
      "x": "`ss` and `netstat` only print the owning process for sockets you are allowed to see, so run them with `sudo` if the PROCESS column comes back empty. The `ps` line matters more than it looks. A parent PID of `1` tells you the process was re-parented to init, which is the signature of a server whose launcher died and left it behind."
    },
    {
      "t": "code",
      "lang": "powershell",
      "x": "# Windows, classic\nnetstat -ano | findstr :3000\ntasklist /FI \"PID eq 12345\"\n\n# Windows, PowerShell\nGet-NetTCPConnection -LocalPort 3000 -State Listen |\n  Select-Object LocalAddress, LocalPort, OwningProcess\n\nGet-Process -Id (Get-NetTCPConnection -LocalPort 3000 -State Listen).OwningProcess"
    },
    {
      "t": "h2",
      "x": "Stop it without killing the wrong thing"
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "Do not paste the popular one-liner",
      "x": "`kill -9 $(lsof -t -i:3000)` is the most repeated answer to this question and the most likely to do collateral damage. Without `-sTCP:LISTEN` it collects every process with a connection on that port, which can include your editor, a language server or a browser tab. `SIGKILL` also denies the process any chance to flush state or close database handles. Use it last, not first."
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Confirm what you are about to kill",
          "x": "Read the command line, not just the PID. A `node` process on port 3000 might be the dev server you forgot about, or it might be a watcher your IDE manages.",
          "code": "lsof -nP -iTCP:3000 -sTCP:LISTEN -t | xargs ps -o pid,ppid,command -p"
        },
        {
          "title": "Ask it to exit",
          "x": "Plain `kill` sends `SIGTERM`, which a well-behaved server handles by closing its listener and finishing in-flight requests. Most of the time this is enough.",
          "code": "kill 12345"
        },
        {
          "title": "Check the port actually freed",
          "x": "A process that ignores `SIGTERM` keeps the socket. Re-run the lookup rather than assuming, and watch for a supervisor that immediately restarts the thing you just stopped.",
          "code": "lsof -nP -iTCP:3000 -sTCP:LISTEN"
        },
        {
          "title": "Escalate only if it is stuck",
          "x": "`SIGKILL` cannot be caught or ignored. If a process survives it, the process is in uninterruptible sleep on some I/O and killing it is not your actual problem.",
          "code": "kill -9 12345\n\n# Blunt but scoped to the listener on Linux\nfuser -k 3000/tcp"
        }
      ]
    },
    {
      "t": "p",
      "x": "On Windows the equivalent is `taskkill /PID 12345 /F`, and the same caution applies to the `/F`. Resist `killall node` and `pkill -f python` as reflexes. They will take out unrelated work, and on a machine running several services they turn a one-port problem into a morning of restarts."
    },
    {
      "t": "h2",
      "x": "Why it happens after a crash"
    },
    {
      "t": "p",
      "x": "Two unrelated mechanisms get blamed for this, and people usually name the wrong one."
    },
    {
      "t": "h3",
      "x": "An orphaned child still holds the listener"
    },
    {
      "t": "p",
      "x": "This is the common case by a wide margin. When you run `npm start`, npm spawns a shell, the shell spawns `node`, and `node` is what binds the port. Press Ctrl+C and your terminal sends `SIGINT` to the foreground process group, which normally reaches everyone. But a crash is different. If the wrapper dies, or a test runner exits, or your terminal emulator is closed in a way that does not deliver the signal to the whole group, the child that actually owns the socket survives and gets re-parented to init. Nothing in your terminal shows it. The port stays bound until the process ends or the machine reboots."
    },
    {
      "t": "p",
      "x": "Tools that fork make this more likely. `nodemon` restarting during a crash loop, a clustered server with worker processes, a debugger attached to a stopped-but-not-exited runtime, and `docker compose up` detached from a terminal all leave the same footprint. The check is the same every time: find the PID, look at its parent and start time. An `etime` older than your current terminal session is a strong hint."
    },
    {
      "t": "h3",
      "x": "TIME_WAIT, which is usually not your problem"
    },
    {
      "t": "p",
      "x": "The listening socket is released as soon as the owning process dies. What lingers after a crash is per-connection state: sockets that were connected when the process ended sit in `TIME_WAIT` for roughly twice the maximum segment lifetime, which is tens of seconds to a couple of minutes depending on the operating system. Those entries keep a four-tuple reserved, and historically a new listener binding the same local port would be refused because of them."
    },
    {
      "t": "p",
      "x": "`SO_REUSEADDR` is what makes this a non-issue. It tells the kernel to allow the bind despite lingering connection state, and it is set by default by libuv (so by Node), by Go's net listeners, and by most HTTP server frameworks. Python's `socketserver.TCPServer` is the classic exception: `allow_reuse_address` defaults to false, which is why a hand-rolled standard-library TCP server is the thing most likely to hit a genuine `TIME_WAIT` block. Verify before you theorize."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Are there actually sockets in TIME_WAIT on this port?\nss -tan state time-wait '( sport = :3000 )'\n\n# Full picture for the port, any state\nss -tanp '( sport = :3000 or dport = :3000 )'"
    },
    {
      "t": "note",
      "kind": "info",
      "title": "SO_REUSEADDR is not SO_REUSEPORT",
      "x": "`SO_REUSEPORT` lets several processes bind the same address and port deliberately, so the kernel load-balances between them. If your framework enables it, a second server start will not fail at all. Instead you get two servers alive and requests split unpredictably between them, which presents as a stale code bug rather than a port conflict. Windows uses different semantics again: `SO_EXCLUSIVEADDRUSE` exists precisely because the Windows interpretation of `SO_REUSEADDR` historically allowed one process to hijack another's live socket."
    },
    {
      "t": "h2",
      "x": "When nothing is listening but the bind still fails"
    },
    {
      "t": "p",
      "x": "You searched, the port is clean, and the error persists. A few specific causes account for most of these."
    },
    {
      "t": "ul",
      "items": [
        "**A reserved port range on Windows.** Hyper-V, which backs WSL2 and Docker Desktop, reserves blocks of dynamic ports at boot, and those blocks move. Check with `netsh interface ipv4 show excludedportrange protocol=tcp` in an elevated prompt. If your port falls inside a range, no process holds it and no amount of killing will help.",
        "**macOS AirPlay Receiver.** Control Center listens on ports 5000 and 7000, which collides with the Flask and Rails-adjacent defaults many tutorials use. `lsof` names the owner as `ControlCe`. Turn AirPlay Receiver off in System Settings or move your app to another port.",
        "**A published container port.** Docker binds on the host via its own proxy, so the owner may be `docker-proxy` rather than anything you recognize. The daemon reports this as `Bind for 0.0.0.0:8080 failed: port is already allocated`, which is a different message from `EADDRINUSE` and comes from Docker, not your app.",
        "**A wildcard versus specific address overlap.** A server on `0.0.0.0:3000` already covers `127.0.0.1:3000`, so a second process asking for the loopback address alone is refused even though the addresses look different in the error text. Compare the exact local address column, not just the port.",
        "**A different network namespace.** A process inside a container or a `ip netns` namespace binds a port the host cannot see. Host-level `lsof` returns nothing because the socket genuinely is not in the host's namespace."
      ]
    },
    {
      "t": "code",
      "lang": "powershell",
      "x": "# Windows: free a port stuck inside a Hyper-V reserved range (elevated prompt)\nnet stop winnat\nnetsh int ipv4 add excludedportrange protocol=tcp startport=3000 numberofports=1\nnet start winnat"
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "That Windows fix is disruptive",
      "x": "Stopping `winnat` interrupts NAT for WSL2 and for running containers while it is down. Expect network blips and dropped container connections. Do it when you can afford them, and understand that the `add excludedportrange` call is a permanent reservation that keeps Hyper-V away from your port, not a one-off unblock."
    },
    {
      "t": "h2",
      "x": "Read the exact error, because the wording identifies the layer"
    },
    {
      "t": "table",
      "head": [
        "Where it comes from",
        "What it says",
        "What it tells you"
      ],
      "rows": [
        [
          "Node.js",
          "`Error: listen EADDRINUSE: address already in use :::3000`",
          "`:::3000` is the IPv6 wildcard, so it tried to bind all interfaces"
        ],
        [
          "Python on Linux",
          "`OSError: [Errno 98] Address already in use`",
          "Errno 98 is `EADDRINUSE` on Linux"
        ],
        [
          "Python on macOS",
          "`OSError: [Errno 48] Address already in use`",
          "Same condition, different errno number per platform"
        ],
        [
          "Go",
          "`listen tcp :8080: bind: address already in use`",
          "Names the exact listen address Go was given"
        ],
        [
          "Java",
          "`java.net.BindException: Address already in use`",
          "Often wrapped by a framework; look further up the trace for the port"
        ],
        [
          "Windows sockets",
          "`Only one usage of each socket address (protocol/network address/port) is normally permitted`",
          "The Windows phrasing of the same error"
        ],
        [
          "nginx",
          "`nginx: [emerg] bind() to 0.0.0.0:80 failed (98: Address already in use)`",
          "Usually a second nginx instance or Apache on 80"
        ],
        [
          "Docker daemon",
          "`Bind for 0.0.0.0:8080 failed: port is already allocated`",
          "The host publish failed; your container never started"
        ]
      ],
      "caption": "Common bind-failure messages and what each one narrows down."
    },
    {
      "t": "p",
      "x": "One distinction worth internalizing: a bind to a port below 1024 without privileges fails with `EACCES`, not `EADDRINUSE`. If the message says permission denied rather than address in use, stop hunting for a process. You are looking at a capability problem, and the fix is a reverse proxy, a higher port, or `CAP_NET_BIND_SERVICE`."
    },
    {
      "t": "h2",
      "x": "Stop it happening again"
    },
    {
      "t": "p",
      "x": "Most recurrences come from a server that never learned to shut down. Handle the signals, close the listener, and give in-flight work a deadline rather than forever."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const server = app.listen(port, () => {\n  console.log(`listening on ${port}`);\n});\n\nfunction shutdown(signal) {\n  return () => {\n    console.log(`${signal} received, closing listener`);\n    server.close(() => process.exit(0));\n\n    // server.close() stops new connections but waits on keep-alive sockets.\n    // Node 18.2 and later expose closeAllConnections(); check your runtime\n    // version, since this note reflects the docs as of December 2026.\n    if (typeof server.closeAllConnections === 'function') {\n      server.closeAllConnections();\n    }\n\n    setTimeout(() => process.exit(1), 10_000).unref();\n  };\n}\n\nprocess.on('SIGINT', shutdown('SIGINT'));\nprocess.on('SIGTERM', shutdown('SIGTERM'));"
    },
    {
      "t": "p",
      "x": "The `unref()` on the timeout matters. Without it the timer itself keeps the event loop alive, so a process that would otherwise have exited cleanly hangs for the full ten seconds. A hard exit path also protects you from the opposite failure, where `server.close()` waits on a keep-alive connection that never ends and your container sits in a half-dead state until an orchestrator kills it."
    },
    {
      "t": "p",
      "x": "For tests, stop fighting over fixed ports entirely. Binding port `0` asks the kernel for any free ephemeral port, and you read back which one you got. Parallel test suites then stop colliding with each other and with your dev server."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const server = app.listen(0);\nconst { port } = server.address();\n// Pass `port` into the test client instead of hard-coding 3000."
    },
    {
      "t": "p",
      "x": "Two habits cover the rest. Run long-lived local services under something that owns their lifecycle, whether that is `systemd --user`, a process manager, or Docker Compose, so a crashed parent does not leave an unmanaged orphan. And when a dev server crash-loops, read the first error rather than restarting into the same wall. The port conflict is frequently the second symptom, with the real failure a few lines above it."
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How do I kill whatever is using port 3000?",
          "a": "On macOS or Linux, run lsof -nP -iTCP:3000 -sTCP:LISTEN to get the PID, check what the process is with ps, then send a normal kill. Only escalate to kill -9 if it ignores SIGTERM. On Windows, use netstat -ano | findstr :3000 and then taskkill /PID with the PID it reports. Avoid kill -9 combined with a bare lsof -i :3000, because that list includes clients connected to the port as well as the server."
        },
        {
          "q": "Why does the port say it is in use when nothing is running?",
          "a": "Usually one of four things. A child process outlived the launcher you stopped and still holds the socket. The port falls inside a Hyper-V reserved range on Windows, which you can check with netsh interface ipv4 show excludedportrange protocol=tcp. A system service owns it, such as macOS AirPlay Receiver on ports 5000 and 7000. Or something is bound in a different network namespace, like a container, where host-level tools cannot see it."
        },
        {
          "q": "Does EADDRINUSE mean the socket is stuck in TIME_WAIT?",
          "a": "Rarely. The listening socket is released the moment the process dies; TIME_WAIT applies to connections that were open at the time. It only blocks a new bind when the server does not set SO_REUSEADDR, and Node, Go and most HTTP frameworks set it by default. Python's socketserver.TCPServer is a notable exception. Check with ss -tan state time-wait before assuming it."
        },
        {
          "q": "Is kill -9 safe to use on a dev server?",
          "a": "It is usually survivable for a stateless dev server, but it is the wrong first move. SIGKILL cannot be caught, so the process gets no chance to flush writes, close database connections or clean up temporary files. Send SIGTERM first, wait a moment, verify the port freed, and reserve SIGKILL for a process that demonstrably ignores the polite request."
        },
        {
          "q": "Why do I get address already in use on 3000 but permission denied on 80?",
          "a": "They are different errors. Ports below 1024 are privileged on Unix-like systems, so binding one as a normal user fails with EACCES, not EADDRINUSE. The fix is not to hunt for a process. Run behind a reverse proxy, use a higher port in development, or grant the binary CAP_NET_BIND_SERVICE on Linux."
        },
        {
          "q": "How do I stop nodemon leaving a process behind after a crash?",
          "a": "Make the app handle SIGINT and SIGTERM by closing its listener and exiting, which lets a restart proceed cleanly. Where the stray process is a grandchild, killing the whole process group rather than a single PID helps: on Linux, kill with a negative PID targets the group. Checking the parent PID of the holder tells you whether you are dealing with an orphan, since a PPID of 1 means it was re-parented to init."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "Docker Container Exits Immediately",
          "desc": "When a published port frees itself a second after start, the container behind it is the thing to debug.",
          "href": "/guides/docker-container-exits-immediately/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "PostgreSQL \"Connection Refused\"",
          "desc": "The mirror image of this problem: nothing is listening where you expected something to be.",
          "href": "/guides/postgres-connection-refused/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "Node \"Cannot find module\"",
          "desc": "The other startup error that stops a dev server before it ever reaches your code.",
          "href": "/guides/cannot-find-module-node/",
          "eyebrow": "Troubleshooting"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-30",
  "updated": "2026-12-30",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/",
    "/reviews/best-crm-for-small-business/"
  ]
};
