module.exports = {
  "slug": "port-already-in-use",
  "title": "EADDRINUSE: Find and Free a Busy Port",
  "h1": "Port already in use: tracking down EADDRINUSE",
  "eyebrow": "Troubleshooting",
  "description": "Find the process holding a port, end it safely, and understand why EADDRINUSE outlives a crashed dev server.",
  "standfirst": "The kernel is not guessing. Something owns a listening socket on that address, and your job is to identify it before you start killing PIDs.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "kill process on port",
    "address already in use",
    "lsof port 3000"
  ],
  "cardDesc": "Locate the PID behind EADDRINUSE, end it cleanly, and stop orphaned dev servers from holding the port.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Identify the owner before you kill anything: `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS, `ss -lptn 'sport = :3000'` on Linux, `Get-NetTCPConnection -LocalPort 3000` on Windows.",
        "Send `SIGTERM` first. A `kill -9` skips shutdown handlers and can leave lock files, temp directories and half-written state behind.",
        "After a crash, the usual culprit is an orphaned child process, not a lingering socket. Watchers like `nodemon` spawn a child that outlives its parent.",
        "`TIME_WAIT` rarely explains a failed restart in Node or Go, because both set `SO_REUSEADDR` on listening sockets. In plain Python `socketserver`, it genuinely does.",
        "If the lookup finds nothing, the socket lives somewhere else: a container, a WSL distro, another network namespace, or a Windows reserved port range."
      ]
    },
    {
      "t": "lede",
      "x": "`EADDRINUSE` means a bind call was refused because the address and port pair is already claimed. The address part matters as much as the port. A process on `127.0.0.1:3000` and a process on `0.0.0.0:3000` are not asking for the same thing, which is why two servers sometimes coexist on one port number and sometimes collide."
    },
    {
      "t": "h2",
      "x": "What the error actually says"
    },
    {
      "t": "p",
      "x": "Read the bind target in the message before anything else. Node prints the address it tried, and `:::3000` is the IPv6 wildcard rather than a typo. On Linux with `net.ipv6.bindv6only` left at its default of `0`, a wildcard IPv6 listener also accepts IPv4 traffic, so a process you cannot see in an IPv4-only listing may still be the one holding the port."
    },
    {
      "t": "table",
      "head": [
        "Runtime",
        "Typical message",
        "Underlying code"
      ],
      "rows": [
        [
          "Node.js",
          "`Error: listen EADDRINUSE: address already in use :::3000`",
          "`EADDRINUSE`"
        ],
        [
          "Python",
          "`OSError: [Errno 98] Address already in use`",
          "errno 98 on Linux, 48 on macOS and BSD"
        ],
        [
          "Go",
          "`listen tcp :8080: bind: address already in use`",
          "`EADDRINUSE`"
        ],
        [
          "Java",
          "`java.net.BindException: Address already in use`",
          "`EADDRINUSE`"
        ],
        [
          "nginx",
          "`nginx: [emerg] bind() to 0.0.0.0:80 failed (98: Address already in use)`",
          "errno 98"
        ],
        [
          "Docker",
          "`... bind: address already in use`, usually after `Error response from daemon`",
          "`EADDRINUSE` from the port binder"
        ]
      ],
      "caption": "Exact wording shifts between versions, particularly for Docker. The errno and the bind target are the stable parts."
    },
    {
      "t": "note",
      "kind": "info",
      "title": "Not the same as EACCES",
      "x": "`EACCES: permission denied` on a bind is a different failure. It means the port is reserved or privileged, not occupied. Ports below 1024 need root or the `CAP_NET_BIND_SERVICE` capability on Linux, and Windows returns a permission error for ports inside a reserved dynamic range. Killing processes will not help with either."
    },
    {
      "t": "h2",
      "x": "Find the process that owns the socket"
    },
    {
      "t": "p",
      "x": "Each platform has one command worth memorising. On Linux, `ss` ships with iproute2 and is almost always present:"
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Linux: listening sockets on port 3000, with the owning process\nss -lptn 'sport = :3000'\n\n# Without sudo you only see processes you own. Names come back blank otherwise.\nsudo ss -lptn 'sport = :3000'\n\n# macOS and Linux, where lsof is installed\nlsof -nP -iTCP:3000 -sTCP:LISTEN\n\n# Drop the state filter to catch established connections on the port too\nlsof -nP -i :3000"
    },
    {
      "t": "p",
      "x": "The `-n` and `-P` flags stop `lsof` resolving hostnames and port names, which makes it return instantly instead of stalling on DNS. Without `-sTCP:LISTEN` you also see client connections, and that noise is sometimes exactly what you need: a server that exited can still have sockets in `CLOSE_WAIT` attributed to it."
    },
    {
      "t": "code",
      "lang": "powershell",
      "x": "# Windows, cmd or PowerShell\nnetstat -ano | findstr :3000\ntasklist /FI \"PID eq 12345\"\n\n# PowerShell, straight to the process\nGet-Process -Id (Get-NetTCPConnection -LocalPort 3000 -State Listen).OwningProcess"
    },
    {
      "t": "p",
      "x": "Once you have a PID, spend ten seconds confirming what it is. `ps -o pid,ppid,pgid,etime,comm -p 12345` tells you the command, how long it has been running and who its parent is. An `etime` of three weeks is not your dev server. That check is the difference between restarting a watcher and stopping a database that happened to be listening on a port you forgot about."
    },
    {
      "t": "h2",
      "x": "End it without breaking something else"
    },
    {
      "t": "p",
      "x": "Default to a polite signal, then escalate only if the process ignores it."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "kill 12345            # SIGTERM: shutdown handlers run\nsleep 2\nkill -0 12345 2>/dev/null && kill -9 12345   # still alive? now be blunt\n\n# Kill the whole process group, which is what you usually want for a watcher\nps -o pgid= -p 12345 | tr -d ' '   # -> 12300\nkill -- -12300"
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "The copy-paste one-liners are worse than they look",
      "x": "`lsof -ti:3000 | xargs kill -9` and `fuser -k 3000/tcp` both send `SIGKILL` immediately, and `fuser -k` does so by default with no confirmation. `killall node` ends every Node process on the machine, including an unrelated editor server or a long-running job. These commands work right up until the moment the port belongs to Postgres, a VPN client or your own build. Look at the PID first."
    },
    {
      "t": "p",
      "x": "`npx kill-port 3000` wraps the same lookup in a package. It is convenient and it carries the same caveat, because it resolves to a hard kill rather than a graceful one. Useful in a `predev` script you control. Less useful as a reflex."
    },
    {
      "t": "h2",
      "x": "Why a crash leaves the port busy"
    },
    {
      "t": "p",
      "x": "This is the part that confuses people, because the mental model is wrong. When a process dies, the kernel closes its file descriptors, including listening sockets. A crashed server does not hold a listening socket from beyond the grave. Something else is holding it, and in development that something is nearly always a child process the crash failed to take with it."
    },
    {
      "t": "p",
      "x": "Consider a typical setup. `nodemon` or `ts-node-dev` runs as the parent, and the actual server runs as a forked child. Press Ctrl-C and your terminal sends `SIGINT` to the entire foreground process group, so parent and child both get the message. Now let the parent throw an uncaught exception instead. It exits. Nobody signals the child. The child is reparented to PID 1, keeps its socket, and greets the next `npm run dev` with `EADDRINUSE`. The giveaway is a `ppid` of 1 in that `ps` output."
    },
    {
      "t": "ul",
      "items": [
        "**Watchers and runners.** `nodemon`, `concurrently`, `foreman`, `ts-node-dev` and shell wrappers all add a process layer that can be orphaned.",
        "**Detached or backgrounded starts.** Anything launched with `&`, `nohup`, `setsid` or `spawn({ detached: true })` deliberately survives its parent. That is the feature.",
        "**Editors and debuggers.** A VS Code debug session that disconnects without terminating leaves the debuggee running. Integrated terminals that are closed rather than interrupted can do the same.",
        "**Supervisors doing their job.** `systemd` with `Restart=always`, `pm2`, Docker's `--restart unless-stopped`: a crash is a cue to start it again. The port stays busy because the service really is running.",
        "**A second copy you forgot.** Two terminal tabs, one project. It is the most common cause and the least satisfying to admit."
      ]
    },
    {
      "t": "p",
      "x": "There is one genuine case where a dying process strands a socket: the descriptor was inherited by another process. If your server spawned a child before crashing and that child inherited the listening socket, the socket stays open as long as the child does, even though the child never calls `accept`. Cluster setups and anything shelling out while a server is live can produce this. `lsof` will name the holder correctly, which is why the lookup comes before the theory."
    },
    {
      "t": "h2",
      "x": "TIME_WAIT is usually the wrong answer"
    },
    {
      "t": "p",
      "x": "Search for this error and you will be told to wait sixty seconds for `TIME_WAIT` to clear. For a listening socket in Node, Go, or anything built on a framework that sets `SO_REUSEADDR`, that advice is wrong, and following it wastes a minute per restart while you learn nothing."
    },
    {
      "t": "p",
      "x": "`TIME_WAIT` applies to the connection, identified by the full four-tuple of local address, local port, remote address and remote port. After a close, one side keeps that tuple reserved so that delayed packets from the old connection cannot be mistaken for part of a new one. On Linux the duration is a compiled-in 60 seconds, which `sysctl net.ipv4.tcp_fin_timeout` does not change despite being widely cited as the knob. `SO_REUSEADDR` tells the kernel to allow a new listening bind even when connections in `TIME_WAIT` still reference that local port. Node sets it. Go sets it. Python's low-level `socket` module does not set it for you."
    },
    {
      "t": "code",
      "lang": "python",
      "x": "import socket\nimport socketserver\n\n# Raw sockets: opt in explicitly, before bind()\nsock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)\nsock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)\nsock.bind((\"0.0.0.0\", 8000))\n\n# socketserver: one class attribute does the same job\nclass Server(socketserver.ThreadingTCPServer):\n    allow_reuse_address = True"
    },
    {
      "t": "note",
      "kind": "danger",
      "title": "Do not reach for SO_REUSEPORT to fix this",
      "x": "`SO_REUSEPORT` is a different option with a different purpose: it lets several sockets bind the same address so the kernel can load balance across them. Set it to silence a bind error and you get two servers answering on one port, splitting traffic between an old build and a new one, with no error anywhere. Debugging that costs far more than the original problem."
    },
    {
      "t": "h2",
      "x": "When the lookup finds nothing"
    },
    {
      "t": "p",
      "x": "An empty `lsof` result with a failing bind means you are looking in the wrong namespace. Work through these."
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Check Docker",
          "x": "A published port is held by `docker-proxy` or by NAT rules, so the owner has a name you did not expect. Ask Docker directly rather than guessing.",
          "code": "docker ps --filter publish=3000"
        },
        {
          "title": "Check the other side of WSL",
          "x": "A WSL2 distro has its own network stack, and published ports are proxied onto the Windows host. A collision can appear on either side, so check both: `ss` inside the distro and `Get-NetTCPConnection` in PowerShell."
        },
        {
          "title": "Check for socket activation",
          "x": "If `systemd` is the listed owner, a `.socket` unit holds the port and starts your service on demand. Stopping the service is not enough; stop the socket unit too.",
          "code": "systemctl status 'myapp.socket'\nsudo systemctl stop myapp.socket"
        },
        {
          "title": "On macOS, suspect AirPlay for 5000 and 7000",
          "x": "On recent macOS releases the AirPlay Receiver listens on those ports and appears as ControlCenter in `lsof`. You can disable the receiver in System Settings under AirDrop and Handoff, though the exact label moves between releases. Checked December 2026; confirm against your own version."
        },
        {
          "title": "On Windows, check the reserved ranges",
          "x": "Hyper-V and WSL reserve blocks of dynamic ports at boot, and anything inside them fails to bind with no process to blame. The failure usually surfaces as a permission error rather than an in-use error.",
          "code": "netsh interface ipv4 show excludedportrange protocol=tcp"
        }
      ]
    },
    {
      "t": "h2",
      "x": "Make it stop happening"
    },
    {
      "t": "p",
      "x": "Two small changes remove most of the recurrence. First, handle termination signals so a restart is clean and children get the message. Second, fail with a useful error instead of a stack trace."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const port = Number(process.env.PORT) || 3000;\nconst server = app.listen(port, '127.0.0.1');\n\nserver.on('error', (err) => {\n  if (err.code !== 'EADDRINUSE') throw err;\n  console.error(`Port ${port} is already in use.`);\n  console.error(`Who has it:  lsof -nP -iTCP:${port} -sTCP:LISTEN`);\n  process.exit(1);\n});\n\nfor (const signal of ['SIGINT', 'SIGTERM']) {\n  process.on(signal, () => {\n    server.close(() => process.exit(0));\n    // Keep-alive connections can hold close() open. Do not wait forever.\n    setTimeout(() => process.exit(1), 5000).unref();\n  });\n}"
    },
    {
      "t": "p",
      "x": "Binding `127.0.0.1` rather than the wildcard is worth doing anyway. It keeps a development server off your network, and it narrows the set of things that can collide with it."
    },
    {
      "t": "p",
      "x": "For tests, stop hardcoding ports. Passing port `0` asks the kernel for a free one, and `server.address().port` tells you what you got. Parallel test runners and CI agents share a machine more often than people assume, and two jobs racing for port 3000 produce a flake that looks like a timeout."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const server = app.listen(0);\nserver.on('listening', () => {\n  const { port } = server.address();\n  baseUrl = `http://127.0.0.1:${port}`;\n});"
    },
    {
      "t": "p",
      "x": "One habit is worth more than all of the above. When a dev server misbehaves, resist the muscle memory of a hard kill and run the lookup. It takes a second, it tells you whether you are dealing with an orphan, a container or a service that is supposed to be there, and it means you never discover at 2am that your reflex killed something you needed."
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "Docker container exits immediately",
          "desc": "Published ports released on exit, and the PID 1 rules that decide when that happens.",
          "href": "/guides/docker-container-exits-immediately/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "Postgres connection refused",
          "desc": "The opposite failure: nothing is listening where you expected something to be.",
          "href": "/guides/postgres-connection-refused/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "Node 'Cannot find module'",
          "desc": "The other error that greets a dev server on startup.",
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
          "a": "Find it, then signal it. `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS or `ss -lptn 'sport = :3000'` on Linux gives you a PID. Send `kill <pid>` first so shutdown handlers run, and only escalate to `kill -9` if the process is still there a couple of seconds later. On Windows, `netstat -ano | findstr :3000` gives the PID and `taskkill /PID 12345 /F` ends it."
        },
        {
          "q": "Why is the port still in use after I pressed Ctrl-C?",
          "a": "Ctrl-C sends `SIGINT` to the foreground process group, so it normally reaches children too. If the port is still held afterwards, either the process trapped `SIGINT` and never finished closing, or the real listener was never in that process group because it was started detached or by a tool that spawns independently. Check the `ppid` of the holding process: a value of 1 means its parent is gone and it was left behind."
        },
        {
          "q": "Is killall node safe?",
          "a": "No, it is just usually survivable. It ends every Node process owned by you, which can include an editor language server, a background worker, a running build or a second project's dev server. The failure mode is quiet: something stops working twenty minutes later and the cause is no longer on screen. Targeting a PID costs one extra command."
        },
        {
          "q": "Do I have to wait for TIME_WAIT to expire before restarting?",
          "a": "Almost never, in a Node or Go server. Both set `SO_REUSEADDR` on listening sockets, which is precisely the option that permits a rebind while old connections sit in `TIME_WAIT`. If waiting appears to fix it, something else was finishing in that window, usually an orphaned child shutting down. Raw Python sockets are the real exception, because there you must set `SO_REUSEADDR` yourself."
        },
        {
          "q": "Why does lsof show nothing when the port is clearly in use?",
          "a": "Three common reasons. You did not use `sudo`, so processes owned by other users are hidden. The socket belongs to a different network namespace, such as a Docker container or a WSL2 distro. Or the bind is failing for a reason other than occupancy, including a Windows reserved port range or a privileged port below 1024, where the error code is a permission denial rather than an address conflict."
        },
        {
          "q": "Can two programs listen on the same port?",
          "a": "Yes, in two specific situations. They bind different addresses, so `127.0.0.1:3000` and `192.168.1.10:3000` coexist without conflict. Or they both set `SO_REUSEPORT`, which asks the kernel to distribute incoming connections between them. The second is a deliberate load balancing feature and a bad way to silence a bind error, because you end up with requests served by two different processes at random."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-21",
  "updated": "2026-12-21",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/",
    "/reviews/best-crm-for-small-business/"
  ]
};
