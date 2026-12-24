module.exports = {
  "slug": "port-already-in-use",
  "title": "EADDRINUSE: Find and Free a Port Already in Use",
  "h1": "Port already in use: finding the process and getting it back",
  "eyebrow": "Troubleshooting",
  "description": "How to find the process holding a port, stop it safely, and understand why a crashed server so often leaves EADDRINUSE behind.",
  "standfirst": "The command that identifies the process, the safe way to stop it, and why a crash leaves the port occupied far more often than people expect.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "kill process on port",
    "address already in use",
    "lsof port 3000"
  ],
  "cardDesc": "Identify the process holding a port, stop it without collateral damage, and stop it happening again.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "`EADDRINUSE` means a live socket owns that address and port. It is rarely the kernel still cleaning up after you.",
        "One command per platform: `ss -ltnp 'sport = :3000'` on Linux, `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS, `Get-NetTCPConnection -LocalPort 3000 -State Listen` on Windows.",
        "After a crash the usual culprit is an orphaned child process: a watcher, a cluster worker, or a server whose parent was killed before it could pass the signal on.",
        "If the lookup prints nothing, you are either not root or looking in the wrong network namespace.",
        "`127.0.0.1:3000` and `0.0.0.0:3000` collide. `127.0.0.1:3000` and `192.168.1.10:3000` do not."
      ]
    },
    {
      "t": "p",
      "x": "The error is unusually honest about its cause. `EADDRINUSE` is the kernel refusing a `bind()` call because another socket already owns that address and port pair. It is not a firewall rule, not a proxy, not DNS. Something is listening, or something that was listening has not finished dying. Everything below is about telling those two cases apart, because the fix is different for each."
    },
    {
      "t": "h2",
      "x": "Find out what is holding the port"
    },
    {
      "t": "p",
      "x": "Ask the operating system which process owns the listening socket. Do not guess from memory of which terminal tab you left open, and do not jump straight to changing the port in your config: a second copy of a server on a second port is a problem you will rediscover later, usually while debugging something unrelated."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Linux\nss -ltnp 'sport = :3000'\n\n# macOS, and Linux where lsof is installed\nlsof -nP -iTCP:3000 -sTCP:LISTEN\n\n# Windows, PowerShell\nGet-NetTCPConnection -LocalPort 3000 -State Listen |\n  Select-Object LocalAddress, LocalPort, OwningProcess\nGet-Process -Id 12345\n\n# Windows, cmd\nnetstat -ano | findstr :3000\ntasklist /FI \"PID eq 12345\""
    },
    {
      "t": "p",
      "x": "The flags matter more than they look. `-n` and `-P` skip reverse DNS and port-name lookups, so the command returns instantly instead of hanging on a slow resolver. `-sTCP:LISTEN` is the important one: a bare `lsof -i :3000` also lists every established connection to and from that port, which means an open browser tab or a stale API client shows up alongside the real server. People then kill the wrong PID, see the error persist, and conclude the port is cursed."
    },
    {
      "t": "p",
      "x": "On Linux, `ss` prints the owning process only for sockets you have permission to see. Without root you get the socket but an empty `users:` field, which looks like a tooling bug and is really a permissions boundary. Prefix with `sudo` before you believe that nothing owns the port."
    },
    {
      "t": "table",
      "head": [
        "Runtime",
        "What it prints"
      ],
      "rows": [
        [
          "Node.js",
          "`Error: listen EADDRINUSE: address already in use :::3000`"
        ],
        [
          "Python",
          "`OSError: [Errno 98] Address already in use`"
        ],
        [
          "Go",
          "`listen tcp :8080: bind: address already in use`"
        ],
        [
          "Java",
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
      "caption": "The same kernel refusal, six vocabularies. The errno is 98 on Linux and 48 on macOS and the BSDs, so a stray '[Errno 48]' in a search result is not a different problem."
    },
    {
      "t": "note",
      "kind": "info",
      "title": "A port below 1024 gives a different error",
      "x": "Binding port 80 or 443 as a non-root user produces `EACCES`, not `EADDRINUSE`. If you are chasing a permission error, no amount of process hunting will help. On Linux the usual answers are a capability (`setcap 'cap_net_bind_service=+ep'`), a reverse proxy in front, or a higher port plus a redirect."
    },
    {
      "t": "h2",
      "x": "Stop it, without taking anything else down"
    },
    {
      "t": "p",
      "x": "Send `SIGTERM` first. A well-behaved server closes its listening socket, finishes in-flight requests and exits, which is both faster and safer than the alternative."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "kill 12345        # SIGTERM: asks politely\nkill -9 12345     # SIGKILL: only after SIGTERM has had a few seconds\n\n# Kill only the listener, not every client connection\nkill $(lsof -ti:3000 -sTCP:LISTEN)\n\n# Windows\ntaskkill /PID 12345        # graceful-ish\ntaskkill /PID 12345 /F     # forced"
    },
    {
      "t": "p",
      "x": "The widely copied one-liner `kill -9 $(lsof -ti:3000)` has two problems. It has no `LISTEN` filter, so it kills client processes that merely have a connection open, and the `-9` denies the server any chance to clean up. Adding `-sTCP:LISTEN` and dropping the `-9` costs nothing and removes both."
    },
    {
      "t": "note",
      "kind": "danger",
      "title": "Do not SIGKILL a database to free its port",
      "x": "`fuser -k 5432/tcp` will indeed free the port. It also sends `SIGKILL` to the PostgreSQL postmaster and its backends, which skips the shutdown checkpoint and forces crash recovery on the next start. Use the service manager (`pg_ctl stop -m fast`, `brew services stop postgresql`, `systemctl stop postgresql`) for anything that owns data on disk."
    },
    {
      "t": "p",
      "x": "`fuser -k 3000/tcp` is the blunt instrument generally. It kills every process with that port open, in either direction, and tells you very little about what it just did. It is fine on a laptop and a poor habit on a shared host."
    },
    {
      "t": "h2",
      "x": "Why a crash leaves the port behind"
    },
    {
      "t": "p",
      "x": "This is the part that feels like magic until you have seen it once. Your server crashed. The stack trace printed, the shell prompt came back, and yet something is still listening. Nearly always the explanation is that the thing which died was not the thing holding the socket."
    },
    {
      "t": "ul",
      "items": [
        "**The parent died, the child did not.** `nodemon`, `concurrently`, `npm run dev` and most task runners spawn your server as a child process. Ctrl+C signals the foreground process group, but a child that was detached, that ignores `SIGINT`, or whose parent was killed with `SIGKILL` before it could forward anything simply keeps running. Its parent becomes PID 1 and nobody notices.",
        "**Cluster workers outlive the primary.** Under Node's `cluster` module or a process manager running multiple workers, the listening handle is shared. Killing the primary leaves workers holding the port, and they often restart each other.",
        "**The process is stopped, not dead.** Ctrl+Z suspends rather than terminates. A suspended process keeps every file descriptor it owns, including the listening socket. Check with `ps -o pid,stat,cmd -p 12345`: state `T` means stopped, and `fg` or `kill -CONT` will wake it up so it can exit properly.",
        "**A supervisor already restarted it.** systemd with `Restart=always`, pm2, or a Docker restart policy will have brought up a fresh copy within seconds of the crash. Your manual start is then the second instance, and it is the one that fails.",
        "**It is yesterday's terminal.** A tmux pane, a background job, an IDE run configuration, or a second VS Code window. Unglamorous, extremely common."
      ]
    },
    {
      "t": "p",
      "x": "The out-of-memory case deserves its own mention because it produces exactly this shape. When the Linux OOM killer or a container memory limit terminates a process, it uses `SIGKILL`, which cannot be caught or handled. Exit code 137 is the signature: 128 plus 9. The parent gets no opportunity to run cleanup code, so whatever it spawned is orphaned by design. See [Docker containers that exit immediately](/guides/docker-container-exits-immediately/) for how to read those exit codes."
    },
    {
      "t": "h2",
      "x": "The TIME_WAIT answer is usually wrong"
    },
    {
      "t": "p",
      "x": "Search for this error and you will be told to wait sixty seconds for `TIME_WAIT` to clear. For a modern application server that advice is wrong, and it is worth knowing why, because believing it costs you a minute of waiting and then a wrong conclusion about what fixed the problem."
    },
    {
      "t": "p",
      "x": "`TIME_WAIT` is a state of a connection, identified by the four-tuple of local address, local port, remote address and remote port. It exists so that late-arriving packets from a closed connection are not delivered to a new one that happens to reuse the same tuple. A listening socket never enters `TIME_WAIT`. It is simply closed or not."
    },
    {
      "t": "p",
      "x": "Historically, lingering `TIME_WAIT` entries from previously accepted connections could block a rebind to the same local port, and `SO_REUSEADDR` is the socket option that exists precisely to permit it. libuv sets `SO_REUSEADDR` on listening sockets, so Node servers get this behaviour without asking. Python's `http.server` and `socketserver.TCPServer` subclasses set `allow_reuse_address`. If waiting a minute appeared to fix your problem, what almost certainly happened is that an orphaned process finally exited during the wait."
    },
    {
      "t": "p",
      "x": "Where the option still matters is code that creates sockets directly and does not set it:"
    },
    {
      "t": "code",
      "lang": "python",
      "x": "import socket\n\nsock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)\nsock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)\nsock.bind((\"0.0.0.0\", 3000))\nsock.listen(128)"
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "SO_REUSEPORT is a different option with a nastier failure mode",
      "x": "`SO_REUSEADDR` relaxes the rules about stale connection state. `SO_REUSEPORT` lets several processes genuinely bind the same port at once and have the kernel load-balance between them. Set it by accident and you get no error at all: two versions of your server, alternating requests, one of them running code from an hour ago. If responses seem to come from two different builds, check for this before you check anything else."
    },
    {
      "t": "h2",
      "x": "When nothing appears to own the port"
    },
    {
      "t": "p",
      "x": "You ran the lookup, it printed nothing, and the bind still fails. There are a handful of explanations and they are all mundane."
    },
    {
      "t": "ol",
      "items": [
        "**You are not root.** Covered above, and still the most common cause. Re-run with `sudo`.",
        "**Wrong network namespace.** A process inside a Docker container, a WSL2 distribution, or a systemd unit with `PrivateNetwork=yes` has its own network stack. From the host you see the publishing machinery, not the server. `sudo nsenter -t <container-pid> -n ss -ltnp` looks inside.",
        "**Docker is holding the host port.** `docker ps --format '{{.Names}}\\t{{.Ports}}'` shows published ports. The owning process on the host is `dockerd` or a `docker-proxy` child, which is why it looks like nothing you recognise. Stopping the container releases the port; `docker container prune` clears up stopped ones that still have reservations.",
        "**Windows has excluded the range.** Hyper-V, WSL2 and the container stack reserve blocks of dynamic ports, and nothing can bind inside them even though nothing is listening. `netsh int ipv4 show excludedportrange protocol=tcp` lists the blocks. Restarting the `winnat` service releases and re-reserves them, which often moves the block off your port.",
        "**macOS AirPlay Receiver.** Recent macOS versions bind ports 5000 and 7000 for AirPlay Receiver, owned by a Control Center process you cannot sensibly kill. This has caught a great many Flask and ASP.NET tutorials, both of which default to 5000. Turn the receiver off in System Settings under General, then AirDrop and Handoff, or just use a different port. Check the current behaviour on your own version before assuming it still applies."
      ]
    },
    {
      "t": "p",
      "x": "One more subtlety worth internalising: wildcard and specific binds overlap, and partial binds do not. A server on `0.0.0.0:3000` conflicts with one trying to take `127.0.0.1:3000`, because the wildcard already covers that address. Two servers on `127.0.0.1:3000` and `192.168.1.10:3000` coexist happily. On dual-stack hosts, binding `::` with IPv6-only mode disabled claims the IPv4 port too, which is why a Node server reporting `:::3000` blocks an IPv4-only process that never mentions IPv6 at all."
    },
    {
      "t": "h2",
      "x": "Make restarts stop breaking"
    },
    {
      "t": "p",
      "x": "Two small changes remove most repeat occurrences. Handle termination signals so the socket closes on the way out, and make the error message tell the next person what to run."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const server = app.listen(port)\n\nserver.on('error', (err) => {\n  if (err.code === 'EADDRINUSE') {\n    console.error(`Port ${port} is already in use.`)\n    console.error(`Find the owner: ss -ltnp 'sport = :${port}'`)\n    process.exit(1)\n  }\n  throw err\n})\n\nfunction shutdown () {\n  server.close(() => process.exit(0))\n  // Keep-alive connections can hold close() open; give up eventually.\n  setTimeout(() => process.exit(1), 10_000).unref()\n}\n\nprocess.on('SIGTERM', shutdown)\nprocess.on('SIGINT', shutdown)"
    },
    {
      "t": "p",
      "x": "`server.close()` stops accepting new connections but waits for existing ones to end, and an idle keep-alive connection from a browser will happily wait a long time. That is what the timeout is for. Node 18.2 and later also expose `server.closeIdleConnections()` and `server.closeAllConnections()`, which make the shutdown deterministic rather than hopeful."
    },
    {
      "t": "p",
      "x": "In containers, signals only reach your process if it is PID 1 or has a parent that forwards them. Use the exec form of `CMD` (`CMD [\"node\", \"server.js\"]`, not `CMD node server.js`), because the shell form puts `/bin/sh` at PID 1 and `sh` does not forward `SIGTERM`. Running with `--init`, or adding `tini`, handles reaping orphaned children as well."
    },
    {
      "t": "p",
      "x": "For test suites, stop hard-coding ports entirely. Binding port 0 asks the kernel for any free port, and the assigned number is readable afterwards. Parallel test runners stop colliding with each other and with your dev server:"
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const server = app.listen(0, () => {\n  const { port } = server.address()\n  baseUrl = `http://127.0.0.1:${port}`\n})"
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "Docker container exits immediately",
          "desc": "Exit code 137, signal handling and why a killed parent leaves children running.",
          "href": "/guides/docker-container-exits-immediately/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "PostgreSQL connection refused",
          "desc": "The opposite symptom: nothing is listening where you expected something to be.",
          "href": "/guides/postgres-connection-refused/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "Node 'Cannot find module'",
          "desc": "The other error that greets you when a dev server refuses to start.",
          "href": "/guides/cannot-find-module-node/",
          "eyebrow": "Troubleshooting"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How do I kill the process using port 3000?",
          "a": "Find it first, then signal it: `kill $(lsof -ti:3000 -sTCP:LISTEN)` on macOS or Linux, or `taskkill /PID <pid>` on Windows after `netstat -ano | findstr :3000`. Use plain `kill` rather than `kill -9` so the process can close its socket and finish in-flight requests. Escalate to `-9` only if it is still there after a few seconds."
        },
        {
          "q": "Why does the port say it is in use when nothing is running?",
          "a": "Three likely reasons. You are not root, so the lookup tool can see the socket but not its owner. The owner is in another network namespace, typically a Docker container or WSL2. Or, on Windows, the port sits inside a range reserved by Hyper-V, which you can confirm with `netsh int ipv4 show excludedportrange protocol=tcp`. A suspended process from an earlier Ctrl+Z is the fourth possibility and shows state `T` in `ps`."
        },
        {
          "q": "Does EADDRINUSE clear by itself if I wait?",
          "a": "Usually not, and the common advice about waiting out `TIME_WAIT` does not apply to modern application servers. Listening sockets never enter `TIME_WAIT`, and runtimes such as Node already set `SO_REUSEADDR`. If waiting appeared to help, an orphaned process most likely exited during the wait. Find the PID instead of waiting."
        },
        {
          "q": "Why is port 5000 already in use on my Mac?",
          "a": "Recent macOS versions bind ports 5000 and 7000 for AirPlay Receiver, which is why Flask and ASP.NET defaults fail there. You can disable the receiver in System Settings under General, then AirDrop and Handoff, or run your server on another port. Apple has changed this behaviour between releases, so check your own version rather than trusting an old thread."
        },
        {
          "q": "Why does Docker say 'port is already allocated'?",
          "a": "The host port is published by another container, possibly a stopped one that still holds the reservation. `docker ps -a` lists them with their port mappings, and `docker container prune` clears stopped containers. If no container claims it, something outside Docker holds the host port, so check the host with `ss -ltnp` as well."
        },
        {
          "q": "Can two processes listen on the same port?",
          "a": "Yes, if both set `SO_REUSEPORT`, which makes the kernel distribute incoming connections between them. This is deliberate in some load-balancing designs and a genuine hazard otherwise, because there is no error to warn you. Binding different addresses on the same port, for example `127.0.0.1` and `192.168.1.10`, also works and is not the same thing."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-24",
  "updated": "2026-12-24",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/",
    "/reviews/best-crm-for-small-business/"
  ]
};
