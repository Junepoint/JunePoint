module.exports = {
  "slug": "port-already-in-use",
  "title": "EADDRINUSE: Find and Free a Port That Is Still Busy",
  "h1": "Port already in use: find the process, then free the port",
  "eyebrow": "Troubleshooting",
  "description": "EADDRINUSE means a process still owns the port. Find its PID on Linux, macOS or Windows, kill it safely, and stop orphaned children from recurring.",
  "standfirst": "The one-command answer for each platform, then the part most guides skip: why a port stays busy after a crash, and what to change so it stops happening.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "kill process on port",
    "address already in use",
    "lsof port 3000"
  ],
  "cardDesc": "Find the PID holding your port, kill it in the right order, and fix the orphan that caused it.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "The port is not \"stuck\". Some process is still holding a listening socket on it, and your job is to find out which one.",
        "Linux: `ss -ltnp 'sport = :3000'`. macOS: `lsof -nP -iTCP:3000 -sTCP:LISTEN`. Windows: `Get-NetTCPConnection -LocalPort 3000 -State Listen`.",
        "Send SIGTERM first (`kill <pid>`), SIGKILL only if that fails. `kill -9` skips cleanup and can orphan children that hold other resources.",
        "After a crash the usual culprit is a surviving child process that inherited the socket, or a supervisor (systemd, pm2, Docker, nodemon) that restarted the thing you just killed.",
        "If no process shows up at all, suspect Docker port publishing, a Windows reserved port range, macOS AirPlay on 5000 and 7000, or a different network namespace.",
        "The popular \"it's in TIME_WAIT, just wait 60 seconds\" answer is usually wrong for a server socket, and believing it hides the real orphan."
      ]
    },
    {
      "t": "h2",
      "x": "Read the error text before you kill anything"
    },
    {
      "t": "p",
      "x": "The address in the message tells you which bind failed, and that narrows the search immediately. Node prints something like this:"
    },
    {
      "t": "code",
      "lang": "text",
      "x": "Error: listen EADDRINUSE: address already in use :::3000\n    at Server.setupListenHandle [as _listen2] (node:net:...)\n  errno: -48,\n  code: 'EADDRINUSE',\n  syscall: 'listen',\n  address: '::',\n  port: 3000"
    },
    {
      "t": "p",
      "x": "The stack frames and the `errno` number vary by Node version and operating system, so do not match on those. The address does matter. `:::3000` or `::` means the IPv6 wildcard, which on a normal dual-stack machine also accepts IPv4 traffic. `0.0.0.0:3000` is the IPv4 wildcard. `127.0.0.1:3000` is loopback only."
    },
    {
      "t": "p",
      "x": "That distinction explains a conflict that otherwise looks impossible. A wildcard bind collides with any other bind on that port, including a loopback-only one. But two specific addresses do not collide with each other: a process on `127.0.0.1:3000` and another on `192.168.1.20:3000` can coexist happily. If your server binds the wildcard and something small and forgotten is sitting on loopback, you get EADDRINUSE and a port that looks free in half the tools you try."
    },
    {
      "t": "p",
      "x": "Other runtimes say the same thing in their own words. CPython raises `OSError: [Errno 98] Address already in use` on Linux and `[Errno 48]` on macOS. Go reports `listen tcp :8080: bind: address already in use`. Wording in other stacks differs enough that it is worth searching for the exact string you actually see rather than the one you remember."
    },
    {
      "t": "h2",
      "x": "Find the process that owns the port"
    },
    {
      "t": "table",
      "head": [
        "Platform",
        "List the listener",
        "Terminate it"
      ],
      "rows": [
        [
          "Linux",
          "`ss -ltnp 'sport = :3000'`",
          "`kill <pid>`"
        ],
        [
          "macOS",
          "`lsof -nP -iTCP:3000 -sTCP:LISTEN`",
          "`kill <pid>`"
        ],
        [
          "Windows (PowerShell)",
          "`Get-NetTCPConnection -LocalPort 3000 -State Listen`",
          "`Stop-Process -Id <pid>`"
        ],
        [
          "Windows (cmd)",
          "`netstat -ano | findstr :3000`",
          "`taskkill /PID <pid> /F`"
        ],
        [
          "Docker",
          "`docker ps`",
          "`docker stop <container>`"
        ],
        [
          "Linux, blunt",
          "`fuser 3000/tcp`",
          "`fuser -k 3000/tcp`"
        ]
      ],
      "caption": "Commands for port 3000; substitute your own. On Linux and macOS, prefix with sudo to see sockets owned by other users."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# macOS and Linux. -n and -P skip DNS and service-name lookups, so it returns fast\n# and prints raw numbers instead of 'hbci' for port 3000.\nlsof -nP -iTCP:3000 -sTCP:LISTEN\n\n# Linux: ss is usually already installed and shows the owning process with -p\nss -ltnp 'sport = :3000'\n\n# Older boxes without ss\nnetstat -ltnp | grep ':3000'\n\n# What is this thing? Look before you leap.\nps -o pid,ppid,user,etime,command -p 12345"
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "Empty output does not mean the port is free",
      "x": "Without `sudo`, `lsof` and `ss` can only show you the owning process for sockets belonging to your own user. A port held by a daemon running as `postgres` or `root` will show up as in use when you try to bind it, and as nothing at all when you go looking. Re-run the lookup with `sudo` before concluding that the port is empty."
    },
    {
      "t": "code",
      "lang": "powershell",
      "x": "# PowerShell: the reliable route, because it gives you a PID you can resolve\nGet-NetTCPConnection -LocalPort 3000 -State Listen |\n  Select-Object LocalAddress, LocalPort, OwningProcess\n\nGet-Process -Id (Get-NetTCPConnection -LocalPort 3000 -State Listen).OwningProcess\n\n# cmd.exe equivalent\nnetstat -ano | findstr :3000\ntasklist /FI \"PID eq 1234\""
    },
    {
      "t": "p",
      "x": "One caution on the `findstr` form: it is a plain substring match. `findstr :3000` also matches `:30001` and matches remote addresses, not just local ones, so you can end up killing a process that merely has an outbound connection to someone else's port 3000. Read the whole line and check that the state is `LISTENING` and that the address in the `Local Address` column is the one that failed."
    },
    {
      "t": "h2",
      "x": "Kill it in the right order"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Identify the PID, and the program behind it",
          "x": "Run the lookup for your platform. Then resolve the PID to a command line. A PID on its own is not enough information to kill something safely.",
          "code": "ss -ltnp 'sport = :3000'\nps -o pid,ppid,user,etime,command -p 12345"
        },
        {
          "title": "Decide whether killing is even the right move",
          "x": "If the owner is a managed service (a system Postgres on 5432, a Redis on 6379, a Docker container), stop it through its manager instead. Killing the process directly just invites the supervisor to start a replacement.",
          "code": "sudo systemctl stop postgresql     # systemd\nbrew services stop postgresql@16   # Homebrew on macOS\ndocker stop my-api                 # container\npm2 stop api                       # pm2"
        },
        {
          "title": "Send SIGTERM, not SIGKILL",
          "x": "Plain `kill` asks the process to shut down and lets it run its exit handlers: flushing logs, closing database pools, removing socket files. Most dev servers exit within a second."
        },
        {
          "title": "Escalate only if it ignores you",
          "x": "If the process is still there after a few seconds, it is either wedged in a shutdown handler or it is ignoring the signal. SIGKILL cannot be caught or ignored, so it always wins, but nothing gets cleaned up.",
          "code": "kill 12345        # SIGTERM\nsleep 2\nkill -0 12345 && kill -9 12345    # still alive? force it"
        },
        {
          "title": "Verify, then watch for a resurrection",
          "x": "Re-run the lookup. If a listener is back on the port with a different PID, you are fighting a restart policy, not a zombie. Find the supervisor and stop it there."
        }
      ]
    },
    {
      "t": "p",
      "x": "Two shortcuts are worth knowing and worth distrusting in equal measure. `fuser -k 3000/tcp` kills everything with that port open, which on a busy machine may be more than you intended. `pkill -f \"node .*server.js\"` matches against full command lines, which means it can match an editor, a grep, or the wrapper script you are running it from. Run `pgrep -af \"node .*server.js\"` first and read the list."
    },
    {
      "t": "note",
      "kind": "danger",
      "title": "Never kill a PID you have not looked at",
      "x": "PIDs are reused. If a few seconds pass between your lookup and your kill, and the original process exited in between, you may be signalling something entirely different. This is not theoretical on a machine with a fast PID turnover. Check the command line, and prefer stopping services through their manager."
    },
    {
      "t": "h2",
      "x": "Why the port survived your crash"
    },
    {
      "t": "p",
      "x": "This is the part that actually matters, because killing the orphan takes ten seconds and it will be back tomorrow. A listening socket is a file descriptor. Descriptors are inherited across `fork`, and the kernel releases the port only when the last descriptor referring to that socket is closed. So the port stays busy as long as any process in that family tree still holds it, whether or not that process ever calls `accept`."
    },
    {
      "t": "ol",
      "items": [
        "**A child outlived the parent.** Ctrl-C delivers SIGINT to the foreground process group of your terminal. Anything started detached, with `&`, through `setsid`, or by a task runner that puts children in a new process group never receives it. The parent exits, the shell gives you a prompt back, and a grandchild quietly keeps the socket open.",
        "**It did not actually crash.** A `process.on('uncaughtException')` handler that logs and returns turns a fatal error into a wedged process. It is still running, still listening, still holding the port, and your next start attempt is the second copy.",
        "**The shutdown handler hangs.** If your SIGTERM handler awaits a drain that never resolves, the process never exits. Worth knowing: `server.close()` stops accepting and releases the listening socket right away, and only the callback waits for in-flight connections. So if the port is still held, your code never reached `close()` at all.",
        "**A supervisor restarted it.** systemd with `Restart=always`, launchd with `KeepAlive`, pm2, a Docker restart policy, or a Kubernetes-style wrapper. The tell is a new PID on the port a second after you killed the old one.",
        "**The file watcher raced itself.** nodemon, `tsx watch` and similar tools can respawn faster than the previous process shuts down. You get EADDRINUSE in the restart loop, every time you save a particular file. A small restart delay fixes it; so does a shutdown handler that exits promptly.",
        "**You closed the terminal, not the program.** Closing a tab does not reliably deliver SIGHUP to everything underneath it, and anything launched under `nohup`, `tmux` or `screen` is designed to survive exactly that."
      ]
    },
    {
      "t": "p",
      "x": "If you want to know which of these you have, the parent PID column is the fastest discriminator. An orphan reparented to `init` shows `PPID 1`. A child of a watcher shows the watcher's PID. A supervisor-managed service usually shows a PPID belonging to systemd or pm2, and its `etime` resets every time you kill it."
    },
    {
      "t": "h2",
      "x": "When nothing owns the port"
    },
    {
      "t": "p",
      "x": "Sometimes every lookup comes back empty and the bind still fails. A few specific causes account for most of these."
    },
    {
      "t": "ul",
      "items": [
        "**A container holds it.** A published port is owned by the container runtime, not by a process you recognize, and it survives your shell closing. Run `docker ps` and look at the `PORTS` column, then `docker compose down` or `docker stop`. A container from last week's branch is a common offender.",
        "**Windows reserved ranges.** Hyper-V, WSL2 and Docker Desktop reserve blocks of dynamic ports, and a bind inside a reserved block fails even though nothing is listening. Check with `netsh int ipv4 show excludedportrange protocol=tcp` in an elevated prompt. Restarting the `winnat` service (`net stop winnat` then `net start winnat`) is the usual workaround; moving your app to a port outside the reserved ranges is the durable fix.",
        "**macOS AirPlay Receiver.** On recent macOS releases, the AirPlay Receiver feature listens on ports 5000 and 7000, which is why a Flask default of 5000 suddenly stopped working for a lot of people. You can turn it off in System Settings under General, then AirDrop and Handoff. Apple moves these panels between releases, so verify the location on your version (checked December 2026).",
        "**Wrong network namespace.** A port bound inside WSL2, a container, or a VM is invisible to the host's `netstat` and the other way round. Run the lookup in the same place the bind happens.",
        "**It is a permissions error, not a conflict.** Binding below port 1024 as a non-root user fails with `EACCES`, not `EADDRINUSE`. If the error code is `EACCES`, stop hunting for a process and either pick a higher port or grant the capability."
      ]
    },
    {
      "t": "h2",
      "x": "The TIME_WAIT answer is usually wrong"
    },
    {
      "t": "p",
      "x": "Search for this error and you will be told the socket is in `TIME_WAIT` and that you should wait a minute. For a server that failed to start, that diagnosis is usually incorrect, and acting on it is how a stray process survives into the afternoon."
    },
    {
      "t": "p",
      "x": "TIME_WAIT applies to the end of a connection that closed, not to a listening socket. More to the point, servers routinely set `SO_REUSEADDR` before binding precisely so that old connections lingering in TIME_WAIT do not block a restart, and Node does this for you. What `SO_REUSEADDR` does not do is let you bind a port that something else is still actively listening on. So if you are getting EADDRINUSE from a plain `listen`, the overwhelmingly likely cause is a live listener rather than a closing connection. Windows semantics here differ from Unix, which is one reason the same code can behave differently across machines."
    },
    {
      "t": "p",
      "x": "There is a useful signal buried in the bad advice. If waiting sixty seconds does make the problem go away, that is evidence of a slow orphan finishing its shutdown, not evidence of TIME_WAIT. Go and find out why shutdown takes a minute."
    },
    {
      "t": "h2",
      "x": "Make it stop happening"
    },
    {
      "t": "p",
      "x": "Three changes remove most recurrences. Handle signals properly, fail loudly with a useful message, and never hard-code the port in tests."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "import http from 'node:http'\n\nconst port = Number(process.env.PORT ?? 3000)\nconst server = http.createServer(handler)\n\nserver.on('error', (err) => {\n  if (err.code === 'EADDRINUSE') {\n    console.error(`port ${port} is already in use. Find it with:`)\n    console.error(`  lsof -nP -iTCP:${port} -sTCP:LISTEN`)\n    process.exit(1)\n  }\n  throw err\n})\n\nserver.listen(port, () => console.log(`listening on ${port}`))\n\nlet closing = false\nfor (const signal of ['SIGINT', 'SIGTERM']) {\n  process.on(signal, () => {\n    if (closing) process.exit(1)   // second Ctrl-C forces out\n    closing = true\n\n    // Releases the listening socket immediately; the callback waits\n    // for in-flight requests to finish.\n    server.close(() => process.exit(0))\n\n    // Keep-alive sockets will otherwise hold the callback open.\n    // closeIdleConnections() exists on Node 18.2 and later.\n    server.closeIdleConnections?.()\n\n    // Backstop: never hang forever.\n    setTimeout(() => process.exit(1), 5000).unref()\n  })\n}"
    },
    {
      "t": "p",
      "x": "The backstop timer matters more than it looks. Without it, one stuck connection means your process never exits, which is the orphan you will be hunting next week. With it, the worst case is a five second wait and a non-zero exit code."
    },
    {
      "t": "p",
      "x": "For tests and for anything that runs more than one instance, bind port zero and let the kernel choose:"
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const server = app.listen(0, () => {\n  const { port } = server.address()\n  baseUrl = `http://127.0.0.1:${port}`\n})"
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Know what your dev server does on conflict",
      "x": "Tools disagree here. Some bundler dev servers silently increment to the next free port, which is convenient until a stale instance is serving your old build on 3000 while you are looking at 3001 and wondering why your change vanished. If your tool has a strict-port option, turn it on for CI and consider it for local work too, so a conflict is an error you see rather than a surprise you debug."
    },
    {
      "t": "p",
      "x": "One last habit worth forming: when a kill does not stick, stop killing. A port that refills within a second is a configuration problem, and the answer is in a unit file, a `docker-compose.yml`, or a process manager's saved list, not in another round of `kill -9`."
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How do I kill whatever is using port 3000?",
          "a": "Find the PID first, then signal it. On macOS or Linux: `lsof -nP -iTCP:3000 -sTCP:LISTEN` to get the PID, then `kill <pid>`, and `kill -9 <pid>` only if it survives. On Windows: `Get-NetTCPConnection -LocalPort 3000 -State Listen` to get `OwningProcess`, then `Stop-Process -Id <pid>`. The Linux one-liner `fuser -k 3000/tcp` works but kills everything on that port without telling you what it was."
        },
        {
          "q": "What does EADDRINUSE actually mean?",
          "a": "The `bind` or `listen` system call failed because the address and port combination you asked for is already claimed. The address in the message is part of the diagnosis: a wildcard bind (`::` or `0.0.0.0`) conflicts with any other bind on that port, including one that only covers loopback."
        },
        {
          "q": "Why is the port still in use after I pressed Ctrl-C?",
          "a": "Ctrl-C signals the foreground process group only. A child started detached, in its own process group, or by a watcher process may never receive the signal, and it keeps the inherited listening socket open. Check the parent PID of the surviving process: `PPID 1` means it was orphaned and reparented."
        },
        {
          "q": "Is it safe to use kill -9?",
          "a": "It is safe for the port, but not free. SIGKILL cannot be caught, so the process has no chance to flush logs, close connections, remove lock or socket files, or shut down its own children. Try `kill` first, give it a couple of seconds, and escalate only when it ignores you. Always confirm what the PID belongs to before signalling it, because PIDs get reused."
        },
        {
          "q": "Why do I get 'address already in use' when nothing is listening on that port?",
          "a": "Most often one of four things: a Docker container is publishing the port, a Windows reserved or excluded port range covers it (check `netsh int ipv4 show excludedportrange protocol=tcp`), the owner belongs to another user so you need `sudo` to see it, or the bind is happening in a different network namespace from the one you are inspecting. On macOS, ports 5000 and 7000 may be taken by the AirPlay Receiver feature."
        },
        {
          "q": "Should I just wait for TIME_WAIT to expire?",
          "a": "Usually no. TIME_WAIT concerns connections that have closed, not a listening socket, and servers normally set `SO_REUSEADDR` so that lingering connections do not block a restart. If EADDRINUSE comes from `listen`, something is almost certainly still listening. If waiting really does clear it, that points to a slow shutdown handler that is worth fixing."
        },
        {
          "q": "The process comes back with a new PID every time I kill it. What now?",
          "a": "A supervisor is restarting it. Check systemd (`systemctl status`), launchd, pm2 (`pm2 list`), and Docker restart policies (`docker ps`). Stop the service through its manager rather than killing the worker, otherwise you are racing a restart loop you cannot win."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "Docker Container Exits Immediately",
          "desc": "Exit codes, missing foreground processes, and what to check in which order.",
          "href": "/guides/docker-container-exits-immediately/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "PostgreSQL \"Connection Refused\"",
          "desc": "Work through the network layers in order instead of guessing at pg_hba.conf.",
          "href": "/guides/postgres-connection-refused/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "Node \"Cannot find module\"",
          "desc": "Why resolution fails, and the ESM versus CommonJS traps behind it.",
          "href": "/guides/cannot-find-module-node/",
          "eyebrow": "Troubleshooting"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-02",
  "updated": "2026-12-02",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/",
    "/reviews/best-crm-for-small-business/"
  ]
};
