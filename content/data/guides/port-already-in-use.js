module.exports = {
  "slug": "port-already-in-use",
  "title": "EADDRINUSE: Find and Kill the Process on a Port",
  "h1": "Port already in use: finding what holds it",
  "eyebrow": "Troubleshooting",
  "description": "EADDRINUSE names a port, not a culprit. How to find the owning PID on macOS, Linux and Windows, kill it safely, and why a crash leaves the port busy.",
  "standfirst": "One command finds the process. The interesting part is why it is still running at all, and what to do when nothing owns the port but the bind still fails.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "address already in use",
    "kill process on port",
    "lsof port 3000",
    "node server port busy"
  ],
  "cardDesc": "Find the PID holding a port, kill it in the right order, and fix the orphaned-child problem behind most repeats.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "The error names a port and an address. Find the process that owns it before changing any configuration.",
        "`lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS and Linux. `ss -lptn 'sport = :3000'` on current Linux. `netstat -ano | findstr :3000` on Windows.",
        "After a crash the holder is almost always an orphaned child process, not a socket stuck in `TIME_WAIT`. Node sets `SO_REUSEADDR` on every listen, so `TIME_WAIT` rarely blocks a restart.",
        "Send `SIGTERM` first and give it a second. `kill -9` skips your shutdown handler, which is how half-written files and stale lock files happen.",
        "If no process owns the port, look at Docker port publishing, a reserved port range on Windows, or a system service that claimed the port at boot."
      ]
    },
    {
      "t": "p",
      "x": "A listening socket is owned by exactly one process, and the kernel will not hand the same address and port to a second one. That is the whole error. Everything else is detective work about which process got there first and why it never let go."
    },
    {
      "t": "h2",
      "x": "Read the error before you kill anything"
    },
    {
      "t": "p",
      "x": "Node throws an `Error` with a `code` property, and the useful detail sits in the properties rather than the stack trace:"
    },
    {
      "t": "code",
      "lang": "text",
      "x": "Error: listen EADDRINUSE: address already in use :::3000\n    at Server.setupListenHandle [as _listen2] (node:net:...)\n    ...\n  code: 'EADDRINUSE',\n  errno: -98,\n  syscall: 'listen',\n  address: '::',\n  port: 3000"
    },
    {
      "t": "p",
      "x": "Two fields matter. `port` is obvious. `address` is the one people skip, and it tells you which interface the bind was attempted on. `:::3000` and `address: '::'` mean the IPv6 wildcard. `0.0.0.0:3000` means the IPv4 wildcard. `127.0.0.1:3000` means loopback only."
    },
    {
      "t": "p",
      "x": "That distinction causes real confusion. On Linux, a socket bound to the IPv6 wildcard also accepts IPv4 traffic by default, because `net.ipv6.bindv6only` is normally `0`. So a process listening on `[::]:3000` occupies IPv4 port 3000 as well, and a second process asking for `0.0.0.0:3000` is refused. Reverse the order and the result is the same. Meanwhile two processes can happily listen on `127.0.0.1:3000` and `192.168.1.5:3000` at once, because those are different addresses and nothing overlaps."
    },
    {
      "t": "p",
      "x": "The same condition in other runtimes reads differently. Python raises `OSError: [Errno 98] Address already in use` on Linux, with errno 48 on macOS. Go reports `listen tcp :3000: bind: address already in use`. Docker's wording has shifted across versions, but the core of it is `Bind for 0.0.0.0:8080 failed: port is already allocated`, which is a different failure with a different fix, covered below."
    },
    {
      "t": "note",
      "kind": "info",
      "title": "The errno number depends on the platform",
      "x": "`EADDRINUSE` is 98 on Linux and 48 on macOS and the BSDs, which is why a numeric `errno` in a bug report means nothing without the operating system next to it. Match on the string `EADDRINUSE`, never on the number."
    },
    {
      "t": "h2",
      "x": "Find the process that holds the port"
    },
    {
      "t": "p",
      "x": "Pick the tool for the platform. All of these answer the same question: which PID owns the listening socket on this port?"
    },
    {
      "t": "table",
      "head": [
        "Platform",
        "Command",
        "Notes"
      ],
      "rows": [
        [
          "macOS",
          "`lsof -nP -iTCP:3000 -sTCP:LISTEN`",
          "`-n` skips DNS lookups, `-P` skips port-name lookups. Both make it much faster."
        ],
        [
          "Linux",
          "`ss -lptn 'sport = :3000'`",
          "`ss` ships with iproute2 and has replaced `netstat` on most distributions. Needs root to show the PID of another user's process."
        ],
        [
          "Linux (alt)",
          "`fuser -v 3000/tcp`",
          "Prints the PID and user. `fuser -k 3000/tcp` kills it, which is fast and slightly too easy."
        ],
        [
          "Windows",
          "`netstat -ano | findstr :3000`",
          "The last column is the PID. Match it with `tasklist /FI \"PID eq 1234\"`."
        ],
        [
          "Windows (PS)",
          "`Get-NetTCPConnection -LocalPort 3000 -State Listen`",
          "Returns an `OwningProcess` property you can pipe into `Get-Process`."
        ],
        [
          "Containers",
          "`docker ps --filter publish=3000`",
          "Finds a container publishing the port, which `lsof` reports as a proxy process instead."
        ]
      ],
      "caption": "Finding the owner of a listening port, by platform."
    },
    {
      "t": "p",
      "x": "Read the output rather than skimming it. The command name tells you whether this is your own stale dev server, a different project, or something you should leave alone. A `node` process on port 3000 is probably yours. A system daemon is not, and killing it to free a port is the wrong trade."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "`lsof -i :3000` shows more than you asked for",
      "x": "Without `-sTCP:LISTEN`, `lsof` also lists established connections and clients using 3000 as a remote port. The `-t` flag that people pipe into `kill` prints every one of those PIDs. `kill $(lsof -t -i:3000)` has killed browsers and editors that merely had a connection open. Add `-sTCP:LISTEN` and you kill only the listener."
    },
    {
      "t": "h2",
      "x": "Kill it, in the right order"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Ask it to stop",
          "x": "`SIGTERM` is the default signal and gives the process a chance to close connections, flush logs and remove its own lock files. Most well-behaved servers exit in well under a second.",
          "code": "kill 48213          # SIGTERM, the default\nkill -TERM 48213    # the same thing, written out"
        },
        {
          "title": "Check whether it actually went",
          "x": "Re-run the lookup. If the port is free, stop here. If the process is still listed, it is either ignoring `SIGTERM` or stuck in a handler that never calls exit.",
          "code": "lsof -nP -iTCP:3000 -sTCP:LISTEN"
        },
        {
          "title": "Force it only if it refuses",
          "x": "`SIGKILL` cannot be caught or ignored, so no cleanup code runs. Use it when the process is wedged, and expect to tidy up after it.",
          "code": "kill -9 48213\n# Windows: taskkill /PID 1234 /F"
        },
        {
          "title": "Kill the whole process group if a child respawns",
          "x": "Process managers restart their children. Killing the child alone just gets you a new one on the same port. A negative PID targets the group, and the leader's PID is the group ID.",
          "code": "kill -TERM -48213   # note the minus: the group, not the process"
        }
      ]
    },
    {
      "t": "p",
      "x": "On a shared machine, resist the one-liner. A bare `pkill node` ends every Node process on the box, including other people's builds and anything your editor runs in the background. Targeting a PID takes one extra command and never surprises anyone."
    },
    {
      "t": "h2",
      "x": "Why a crash leaves the port busy"
    },
    {
      "t": "p",
      "x": "This is the part worth understanding, because it is the difference between fixing the problem once and fixing it every morning."
    },
    {
      "t": "h3",
      "x": "Orphaned children, the usual answer"
    },
    {
      "t": "p",
      "x": "A dev script is rarely one process. `npm run dev` starts npm, which starts your watcher, which starts the actual server. Hit Ctrl+C and your terminal sends `SIGINT` to the foreground process group, which usually works. Close the terminal window instead, or let the top-level process crash, and the grandchild can survive with no parent to tell it anything. It is still holding the socket, still perfectly healthy, and now invisible in the job list of the shell you just closed."
    },
    {
      "t": "p",
      "x": "That is why the port stays busy after what looked like a crash. The thing that crashed was the supervisor. The thing holding the port is the server it forgot to take with it. Checking the parent PID confirms it quickly:"
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# PPID of 1 means the parent is gone and init adopted the process\nps -o pid,ppid,lstart,command -p 48213"
    },
    {
      "t": "h3",
      "x": "A SIGINT handler that never exits"
    },
    {
      "t": "p",
      "x": "Registering `process.on('SIGINT', ...)` replaces Node's default behaviour, which was to terminate. If your handler starts a graceful shutdown that waits on an open keep-alive connection, or awaits a database pool that never drains, the process sits there forever. The user presses Ctrl+C, sees nothing happen, closes the tab and walks away. The port stays bound."
    },
    {
      "t": "h3",
      "x": "TIME_WAIT, which is usually the wrong answer"
    },
    {
      "t": "p",
      "x": "Search results will tell you the socket is in `TIME_WAIT` and you should wait a minute or two. For a Node server that is almost always wrong, and it sends people off to wait instead of looking for the process that is still running."
    },
    {
      "t": "p",
      "x": "Here is the actual mechanic. `TIME_WAIT` applies to the side of a connection that closed first, and it exists so late packets from the old connection cannot be mistaken for part of a new one. A listening socket itself does not enter `TIME_WAIT`. What can happen is that a dead server's accepted connections linger in `TIME_WAIT` on the same local port, and on a strict stack a fresh bind to that port is refused. `SO_REUSEADDR` exists precisely to permit that bind, and Node sets it on every `listen` call. So does most server software. If you are restarting a Node process and the port is busy, look for a live process first. Check `ss -tan 'sport = :3000'` only once you have ruled that out."
    },
    {
      "t": "h3",
      "x": "Confusion in the other direction: SO_REUSEPORT"
    },
    {
      "t": "p",
      "x": "Linux also has `SO_REUSEPORT`, which lets several processes bind the same port on purpose and have the kernel spread connections across them. The symptom when this is in play is the opposite of an error: the old server and the new one both start fine, and your requests land on whichever the kernel picks. If half your requests hit stale code and the other half hit new code, stop hunting for `EADDRINUSE` and start counting listeners."
    },
    {
      "t": "h2",
      "x": "When nothing owns the port"
    },
    {
      "t": "p",
      "x": "Sometimes the lookup comes back empty and the bind still fails. A few causes, each with its own fix:"
    },
    {
      "t": "ul",
      "items": [
        "**Docker holds it, not a local process.** The Docker error wording differs from Node's and mentions the port being *allocated*. A stopped-but-not-removed container, or a second `docker compose` project publishing the same port, is enough. `docker ps -a --filter publish=8080` finds it; `docker compose down` releases it.",
        "**A Windows reserved port range.** Hyper-V, WSL2 and WinNAT reserve blocks of ephemeral ports, and anything inside a reserved block fails to bind with no owning PID to find. Check with `netsh interface ipv4 show excludedportrange protocol=tcp`. Popular dev ports do sometimes land inside those ranges.",
        "**macOS AirPlay Receiver on 5000 and 7000.** Recent macOS versions run a system service on these ports, which collides with the Flask and ASP.NET defaults. Turn AirPlay Receiver off in System Settings, or move your app. Check where that setting lives in your own macOS version rather than trusting an old screenshot.",
        "**Another user's process.** Without root, `lsof` and `ss` hide PIDs belonging to other users. Re-run with `sudo` before concluding the port is free.",
        "**You are binding an address the machine does not have.** A specific IP that no interface holds produces `EADDRNOTAVAIL`, not `EADDRINUSE`. Different error, often misread as the same problem.",
        "**A privileged port below 1024.** Binding 80 or 443 as a normal user gives `EACCES`. Again a different code, and no amount of process-killing fixes it."
      ]
    },
    {
      "t": "h2",
      "x": "Stop it happening again"
    },
    {
      "t": "p",
      "x": "Two small pieces of code remove most of the recurrence. The first is a shutdown handler that always terminates, even when the graceful path hangs. The second is an error handler that prints something a human can act on instead of a stack trace."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const server = app.listen(PORT);\n\nserver.on('error', (err) => {\n  if (err.code === 'EADDRINUSE') {\n    console.error(`Port ${PORT} is already in use.`);\n    console.error(`Find it with: lsof -nP -iTCP:${PORT} -sTCP:LISTEN`);\n    process.exit(1);\n  }\n  throw err;\n});\n\nconst shutdown = (signal) => {\n  console.log(`${signal} received, closing server`);\n  server.close(() => process.exit(0));\n  // Never let a stuck connection hold the port forever.\n  setTimeout(() => process.exit(1), 5000).unref();\n};\n\nfor (const signal of ['SIGINT', 'SIGTERM']) {\n  process.on(signal, () => shutdown(signal));\n}"
    },
    {
      "t": "p",
      "x": "The `unref()` matters. Without it the timer keeps the event loop alive for the full five seconds on every clean exit, which makes shutdown feel broken even when it worked."
    },
    {
      "t": "p",
      "x": "For tests, stop hard-coding ports altogether. Port `0` asks the kernel for any free port, and the server reports back which one it got. Parallel test runners stop fighting each other immediately."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const server = app.listen(0, () => {\n  const { port } = server.address();\n  baseUrl = `http://127.0.0.1:${port}`;\n});"
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Make the dev script clean up after itself",
      "x": "If one project keeps stranding processes, the honest fix is in the script, not in your fingers. Run the server under a supervisor that kills the whole process group on exit, and bind dev servers to `127.0.0.1` rather than the wildcard so a stray listener cannot collide with a colleague on the same network."
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How do I kill the process using port 3000?",
          "a": "Find the PID with `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS or Linux, or `netstat -ano | findstr :3000` on Windows, then send `kill <pid>`. Escalate to `kill -9` only if it survives. Avoid `kill $(lsof -t -i:3000)`: without `-sTCP:LISTEN` that list includes clients merely connected to port 3000, and you can kill a browser or an editor with it."
        },
        {
          "q": "What does EADDRINUSE actually mean?",
          "a": "The kernel refused your `listen` call because another socket already holds that address and port combination. It is about a bound socket, not about traffic or firewalls. The `address` field in the error tells you which interface was requested, and `::` or `0.0.0.0` means the wildcard, which collides with any specific address on the same port."
        },
        {
          "q": "Why is the port still in use after I closed the terminal?",
          "a": "Closing a terminal does not reliably signal every descendant. Your server was probably a grandchild of the shell, started through a watcher or an npm script, and it kept running with no parent. Check the PPID of the process holding the port: if it is `1`, the process was orphaned and adopted by init."
        },
        {
          "q": "Do I have to wait for TIME_WAIT to expire?",
          "a": "Usually no. A listening socket does not enter `TIME_WAIT`, and Node sets `SO_REUSEADDR` on every `listen`, which permits a rebind while old connections wind down. When a restart fails, a live process is holding the port far more often than a lingering socket is. Treat the TIME_WAIT advice as a last resort rather than a first guess."
        },
        {
          "q": "lsof shows nothing but the port is still in use. What now?",
          "a": "Re-run it with `sudo`, because another user's PIDs are hidden from you. Then check Docker for a container publishing the port, and on Windows check `netsh interface ipv4 show excludedportrange protocol=tcp` for a reserved range. On macOS, ports 5000 and 7000 may belong to AirPlay Receiver."
        },
        {
          "q": "Is changing the port a legitimate fix?",
          "a": "For a one-off clash with another service, yes, and it is quicker than arguing with it. For a port your own stale process keeps holding, no. You will strand another orphan on the new port within a day. Fix the shutdown path instead."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "Docker container exits immediately",
          "desc": "Why a container stops the moment it starts, and how to read the exit code it leaves behind.",
          "href": "/guides/docker-container-exits-immediately/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "PostgreSQL connection refused",
          "desc": "Check each layer in order: process, port, listen_addresses, then pg_hba.conf.",
          "href": "/guides/postgres-connection-refused/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "Node: Cannot find module",
          "desc": "How require and import resolve a specifier, and the path and exports cases that break it.",
          "href": "/guides/cannot-find-module-node/",
          "eyebrow": "Troubleshooting"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-16",
  "updated": "2026-12-16",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/",
    "/guides/postgres-connection-refused/"
  ]
};
