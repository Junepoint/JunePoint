module.exports = {
  "slug": "port-already-in-use",
  "title": "EADDRINUSE: Find and Free a Port That's Already in Use",
  "h1": "Port already in use: find the process, then free the port",
  "eyebrow": "Troubleshooting",
  "description": "Why EADDRINUSE happens, how to find the process holding a port on Linux, macOS and Windows, and why a crashed server often still owns the socket.",
  "standfirst": "A port is never busy by magic. Identify the process that holds it, stop that process in the right order, and keep orphaned children from grabbing the port again.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "kill process on port",
    "address already in use",
    "find process using port"
  ],
  "cardDesc": "Identify the process holding a port, stop it safely, and see why a crashed dev server still owns the socket.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "`EADDRINUSE` means a live process holds the socket. Find it first: `ss -ltnp | grep :3000` on Linux, `lsof -ti tcp:3000` on macOS, `netstat -ano | findstr :3000` on Windows.",
        "After a crash, the usual culprit is a child process that inherited the listening file descriptor from a parent you killed with `kill -9`.",
        "`TIME_WAIT` takes most of the blame and deserves very little of it. It applies to connections, not to listening sockets, and most servers set `SO_REUSEADDR` so the rebind succeeds anyway.",
        "Send `SIGTERM`, wait, and only then escalate. `SIGKILL` skips every cleanup handler, which is how you produce the orphan behind tomorrow's `EADDRINUSE`.",
        "Ports below 1024 fail with `EACCES`, not `EADDRINUSE`. That is a permissions problem and needs a different fix."
      ]
    },
    {
      "t": "lede",
      "x": "The fastest route out of this error is one command that names the process, not a string of `kill` guesses. Everything else on this page is about the second part of the problem: why the port was still held by something you thought had already died."
    },
    {
      "t": "h2",
      "x": "Find out what holds the port"
    },
    {
      "t": "p",
      "x": "Ask the kernel who owns the socket. The answer you want is a PID, and the command differs by platform rather than by language."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Linux: listening TCP sockets with the owning process\nss -ltnp | grep ':3000'\n\n# Linux or macOS: everything attached to the port, listeners and connections\nlsof -nP -iTCP:3000\n\n# macOS or Linux: listener PIDs only, convenient in scripts\nlsof -ti tcp:3000 -sTCP:LISTEN\n\n# Windows, cmd: the trailing column is the PID\nnetstat -ano | findstr :3000\n\n# Windows, PowerShell: resolve that PID to a process\nGet-Process -Id (Get-NetTCPConnection -LocalPort 3000 -State Listen).OwningProcess"
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "Empty output does not mean an empty port",
      "x": "`lsof` and `ss` report only the process details your user is permitted to see. If the bind keeps failing but the lookup prints nothing, run it again with `sudo`. A listener owned by `root`, by a system service or by another account is otherwise invisible to you."
    },
    {
      "t": "p",
      "x": "Read the address column, not just the port. `0.0.0.0:3000` and `:::3000` are wildcard binds, the second being the IPv6 wildcard that also accepts IPv4 traffic on Linux when `net.ipv6.bindv6only` is `0`. `127.0.0.1:3000` is loopback only. Those are genuinely different bindings, and whether a new bind collides with an existing one depends on the operating system and on which socket options each side set. In practice the wildcard is what bites you: a server already listening on every interface blocks a second wildcard bind on the same port, even though a loopback-only listener might not have."
    },
    {
      "t": "p",
      "x": "Check the error code too. `EADDRINUSE` says the address is taken. `EACCES` on port 80 or 443 says you are not allowed to bind a privileged port, which no amount of process hunting will solve. On Linux you can grant the capability instead of running as root: `sudo setcap 'cap_net_bind_service=+ep' $(which node)`. Think about whether you want that on a shared machine before you run it."
    },
    {
      "t": "h2",
      "x": "Stop it without creating the next problem"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Look at what you are about to kill",
          "x": "A PID on its own tells you nothing. Print the command line so you do not take down a language server, a database or a colleague's session.",
          "code": "ps -o pid,ppid,pgid,user,command -p 48213"
        },
        {
          "title": "Ask politely first",
          "x": "A plain `kill` sends `SIGTERM`, which a well-written server catches so it can finish in-flight requests, close the socket and remove its lock files.",
          "code": "kill 48213"
        },
        {
          "title": "Give it a few seconds",
          "x": "Graceful shutdown is not instant, especially with open keep-alive connections. Re-check rather than firing again immediately.",
          "code": "sleep 3 && lsof -ti tcp:3000"
        },
        {
          "title": "Escalate only if it ignored you",
          "x": "`SIGKILL` cannot be caught. The process dies where it stands, leaving its children, temp files and stale sockets behind.",
          "code": "kill -9 48213"
        },
        {
          "title": "Confirm the port is actually free",
          "x": "Verify before restarting, otherwise you will not know whether the restart failed for the same reason or a new one.",
          "code": "lsof -ti tcp:3000 || echo 'port 3000 is free'"
        }
      ]
    },
    {
      "t": "note",
      "kind": "danger",
      "title": "Do not blanket-kill by name",
      "x": "`killall node` and `pkill -f node` are the two commands most likely to ruin an afternoon. On a typical developer machine they also kill your editor's TypeScript server, ESLint daemon, Electron apps, and any long-running job you forgot about. Kill by PID, or scope the match tightly: `pkill -f 'node dist/server.js'` is defensible, `pkill node` is not."
    },
    {
      "t": "p",
      "x": "One-liners like `kill -9 $(lsof -ti tcp:3000)` and `npx kill-port 3000` do work. They also do exactly what their name promises, which includes killing a production-ish process on a shared host if you fat-finger the port. Fine in a scratch container, worth a second of thought anywhere else. On Linux, `fuser -k 3000/tcp` is the same bargain in fewer characters."
    },
    {
      "t": "h2",
      "x": "Why a crashed server still owns the socket"
    },
    {
      "t": "p",
      "x": "Here is the mechanism behind most post-crash cases. A listening socket is a file descriptor, and file descriptors are inherited across `fork` and `exec` unless they are marked close-on-exec. Your dev server starts a child: a bundler, a worker, a `concurrently` branch, a reloader. The parent crashes or gets `SIGKILL`ed. The child is still running, it still holds a copy of that descriptor, and the kernel keeps the port bound for as long as any descriptor referencing it stays open. The parent you were watching is gone from `ps`, so the port looks haunted."
    },
    {
      "t": "p",
      "x": "That single mechanism explains a surprising number of variations:"
    },
    {
      "t": "ul",
      "items": [
        "**`kill -9` on a parent.** The children are orphaned, reparented to `init` or `systemd`, and keep running with the inherited socket.",
        "**Watchers and task runners.** `nodemon`, `tsx watch`, `webpack serve`, `concurrently` and `npm-run-all` all spawn children. Closing the terminal does not always reach them.",
        "**Cluster and worker pools.** Killing the primary while workers survive is a classic. With Node's `cluster` module the workers hold the shared listener.",
        "**Background jobs.** `npm start &`, `nohup`, and anything launched with `setsid` detaches from your shell's job control and outlives the tab.",
        "**Supervisors doing their job.** `systemd` with `Restart=always`, `pm2`, or a Docker restart policy will faithfully bring the thing back while you are trying to kill it.",
        "**Slow graceful shutdown.** Nothing is broken, the old process is still draining keep-alive connections, and your restart script did not wait."
      ]
    },
    {
      "t": "p",
      "x": "So look at the tree, not the process. `pstree -p 48213` on Linux shows what will survive the parent, and the `PGID` column from `ps` tells you whether you can take the whole group out in one signal."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# What is the shape of this thing?\nps -o pid,ppid,pgid,command -p 48213\npstree -p 48213          # Linux; use `pstree 48213` or Activity Monitor on macOS\n\n# Signal the whole process group. The leading minus makes the number a PGID,\n# so run `ps -o pgid= -p 48213` first and use THAT number, not the PID.\nkill -TERM -48213\n\n# From inside a script, kill your own group without looking anything up\nkill 0"
    },
    {
      "t": "note",
      "kind": "info",
      "title": "The PID is not always reused safely",
      "x": "Between finding a PID and killing it, the original process may exit and the number may be handed to something else. The window is tiny and usually irrelevant on a laptop. In automation, prefer process groups, cgroups or a supervisor that tracks children for you instead of parsing `lsof` output and firing signals at whatever it finds."
    },
    {
      "t": "h2",
      "x": "What TIME_WAIT actually does, and what it does not"
    },
    {
      "t": "p",
      "x": "The most repeated answer to `EADDRINUSE` is \"the socket is in `TIME_WAIT`, wait a minute.\" It is usually wrong, and believing it costs you the real diagnosis. `TIME_WAIT` is a state of a *connection*, entered by whichever side closed first, and it exists so that late duplicate segments from the old connection cannot be delivered to a new one using the same four-tuple. A listening socket never enters `TIME_WAIT`. When the process holding the listener really has exited, the listener is gone."
    },
    {
      "t": "p",
      "x": "The second half of the answer is `SO_REUSEADDR`. With that option set, a server may bind a port even while connections from a previous incarnation linger in `TIME_WAIT`. Node sets it for you. Go's `net.Listen` sets it. nginx sets it. Python's `http.server.HTTPServer` sets `allow_reuse_address`, and so does the Flask development server, but a raw `socket.socket()` in a script you wrote does not, which is the one place where the folklore sometimes holds. If you hit `Address already in use` from bare Python, add the option before `bind`."
    },
    {
      "t": "code",
      "lang": "python",
      "x": "import socket\n\ns = socket.socket(socket.AF_INET, socket.SOCK_STREAM)\n# Allow rebinding while old connections sit in TIME_WAIT.\ns.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)\ns.bind(('0.0.0.0', 3000))\ns.listen(128)"
    },
    {
      "t": "note",
      "kind": "danger",
      "title": "Do not reach for tcp_tw_recycle",
      "x": "Tutorials still recommend `net.ipv4.tcp_tw_recycle=1` as a cure for `TIME_WAIT`. It silently drops connections from clients behind NAT, because it compared timestamps per source address, and it was removed from the Linux kernel in 4.12. If a sysctl appears in your fix for a local dev server, the diagnosis went wrong several steps earlier."
    },
    {
      "t": "p",
      "x": "There is a stranger failure mode worth knowing. `SO_REUSEPORT` lets several processes bind the same port deliberately, with the kernel balancing new connections between them. You get no error at all. What you get is a stale copy of your server answering some fraction of requests while the new code answers the rest, which presents as impossible caching bugs rather than as a bind failure. If responses alternate between old and new behaviour, count the listeners."
    },
    {
      "t": "h2",
      "x": "When the holder is not a process you can see"
    },
    {
      "t": "p",
      "x": "Sometimes the port is held outside the namespace you are looking at. These are the common cases."
    },
    {
      "t": "ul",
      "items": [
        "**Docker published ports.** The host-side listener belongs to the daemon or to `docker-proxy`, not to your app. Find the container with `docker ps --filter publish=3000`, then stop it. Stale containers from an edited Compose file clear with `docker compose down --remove-orphans`.",
        "**Containers that restart on their own.** A `restart: always` policy puts the port back seconds after you free it. Stop the container, not the process inside it. If the container is also dying on boot, see the notes on crash loops in our [Docker exit](/guides/docker-container-exits-immediately/) guide.",
        "**WSL2.** Windows and the Linux distro share a port space through a forwarding layer. A Windows process can hold a port that no Linux tool will show you, so check with `netstat -ano` from PowerShell before concluding the port is free.",
        "**macOS system services.** AirPlay Receiver has listened on port 5000 since macOS Monterey, which is why so many Flask tutorials suddenly broke in 2021. Check the owning process name in `lsof` output before assuming the listener is yours, and turn the service off in System Settings or move your app to another port.",
        "**Windows reserved ranges.** Hyper-V, WSL and the container runtime reserve blocks of ephemeral ports, and a bind inside a reserved range fails with no visible owner. List them with `netsh interface ipv4 show excludedportrange protocol=tcp`.",
        "**Another network namespace.** Inside Kubernetes or a systemd unit with `PrivateNetwork=yes`, a host-level `ss` shows nothing useful. Enter the namespace, or inspect the pod, before you trust the output."
      ]
    },
    {
      "t": "h2",
      "x": "The same error, in different clothes"
    },
    {
      "t": "table",
      "head": [
        "Runtime",
        "What it prints",
        "First thing to check"
      ],
      "rows": [
        [
          "Node.js",
          "`Error: listen EADDRINUSE: address already in use :::3000`",
          "A leftover watcher or child process from the previous run"
        ],
        [
          "Python",
          "`OSError: [Errno 98] Address already in use` on Linux, `[Errno 48]` on macOS and BSD",
          "Whether the script sets `SO_REUSEADDR`, then the usual process hunt"
        ],
        [
          "Go",
          "`listen tcp :8080: bind: address already in use`",
          "Another instance of the same binary, often from `go run` in a second terminal"
        ],
        [
          "Java",
          "`java.net.BindException: Address already in use`",
          "An orphaned JVM; `jps -lv` lists them with their arguments"
        ],
        [
          "nginx",
          "`nginx: [emerg] bind() to 0.0.0.0:80 failed (98: Address already in use)`",
          "An existing nginx master process, Apache, or a stray container publishing port 80"
        ],
        [
          "Docker",
          "`Bind for 0.0.0.0:8080 failed: port is already allocated`",
          "`docker ps --filter publish=8080`, then host processes"
        ]
      ],
      "caption": "One kernel error, errno 98 on Linux and 48 on macOS and BSD, reported by six different front ends."
    },
    {
      "t": "p",
      "x": "Quote your own error rather than the one above when you search. The port number and the bind address in the real message are the two most useful pieces of information in it."
    },
    {
      "t": "h2",
      "x": "Stop it happening again"
    },
    {
      "t": "p",
      "x": "Handling `SIGTERM` and `SIGINT` properly removes most repeat occurrences, because the socket closes before the process exits and the children get told to stop too. The pattern is short."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const server = app.listen(process.env.PORT || 3000);\n\nfunction shutdown(signal) {\n  console.log(`${signal} received, closing server`);\n\n  // Stop accepting new connections and finish in-flight requests.\n  server.close((err) => process.exit(err ? 1 : 0));\n\n  // Node 18.2.0 and later: drop idle keep-alive sockets so close() can finish.\n  // Check your version before relying on it: `node -v`.\n  server.closeIdleConnections?.();\n\n  // Backstop: never hang forever. unref() keeps this timer from holding\n  // the event loop open on its own.\n  setTimeout(() => process.exit(1), 10_000).unref();\n}\n\nfor (const signal of ['SIGINT', 'SIGTERM']) {\n  process.once(signal, () => shutdown(signal));\n}"
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Keep-alive connections are why close() hangs",
      "x": "`server.close()` stops new connections but waits for existing ones, and a browser tab holding a keep-alive socket counts as an existing one. `closeIdleConnections()` and `closeAllConnections()` arrived in Node 18.2.0; on older versions you need to track sockets yourself or accept the timeout. Version details change, so confirm against the docs for the runtime you ship."
    },
    {
      "t": "p",
      "x": "A few habits matter more than the code. Read the port from an environment variable, so two branches can run side by side instead of fighting. Bind to port `0` in tests and let the kernel assign a free one, then read the real port from the listener. In shell scripts that start several services, trap the exit and take the group down with you."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "#!/usr/bin/env bash\nset -euo pipefail\n\n# Take every child down when this script exits, however it exits.\ntrap 'kill 0' EXIT INT TERM\n\nnpm run api &\nnpm run web &\n\nwait"
    },
    {
      "t": "p",
      "x": "And resist the temptation to make the app retry on a different port automatically. It hides a real problem, and it is how you end up debugging a frontend that is pointed at port 3000 while the API quietly moved to 3001."
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "Docker container exits immediately",
          "desc": "Crash loops are a common source of the orphan that holds your port.",
          "href": "/guides/docker-container-exits-immediately/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "PostgreSQL connection refused",
          "desc": "The opposite symptom: nothing is listening where you expected a listener.",
          "href": "/guides/postgres-connection-refused/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "Node cannot find module",
          "desc": "The other error that greets you right after a dev server restart.",
          "href": "/guides/cannot-find-module-node/",
          "eyebrow": "Troubleshooting"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How do I kill the process running on port 3000?",
          "a": "Find the PID, then signal it. On macOS or Linux: `lsof -ti tcp:3000 -sTCP:LISTEN` gives you the PID, `kill <pid>` asks it to stop, and `kill -9 <pid>` forces the issue if it ignores you. On Windows: `netstat -ano | findstr :3000` shows the PID in the last column, then `taskkill /PID <pid> /F`. Check the process name with `ps -o command -p <pid>` before you fire, because the PID you found may belong to something you need."
        },
        {
          "q": "Why does it say port already in use when nothing is running?",
          "a": "Something is running, you just cannot see it from where you are looking. The three usual answers: a child process inherited the listening socket from a parent you killed with `kill -9`, the listener belongs to another user or to `root` so `lsof` hides it without `sudo`, or a container or a Windows-side process holds the host port. Run the lookup with `sudo`, then check `docker ps --filter publish=<port>`."
        },
        {
          "q": "Is kill -9 safe?",
          "a": "It is safe for the machine and bad for your data. `SIGKILL` cannot be caught, so the process never flushes buffers, never closes connections cleanly, never removes lock files, and never stops its children. For a stateless dev server that is a non-event. For a database, a queue consumer, or anything mid-write, send `SIGTERM` first and give it a few seconds."
        },
        {
          "q": "How long does a port stay in TIME_WAIT?",
          "a": "`TIME_WAIT` lasts twice the maximum segment lifetime, which on Linux is a fixed 60 seconds and is not tunable through a sysctl. It applies to connections rather than to listening sockets, though, so it is rarely what is blocking your restart. Servers that set `SO_REUSEADDR`, which is almost all of them, can rebind the port while those connections drain."
        },
        {
          "q": "Why do I only get EADDRINUSE inside Docker?",
          "a": "Publishing a port with `-p 3000:3000` binds that port on the host, so it collides with anything already listening there, including a copy of the app you started outside the container. Change the host side of the mapping (`-p 3001:3000`), or stop the host process. If the bind fails on the container side instead, two services in the same Compose file are trying to use the same port inside the shared network namespace."
        },
        {
          "q": "Can two programs listen on the same port at the same time?",
          "a": "Yes, when both set `SO_REUSEPORT`, which is how multi-process servers scale across cores without a load balancer in front. The kernel distributes incoming connections between the listeners. That makes it a quiet failure mode during development: an old instance keeps serving a share of requests, you see inconsistent responses, and no bind error ever appears. Count the listeners in `ss -ltnp` when behaviour looks non-deterministic."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-18",
  "updated": "2026-12-18",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/",
    "/reviews/best-crm-for-small-business/"
  ]
};
