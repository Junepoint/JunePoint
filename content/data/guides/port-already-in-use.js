module.exports = {
  "slug": "port-already-in-use",
  "title": "Port Already in Use: Find the Process Holding It",
  "h1": "EADDRINUSE: finding and killing whatever holds the port",
  "eyebrow": "Troubleshooting",
  "description": "EADDRINUSE explained: find the process holding a port, kill it safely, and understand why a port stays bound after a crash. macOS, Linux and Windows.",
  "standfirst": "One command per platform to identify the owner of a busy port, plus the real reason the port survives a crash and how to stop it happening again.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "kill process on port",
    "address already in use",
    "find process using port"
  ],
  "cardDesc": "Identify the process holding a busy port, kill it safely, and prevent the crash that caused it.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "A busy port is almost always held by a live process, not by a ghost socket. Find the PID before you try anything clever.",
        "macOS: `lsof -nP -iTCP:3000 -sTCP:LISTEN`. Linux: `ss -ltnp \"sport = :3000\"`. Windows: `Get-NetTCPConnection -LocalPort 3000 -State Listen`.",
        "After a crash, the parent process is gone but a forked child or detached worker inherited the listening socket. The socket closes when the last process holding that file descriptor exits.",
        "`TIME_WAIT` rarely explains a dev server refusing to restart, because most frameworks set `SO_REUSEADDR` for you.",
        "A wildcard bind on `0.0.0.0:3000` conflicts with an existing `127.0.0.1:3000` listener, so grepping for one exact address can hide the conflict.",
        "On Windows and WSL, the same symptom can come from a Hyper-V reserved port range, which is a different problem with a different fix."
      ]
    },
    {
      "t": "p",
      "x": "The error looks like one of these, depending on your runtime:"
    },
    {
      "t": "code",
      "lang": "text",
      "x": "Error: listen EADDRINUSE: address already in use :::3000        # Node\nOSError: [Errno 98] Address already in use                      # Python/Linux\nlisten tcp :8080: bind: address already in use                  # Go"
    },
    {
      "t": "p",
      "x": "All three mean the same thing at the syscall level. Your process called `bind()` on an address and port pair that the kernel considers taken, and got `EADDRINUSE` back. The interesting question is never what the error means. It is who else has that port, and whether killing them is safe."
    },
    {
      "t": "h2",
      "x": "Find the process first"
    },
    {
      "t": "p",
      "x": "Resist the urge to run a one-liner that pipes straight into `kill`. You want to see the process name before it dies. A port you assume belongs to your own dev server might belong to a database, a VPN client, or a container you forgot about."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# macOS and BSD: list only LISTENING sockets on port 3000\nlsof -nP -iTCP:3000 -sTCP:LISTEN\n\n# Linux: ss is the modern replacement for netstat\nss -ltnp \"sport = :3000\"\n\n# Linux, if you prefer a filter you can remember\nss -ltnp | grep ':3000'\n\n# Either platform, when you want a port range\nlsof -nP -iTCP:3000-3010 -sTCP:LISTEN"
    },
    {
      "t": "p",
      "x": "The flags matter. `-nP` skips DNS and service-name lookups, which makes `lsof` return immediately instead of hanging for several seconds on a slow resolver. `-sTCP:LISTEN` is the important one: without it, `lsof -i:3000` also matches *clients connected to* port 3000 elsewhere, so a browser tab or a curl process can show up in the list. People kill the wrong PID that way surprisingly often."
    },
    {
      "t": "p",
      "x": "On Windows, PowerShell gives you a cleaner answer than `netstat`:"
    },
    {
      "t": "code",
      "lang": "powershell",
      "x": "# PID of the listener\nGet-NetTCPConnection -LocalPort 3000 -State Listen |\n  Select-Object LocalAddress, LocalPort, OwningProcess\n\n# Resolve that PID to a process name\nGet-Process -Id (Get-NetTCPConnection -LocalPort 3000 -State Listen).OwningProcess\n\n# cmd.exe equivalent, if you are stuck in a batch script\nnetstat -ano | findstr \":3000\" | findstr \"LISTENING\""
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "Run it with the right privileges",
      "x": "`lsof` and `ss` only print the owning PID for processes you have permission to inspect. If a port is clearly listening but the PID column is empty, rerun with `sudo`. A blank PID is a permissions artifact, not evidence that nothing owns the port."
    },
    {
      "t": "h2",
      "x": "Kill it, or decide not to"
    },
    {
      "t": "p",
      "x": "Once you have a PID and a name, you have a decision to make rather than a command to run. If it is your own crashed server, kill it. If it is `postgres`, `docker-proxy`, or something belonging to the system, change your own port instead."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "kill 48213          # SIGTERM: asks politely, runs shutdown handlers\nkill -9 48213       # SIGKILL: last resort, no cleanup, no flush\n\n# If the parent respawns a child that re-takes the port,\n# kill the whole process group instead.\nps -o pgid= -p 48213            # prints the group id, e.g. 48210\nkill -- -48210                  # note the leading dash on the group id"
    },
    {
      "t": "p",
      "x": "Give `SIGTERM` a couple of seconds before escalating. A `SIGKILL`ed process cannot flush buffered writes, close database transactions, or remove its PID file, so reaching for `-9` first is how a stuck port turns into a corrupted local state directory. For a dev server with no persistent state, the risk is negligible and the convenience is real. For anything that writes to disk, start with `SIGTERM`."
    },
    {
      "t": "p",
      "x": "The shortcut forms, with the caveat attached:"
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Linux: kill every process with 3000/tcp open\nfuser -k 3000/tcp\n\n# Any platform with Node installed\nnpx kill-port 3000\n\n# The classic one-liner. Note -sTCP:LISTEN, which most\n# copy-pasted versions of this command leave out.\nlsof -ti -sTCP:LISTEN -iTCP:3000 | xargs kill"
    },
    {
      "t": "p",
      "x": "`fuser -k` is blunt: it signals clients as well as listeners. On a workstation that is usually fine. On a shared box it is not."
    },
    {
      "t": "h2",
      "x": "Why the port is still busy after a crash"
    },
    {
      "t": "p",
      "x": "This is the part that confuses people, because the process that printed the stack trace really is gone. Four mechanisms account for nearly every case."
    },
    {
      "t": "h3",
      "x": "1. A child process inherited the listening socket"
    },
    {
      "t": "p",
      "x": "The most common cause by far. A listening socket is a file descriptor, and `fork()` copies file descriptors into the child. Node's cluster module, Gunicorn workers, `nodemon`, `concurrently`, Vite's dependency optimizer, a Jest worker pool: any of these can leave a child alive after the parent dies. The kernel keeps the port bound until the reference count on that descriptor hits zero. Kill the parent and the port is still gone, because the child never got the memo."
    },
    {
      "t": "p",
      "x": "That is why `ss -ltnp` showing a PID you do not recognize, with a familiar-looking command line, is the normal outcome rather than a weird one. Check the parent of whatever you find:"
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "ps -o pid,ppid,pgid,comm -p 48213"
    },
    {
      "t": "h3",
      "x": "2. Your terminal died but the process did not"
    },
    {
      "t": "p",
      "x": "Closing a terminal tab does not reliably kill what was running in it. If the process was started with `&`, launched under `tmux`, detached by a task runner, or started by an editor's integrated terminal that got reloaded, it keeps running with no visible window. VS Code reload and SSH session drops both produce this. The process is not crashed at all, just orphaned and invisible."
    },
    {
      "t": "h3",
      "x": "3. The socket is in TIME_WAIT, which is usually not your problem"
    },
    {
      "t": "p",
      "x": "`TIME_WAIT` gets blamed constantly and deserves it rarely. After a TCP connection closes, the side that closed first holds the four-tuple in `TIME_WAIT` for a couple of minutes so that late-arriving duplicate packets cannot be mistaken for part of a new connection. The crucial detail: this applies to *connection* sockets, not to the listening socket, and `SO_REUSEADDR` tells the kernel to allow a bind even when matching `TIME_WAIT` entries exist."
    },
    {
      "t": "p",
      "x": "Node sets `SO_REUSEADDR` on listening sockets by default. Go's net package does too. Python's `http.server` sets `allow_reuse_address`, though a hand-rolled `socket.socket()` does not unless you add it. So if you are hitting `EADDRINUSE` with a mainstream framework, a live process is holding the port, and waiting two minutes will not help. If waiting two minutes *does* help, the holder was a process that happened to exit during the wait."
    },
    {
      "t": "code",
      "lang": "python",
      "x": "# The one case where TIME_WAIT genuinely bites: raw sockets\nimport socket\n\ns = socket.socket(socket.AF_INET, socket.SOCK_STREAM)\ns.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)  # add this line\ns.bind((\"0.0.0.0\", 8080))\ns.listen(5)"
    },
    {
      "t": "p",
      "x": "You can confirm what you are looking at. A listener shows as `LISTEN`; a lingering connection shows as `TIME_WAIT` with a remote address attached:"
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "ss -tan | grep ':3000'\n# LISTEN    0  511   0.0.0.0:3000   0.0.0.0:*\n# TIME-WAIT 0  0   127.0.0.1:3000  127.0.0.1:54992"
    },
    {
      "t": "h3",
      "x": "4. The addresses overlap without matching"
    },
    {
      "t": "p",
      "x": "`127.0.0.1:3000` and `0.0.0.0:3000` are different bind addresses that conflict with each other. A wildcard bind claims every interface, including loopback, so a process already listening on loopback blocks it. Searching your `lsof` output for `0.0.0.0:3000` finds nothing, and you conclude the port is free while the kernel disagrees."
    },
    {
      "t": "p",
      "x": "The IPv6 version of this trips people up more. On Linux, `::` with `net.ipv6.bindv6only=0` (the default on most distributions) covers IPv4-mapped addresses too, so a process listening on `:::3000` holds IPv4 port 3000 as well. That is why the Node error string ends in `:::3000` rather than `0.0.0.0:3000`. Always filter by port alone, never by address."
    },
    {
      "t": "h2",
      "x": "Cases that are not a port conflict at all"
    },
    {
      "t": "table",
      "head": [
        "Symptom",
        "Likely cause",
        "What to do"
      ],
      "rows": [
        [
          "`EACCES` instead of `EADDRINUSE` on a port below 1024",
          "Binding a privileged port as a non-root user",
          "Use a port above 1023, or grant `CAP_NET_BIND_SERVICE`"
        ],
        [
          "Windows or WSL, port is provably free",
          "Hyper-V or WSL reserved a dynamic port range",
          "`netsh int ipv4 show excludedportrange protocol=tcp`"
        ],
        [
          "macOS, port 5000 or 7000 refuses to bind",
          "AirPlay Receiver listens there on macOS 12 and later",
          "Turn off AirPlay Receiver in System Settings, or change port"
        ],
        [
          "Only fails inside Docker",
          "A published port is held on the host, or by another container",
          "`docker ps --format '{{.Names}} {{.Ports}}'`"
        ],
        [
          "Fails only in CI, never locally",
          "A previous job's service container is still mapped",
          "Bind port 0 and read back the assigned port"
        ]
      ],
      "caption": "Port details were current as of December 2026. Verify reserved ranges and system services on your own machine rather than trusting a list."
    },
    {
      "t": "p",
      "x": "The Windows reserved-range case is worth expanding, because it wastes hours. Hyper-V, WSL 2, and Docker Desktop reserve blocks of ephemeral ports at boot, and those blocks move between reboots. If your app's port lands inside one, the bind fails even though nothing is listening. The error surfaces as a permissions message rather than a conflict: *An attempt was made to access a socket in a way forbidden by its access permissions*. Check the excluded ranges, and if yours is inside one, either pick a port outside the ephemeral range or restart the NAT driver with `net stop winnat` followed by `net start winnat` from an administrator prompt. That restart drops existing NAT'd connections, so it will interrupt running containers."
    },
    {
      "t": "p",
      "x": "For Docker, the host-side message differs by version. Older releases print `Bind for 0.0.0.0:3000 failed: port is already allocated`, newer ones wrap the underlying `bind: address already in use`. Either way it is the host port that is taken, not the container port, and the usual culprit is a stopped-but-not-removed container or a stale `docker-proxy`. If the container itself exits the moment you start it, the port is a red herring and you want [why containers exit immediately](/guides/docker-container-exits-immediately/) instead."
    },
    {
      "t": "h2",
      "x": "Make it stop happening"
    },
    {
      "t": "p",
      "x": "Three changes remove most recurrences. Handle the shutdown signals, fail with a readable message instead of a stack trace, and let the OS pick ports in tests."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const port = Number(process.env.PORT ?? 3000)\nconst server = app.listen(port, () => {\n  console.log(`listening on http://localhost:${port}`)\n})\n\nserver.on('error', (err) => {\n  if (err.code === 'EADDRINUSE') {\n    console.error(\n      `Port ${port} is in use. Another instance is probably still running:\\n` +\n      `  lsof -nP -iTCP:${port} -sTCP:LISTEN`\n    )\n    process.exit(1)\n  }\n  throw err\n})\n\nconst shutdown = () => {\n  server.close(() => process.exit(0))\n  // server.close() waits for in-flight requests. Keep-alive sockets\n  // can hold it open indefinitely, so hurry them along (Node 18.2+).\n  server.closeIdleConnections()\n  setTimeout(() => process.exit(1), 5000).unref()\n}\n\nprocess.on('SIGINT', shutdown)\nprocess.on('SIGTERM', shutdown)"
    },
    {
      "t": "p",
      "x": "The `setTimeout` is not paranoia. `server.close()` resolves only after every open connection ends, and a WebSocket or a long poll will happily outlast your patience. Without a hard deadline, your graceful shutdown becomes a hang, you reach for Ctrl+C a second time, and you are back to an orphaned process holding the port."
    },
    {
      "t": "p",
      "x": "In tests, stop hardcoding ports entirely. Binding port `0` asks the kernel for any free port, and you read back what you got:"
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const server = app.listen(0)\nawait once(server, 'listening')\nconst { port } = server.address()\nconst res = await fetch(`http://127.0.0.1:${port}/health`)"
    },
    {
      "t": "p",
      "x": "This also fixes the parallel-test problem, where two workers race for the same fixed port and one of them loses with an error that looks random."
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "A docker compose habit worth adopting",
      "x": "Publish host ports only on the services you actually connect to from the host, and bind them to loopback: `127.0.0.1:5432:5432`. It keeps the port off your LAN and makes conflicts with a locally installed service obvious rather than mysterious. If Postgres is the service in question, the layered checks in [connection refused](/guides/postgres-connection-refused/) cover the other half of the problem."
    },
    {
      "t": "h2",
      "x": "A diagnostic order that works"
    },
    {
      "t": "ol",
      "items": [
        "Identify the listener by port only, never by address: `ss -ltnp | grep :3000` or `lsof -nP -iTCP:3000 -sTCP:LISTEN`.",
        "Read the process name and its parent PID before signalling anything.",
        "If it is yours, send `SIGTERM`. Wait two seconds. Escalate to `SIGKILL` only if it is still there.",
        "If the port keeps coming back, kill the process group rather than the process.",
        "If nothing is listening but the bind still fails, you are looking at a reserved range, a privileged port, or a namespace boundary such as a container or WSL, not a conflict.",
        "Change your own port and move on. Being right about who owns port 3000 is worth less than shipping the thing you were working on."
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How do I find out what is using port 3000?",
          "a": "On macOS or BSD, `lsof -nP -iTCP:3000 -sTCP:LISTEN`. On Linux, `ss -ltnp \"sport = :3000\"`. On Windows, `Get-NetTCPConnection -LocalPort 3000 -State Listen | Select-Object OwningProcess`, then pass that PID to `Get-Process`. Add `sudo` on Unix if the PID column comes back blank, which means the process belongs to another user."
        },
        {
          "q": "Does EADDRINUSE mean I have to wait for TIME_WAIT to expire?",
          "a": "Usually no. `TIME_WAIT` applies to closed connections rather than to the listening socket, and Node, Go and most Python servers set `SO_REUSEADDR`, which permits a rebind despite matching `TIME_WAIT` entries. If a mainstream framework reports `EADDRINUSE`, look for a live process. The exception is a hand-written socket where nobody called `setsockopt` with `SO_REUSEADDR`."
        },
        {
          "q": "Is kill -9 safe for a dev server?",
          "a": "For a stateless dev server, effectively yes. `SIGKILL` cannot be caught, so the process never runs its cleanup: buffered writes are lost, open transactions are abandoned, PID and lock files stay behind. Send `SIGTERM` first and only escalate if the process ignores it. Anything that writes to a local database or cache directory deserves the polite signal."
        },
        {
          "q": "Why does my server say EADDRINUSE when nothing is listening on that port?",
          "a": "Three common reasons. You filtered by the wrong address, and something holds `127.0.0.1:3000` while you searched for `0.0.0.0:3000`. You lack permission to see the owning PID, so your check returned nothing. Or the bind is blocked by something other than a conflict: a port below 1024 without privileges gives `EACCES`, and on Windows or WSL a Hyper-V reserved range blocks ports with no listener at all."
        },
        {
          "q": "How do I stop port conflicts in my test suite?",
          "a": "Bind port `0` so the kernel assigns a free port, then read it back from `server.address().port` and build your request URLs from that. Fixed ports break as soon as tests run in parallel or a previous run leaves a worker alive. In CI, also check that service containers from an earlier job are not still mapped to the host."
        },
        {
          "q": "Why does port 5000 not work on my Mac?",
          "a": "AirPlay Receiver listens on ports 5000 and 7000 on macOS 12 and later, which is why Flask's default port stopped working for a lot of people. Either disable AirPlay Receiver in System Settings under General and AirDrop & Handoff, or run your app on a different port. Confirm with `lsof -nP -iTCP:5000 -sTCP:LISTEN`, which should show a `ControlCenter` process. Verify this against your own macOS version, since Apple has moved these defaults before."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "Docker Container Exits Immediately",
          "desc": "When the port is a red herring and the container was never going to stay up.",
          "href": "/guides/docker-container-exits-immediately/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "PostgreSQL Connection Refused",
          "desc": "The opposite failure: nothing is listening where you expected it to be.",
          "href": "/guides/postgres-connection-refused/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "Node 'Cannot find module'",
          "desc": "Another error whose message points away from its actual cause.",
          "href": "/guides/cannot-find-module-node/",
          "eyebrow": "Troubleshooting"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-11",
  "updated": "2026-12-11",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/"
  ]
};
