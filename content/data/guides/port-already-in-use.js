module.exports = {
  "slug": "port-already-in-use",
  "title": "EADDRINUSE: Find and Kill the Process on a Port",
  "h1": "Port already in use: finding what is holding it",
  "eyebrow": "Troubleshooting",
  "description": "Why a port stays in use after a crash, how to find the process holding it on macOS, Linux and Windows, and how to stop the problem recurring.",
  "standfirst": "Identify the process bound to the port before you kill anything, because the fix for a stale dev server is different from the fix for a system service that owns the port by design.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "kill process on port",
    "lsof port",
    "address already in use"
  ],
  "cardDesc": "Find the process bound to a port, kill it safely, and understand why ports linger after a crash.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "`EADDRINUSE` means a socket is already bound to that address and port combination. The kernel refuses the second `bind()` call.",
        "Find the owner first: `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS or Linux, `netstat -ano` filtered with `findstr :3000` on Windows.",
        "The popular \"it's `TIME_WAIT`, just wait 60 seconds\" answer rarely applies to Node, because libuv already sets `SO_REUSEADDR` on listening sockets.",
        "After a crash the usual culprit is an orphaned child process that outlived its parent, not the kernel holding the port.",
        "Binding `0.0.0.0:3000` collides with `127.0.0.1:3000`. Two different specific addresses do not collide with each other."
      ]
    },
    {
      "t": "h2",
      "x": "Find the process in one command"
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# macOS and Linux: who is listening on 3000?\nlsof -nP -iTCP:3000 -sTCP:LISTEN\n\n# Linux, no lsof installed (iproute2 is almost always present)\nss -ltnp 'sport = :3000'\n\n# Windows, cmd or PowerShell\nnetstat -ano | findstr :3000\n\n# Windows, PowerShell with the process name resolved\nGet-NetTCPConnection -LocalPort 3000 -State Listen |\n  Select-Object LocalAddress, OwningProcess,\n    @{n='Name';e={(Get-Process -Id $_.OwningProcess).ProcessName}}"
    },
    {
      "t": "p",
      "x": "Read the output before acting on it. `lsof` prints the command name, the PID, the user and the bound address, and all four matter. A row showing `node 48213 you` is your own dev server. A row showing `rapportd` or `ControlCe` on macOS, or `System` with PID 4 on Windows, is something to leave alone and work around instead."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "Why your lsof output is empty",
      "x": "`lsof` and `ss` only show the process name for sockets you own unless you run them with elevated privileges. If a port is clearly busy but the command prints nothing, re-run it with `sudo`. On Windows, `netstat -ano` needs an elevated prompt to resolve some owners, and a PID of `0` or `4` means the kernel or a driver reserved the port rather than a user process."
    },
    {
      "t": "h2",
      "x": "Kill it, in the right order"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Confirm the PID belongs to something you want gone",
          "x": "Run `ps -p <pid> -o pid,ppid,user,command` on macOS or Linux. The full command line tells you whether this is the dev server you started this morning or a background agent that something else depends on. Check the parent PID too: if the parent is still alive, killing the child may just spawn a replacement.",
          "code": "ps -p 48213 -o pid,ppid,user,command"
        },
        {
          "title": "Ask politely first",
          "x": "`kill <pid>` sends `SIGTERM`, which a well-behaved server handles by closing its listener, finishing in-flight requests and exiting. That matters when the process has unflushed state: a build cache, an open SQLite transaction, a temp directory it cleans up on exit. Give it a couple of seconds, then check the port again.",
          "code": "kill 48213\nsleep 2\nlsof -nP -iTCP:3000 -sTCP:LISTEN"
        },
        {
          "title": "Escalate only if it ignores you",
          "x": "`kill -9` sends `SIGKILL`, which cannot be caught. The process dies immediately and runs no cleanup, so use it when `SIGTERM` has already failed, not as the default. A process stuck in uninterruptible disk sleep (state `D` in `ps`) will not die even from `SIGKILL` until the I/O completes.",
          "code": "kill -9 48213"
        },
        {
          "title": "On Windows, taskkill the tree",
          "x": "`taskkill /PID <pid> /F` is the forceful equivalent. Add `/T` to take the child processes with it, which is often necessary because `npm` and `yarn` on Windows spawn the real server as a grandchild and leave it running when the wrapper dies.",
          "code": "taskkill /PID 12345 /F /T"
        }
      ]
    },
    {
      "t": "note",
      "kind": "danger",
      "title": "The one-liner everyone copies",
      "x": "`kill -9 $(lsof -t -i:3000)` is all over Stack Overflow and it has two sharp edges. Without `-sTCP:LISTEN` it matches established and outbound connections too, so it can kill a browser or an SSH session that merely has a connection involving port 3000. And when `lsof` matches nothing, the command collapses to a bare `kill -9`, which is harmless by itself but dangerous in the variants that substitute a default PID. Print the PIDs, then kill them."
    },
    {
      "t": "h2",
      "x": "What EADDRINUSE actually means"
    },
    {
      "t": "p",
      "x": "A listening socket is bound to a pair: an IP address and a port. The kernel enforces that the pair is exclusive, so the second process to call `bind()` on the same pair gets `EADDRINUSE` back. Node turns that errno into an `error` event on the server object, and if nothing is listening for that event, the process dies with an unhandled error."
    },
    {
      "t": "code",
      "lang": "text",
      "x": "Error: listen EADDRINUSE: address already in use :::3000\n    at Server.setupListenHandle [as _listen2] (node:net:...)\n    at listenInCluster (node:net:...)\n(stack frames and line numbers vary by Node version)"
    },
    {
      "t": "p",
      "x": "The address in that message is the part to read closely. `:::3000` is the IPv6 wildcard, which on most Linux and macOS systems is dual-stack: binding it also claims `0.0.0.0:3000`, so a conflict looks confusing when one process reports a v6 address and the other a v4 one. `127.0.0.1:3000` is loopback only. If your server binds loopback and something else binds the wildcard, they conflict. If two servers bind two different specific addresses on the same port, say `127.0.0.1:3000` and `192.168.1.10:3000`, they coexist happily."
    },
    {
      "t": "p",
      "x": "Other runtimes phrase the same errno differently. Python raises `OSError: [Errno 98] Address already in use` on Linux and `[Errno 48]` on macOS. Go reports `listen tcp :8080: bind: address already in use`. Java throws `java.net.BindException: Address already in use`. Same kernel refusal, different wrapper."
    },
    {
      "t": "note",
      "kind": "info",
      "title": "EACCES is a different problem",
      "x": "If the port is under 1024 and you are not root, the failure is `EACCES`, not `EADDRINUSE`. Nothing is holding the port. The kernel will not let an unprivileged process bind a privileged one. Use a high port in development and put a reverse proxy in front for production, or grant the binary `CAP_NET_BIND_SERVICE` on Linux rather than running the whole server as root."
    },
    {
      "t": "h2",
      "x": "Why the port is still busy after a crash"
    },
    {
      "t": "p",
      "x": "This is where most of the folklore lives, so separate the causes. They have different fixes, and only one of them is cured by waiting."
    },
    {
      "t": "h3",
      "x": "An orphaned child is still running"
    },
    {
      "t": "p",
      "x": "The most common cause, by a wide margin. You run `npm run dev`, which runs a shell, which runs `nodemon`, which runs `node server.js`. Ctrl-C delivers `SIGINT` to the foreground process group, but a process that re-parented itself, was spawned with `detached: true`, or was started by a tool that forwards signals badly will survive the terminal closing. The parent is gone from your terminal, so it feels like nothing is running. The listener is still there."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Find every node process and its parent, so orphans are obvious\nps -eo pid,ppid,etime,command | grep '[n]ode'\n\n# A PPID of 1 means the parent died and init adopted it.\n# Kill a whole process group instead of a single PID (note the minus):\nkill -TERM -48213"
    },
    {
      "t": "h3",
      "x": "Sockets in TIME_WAIT (usually not your problem)"
    },
    {
      "t": "p",
      "x": "When a TCP connection closes, the side that closed first holds the socket in `TIME_WAIT` for roughly twice the maximum segment lifetime, so stray packets from the old connection cannot be delivered to a new one. Historically this blocked a server from rebinding its port straight after exit. Modern runtimes work around it: libuv, which underlies Node, sets `SO_REUSEADDR` on TCP sockets before binding, and most Python and Go web servers either set it or expose a flag for it. So if a Node server you restarted two seconds ago reports `EADDRINUSE`, waiting will not help and `TIME_WAIT` is almost certainly not the cause. Look for a live process. You can confirm it either way:"
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Any socket in TIME_WAIT on this port?\nss -tan | grep ':3000' | grep TIME-WAIT\n\n# LISTEN means a live process; TIME-WAIT means a closed connection\nss -tan 'sport = :3000 or dport = :3000'"
    },
    {
      "t": "h3",
      "x": "A container still has the port published"
    },
    {
      "t": "p",
      "x": "`docker run -p 3000:3000` makes the Docker daemon, not your app, the owner of the host port. `lsof` will show `docker-proxy` or nothing useful, depending on your platform and networking mode. A stopped-looking container with a restart policy counts too. Run `docker ps -a --filter publish=3000` to see every container claiming it, then stop the container rather than killing the proxy process, which the daemon will simply recreate."
    },
    {
      "t": "h3",
      "x": "Something reserved the range before you booted"
    },
    {
      "t": "p",
      "x": "On Windows, Hyper-V and WSL2 reserve blocks of ephemeral ports at startup, and a reserved range produces a bind failure with no process to find. `netsh interface ipv4 show excludedportrange protocol=tcp` lists them. On macOS, AirPlay Receiver has claimed port 5000 since the Monterey release, which is why a Flask or ASP.NET default port fails on a Mac for no visible reason; it can be turned off in System Settings under General, then AirDrop and Handoff. Both of those details are version-specific, so check your own machine rather than trusting a blog post, including this one."
    },
    {
      "t": "h2",
      "x": "Command reference by platform"
    },
    {
      "t": "table",
      "head": [
        "Task",
        "macOS",
        "Linux",
        "Windows"
      ],
      "rows": [
        [
          "Find the listener",
          "`lsof -nP -iTCP:3000 -sTCP:LISTEN`",
          "`ss -ltnp 'sport = :3000'`",
          "`netstat -ano` then `findstr :3000`"
        ],
        [
          "Get just the PID",
          "`lsof -t -iTCP:3000 -sTCP:LISTEN`",
          "`fuser 3000/tcp`",
          "`(Get-NetTCPConnection -LocalPort 3000).OwningProcess`"
        ],
        [
          "Graceful stop",
          "`kill <pid>`",
          "`kill <pid>`",
          "`Stop-Process -Id <pid>`"
        ],
        [
          "Force stop",
          "`kill -9 <pid>`",
          "`fuser -k 3000/tcp`",
          "`taskkill /PID <pid> /F /T`"
        ],
        [
          "List all listeners",
          "`lsof -nP -iTCP -sTCP:LISTEN`",
          "`ss -ltnp`",
          "`Get-NetTCPConnection -State Listen`"
        ]
      ],
      "caption": "Equivalent commands on each platform. `ss` and `lsof` need root to show processes owned by other users."
    },
    {
      "t": "h2",
      "x": "Making it stop happening"
    },
    {
      "t": "p",
      "x": "Killing the process is the fix for today. Handling shutdown properly is the fix for the rest of the month. Three changes do most of the work. First, handle the signals: a Node server that ignores `SIGTERM` falls back to the runtime default, which closes nothing and finishes no requests. Second, handle the `error` event so a port clash produces a readable message instead of a stack trace. Third, in tests, do not hardcode a port at all."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const server = app.listen(process.env.PORT || 3000);\n\nserver.on('listening', () => {\n  console.log('listening on', server.address().port);\n});\n\nserver.on('error', (err) => {\n  if (err.code === 'EADDRINUSE') {\n    console.error(`port ${err.port} is in use; is another dev server running?`);\n    process.exit(1);\n  }\n  throw err;\n});\n\nconst shutdown = (signal) => () => {\n  console.log(`${signal} received, closing server`);\n  server.close(() => process.exit(0));\n  // Node 18.2 and later: drop keep-alive sockets that hold close() open\n  if (server.closeAllConnections) server.closeAllConnections();\n  // Last resort if something refuses to finish\n  setTimeout(() => process.exit(1), 5000).unref();\n};\n\nprocess.on('SIGINT', shutdown('SIGINT'));\nprocess.on('SIGTERM', shutdown('SIGTERM'));"
    },
    {
      "t": "p",
      "x": "`server.close()` stops new connections and waits for existing ones to end, which with HTTP keep-alive can mean waiting a long time for one idle browser tab. That is the most common reason a dev server appears to hang on Ctrl-C and then gets killed with `-9`, leaving a mess behind. `closeAllConnections()` exists for exactly that case."
    },
    {
      "t": "p",
      "x": "For tests, and for anything running several instances in parallel, bind port `0` and let the kernel assign a free one. The server reports back which port it got, and the whole class of problem disappears."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const server = app.listen(0, () => {\n  const { port } = server.address();\n  // Pass this to the test client instead of a constant\n  process.env.TEST_BASE_URL = `http://127.0.0.1:${port}`;\n});"
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "If you must free a port often, script it",
      "x": "Add a `predev` script to `package.json` that frees the port before starting, and make it tolerant of the no-match case: `\"predev\": \"lsof -t -iTCP:3000 -sTCP:LISTEN | xargs -r kill || true\"`. The `xargs` shipped with macOS has no `-r`, so use `xargs -I{} kill {}` there. This is a convenience, not a substitute for clean shutdown, and in a shared environment it will happily kill a colleague's process."
    },
    {
      "t": "h2",
      "x": "When the port is in use but nothing is listening"
    },
    {
      "t": "p",
      "x": "Occasionally every command comes back empty and the bind still fails. Work through these in order. Check whether you are inside a container or WSL, where `lsof` sees only that namespace while the conflicting process lives on the host. Check for a VPN client that rewrote your routing or added an interface. Check the exact address again, because a bind to a specific IP that no longer exists on the machine fails with `EADDRNOTAVAIL`, a different error that people often misread as this one. And on Linux, compare your port against `/proc/sys/net/ipv4/ip_local_port_range`: if your fixed port sits inside the ephemeral range, an outbound connection can grab it before your server starts, which produces an intermittent failure that tends to appear only under load."
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "Docker container exits immediately",
          "desc": "Trace a container that stops on start, using logs and exit codes rather than guesses.",
          "href": "/guides/docker-container-exits-immediately/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "PostgreSQL connection refused",
          "desc": "The other half of the port problem: when nothing is listening where you expect.",
          "href": "/guides/postgres-connection-refused/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "Node cannot find module",
          "desc": "Why module resolution fails, and where ESM and CommonJS diverge.",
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
          "a": "Find it with `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS or Linux, or `netstat -ano | findstr :3000` on Windows, confirm the PID is yours, then `kill <pid>`. Only escalate to `kill -9` or `taskkill /F` if `SIGTERM` is ignored, since a forced kill skips cleanup."
        },
        {
          "q": "Why is the port still in use after I pressed Ctrl-C?",
          "a": "Usually because Ctrl-C killed the wrapper, not the server. A process started through `npm run`, `nodemon` or a shell script can survive its parent and keep the listening socket open. Look for an orphan with `ps -eo pid,ppid,command | grep '[n]ode'` and check for a parent PID of 1."
        },
        {
          "q": "Is EADDRINUSE caused by TIME_WAIT?",
          "a": "Rarely, in practice. libuv sets `SO_REUSEADDR` on Node's listening sockets, so a port left in `TIME_WAIT` by closed connections does not usually block a rebind. Verify with `ss -tan | grep ':3000'`: a `LISTEN` row means a live process, which is the far more likely explanation."
        },
        {
          "q": "How do I find what is using a port on Windows?",
          "a": "`netstat -ano | findstr :3000` gives the PID in the last column, then `tasklist /FI \"PID eq 12345\"` names it. In PowerShell, `Get-NetTCPConnection -LocalPort 3000 -State Listen` is cleaner. A PID of 0 or 4 means a kernel or driver reservation, and `netsh interface ipv4 show excludedportrange protocol=tcp` shows whether Hyper-V or WSL2 reserved the range."
        },
        {
          "q": "Can two processes listen on the same port?",
          "a": "Not on the same address and port pair, unless both set `SO_REUSEPORT` before binding, which is how some setups run multiple load-balanced workers. Two processes can bind the same port on different specific addresses. Remember that the IPv6 wildcard `::` is dual-stack on most systems, so it conflicts with `0.0.0.0` on the same port."
        },
        {
          "q": "Why do I get EACCES instead of EADDRINUSE on port 80?",
          "a": "Because nothing is holding the port: ports below 1024 require privileges on Unix-like systems. Run on a high port behind a reverse proxy, or grant the binary `CAP_NET_BIND_SERVICE` with `setcap` on Linux, which is safer than running the process as root."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-17",
  "updated": "2026-12-17",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/"
  ]
};
