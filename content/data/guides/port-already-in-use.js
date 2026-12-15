module.exports = {
  "slug": "port-already-in-use",
  "title": "EADDRINUSE: Find What Is Holding the Port",
  "h1": "Port already in use: find the process, then free it",
  "eyebrow": "Troubleshooting",
  "description": "EADDRINUSE means a live process still holds the port. Find the owner with ss, lsof or netstat, stop it safely, and break the crash-restart cycle.",
  "standfirst": "The port is almost always held by a running process, not by the kernel. Find out which one, stop it without losing data, and stop it coming back after the next crash.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "kill process on port",
    "address already in use",
    "find process using port 3000"
  ],
  "cardDesc": "Find what is holding a port, stop it without a blind kill -9, and see why a crash leaves the socket bound.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "`EADDRINUSE` means something is already listening on that **address and port**. Identify the owner before you kill anything.",
        "One command per platform: `ss -lptn 'sport = :3000'` on Linux, `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS, `netstat -ano | findstr :3000` on Windows.",
        "Send `SIGTERM` first. `kill -9` skips the shutdown handler, which is how you end up with a stale socket file or a half-written lock.",
        "After a crash the usual culprit is a child that outlived its parent, a watcher that respawned, or a Docker publish rule still mapping the port.",
        "It is rarely `TIME_WAIT`. Node sets `SO_REUSEADDR` for you on Linux and macOS, so a lingering connection does not block a new listener.",
        "A bind to `127.0.0.1:3000` and a bind to `0.0.0.0:3000` collide, which is why the port can look free in one tool and busy in another."
      ]
    },
    {
      "t": "h2",
      "x": "Find the owner, then stop it"
    },
    {
      "t": "p",
      "x": "Three commands cover almost every machine you will touch. Each answers the same question: which process has a listening socket on this port?"
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Linux: listening TCP sockets on port 3000, with the owning process\nss -lptn 'sport = :3000'\n\n# macOS: the same question in lsof phrasing\nlsof -nP -iTCP:3000 -sTCP:LISTEN\n\n# Linux fallback when ss is not installed\nfuser -v 3000/tcp"
    },
    {
      "t": "code",
      "lang": "powershell",
      "x": "# Windows, PowerShell\nGet-NetTCPConnection -LocalPort 3000 -State Listen |\n  Select-Object LocalAddress, OwningProcess\nGet-Process -Id 1234\n\n# Windows, cmd.exe\nnetstat -ano | findstr :3000\ntasklist /FI \"PID eq 1234\""
    },
    {
      "t": "p",
      "x": "The `-p` in `ss` and the process column in `lsof` only report processes you own. If the socket belongs to another user, a system service or a container, you get the socket with an empty owner field until you re-run the command with `sudo`. That blank column is a finding, not a dead end: it tells you the listener is not yours."
    },
    {
      "t": "p",
      "x": "Once you have a PID, stop it in two stages."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Ask politely: SIGTERM lets the process run its shutdown handler\nkill 1234\n\n# Confirm it is gone before escalating\nss -lptn 'sport = :3000'\n\n# Only if it ignored SIGTERM\nkill -9 1234\n\n# Windows\ntaskkill /PID 1234 /F"
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "The one-liner everyone copies is wider than it looks",
      "x": "`kill -9 $(lsof -ti:3000)` matches every process with *any* socket on port 3000, including clients with an open connection to it. A browser tab talking to your dev server qualifies. On a shared host, so does somebody else's session. Add the state filter so you only hit the listener: `kill $(lsof -ti:3000 -sTCP:LISTEN)`."
    },
    {
      "t": "h2",
      "x": "Read the address in the error, not just the port"
    },
    {
      "t": "p",
      "x": "The bind address is the part people skip, and it is often the whole answer. Node prints it after the errno name:"
    },
    {
      "t": "code",
      "lang": "text",
      "x": "Error: listen EADDRINUSE: address already in use :::3000\nError: listen EADDRINUSE: address already in use 127.0.0.1:3000\nError: listen EADDRINUSE: address already in use /tmp/app.sock"
    },
    {
      "t": "ul",
      "items": [
        "`:::3000` is the IPv6 wildcard. On Linux, with the default `net.ipv6.bindv6only=0`, a socket bound to `::` also accepts IPv4 traffic, so it conflicts with anything bound to `0.0.0.0:3000`.",
        "`127.0.0.1:3000` is a loopback-only bind. It conflicts with a wildcard bind on the same port in both directions: the specific address cannot be claimed while the wildcard holds it, and the wildcard cannot be claimed while the specific address does.",
        "A filesystem path means a Unix domain socket. There may be no process at all, just a socket file left behind by one. Check with `ss -lx | grep app.sock`, then delete the file if nothing is listening."
      ]
    },
    {
      "t": "p",
      "x": "Other runtimes say the same thing in their own dialect. The errno is the common thread: 98 on Linux, 48 on macOS and the BSDs."
    },
    {
      "t": "table",
      "head": [
        "Runtime",
        "What you see",
        "Note"
      ],
      "rows": [
        [
          "Node.js",
          "`listen EADDRINUSE: address already in use :::3000`",
          "The address appears after the errno name"
        ],
        [
          "Python",
          "`OSError: [Errno 98] Address already in use`",
          "Errno 48 on macOS"
        ],
        [
          "Go",
          "`listen tcp :8080: bind: address already in use`",
          "Wrapped in a `*net.OpError`"
        ],
        [
          "Java",
          "`java.net.BindException: Address already in use`",
          "No port in the message, so check your config"
        ],
        [
          "nginx",
          "`bind() to 0.0.0.0:80 failed (98: Address already in use)`",
          "Often a second nginx master still running"
        ]
      ],
      "caption": "The wording differs. The kernel error does not."
    },
    {
      "t": "note",
      "kind": "info",
      "title": "A port below 1024 gives a different error",
      "x": "Binding port 80 or 443 as an unprivileged user fails with `EACCES`, not `EADDRINUSE`. If you see a permission error rather than an in-use error, no other process is involved and killing things will not help."
    },
    {
      "t": "h2",
      "x": "Why it happens right after a crash"
    },
    {
      "t": "p",
      "x": "This is the case that feels unfair. Your app died, you can see the stack trace, and the port is still gone. Five explanations cover nearly all of it."
    },
    {
      "t": "h3",
      "x": "1. The process did not actually die"
    },
    {
      "t": "p",
      "x": "A crash in the main module does not take down children spawned with `detached: true`, and it does not necessarily take down workers forked by the cluster module. Those workers inherited the listening socket as a file descriptor. The parent is gone from your terminal; the socket is held by something that is still very much alive. `ps -ef | grep node` usually finds it in one line."
    },
    {
      "t": "h3",
      "x": "2. A watcher restarted it and the old one lost the race"
    },
    {
      "t": "p",
      "x": "nodemon, `node --watch`, `tsx watch`, pm2 and friends all work by stopping a child and starting a new one. nodemon signals its child with `SIGUSR2` rather than `SIGTERM`, which matters if your app installs a `SIGUSR2` handler of its own: a handler that logs and returns leaves the old process running while the replacement tries to bind. The error names the new process. The port is held by the previous one."
    },
    {
      "t": "h3",
      "x": "3. The terminal closed but the process did not"
    },
    {
      "t": "p",
      "x": "Anything started with a trailing `&`, under `nohup`, inside tmux or screen, or by an editor task keeps running when the window goes away. Closing a terminal panel in VS Code does not reliably stop what was launched in it. This is the explanation for the annoying case where you rebooted nothing, changed nothing, and the port was taken all along."
    },
    {
      "t": "h3",
      "x": "4. Docker is holding it, not your app"
    },
    {
      "t": "p",
      "x": "A published port is claimed by the Docker daemon, so `lsof` shows `docker-proxy` or `dockerd` instead of anything you recognise. The container behind it may be in a restart loop, which makes the binding look intermittent. Run `docker ps` and then `docker stop`, rather than killing the proxy: see [why a container exits immediately](/guides/docker-container-exits-immediately/) if it keeps coming back."
    },
    {
      "t": "h3",
      "x": "5. A tunnel or forwarder owns the local end"
    },
    {
      "t": "p",
      "x": "An `ssh -L 3000:localhost:3000` session binds port 3000 locally for as long as it lives, and after a network drop it can sit there unaware for a while before TCP keepalive gives up on it. Dev Containers, Codespaces and remote editor sessions forward ports automatically and do the same thing. If `lsof` points at `ssh` or at your editor, kill the tunnel instead of the server."
    },
    {
      "t": "h2",
      "x": "The TIME_WAIT answer is usually wrong"
    },
    {
      "t": "p",
      "x": "Search this error and you will be told to wait sixty seconds for `TIME_WAIT` to clear, or to change a kernel setting. Both answers address a problem most developers are not having."
    },
    {
      "t": "p",
      "x": "Here is the actual mechanism. Whichever side closes a TCP connection first keeps that connection four-tuple in `TIME_WAIT` for twice the maximum segment lifetime, so late packets cannot be mistaken for part of a new connection. On Linux the duration is a compile-time constant of 60 seconds and no sysctl changes it. On macOS it follows `net.inet.tcp.msl`. But `TIME_WAIT` applies to connection tuples, not to the identity of a listening socket, and `SO_REUSEADDR` exists precisely so a fresh listener can bind a port whose old connections are still winding down. On Linux and macOS, libuv sets that option before binding, which means every Node server already has it."
    },
    {
      "t": "p",
      "x": "So when a Node process cannot bind, a live socket is holding the port. Go and find it."
    },
    {
      "t": "note",
      "kind": "danger",
      "title": "Do not reach for tcp_tw_recycle",
      "x": "Advice to set `net.ipv4.tcp_tw_recycle=1` still circulates. That option was removed from Linux in 4.12, and before that it dropped connections from clients sharing a NAT address, because of how it compared TCP timestamps per source IP. Its surviving cousin `net.ipv4.tcp_tw_reuse` only affects *outgoing* connections from the ephemeral range, so it cannot help a listener that will not bind. A sysctl change is not the fix for a dev server that will not start."
    },
    {
      "t": "h2",
      "x": "Work through it in order"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Read the full address from the error",
          "x": "Note whether it is a wildcard, a loopback address or a socket path. That alone rules half the causes in or out."
        },
        {
          "title": "Look for a listener you own",
          "x": "If a PID comes back and the command name is familiar, you have your answer.",
          "code": "ss -lptn 'sport = :3000'"
        },
        {
          "title": "Look again as root",
          "x": "An empty owner column means the socket belongs to another user or to a container runtime.",
          "code": "sudo ss -lptn 'sport = :3000'"
        },
        {
          "title": "Check the container runtime",
          "x": "A published port belongs to Docker, not to the process inside the container, and the PORTS column shows which container claimed it. Stop the container, not the proxy.",
          "code": "docker ps"
        },
        {
          "title": "Stop it with SIGTERM, then verify",
          "x": "Give it a few seconds to run its shutdown path. Escalate only when it refuses.",
          "code": "kill 1234 && sleep 2 && ss -lptn 'sport = :3000'"
        },
        {
          "title": "If nothing is listening at all, suspect a stale socket file",
          "x": "Unix domain sockets leave a file behind when a process dies badly. Confirm nothing is bound, then remove it.",
          "code": "ss -lx | grep app.sock || rm /tmp/app.sock"
        }
      ]
    },
    {
      "t": "h2",
      "x": "Shut down cleanly so the port frees itself"
    },
    {
      "t": "p",
      "x": "Most repeat offenders are fixed in the application rather than in the shell. Handle the signals, close the server, and give yourself an escape hatch for when close hangs."
    },
    {
      "t": "code",
      "lang": "js",
      "x": "const server = app.listen(process.env.PORT || 3000);\n\n// Ctrl+C sends SIGINT. Supervisors, containers and orchestrators send SIGTERM.\n// once() means a second Ctrl+C can still hard-stop a process that is stuck.\nfor (const signal of ['SIGINT', 'SIGTERM']) {\n  process.once(signal, () => {\n    server.close((err) => process.exit(err ? 1 : 0));\n\n    // close() will not finish while keep-alive sockets are open.\n    // closeIdleConnections() exists in Node 18.2 and later.\n    server.closeIdleConnections?.();\n\n    // Last resort, so a stuck handler cannot hold the port forever.\n    setTimeout(() => process.exit(1), 5000).unref();\n  });\n}"
    },
    {
      "t": "p",
      "x": "`server.close()` stops the server accepting new connections, but it waits for the ones already open. With HTTP keep-alive on, one idle browser tab can hold the process past any patience you have. `closeIdleConnections()` and the blunter `closeAllConnections()` deal with that. Both arrived in Node 18.2, which shipped in May 2022: check `node -v` and the API docs for your own version rather than trusting a version number you read in an article."
    },
    {
      "t": "ul",
      "items": [
        "**Let tests pick their own port.** Listening on port `0` makes the kernel assign a free one, which you read back with `server.address().port`. Parallel test runs then stop fighting over 3000.",
        "**Make the port configurable.** A hardcoded port in three services guarantees a collision eventually. Read `process.env.PORT` with a sensible default.",
        "**Prefer one supervisor.** nodemon inside pm2 inside a container gives you three things that believe they own the restart, and two of them are wrong.",
        "**On macOS, mind ports 5000 and 7000.** AirPlay Receiver listens on both. Turn it off in System Settings under General, or pick another port, which is the less disruptive option."
      ]
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Version details age",
      "x": "Version numbers and platform defaults here reflect desk research current to December 2026. Kernel constants and macOS service ports have changed before and will change again, so verify against your own machine with the commands above before relying on any of it."
    },
    {
      "t": "h2",
      "x": "Related reading"
    },
    {
      "t": "cards",
      "items": [
        {
          "eyebrow": "Guide",
          "title": "Docker container exits immediately",
          "desc": "When a published port keeps reappearing, the container behind it is probably restarting. Trace it with logs and exit codes.",
          "href": "/guides/docker-container-exits-immediately/"
        },
        {
          "eyebrow": "Guide",
          "title": "PostgreSQL connection refused",
          "desc": "The opposite symptom, checked layer by layer: nothing is listening where you expected it to be.",
          "href": "/guides/postgres-connection-refused/"
        },
        {
          "eyebrow": "Guide",
          "title": "Diagnosing CORS errors",
          "desc": "Once the server is up on the port you wanted, the browser may still refuse to talk to it.",
          "href": "/guides/fix-cors-errors/"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How do I kill the process using port 3000?",
          "a": "Find the PID with `ss -lptn 'sport = :3000'` on Linux or `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS, then run `kill <pid>`. Escalate to `kill -9 <pid>` only if it ignores the first signal. On Windows, use `netstat -ano | findstr :3000` followed by `taskkill /PID <pid> /F`. Avoid piping `lsof -ti:3000` straight into `kill -9`: that list includes clients connected to the port as well as the listener."
        },
        {
          "q": "Why does it say port already in use when nothing is running?",
          "a": "Usually something is running and you cannot see it: a detached child, a cluster worker that survived its parent, a process in another tmux pane, an SSH tunnel, or a Docker publish rule. Re-run the lookup with `sudo`, since the process column stays blank for sockets owned by other users. If genuinely nothing is listening and the address in the error is a filesystem path, you have a leftover Unix socket file to delete."
        },
        {
          "q": "How long does a port stay reserved after a process dies?",
          "a": "For a listening socket, it does not. The port is free as soon as the process holding it exits and the kernel reclaims its file descriptors. The 60 second figure people quote is the Linux `TIME_WAIT` duration for individual connections, and `SO_REUSEADDR`, which Node sets by default on Linux and macOS, means those connections do not stop a new listener binding."
        },
        {
          "q": "What does the triple colon in :::3000 mean?",
          "a": "It is the IPv6 wildcard address `::` followed by the port, so the server is listening on every IPv6 interface. On Linux with the default `bindv6only=0`, that socket also receives IPv4 traffic, which is why it collides with a process bound to `0.0.0.0:3000`. Binding explicitly to `127.0.0.1` restricts the server to loopback and changes which other binds conflict with it."
        },
        {
          "q": "Is it safe to use kill -9 to free a port?",
          "a": "For a dev server, usually yes. For anything holding state, no: `SIGKILL` cannot be caught, so the process never runs its shutdown handler. Databases, queue workers and anything mid-write can leave a lock file, a partial write or an orphaned socket file behind. Try `SIGTERM` first and give it a few seconds."
        },
        {
          "q": "Do I need to change a kernel setting to fix EADDRINUSE?",
          "a": "Almost certainly not. `net.ipv4.tcp_tw_recycle` was removed in Linux 4.12 and broke NAT clients before that, and `tcp_tw_reuse` only affects outbound connections, so neither addresses a listener that will not bind. Treat sysctl advice for this error as a sign the guide has misdiagnosed the problem."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-15",
  "updated": "2026-12-15",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/",
    "/reviews/gdpr-compliance-software/",
    "/reviews/soc-2-compliance-software/"
  ]
};
