module.exports = {
  "slug": "port-already-in-use",
  "title": "EADDRINUSE: Find and Free a Port Already in Use",
  "h1": "Port already in use: find it, free it, keep it free",
  "eyebrow": "Troubleshooting",
  "description": "EADDRINUSE means another process holds your port. Find its PID on Linux, macOS and Windows, stop it safely, and fix the orphans a crash leaves behind.",
  "standfirst": "What the error actually tells you, the one command per platform that names the process holding the port, and why a crashed dev server can keep listening after you think you killed it.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "kill process on port 3000",
    "find process using port",
    "address already in use node"
  ],
  "cardDesc": "Find the process holding your port, stop it safely, and understand why crashes leave orphans behind.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Name the owner first: `ss -ltnp 'sport = :3000'` on Linux, `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS, `Get-NetTCPConnection -LocalPort 3000 -State Listen` on Windows.",
        "Send SIGTERM before SIGKILL. `kill 1234` lets shutdown handlers run; `kill -9` skips them and can leave stale lock files and orphaned children.",
        "After a crash the port is usually held by a child that inherited the listening socket. The parent died, the file descriptor did not.",
        "`TIME_WAIT` is rarely the cause in Node or Go. Both set `SO_REUSEADDR` on listening sockets, so old closed connections do not normally block a rebind.",
        "If no process owns the port on Windows, suspect a reserved range from WinNAT or Hyper-V rather than a hidden server."
      ]
    },
    {
      "t": "lede",
      "x": "The port is almost never the problem. `EADDRINUSE` means something already holds the address and port your server asked for, and most of the time that something is a copy of your own app that outlived the terminal you started it in. The fix is four steps in order: identify the owner, confirm it is yours, stop it politely, then force it only if it ignores you. Changing the port to get moving again is a legitimate move, but it hides the orphan, and the orphan is still holding your database connections."
    },
    {
      "t": "h2",
      "x": "Read the error line before you touch anything"
    },
    {
      "t": "p",
      "x": "Node throws this as an unhandled `error` event on the server object, so what you see is a stack trace wrapped around one useful line:"
    },
    {
      "t": "code",
      "lang": "text",
      "x": "Error: listen EADDRINUSE: address already in use :::3000\n    at Server.setupListenHandle [as _listen2] (node:net:...)\n    at listenInCluster (node:net:...)\n    at Server.listen (node:net:...)"
    },
    {
      "t": "p",
      "x": "The frame line numbers move between Node versions, so ignore them. The address at the end is the part that matters. `:::3000` is the IPv6 wildcard address, `0.0.0.0:3000` is the IPv4 wildcard, and `127.0.0.1:3000` is loopback only. That distinction decides which search command will actually find the holder, and on Linux it explains a collision that looks impossible: when `net.ipv6.bindv6only` is `0`, which is the default on most distributions, a socket bound to `::` also accepts IPv4 traffic. A process listening on `:::3000` therefore conflicts with one trying to bind `0.0.0.0:3000`, even though a tool filtered to IPv4 shows nothing."
    },
    {
      "t": "p",
      "x": "Other runtimes report the same operating system errno with different wording. Go says `listen tcp :3000: bind: address already in use`. Python raises `OSError: [Errno 98] Address already in use` on Linux, where 98 is `EADDRINUSE`; the number differs on macOS and Windows, which is why you should match on the name rather than the digits. The diagnosis below applies to all of them, because the thing you are looking for is an operating system level socket owner, not a language feature."
    },
    {
      "t": "note",
      "kind": "info",
      "title": "EADDRINUSE is not EACCES",
      "x": "If the error code is `EACCES` instead, the port is free and you are not allowed to bind it. On Linux and macOS that normally means a port below 1024 without elevated privileges or the `CAP_NET_BIND_SERVICE` capability. Different problem, different fix: put a reverse proxy in front, or use a high port in development."
    },
    {
      "t": "h2",
      "x": "Find the process that owns the port"
    },
    {
      "t": "p",
      "x": "One command, three platforms. Pick yours."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Linux: listening sockets on 3000, with PID and command name\nss -ltnp 'sport = :3000'\n\n# Linux, if ss is missing (older images)\nnetstat -ltnp | grep ':3000'\n\n# macOS: the listener only, numeric ports and addresses\nlsof -nP -iTCP:3000 -sTCP:LISTEN\n\n# macOS or Linux, when you want nothing but the PID\nlsof -ti tcp:3000\n\n# Windows PowerShell\nGet-NetTCPConnection -LocalPort 3000 -State Listen |\n  Select-Object LocalAddress, OwningProcess |\n  ForEach-Object { Get-Process -Id $_.OwningProcess }\n\n# Windows cmd: last column of the matching LISTENING row is the PID\nnetstat -ano | findstr :3000\ntasklist /FI \"PID eq 1234\""
    },
    {
      "t": "p",
      "x": "Two traps here. The first is privileges: `ss` and `lsof` only show you the PID and command for processes you own, so if the port belongs to another user or to a system service, you get a listening socket with no owner attached until you rerun the command with `sudo`. A blank PID column, running as yourself, is a strong hint that the holder is root. The second trap is scope. `lsof -i :3000` without `-sTCP:LISTEN` also lists established client connections to and from that port, which is noise when you are hunting a server, and occasionally a false lead that sends people killing their own browser."
    },
    {
      "t": "p",
      "x": "Before killing anything, spend five seconds confirming what you found. A PID is not an identity."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# What is it, who started it, when, and with what arguments\nps -o pid,ppid,user,lstart,args -p 1234\n\n# Which directory was it launched from (Linux)\nreadlink /proc/1234/cwd\n\n# The whole family, so you kill the right generation\nps -o pid,ppid,args --forest -g $(ps -o pgid= -p 1234 | tr -d ' ')"
    },
    {
      "t": "p",
      "x": "That `ppid` column is the interesting one. If the parent PID is `1`, or a container init, you have found an orphan: its original parent is gone and init adopted it. That is the signature of the crash case covered below."
    },
    {
      "t": "h2",
      "x": "Stop it, in the right order"
    },
    {
      "t": "p",
      "x": "Default to the polite signal. `kill 1234` sends `SIGTERM`, which a well behaved server catches so it can close the listening socket, drain in flight requests, flush logs and release locks. Give it a couple of seconds, then check whether the socket is gone. Only escalate if it is not."
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Ask it to stop",
          "x": "`SIGTERM` is the signal process managers and container runtimes send, so this is also a free test of whether your shutdown handling works at all.",
          "code": "kill 1234"
        },
        {
          "title": "Verify the socket actually closed",
          "x": "Do not assume. A process can ignore `SIGTERM`, or take longer than you expect because a keep-alive connection is still open.",
          "code": "sleep 2 && ss -ltnp 'sport = :3000'"
        },
        {
          "title": "Escalate only if it is still there",
          "x": "`SIGKILL` cannot be caught. The kernel reclaims the socket, but nothing in your code runs, so temp files, PID files and advisory locks stay behind.",
          "code": "kill -9 1234"
        },
        {
          "title": "On Windows, kill the tree",
          "x": "`/T` includes child processes, which is usually what you want for an `npm` or `nodemon` tree. Try it without `/F` first and see whether a graceful close is enough.",
          "code": "taskkill /PID 1234 /T /F"
        }
      ]
    },
    {
      "t": "note",
      "kind": "danger",
      "title": "Two commands worth distrusting",
      "x": "`killall -9 node` is widely suggested and sometimes catastrophic: it kills every Node process you own, including the editor language server, a long running migration, and a seed script halfway through writing rows. `sudo kill -9 $(lsof -ti:5432)` is worse, because the thing listening on a well known port is often a real service, and you have just hard killed a database rather than finding out why your dev container wanted that port. Read the `ps` output before you send the signal."
    },
    {
      "t": "table",
      "head": [
        "Task",
        "Linux",
        "macOS",
        "Windows"
      ],
      "rows": [
        [
          "Who is listening",
          "`ss -ltnp 'sport = :3000'`",
          "`lsof -nP -iTCP:3000 -sTCP:LISTEN`",
          "`netstat -ano`, filtered with `findstr :3000`"
        ],
        [
          "PID only",
          "`lsof -ti tcp:3000`",
          "`lsof -ti tcp:3000`",
          "`(Get-NetTCPConnection -LocalPort 3000).OwningProcess`"
        ],
        [
          "Graceful stop",
          "`kill 1234`",
          "`kill 1234`",
          "`taskkill /PID 1234 /T`"
        ],
        [
          "Force stop",
          "`kill -9 1234`",
          "`kill -9 1234`",
          "`taskkill /PID 1234 /T /F`"
        ],
        [
          "List your Node processes",
          "`pgrep -af node`",
          "`pgrep -af node`",
          "`Get-Process node`"
        ]
      ],
      "caption": "Flag availability varies on minimal container images, where ss, lsof and netstat are often all absent. Install iproute2 or read /proc/net/tcp instead."
    },
    {
      "t": "h2",
      "x": "Why a crash leaves the port held"
    },
    {
      "t": "p",
      "x": "This is the part most answers skip, and it is the reason the port seems haunted. A listening socket is a file descriptor. When a process forks or spawns a child, the child inherits open descriptors, including that socket. So if your app crashes and a supervisor restarts it, or if a worker was forked from the server process, the listening socket stays bound for as long as *any* process holds a descriptor for it. The parent in your terminal is gone. The port is still in use, legitimately, by something nobody is watching."
    },
    {
      "t": "p",
      "x": "The common shapes of this:"
    },
    {
      "t": "ul",
      "items": [
        "**The process group was never signalled.** `Ctrl-C` sends `SIGINT` to the whole foreground process group, so `npm run dev` and its `node` child both get it. Closing the terminal window, killing the pane, or running `kill` against the `npm` PID alone does not reach the grandchild.",
        "**A watcher restarted faster than the old process exited.** `nodemon`, `node --watch` and framework dev servers respawn on file change. If the previous process hangs in shutdown, you briefly have two, and the new one loses the race.",
        "**A forked worker outlived the primary.** Anything using `cluster`, `child_process.fork` or a worker pool shares the descriptor. Killing the primary can leave workers serving requests on your port.",
        "**Someone spawned it detached.** `spawn(cmd, args, { detached: true, stdio: 'ignore' })` plus `unref()` describes a process designed to survive its parent. That is sometimes deliberate and always confusing later.",
        "**A test run never released it.** A suite that binds a fixed port and leaks an open handle will sit there after the runner reports success.",
        "**Docker is publishing the port.** With `-p 3000:3000` the host side is held by the daemon's proxy for as long as the container is running or restarting. No Node process will ever show up in `ss`, because there is not one on the host."
      ]
    },
    {
      "t": "p",
      "x": "That last one deserves its own check. If `docker ps` shows a container with `0.0.0.0:3000->3000/tcp`, the owner is Docker, and `docker stop <name>` is the correct fix. A container stuck in a restart loop republishes the port on every attempt, which produces the maddening pattern where the port is free for half a second and busy again by the time you retry. Our guide on [containers that exit immediately](/guides/docker-container-exits-immediately/) covers how to hold that loop still long enough to debug."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "The TIME_WAIT myth",
      "x": "A popular explanation is that `EADDRINUSE` comes from sockets sitting in `TIME_WAIT` after a crash, and that you must wait out a two minute timer. For a Node, Go or modern Python server this is usually wrong. libuv sets `SO_REUSEADDR` on the listening socket, and `SO_REUSEADDR` exists precisely so a new listener can bind while old connections linger in `TIME_WAIT`. If `ss -tan 'sport = :3000'` shows only `TIME_WAIT` entries and your bind still fails, look for a second listener rather than blaming the timer. Note that `SO_REUSEADDR` means something different on Windows, where it permits hijacking a live socket, which is why Node does not set it there."
    },
    {
      "t": "h2",
      "x": "When nothing appears to own the port"
    },
    {
      "t": "p",
      "x": "You ran the command, with `sudo`, and the port is apparently free. It still will not bind. Work through these."
    },
    {
      "t": "h3",
      "x": "Windows: a reserved port range"
    },
    {
      "t": "p",
      "x": "Windows reserves blocks of ports for dynamic allocation and for Hyper-V and WSL networking through WinNAT. A reserved range is not a process, so nothing shows in `netstat`, and the bind fails anyway. Check it:"
    },
    {
      "t": "code",
      "lang": "powershell",
      "x": "netsh interface ipv4 show excludedportrange protocol=tcp\n\n# If your port falls inside a range, you can claim it back permanently.\n# Elevated prompt required; takes effect once WinNAT restarts.\nnet stop winnat\nnetsh int ipv4 add excludedportrange protocol=tcp startport=3000 numberofports=1\nnet start winnat"
    },
    {
      "t": "p",
      "x": "The trade-off is real: stopping WinNAT drops Docker Desktop and WSL network connectivity for a moment, and running containers may need a restart afterwards. Adding your own exclusion is the durable fix, because it stops the dynamic allocator from grabbing that port after the next reboot, but it also permanently removes the port from the ephemeral pool. Do that for the handful of ports your team's dev servers use, not as a blanket policy."
    },
    {
      "t": "h3",
      "x": "macOS: a system service you did not install"
    },
    {
      "t": "p",
      "x": "On recent macOS releases the AirPlay Receiver feature listens on ports 5000 and 7000, which collides with the default port in a lot of Flask and Python tutorials. The owner shows up as `ControlCenter` or a related helper in `lsof`, and killing it achieves nothing because `launchd` restarts it. Turn the feature off in System Settings, under General, in the AirDrop and Handoff section, or move your app to another port. Apple shuffles these settings between releases, so confirm the current path on your own machine rather than trusting any written menu trail, this one included."
    },
    {
      "t": "h3",
      "x": "Containers, VMs and WSL have their own network namespaces"
    },
    {
      "t": "p",
      "x": "`ss` inside a container shows that container's namespace and nothing else. A published port is held on the host, so you have to look from the host, or inside the right namespace, to see the conflict. The same applies in reverse with WSL 2: a Windows process on port 3000 and a Linux process in WSL on port 3000 can coexist happily until localhost forwarding tries to map one onto the other. Check both sides before concluding the port is free."
    },
    {
      "t": "h3",
      "x": "You are searching the wrong address family or protocol"
    },
    {
      "t": "p",
      "x": "Filtering to IPv4 hides an IPv6 wildcard listener, as described above. Filtering to TCP hides a UDP binding, which matters if the thing you are starting wants both. Drop the filters and look at everything on that port number: `sudo lsof -nP -i :3000`, or `sudo ss -tulnp | grep 3000`."
    },
    {
      "t": "h2",
      "x": "Stop it from happening again"
    },
    {
      "t": "p",
      "x": "Most of the recurring pain comes from servers that never learned how to shut down. A dozen lines fixes it."
    },
    {
      "t": "code",
      "lang": "js",
      "x": "const server = app.listen(port, () => {\n  console.log(`listening on http://localhost:${port}`);\n});\n\n// Fail loudly instead of throwing an opaque stack trace\nserver.on('error', (err) => {\n  if (err.code === 'EADDRINUSE') {\n    console.error(`port ${port} is already in use; nothing started`);\n    process.exit(1);\n  }\n  throw err;\n});\n\nfunction shutdown(signal) {\n  console.log(`${signal} received, closing server`);\n  server.close(() => process.exit(0));\n\n  // Keep-alive sockets hold close() open, so give them a deadline.\n  // server.closeIdleConnections() exists in Node 18.2 and later if you\n  // want something gentler than a timer. Verify against your version.\n  setTimeout(() => {\n    console.error('shutdown timed out, forcing exit');\n    process.exit(1);\n  }, 10_000).unref();\n}\n\nprocess.on('SIGINT', () => shutdown('SIGINT'));\nprocess.on('SIGTERM', () => shutdown('SIGTERM'));"
    },
    {
      "t": "p",
      "x": "Three further habits pay for themselves quickly."
    },
    {
      "t": "ol",
      "items": [
        "**Bind port 0 in tests.** `server.listen(0)` asks the kernel for a free ephemeral port, and `server.address().port` tells you which one you got. Parallel test workers then stop fighting over a hardcoded number, and a leaked handle in one suite cannot block the next run.",
        "**Be wary of dev servers that silently pick another port.** Several frameworks increment to 3001 when 3000 is busy. Convenient, until your OAuth redirect URI, CORS allowlist or webhook tunnel is pinned to 3000 and you spend an hour debugging configuration that was correct all along. If an origin mismatch follows one of those jumps, our [CORS troubleshooting guide](/guides/fix-cors-errors/) walks the headers.",
        "**In Docker, make your process PID 1 and let it hear the signal.** The shell form of `CMD` wraps your app in `/bin/sh -c`, which does not forward `SIGTERM`, so `docker stop` waits out its grace period and then kills everything. Use the exec form, `CMD [\"node\", \"server.js\"]`, or run the container with `--init`."
      ]
    },
    {
      "t": "p",
      "x": "There are helpers, and they are fine within limits. `npx kill-port 3000` and `fuser -k 3000/tcp` both collapse find-and-kill into one step. The cost is that they skip identification entirely, so they will cheerfully kill a database, a colleague's service in a shared dev box, or a process you actually needed. Use them on a port you are certain belongs to your own dev server. Use the manual path everywhere else."
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How do I kill the process using port 3000?",
          "a": "Find the PID first, then signal it. On macOS or Linux, `lsof -ti tcp:3000` gives the PID, `kill <pid>` asks it to stop, and `kill -9 <pid>` forces it if the first attempt does nothing after a couple of seconds. On Windows, `netstat -ano` filtered for `:3000` gives the PID in the last column of the `LISTENING` row, then `taskkill /PID <pid> /T /F`. Run `ps -o pid,ppid,args -p <pid>` before killing, so you know what you are about to stop."
        },
        {
          "q": "What does EADDRINUSE: address already in use mean?",
          "a": "The operating system refused your bind because another socket already holds that address and port combination for listening. It is not really a Node error; Node is relaying the kernel's answer. The address printed after the code tells you which binding was refused: `:::3000` is the IPv6 wildcard, `0.0.0.0:3000` the IPv4 wildcard, `127.0.0.1:3000` loopback only."
        },
        {
          "q": "Why is port 3000 still in use after I closed the terminal?",
          "a": "Because closing a terminal does not reliably signal every descendant. A listening socket is a file descriptor that children inherit, so a forked worker or a grandchild under `npm` can keep the port bound after its parent is gone. Look for a parent PID of 1 in `ps` output: that confirms an orphan which init adopted, and killing it releases the port straight away."
        },
        {
          "q": "Is it safe to use kill -9 on a Node process?",
          "a": "Safe for the operating system, risky for your data. `SIGKILL` cannot be caught, so no shutdown handler runs: open transactions are not closed cleanly, buffered logs are lost, and PID or lock files are left on disk. Try plain `kill` first. Reserve `-9` for a process that has demonstrably ignored `SIGTERM`, and never aim it at a port whose owner you have not identified."
        },
        {
          "q": "Why does lsof show nothing but the port is still in use?",
          "a": "Four usual reasons. You lack the privileges to see another user's process, so rerun with `sudo`. The holder sits in a different network namespace, such as a Docker container publishing the port or a WSL distribution. You filtered to the wrong address family and missed an IPv6 wildcard listener. Or, on Windows, the port falls inside a range reserved by WinNAT or Hyper-V, which blocks binding with no process involved at all. Check that last one with `netsh interface ipv4 show excludedportrange protocol=tcp`."
        },
        {
          "q": "Should I just change the port instead of killing the process?",
          "a": "As a short term unblock, yes, and it is the right call when the holder is a legitimate service such as a system database. As a habit, no. The orphan you routed around is still consuming database connections, still writing to your log file, and still answering requests from any tab you left open, which produces genuinely baffling behaviour where edits to your code appear to have no effect. Find out what is there at least once."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "Docker container exits immediately",
          "desc": "Why a container dies on start or restarts in a loop, and how to read the real error before it vanishes.",
          "href": "/guides/docker-container-exits-immediately/",
          "eyebrow": "Guide"
        },
        {
          "title": "PostgreSQL connection refused",
          "desc": "Check each layer in order when psql cannot reach the server: process, port, listen_addresses, pg_hba.conf.",
          "href": "/guides/postgres-connection-refused/",
          "eyebrow": "Guide"
        },
        {
          "title": "Node cannot find module",
          "desc": "How Node resolves a specifier, and the ESM and CommonJS mismatches that break it.",
          "href": "/guides/cannot-find-module-node/",
          "eyebrow": "Guide"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-22",
  "updated": "2026-12-22",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/",
    "/reviews/best-crm-for-small-business/"
  ]
};
