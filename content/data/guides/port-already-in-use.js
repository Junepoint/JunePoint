module.exports = {
  "slug": "port-already-in-use",
  "title": "EADDRINUSE: Find and Free a Port Already in Use",
  "h1": "Port already in use: find the process, then stop the leak",
  "eyebrow": "Troubleshooting",
  "description": "Find the process holding a TCP port, stop it with the least force that works, and understand why a port stays bound after a crash.",
  "standfirst": "An EADDRINUSE error means some process still owns a socket on that address and port. Identify it, decide whether it should die, and fix the shutdown path that leaked it.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "kill process on port",
    "address already in use",
    "lsof port"
  ],
  "cardDesc": "Identify the process on a busy port with ss, lsof or PowerShell, stop it safely, then fix the shutdown that leaked it.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Get a PID first: `ss -ltnp` on Linux, `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS, `Get-NetTCPConnection -LocalPort 3000` on Windows.",
        "Send `SIGTERM` before `SIGKILL`. A force kill skips every cleanup handler the program has, which is how stale lock files and half-written state happen.",
        "After a crash the usual culprit is an orphaned child process that inherited the listening socket, not `TIME_WAIT`.",
        "Killing `npm run dev` frequently leaves the Node process it spawned alive, still bound to the port.",
        "Handle `SIGINT` and `SIGTERM` and call `server.close()` so the socket goes away with the process, instead of hunting it down again next week."
      ]
    },
    {
      "t": "p",
      "x": "The operating system is not confused and the port is not broken. A TCP listening socket is owned by exactly one process at a time for a given address and port, so a second `bind()` on the same pair fails with `EADDRINUSE`. Everything below is about finding that one owner."
    },
    {
      "t": "h2",
      "x": "Read the error before you kill anything"
    },
    {
      "t": "p",
      "x": "The error text tells you which address was refused, and that detail decides half the cases. Node prints something close to this:"
    },
    {
      "t": "code",
      "lang": "text",
      "x": "Error: listen EADDRINUSE: address already in use :::3000\n    at Server.setupListenHandle [as _listen2] (node:net:1872:16)\n    ...\n  code: 'EADDRINUSE',\n  errno: -98,\n  syscall: 'listen',\n  address: '::',\n  port: 3000"
    },
    {
      "t": "p",
      "x": "`:::3000` is the IPv6 wildcard, meaning the program asked for every interface. `127.0.0.1:3000` would mean loopback only. That distinction matters later. Other runtimes say the same thing in their own dialect: Python raises `OSError: [Errno 98] Address already in use`, the JVM throws `java.net.BindException: Address already in use`, and Docker reports a daemon error whose tail is `bind: address already in use`. Errno 98 is Linux. macOS uses 48 for the same condition."
    },
    {
      "t": "note",
      "kind": "info",
      "title": "EADDRINUSE is not EACCES",
      "x": "Binding port 80 or 443 as a normal user fails with `EACCES` (`permission denied`), not `EADDRINUSE`. If you see `EACCES`, no other process is involved and killing things will not help. You need a privileged port capability, a reverse proxy, or a port above 1023."
    },
    {
      "t": "h2",
      "x": "Find the process that holds the port"
    },
    {
      "t": "p",
      "x": "Every platform has a one-liner that maps a port to a PID. Use the one for your system rather than the first Stack Overflow answer, because the flags differ in ways that silently change the output."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Linux: the listener on 3000, with PID and command\nss -ltnp 'sport = :3000'\n\n# Linux fallback if iproute2 is missing\nsudo netstat -tulpn | grep ':3000'\n\n# macOS (and Linux): listening sockets only\nlsof -nP -iTCP:3000 -sTCP:LISTEN\n\n# Every socket on the port, including ESTABLISHED and TIME_WAIT\nlsof -nP -i :3000"
    },
    {
      "t": "p",
      "x": "`-n` skips reverse DNS and `-P` skips service-name lookup. Without them `lsof` can hang for seconds on a slow resolver and will print a service name instead of `3000`, which breaks any grep you wrap around it. On Linux, `ss` and `netstat` only show the owning process for sockets you own, so run them with `sudo` when the listener belongs to another user or to a system service."
    },
    {
      "t": "p",
      "x": "A PID alone is not enough to decide anything. Look at what the process actually is, and at its parent, before you reach for `kill`:"
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "ps -p 48213 -o pid,ppid,user,etime,args\n\n#   PID  PPID USER      ELAPSED COMMAND\n# 48213 48201 alex        02:14 node server.js\n\n# Who is 48201? Often the npm or shell wrapper.\nps -p 48201 -o pid,ppid,user,args"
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
          "Find the listener",
          "`ss -ltnp 'sport = :3000'`",
          "`lsof -nP -iTCP:3000 -sTCP:LISTEN`",
          "`Get-NetTCPConnection -LocalPort 3000 -State Listen`"
        ],
        [
          "Identify the PID",
          "`ps -p <pid> -o pid,ppid,user,args`",
          "`ps -p <pid> -o pid,ppid,user,args`",
          "`Get-Process -Id <pid>`"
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
          "`Stop-Process -Id <pid> -Force`"
        ],
        [
          "Blocked port ranges",
          "`cat /proc/sys/net/ipv4/ip_local_reserved_ports`",
          "not applicable",
          "`netsh int ipv4 show excludedportrange protocol=tcp`"
        ]
      ],
      "caption": "The same five steps on three operating systems. Flags checked against current tool documentation in January 2027; confirm against your own man pages, which vary by distribution."
    },
    {
      "t": "h3",
      "x": "Windows"
    },
    {
      "t": "p",
      "x": "PowerShell gives you the process name in one pipeline, which beats squinting at `netstat` output:"
    },
    {
      "t": "code",
      "lang": "powershell",
      "x": "Get-NetTCPConnection -LocalPort 3000 -State Listen |\n  Select-Object LocalAddress, OwningProcess,\n    @{ n = 'Process'; e = { (Get-Process -Id $_.OwningProcess).ProcessName } }\n\n# Then, once you know what it is:\nStop-Process -Id 18240 -Force\n\n# cmd.exe equivalent\n# netstat -ano | findstr :3000\n# taskkill /PID 18240 /F"
    },
    {
      "t": "h2",
      "x": "Kill it with the least force that works"
    },
    {
      "t": "p",
      "x": "A plain `kill` sends `SIGTERM`, which a well-written server catches so it can close connections and release the socket. `kill -9` sends `SIGKILL`, which cannot be caught. The process stops mid-instruction: no flush, no cleanup, no unlinking of the PID file it wrote on startup. Reach for it second, not first."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Polite first\nkill 48213\n\n# Check it actually went\nss -ltnp 'sport = :3000'\n\n# Still there after a few seconds? Now force it.\nkill -9 48213\n\n# Linux shortcut: SIGKILL whatever holds the TCP port\nfuser -k 3000/tcp\n\n# Kill the whole process group when a wrapper keeps respawning the child\nkill -- -48201"
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "Do not pattern-match your way into an outage",
      "x": "`killall node`, `pkill -f python` and `kill $(lsof -t -i:5432)` are all fine on a laptop and genuinely dangerous on a shared or production host. The PID on port 5432 is probably PostgreSQL. The PID on 3306 is probably MySQL. Read the command line from `ps` first, every time, and never `kill -9` PID 1 inside a container."
    },
    {
      "t": "h2",
      "x": "Why the port is still held after a crash"
    },
    {
      "t": "p",
      "x": "This is where most of the lost time goes, because the process you were watching really did exit. Something else it created did not."
    },
    {
      "t": "h3",
      "x": "An orphaned child inherited the socket"
    },
    {
      "t": "p",
      "x": "File descriptors survive `fork()`. When a supervisor, a watcher or a cluster primary spawns workers, each worker holds a copy of the listening descriptor. Kill the parent and the children are reparented to init and keep running, socket and all. Clustered Node apps, Gunicorn, and anything started through `npm run dev` all behave this way. The fix is to find the child, not to restart the parent harder. `ps -ef | grep <your entrypoint>` usually shows it immediately, with a PPID of 1 as the giveaway."
    },
    {
      "t": "h3",
      "x": "Ctrl+C reached the wrapper, not the server"
    },
    {
      "t": "p",
      "x": "`npm run dev` runs a shell, and the shell runs your server. In most terminals Ctrl+C goes to the whole foreground process group and everything dies together. In others, and in any setup where the server was backgrounded or detached, npm exits and the server does not. That is the single most common reason a port is busy thirty seconds after you stopped the thing using it."
    },
    {
      "t": "h3",
      "x": "Something is restarting it for you"
    },
    {
      "t": "p",
      "x": "A systemd unit with `Restart=always`, a Docker container with `--restart unless-stopped`, or a `nodemon` watcher will cheerfully put the process back. You kill the PID, the port frees for a second, the supervisor starts a new one, and your next `lsof` shows a different PID on the same port. If the PID keeps changing, stop the supervisor rather than its child: `systemctl stop <unit>`, `docker stop <container>`, or quit the watcher."
    },
    {
      "t": "h3",
      "x": "A container still publishes the port"
    },
    {
      "t": "p",
      "x": "A published port stays claimed for as long as the container runs, by a `docker-proxy` process, a forwarding rule, or both depending on your Docker networking setup. `docker ps --filter publish=3000` answers the question directly. Old or conflicting Compose projects are worth checking too, since two projects that both map host port 3000 will race for it and the loser fails to start."
    },
    {
      "t": "h3",
      "x": "The TIME_WAIT answer is usually wrong"
    },
    {
      "t": "p",
      "x": "Search for this error and you will be told the socket is in `TIME_WAIT` and you have to wait two minutes. That diagnosis is wrong far more often than it is right, and it sends people off to wait instead of to look. `TIME_WAIT` applies to a closed connection, identified by its full four-tuple of local and remote address and port. Servers normally set `SO_REUSEADDR` on the listening socket, which exists precisely so a restart can bind while old connections are still winding down. Node and most production HTTP servers do this by default."
    },
    {
      "t": "p",
      "x": "There are two real exceptions. Hand-written server code sometimes does not set the option at all: Python's `socketserver.TCPServer` leaves `allow_reuse_address` false by default, although `http.server.HTTPServer` overrides it to true. Windows also implements reuse semantics differently, so advice written for Linux does not transfer cleanly. If you suspect a genuine `TIME_WAIT` collision, `ss -tan state time-wait 'sport = :3000'` will show it. An empty result means a live process is holding the port, so go back to the previous sections."
    },
    {
      "t": "h2",
      "x": "When nothing appears to be listening"
    },
    {
      "t": "p",
      "x": "You ran the commands, they came back empty, the bind still fails. Work through these in order."
    },
    {
      "t": "ul",
      "items": [
        "**You looked as the wrong user.** Without `sudo`, `ss` and `lsof` hide processes owned by others. Re-run with elevated privileges before concluding that nothing is there.",
        "**Wildcard versus loopback.** A process bound to `0.0.0.0:3000` or `:::3000` blocks a later bind on `127.0.0.1:3000`, and on most Linux systems an IPv6 wildcard bind also covers IPv4 because `bindv6only` is off. Check the local address column, not just the port number.",
        "**Wrong network namespace.** Running `ss` inside a container shows that container's namespace. A host process holding the port is invisible from in there, and the reverse is true as well. Check from the host.",
        "**Reserved or excluded ranges.** On Windows and WSL2, Hyper-V reserves blocks of ports dynamically, so a bind can fail with no program listening at all. `netsh int ipv4 show excludedportrange protocol=tcp` lists them. Linux has a narrower equivalent in `/proc/sys/net/ipv4/ip_local_reserved_ports`.",
        "**A system service you forgot about.** On macOS, AirPlay Receiver has historically claimed port 5000, which has confused a generation of Flask tutorials. Check System Settings and turn it off, or move your app. Confirm the current behaviour on your own machine rather than trusting any write-up, including this one.",
        "**Your own process, twice.** A hot-reloading dev server that crashed during startup can leave the previous instance running. Sorting `ps` output by start time makes the duplicate obvious."
      ]
    },
    {
      "t": "h2",
      "x": "Stop it happening again"
    },
    {
      "t": "p",
      "x": "Hunting PIDs is a symptom. The cause is a process that exits without releasing its socket, and in most codebases that is a ten-line fix."
    },
    {
      "t": "code",
      "lang": "js",
      "x": "const server = app.listen(Number(process.env.PORT) || 3000)\n\nfunction shutdown() {\n  server.close(() => process.exit(0))\n\n  // Idle keep-alive sockets hold close() open. Added in Node 18.2.\n  server.closeAllConnections?.()\n\n  // Last resort, so one stuck handler cannot wedge the shutdown.\n  setTimeout(() => process.exit(1), 5000).unref()\n}\n\nprocess.on('SIGINT', shutdown)\nprocess.on('SIGTERM', shutdown)"
    },
    {
      "t": "p",
      "x": "Three more habits pay for themselves quickly."
    },
    {
      "t": "ol",
      "items": [
        "**Read the port from the environment.** `process.env.PORT` with a sensible default lets you sidestep a conflict in one command instead of editing code under pressure.",
        "**Let tests pick their own port.** Binding to port `0` makes the kernel assign a free one, and `server.address().port` then tells you which. Parallel test runs and CI agents stop fighting over fixed numbers, and intermittent `EADDRINUSE` failures in CI tend to disappear with them.",
        "**Make signals reach PID 1 in containers.** Use the exec form, `CMD [\"node\", \"server.js\"]`, so your process is PID 1 and receives `SIGTERM` from `docker stop`. The shell form wraps it in `/bin/sh -c`, which does not forward signals, so Docker waits out its grace period and then sends `SIGKILL`. You get exactly the ungraceful exit you were trying to avoid."
      ]
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "A 20 second check that can save an afternoon",
      "x": "Before blaming the port, run your start command twice in two terminals on purpose. If the second one fails with `EADDRINUSE` while the first keeps serving traffic, your tooling is behaving correctly and you are looking for a live process. If the second one *succeeds*, you are not binding where you think you are."
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "Docker container exits immediately",
          "desc": "Signal handling, PID 1 and exit codes, approached from the other direction.",
          "href": "/guides/docker-container-exits-immediately/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "PostgreSQL connection refused",
          "desc": "The mirror image of this problem: nothing is listening where you expect it.",
          "href": "/guides/postgres-connection-refused/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "Diagnose and fix CORS errors",
          "desc": "For when the server finally starts and the browser still says no.",
          "href": "/guides/fix-cors-errors/",
          "eyebrow": "Guide"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How do I kill whatever is using port 3000?",
          "a": "Find the PID with `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS or `ss -ltnp 'sport = :3000'` on Linux, confirm what it is with `ps -p <pid> -o args`, then run `kill <pid>`. Use `kill -9` only if it ignores the first signal. On Windows, `Get-NetTCPConnection -LocalPort 3000` gives you `OwningProcess`, which you pass to `Stop-Process`."
        },
        {
          "q": "Why do I get EADDRINUSE when nothing is running on that port?",
          "a": "Usually you checked without `sudo`, so another user's process stayed hidden, or you checked inside a container while the conflict lives on the host. Address mismatches do it too: a process on `0.0.0.0:3000` blocks a later bind on `127.0.0.1:3000`. On Windows and WSL2, Hyper-V reserves port ranges with no process attached at all."
        },
        {
          "q": "Does TIME_WAIT cause address already in use?",
          "a": "Rarely for a server, because servers set `SO_REUSEADDR` on the listening socket and that flag exists to make restarts work. Check with `ss -tan state time-wait 'sport = :3000'`. If nothing comes back, stop waiting and go find the live process instead."
        },
        {
          "q": "Is it safe to kill -9 the process on a port?",
          "a": "On your own development machine, usually. `SIGKILL` cannot be caught, so the process skips its cleanup: buffers are not flushed, transactions are not closed cleanly, lock and PID files stay behind. Send `SIGTERM` first and give it a few seconds. Never send either signal to a PID you have not identified with `ps`."
        },
        {
          "q": "Why is the port still in use after I pressed Ctrl+C?",
          "a": "Ctrl+C reached a wrapper rather than the server, or the server had already forked children that inherited the listening socket and outlived it. Look for a process whose PPID is 1 and whose command line matches your entrypoint. A supervisor such as systemd, or a Docker restart policy, can also be putting it straight back."
        },
        {
          "q": "How do I make my dev server release the port when it stops?",
          "a": "Handle `SIGINT` and `SIGTERM`, call `server.close()`, drop idle keep-alive connections, and add a short timeout that force-exits if close hangs. In containers, use the exec form of `CMD` so your process is PID 1 and actually receives the signal."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2027-01-01",
  "updated": "2027-01-01",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/",
    "/reviews/best-crm-for-small-business/"
  ]
};
