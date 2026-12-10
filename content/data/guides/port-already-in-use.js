module.exports = {
  "slug": "port-already-in-use",
  "title": "EADDRINUSE: Find the Process Holding Your Port",
  "h1": "Port already in use: find it, free it, prevent it",
  "eyebrow": "Troubleshooting",
  "description": "Port already in use? Find the process holding it on macOS, Linux or Windows, end it safely, and stop orphaned dev servers from doing it again.",
  "standfirst": "EADDRINUSE means another socket already owns the address you asked for. Here is how to identify the owner in one command, end it without collateral damage, and fix the crash pattern that keeps leaving it behind.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "kill process on port",
    "address already in use",
    "lsof port 3000"
  ],
  "cardDesc": "Identify the process holding a port, end it cleanly, and stop crashed dev servers from leaking listeners.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "`EADDRINUSE` always means another socket already holds that address and port. Your application code is not the problem, and changing it will not help.",
        "One command gets you the owner: `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS, `ss -ltnp 'sport = :3000'` on Linux, `netstat -ano | findstr :3000` on Windows.",
        "Send `SIGTERM` first with a plain `kill`. Escalate to `kill -9` only after the polite request is ignored.",
        "After a crash the usual culprit is an orphaned child process that inherited the listening socket, not the parent you just stopped.",
        "If the same port fails with `EACCES` instead, that is a privilege or reservation problem and needs a different fix."
      ]
    },
    {
      "t": "h2",
      "x": "The error names the exact address it refused"
    },
    {
      "t": "p",
      "x": "The kernel rejected your `bind()` call because something else is already listening on that address and port pair. That is the entire story. The useful part of the message is not the word `EADDRINUSE` but the address printed next to it, because the address tells you which interface the conflict is on."
    },
    {
      "t": "code",
      "lang": "text",
      "x": "# Node (the stack frames below this line vary by version)\nError: listen EADDRINUSE: address already in use :::3000\n\n# Python\nOSError: [Errno 48] Address already in use\n\n# Docker, one of two wordings depending on version\nBind for 0.0.0.0:3000 failed: port is already allocated\nlisten tcp4 0.0.0.0:3000: bind: address already in use\n\n# Go\nlisten tcp :8080: bind: address already in use"
    },
    {
      "t": "p",
      "x": "The Python `errno` value is platform specific: 48 on macOS and the BSDs, 98 on Linux. The text after it is the same thing the C library would tell any other language, which is why this failure looks nearly identical everywhere."
    },
    {
      "t": "p",
      "x": "Read the address carefully. `:::3000` is the IPv6 wildcard, which on most systems also accepts IPv4 traffic through a mapped address. `0.0.0.0:3000` is the IPv4 wildcard. `127.0.0.1:3000` is loopback only, so a process bound there leaves the same port free on your LAN interface. Whether two servers can coexist by binding different specific addresses depends on the platform and on socket options, so treat the printed address as part of the identity of the conflict rather than noise."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "EACCES is a different problem",
      "x": "Binding a port below 1024 as a non-root user fails with `EACCES`, not `EADDRINUSE`. On Windows you can also hit a reserved range: `netsh interface ipv4 show excludedportrange protocol=tcp` lists blocks that Hyper-V and WSL have claimed, and a bind inside one of them is refused even though nothing is listening. Different cause, different fix, so check which error you actually got before hunting for a process."
    },
    {
      "t": "h2",
      "x": "Find the process that owns the port"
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
          "`-nP` skips DNS and service-name lookups, so it returns immediately."
        ],
        [
          "Linux",
          "`ss -ltnp 'sport = :3000'`",
          "Showing the owner of another user’s socket needs root, so prefix `sudo` if the `users:` column is blank."
        ],
        [
          "Linux, older images",
          "`netstat -tlnp | grep :3000`",
          "Part of `net-tools`, which many slim container images no longer ship."
        ],
        [
          "Linux, quick and blunt",
          "`fuser -k 3000/tcp`",
          "Finds and kills in one step. Convenient, and it never shows you what it ended."
        ],
        [
          "Windows cmd",
          "`netstat -ano | findstr :3000`",
          "The last column is the PID. Resolve it with `tasklist /FI \"PID eq 1234\"`."
        ],
        [
          "Windows PowerShell",
          "`Get-Process -Id (Get-NetTCPConnection -LocalPort 3000 -State Listen).OwningProcess`",
          "Returns the process object, including its path."
        ]
      ],
      "caption": "Equivalent ways to identify the holder of a TCP port, by platform."
    },
    {
      "t": "p",
      "x": "Output from `lsof` looks like this, give or take the device column:"
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "$ lsof -nP -iTCP:3000 -sTCP:LISTEN\nCOMMAND   PID USER   FD   TYPE DEVICE SIZE/OFF NODE NAME\nnode    48213 dana   23u  IPv6 0x9f3b      0t0  TCP *:3000 (LISTEN)\n\n# Who is 48213, and who started it?\n$ ps -o pid,ppid,lstart,command -p 48213"
    },
    {
      "t": "p",
      "x": "That second command matters more than it looks. The parent PID tells you whether you are about to kill a stray server or a child of a supervisor that will immediately start another one. Check the parent before you kill the child."
    },
    {
      "t": "note",
      "kind": "danger",
      "title": "Why the popular one-liner misfires",
      "x": "`lsof -ti:3000 | xargs kill -9` is everywhere, and it matches more than you want. `-i:3000` matches any socket where 3000 is the local **or remote** port, so a browser tab or an API client holding a connection to `localhost:3000` shows up alongside the server. Piping that list into `kill -9` can take down your editor or your terminal. Add `-sTCP:LISTEN` so only the listening socket matches, and read the PIDs before you act on them."
    },
    {
      "t": "h2",
      "x": "End it in the right order"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Confirm what you are about to stop",
          "x": "A PID on its own is not evidence. Print the command line and the start time, and make sure the process is yours rather than a system service that happens to use the port.",
          "code": "ps -o pid,ppid,user,lstart,command -p 48213"
        },
        {
          "title": "Ask politely",
          "x": "A plain `kill` sends `SIGTERM`, which gives the process a chance to close its listener, flush logs and release file locks. Most dev servers handle it in well under a second.",
          "code": "kill 48213"
        },
        {
          "title": "Verify the port is actually free",
          "x": "Do not assume. Re-run the lookup; an empty result is the signal to restart your server.",
          "code": "lsof -nP -iTCP:3000 -sTCP:LISTEN || echo \"port 3000 is free\""
        },
        {
          "title": "Escalate only if it ignored you",
          "x": "`SIGKILL` cannot be caught, so the process gets no chance to clean up. Temp files, lock files and in-flight writes may be left behind, which is why this is step four and not step one.",
          "code": "kill -9 48213"
        },
        {
          "title": "If the port refills instantly, kill the tree",
          "x": "A supervisor such as `nodemon`, `concurrently`, `pm2` or a Compose restart policy will respawn the child you just killed. Target the process group, or stop the supervisor itself.",
          "code": "# A negative PID means \"the whole process group\"\nkill -TERM -48190\n\n# or, for containers\ndocker compose down"
        }
      ]
    },
    {
      "t": "h2",
      "x": "Why a crash leaves the port busy"
    },
    {
      "t": "p",
      "x": "This is the part that feels like a ghost. Your server crashed, the terminal came back, and the port is still held by something you cannot see. In nearly every case the explanation is inheritance: a listening socket is a file descriptor, and child processes inherit open descriptors from their parent. The parent dying does not close the socket while a child still holds a copy of it."
    },
    {
      "t": "p",
      "x": "The common shapes of that problem:"
    },
    {
      "t": "ul",
      "items": [
        "**Orphaned children.** A watcher or task runner spawned your server as a child. The watcher died, or was killed with `SIGKILL`, so it never forwarded a signal, and the child is now reparented and still listening.",
        "**Ctrl-C reached only the foreground process.** The key sends `SIGINT` to the terminal’s foreground process group. A process that detached itself, was started with `nohup`, or deliberately ignores `SIGINT` survives it.",
        "**Cluster workers outliving the primary.** With `node:cluster` or a multi-worker Python server, the workers hold the shared listener. Killing the primary leaves them bound.",
        "**A debugger session that never terminated.** VS Code and JetBrains run configurations sometimes leave the process alive after the UI says the session stopped.",
        "**A container still running.** Published ports stay claimed for as long as the container is up, and `docker ps` answers that faster than `lsof` does. A `restart: unless-stopped` policy will keep re-claiming the port however many times you kill it.",
        "**Two copies of the same dev script.** Second terminal tab, forgotten `npm run dev`, or a `postinstall` hook. Mundane, and very common."
      ]
    },
    {
      "t": "p",
      "x": "There is a quick way to tell a ghost from a live process. If the lookup prints a `LISTEN` line, a real process is running, and waiting will never help. If the lookup prints nothing at all and the bind still fails, you are looking at something else: a stale container, a reserved port range, or a socket in a transitional state."
    },
    {
      "t": "h2",
      "x": "TIME_WAIT, and the advice that is usually wrong"
    },
    {
      "t": "p",
      "x": "The most repeated explanation for this error is `TIME_WAIT`, and for a typical dev-server restart it is the wrong one. `TIME_WAIT` applies to a closed connection’s four-tuple of local address, local port, remote address and remote port. It is not a hold on the listening socket. Server libraries, Node and most Python frameworks included, normally set `SO_REUSEADDR` on the listener precisely so that a restart can rebind while old connections drain. Windows treats address reuse differently from Unix, so verify the behaviour of your own stack there rather than assuming the Unix rule carries over."
    },
    {
      "t": "p",
      "x": "The practical version: if your server restarts fine most of the time and only fails after a crash, `TIME_WAIT` is not what is happening. Look for a process."
    },
    {
      "t": "note",
      "kind": "danger",
      "title": "Do not reach for SO_REUSEPORT to make the error go away",
      "x": "`SO_REUSEPORT` lets multiple processes bind the same port on purpose, and the kernel balances incoming connections between them. Set it to silence `EADDRINUSE` and you get the worst possible outcome: the stale process keeps running, and some fraction of your requests are served by the old build. The error you removed was the only signal that two servers were running. Debugging that is far worse than killing a PID."
    },
    {
      "t": "p",
      "x": "Changing the port in committed configuration is the other tempting shortcut. It hides the leak, and it breaks the things pinned to the original number: OAuth redirect URIs, CORS allowlists, proxy rules, teammates’ bookmarks. Change it in your own local override if you must, not in the file everyone shares. If an allowlist is what broke after a port change, our guide on [diagnosing CORS errors](/guides/fix-cors-errors/) covers the preflight failure that follows."
    },
    {
      "t": "note",
      "kind": "info",
      "title": "Port 5000 on macOS",
      "x": "On recent macOS releases, AirPlay Receiver listens on port 5000 by default, which is why a Flask app that worked on Linux refuses to start on a Mac with nothing of yours running. The owner shows up as a system process under Control Center rather than anything you launched. Turning off AirPlay Receiver in System Settings frees the port; using a different port is the less invasive option. Check the current behaviour on your own version, since Apple has moved this setting between releases."
    },
    {
      "t": "h2",
      "x": "Stop it happening again"
    },
    {
      "t": "p",
      "x": "Killing the process is a fix for today. Handling shutdown properly is the fix that holds. A server that closes its listener on `SIGTERM` and `SIGINT` releases the port on the way out, even when the process is being torn down by a watcher or an orchestrator."
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "const server = app.listen(3000);\n\nfor (const signal of ['SIGINT', 'SIGTERM']) {\n  process.once(signal, () => {\n    // Stop accepting new connections, then wait for in-flight ones.\n    server.close(() => process.exit(0));\n\n    // Keep-alive sockets can hold close() open indefinitely.\n    // Node 18.2 and later: closeAllConnections() ends them now.\n    if (typeof server.closeAllConnections === 'function') {\n      setTimeout(() => server.closeAllConnections(), 2000).unref();\n    }\n\n    // Last resort, so a stuck shutdown cannot leak the port.\n    setTimeout(() => process.exit(1), 8000).unref();\n  });\n}"
    },
    {
      "t": "p",
      "x": "Check `node -v` against the API you use, because `closeAllConnections` is missing from older release lines; that is why the snippet feature-detects instead of calling it blindly. The forced-exit timer is the part people skip, and it is the part that saves you. Without it, a single hung keep-alive connection means the process never exits and the port never frees."
    },
    {
      "t": "p",
      "x": "Two more habits remove most repeat occurrences:"
    },
    {
      "t": "ol",
      "items": [
        "**Let tests pick their own port.** Bind port `0` and the kernel assigns a free one, so a leaked listener from an earlier run cannot collide with the next. Read the real port back off the server object.",
        "**Stop the supervisor, not the server.** Use `docker compose down` rather than Ctrl-C on `up`, and prefer task runners that forward signals to their children. If a dev script leaves orphans behind, that is a bug in the script, and it is worth fixing once instead of killing PIDs every week."
      ]
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "// Port 0 asks the kernel for any free port.\nconst server = app.listen(0, () => {\n  const { port } = server.address();\n  console.log(`test server on http://127.0.0.1:${port}`);\n});"
    },
    {
      "t": "p",
      "x": "One last habit. When a dev server will not start, run the port lookup before you read the stack trace. It takes a second, and it answers the question the stack trace cannot: is this my code, or is it yesterday’s process?"
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How do I find what is using port 3000?",
          "a": "On macOS run `lsof -nP -iTCP:3000 -sTCP:LISTEN`. On Linux run `ss -ltnp 'sport = :3000'`, with `sudo` if the owner column comes back empty. On Windows run `netstat -ano | findstr :3000` and resolve the PID in the last column using `tasklist /FI \"PID eq <pid>\"`. All three give you a PID, which is what you need next."
        },
        {
          "q": "What does EADDRINUSE actually mean?",
          "a": "The operating system refused your `bind()` call because another socket already holds that address and port combination. It happens before your server accepts any traffic, so no request ever reached your code. The address printed in the message, such as `:::3000` or `127.0.0.1:3000`, tells you which interface the conflict is on."
        },
        {
          "q": "Is it safe to run kill -9 on the process holding the port?",
          "a": "Usually, for a local dev server, but make it your second attempt. `kill -9` sends `SIGKILL`, which cannot be caught, so the process cannot flush buffers, remove lock files or finish writes. Try a plain `kill` first. The bigger risk is killing the wrong PID, which is what happens when people pipe `lsof -ti:3000` straight into `xargs kill -9` without filtering for listening sockets."
        },
        {
          "q": "Why is the port still busy after I pressed Ctrl-C?",
          "a": "Ctrl-C sends `SIGINT` to the foreground process group of that terminal, and nothing else. A child that detached, ignores `SIGINT`, or was started by a watcher that died without forwarding the signal keeps running, and it keeps the inherited listening socket open. Find the orphan with the port lookup, then check its parent PID before you kill it."
        },
        {
          "q": "Does waiting for TIME_WAIT to expire fix it?",
          "a": "Rarely, for a dev server. `TIME_WAIT` holds a closed connection’s four-tuple rather than the listening socket, and most server libraries set `SO_REUSEADDR` so a restart rebinds straight away. If the lookup shows a `LISTEN` line, a live process owns the port and waiting changes nothing at all."
        },
        {
          "q": "Should I just change the port, or use SO_REUSEPORT?",
          "a": "Changing the port locally is a reasonable temporary workaround; changing it in shared configuration breaks OAuth redirect URIs, allowlists and proxy rules for everyone else. `SO_REUSEPORT` is worse than either option, because it lets the stale process keep serving alongside the new one and splits traffic between two different builds."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "Docker container exits immediately",
          "desc": "The mirror image of this problem: a process that will not stay alive rather than one that will not die.",
          "href": "/guides/docker-container-exits-immediately/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "PostgreSQL connection refused",
          "desc": "Nothing is listening where you expected. Check each layer in order instead of guessing.",
          "href": "/guides/postgres-connection-refused/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "Diagnose and fix CORS errors",
          "desc": "What breaks after you move a dev server to a different port, and how to read the preflight.",
          "href": "/guides/fix-cors-errors/",
          "eyebrow": "Troubleshooting"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-09",
  "updated": "2026-12-09",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/"
  ]
};
