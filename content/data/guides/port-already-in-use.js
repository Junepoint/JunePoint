module.exports = {
  "slug": "port-already-in-use",
  "title": "EADDRINUSE: Find and Free a Port That's Taken",
  "h1": "Port already in use: find the holder, free the port",
  "eyebrow": "Troubleshooting",
  "description": "Why EADDRINUSE happens, how to find the process holding a port on macOS, Linux and Windows, and why ports stay busy after a crash.",
  "standfirst": "The error names the port and nothing else useful. Here is how to identify what holds it, free it without collateral damage, and stop it recurring every time your server dies badly.",
  "keywords": [
    "eaddrinuse",
    "port already in use",
    "kill process on port",
    "address already in use",
    "lsof port"
  ],
  "cardDesc": "Identify what holds a busy port on any OS, free it safely, and understand why it stays taken after a crash.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "`EADDRINUSE` means something already holds the address and port you asked for. The port number is trustworthy. The stack trace above it is not a clue.",
        "Find the holder before killing anything: `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS or Linux, `ss -lptn 'sport = :3000'` on Linux, `Get-NetTCPConnection -LocalPort 3000 -State Listen` on Windows.",
        "Send `SIGTERM` first with a plain `kill <pid>`. `kill -9` skips the process's own cleanup and can leave its children holding the socket.",
        "After a crash, the port is usually held by a surviving child process, a watcher that respawned the server, or a published container port.",
        "Moving to another port is a fine answer on a laptop and a bad one on a server, where it hides what is actually bound there."
      ]
    },
    {
      "t": "h2",
      "x": "What the error actually tells you"
    },
    {
      "t": "p",
      "x": "Two facts: a socket address and a port. Everything else is boilerplate from whichever runtime raised it. These are the forms you are most likely to meet."
    },
    {
      "t": "code",
      "lang": "text",
      "x": "# Node (stack frames vary between versions)\nError: listen EADDRINUSE: address already in use :::3000\n\n# Python (errno 98 on Linux, 48 on macOS)\nOSError: [Errno 98] Address already in use\n\n# Go\nlisten tcp :8080: bind: address already in use\n\n# Java\njava.net.BindException: Address already in use\n\n# Docker, publishing a port to the host\nBind for 0.0.0.0:3000 failed: port is already allocated"
    },
    {
      "t": "p",
      "x": "Read the address half closely, because it decides who conflicts with whom. `0.0.0.0:3000` is the IPv4 wildcard, `:::3000` is the IPv6 wildcard, and `127.0.0.1:3000` is loopback only. A wildcard bind conflicts with every more specific bind on that port, and in the other direction a server already on `127.0.0.1:3000` will usually block one that wants `0.0.0.0:3000` as well. On most Linux systems `net.ipv6.bindv6only` is 0, so an IPv6 wildcard socket covers IPv4 too, and `:::3000` and `0.0.0.0:3000` collide. That is the usual explanation for \"but I bound to localhost and it is still taken\"."
    },
    {
      "t": "h2",
      "x": "Find the process that holds the port"
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# macOS and Linux: listening sockets only, no DNS or port-name lookups\nlsof -nP -iTCP:3000 -sTCP:LISTEN\n\n# Linux: faster, and ss is present on many systems that lack lsof\nss -lptn 'sport = :3000'\n\n# Linux: blunt, prints just the PID holding the port\nfuser -n tcp 3000\n\n# Windows, cmd\nnetstat -ano | findstr :3000\ntasklist /FI \"PID eq 1234\"\n\n# Windows, PowerShell\nGet-NetTCPConnection -LocalPort 3000 -State Listen |\n  Select-Object LocalAddress, OwningProcess\nGet-Process -Id (Get-NetTCPConnection -LocalPort 3000 -State Listen).OwningProcess"
    },
    {
      "t": "p",
      "x": "The `-sTCP:LISTEN` filter is the part most people drop, and it matters. Without it, `lsof -i:3000` also reports every client connection involving port 3000, which can include your browser, a proxy, or an SSH tunnel. Those are not the thing holding the port."
    },
    {
      "t": "p",
      "x": "If the output shows a listener but no process name or PID, the socket belongs to another user. Repeat the command with `sudo`. Both `lsof` and `ss` will happily tell you a port is occupied while refusing to say by whom."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "The one-liner that bites",
      "x": "`kill -9 $(lsof -ti:3000)` is the most copied answer to this problem and it has two faults. It matches non-listening sockets, so it can kill a client instead of the server, and `-9` denies the target any chance to clean up. If you want a one-liner, use `kill $(lsof -t -nP -iTCP:3000 -sTCP:LISTEN)` and escalate only if that fails."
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
          "Who is listening",
          "`lsof -nP -iTCP:3000 -sTCP:LISTEN`",
          "`ss -lptn 'sport = :3000'`",
          "`netstat -ano | findstr :3000`"
        ],
        [
          "Every listener",
          "`lsof -nP -iTCP -sTCP:LISTEN`",
          "`ss -lptn`",
          "`netstat -ano | findstr LISTENING`"
        ],
        [
          "Identify a PID",
          "`ps -p 1234 -o pid,ppid,etime,command`",
          "`ps -p 1234 -o pid,ppid,etime,command`",
          "`tasklist /FI \"PID eq 1234\"`"
        ],
        [
          "Ask it to stop",
          "`kill 1234`",
          "`kill 1234`",
          "`taskkill /PID 1234`"
        ],
        [
          "Force it",
          "`kill -9 1234`",
          "`kill -9 1234`",
          "`taskkill /PID 1234 /F`"
        ]
      ],
      "caption": "Port 3000 and PID 1234 are placeholders. Substitute your own."
    },
    {
      "t": "h2",
      "x": "Free the port without breaking something else"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Confirm what you are about to kill",
          "x": "The command line, the elapsed time and the parent PID together tell you whether this is your dev server. An `etime` of three weeks means it is not.",
          "code": "ps -p 1234 -o pid,ppid,etime,command"
        },
        {
          "title": "Send SIGTERM",
          "x": "Plain `kill` lets the process run its shutdown handlers, flush logs and close the socket in order. Give it a second or two, then look again.",
          "code": "kill 1234\nsleep 2\nlsof -nP -iTCP:3000 -sTCP:LISTEN"
        },
        {
          "title": "Look for survivors",
          "x": "Still held? The holder is probably a child that outlived its parent. A `PPID` of `1` is the tell: that process has been reparented because whatever started it is gone.",
          "code": "ps -eo pid,ppid,etime,command | grep -E 'node|vite|next|python' | grep -v grep"
        },
        {
          "title": "Escalate on that PID only",
          "x": "`kill -9 1234` is a reasonable second step. `pkill -9 -f node` is not: on a normal developer machine that also takes out your editor's language server, a headless browser and anything else whose command line happens to match.",
          "code": "kill -9 1234"
        },
        {
          "title": "Verify before restarting",
          "x": "`lsof` exits non-zero when it finds nothing, so this doubles as a check you can drop into a script. One extra command saves you from reading the same error twice and blaming the wrong cause.",
          "code": "lsof -nP -iTCP:3000 -sTCP:LISTEN || echo 'port 3000 is free'"
        }
      ]
    },
    {
      "t": "h2",
      "x": "Why a crash leaves the port taken"
    },
    {
      "t": "p",
      "x": "The process you watched die is rarely the one still holding the socket. Four explanations cover almost every case, and they are easy to tell apart."
    },
    {
      "t": "h3",
      "x": "A child outlived the parent"
    },
    {
      "t": "p",
      "x": "Development tooling spawns children. `nodemon` runs your app as a subprocess, `concurrently` runs several, and `npm run dev` inserts a shell in between. Crash or kill the parent and the child keeps running, gets reparented to PID 1, and holds the listening socket open. Your terminal shows nothing, because what you lost was the job, not the process. This is the single most common reason a port stays busy after a crash."
    },
    {
      "t": "h3",
      "x": "close() is waiting on connections you forgot about"
    },
    {
      "t": "p",
      "x": "In Node, `server.close()` stops accepting new connections and then waits for existing ones to finish. Keep-alive connections are in no hurry. One idle browser tab holding an HTTP/1.1 connection can keep the server bound until the keep-alive timeout expires, which looks exactly like a hung shutdown. Node 18.2 added `server.closeAllConnections()` and `server.closeIdleConnections()` to cut through this, so check the docs for the version you actually run."
    },
    {
      "t": "h3",
      "x": "Something restarted it for you"
    },
    {
      "t": "p",
      "x": "A `systemd` unit with `Restart=always`, a Docker restart policy, `pm2`, or a file watcher reacting to the crash: any of these can have a replacement listening before you finish reading the stack trace. You are then fighting a supervisor, not a ghost. `systemctl status`, `docker ps` and `pm2 list` cost a second each and rule it out."
    },
    {
      "t": "h3",
      "x": "Connections sitting in TIME_WAIT"
    },
    {
      "t": "p",
      "x": "When your server is the side that closes a connection, the kernel keeps that connection in `TIME_WAIT` for a couple of minutes to absorb stray packets. Those entries carry your listening port as their local port. A new bind to the same port can then fail, unless the new socket sets `SO_REUSEADDR` first. Most mainstream runtimes set it for you, libuv and therefore Node among them, which is why a Node server usually restarts instantly while a hand-rolled Python socket script may need `setsockopt(SOL_SOCKET, SO_REUSEADDR, 1)` added by hand. Confirm the diagnosis rather than assume it: count the entries."
    },
    {
      "t": "code",
      "lang": "bash",
      "x": "# Linux: are there TIME_WAIT connections on this port?\nss -tan state time-wait '( sport = :3000 )'\n\n# macOS equivalent\nnetstat -an -p tcp | grep '\\.3000 ' | grep TIME_WAIT"
    },
    {
      "t": "note",
      "kind": "danger",
      "title": "Do not reach for tcp_tw_recycle",
      "x": "Older guides suggest `net.ipv4.tcp_tw_recycle=1` to clear `TIME_WAIT` faster. It silently broke clients behind NAT, and it was removed from Linux in kernel 4.12, so on a current kernel the sysctl does not exist at all. `net.ipv4.tcp_tw_reuse` still exists and is narrower in scope. Either way, an application that cannot rebind needs `SO_REUSEADDR` in its own code, not a kernel tunable applied to the whole host."
    },
    {
      "t": "h2",
      "x": "When nothing is listening and the bind still fails"
    },
    {
      "t": "ul",
      "items": [
        "**You are binding below port 1024 without privileges.** That raises `EACCES`, not `EADDRINUSE`. Read the error code before you start hunting: the fix is a high port, `CAP_NET_BIND_SERVICE`, or a reverse proxy in front.",
        "**macOS has taken 5000 and 7000.** AirPlay Receiver listens on both on recent macOS versions, and `lsof` names `ControlCenter` as the owner. Switch the receiver off in System Settings, or move your app. Apple has changed these defaults between releases, so check the behaviour on your own version.",
        "**Windows reserved a block of ports.** Hyper-V, WSL and Docker Desktop reserve ranges of dynamic ports, and a bind inside a reserved range fails while `netstat` shows nothing at all. Run `netsh interface ipv4 show excludedportrange protocol=tcp` in an administrator prompt to see the ranges.",
        "**A container published the port.** Run `docker ps --format '{{.Names}} {{.Ports}}'`. The host side of a published port is held by the Docker proxy or by a kernel forwarding rule, so searching `lsof` output for your application's name finds nothing.",
        "**Two processes are sharing it on purpose.** `SO_REUSEPORT` on Linux lets several sockets bind one port, with the kernel spreading connections across them. That does not produce `EADDRINUSE`. It produces something more confusing: some requests hit a stale copy of your server and some hit the new one."
      ]
    },
    {
      "t": "h2",
      "x": "Stop it happening again"
    },
    {
      "t": "p",
      "x": "Handle the signals. A server that shuts down cleanly on `SIGINT` and `SIGTERM` almost never leaves a port behind, and the code is short enough to paste into any service you own."
    },
    {
      "t": "code",
      "lang": "js",
      "x": "const server = app.listen(3000, () => console.log('listening on 3000'));\n\nfunction shutdown(signal) {\n  console.log(`${signal}: closing server`);\n\n  // Node 18.2+. Keep-alive sockets would otherwise hold the port open.\n  server.closeIdleConnections?.();\n  server.close(() => process.exit(0));\n\n  // Backstop, so one stuck connection cannot wedge the shutdown forever.\n  setTimeout(() => process.exit(1), 10_000).unref();\n}\n\nfor (const signal of ['SIGINT', 'SIGTERM']) {\n  process.on(signal, () => shutdown(signal));\n}"
    },
    {
      "t": "p",
      "x": "Three habits remove most of what is left:"
    },
    {
      "t": "ol",
      "items": [
        "Use `exec` in wrapper scripts, and the exec form of `CMD` in a Dockerfile. `CMD npm start` runs your app under a shell that does not forward signals, so `docker stop` waits out its timeout and then kills the tree. `CMD [\"node\", \"server.js\"]` makes your process PID 1 and lets it receive `SIGTERM` directly.",
        "Run containers with `--init`, or `init: true` in Compose, when the process tree is deep. Orphans then get reaped instead of lingering with an open socket.",
        "Make the port configurable: `const port = process.env.PORT || 3000`. It costs one line and turns a blocked port into a flag rather than a debugging session."
      ]
    },
    {
      "t": "p",
      "x": "One last framing that saves time. On a laptop, a busy port is an annoyance and any fix that works is fine. On a server it is evidence: something you did not deploy, or deployed twice, is answering on that port. Find out what, before you free it. The same logic drives the layer-by-layer approach in [PostgreSQL \"Connection Refused\"](/guides/postgres-connection-refused/), where the interesting question is usually which layer is lying to you."
    },
    {
      "t": "cards",
      "items": [
        {
          "eyebrow": "Guide",
          "title": "Docker containers that exit immediately",
          "desc": "Read the exit code and the logs of a container that stops before it can serve anything.",
          "href": "/guides/docker-container-exits-immediately/"
        },
        {
          "eyebrow": "Guide",
          "title": "PostgreSQL connection refused",
          "desc": "Check the listener, the firewall and pg_hba.conf in order instead of guessing.",
          "href": "/guides/postgres-connection-refused/"
        },
        {
          "eyebrow": "Guide",
          "title": "Node cannot find module",
          "desc": "How Node resolves specifiers, and why ESM and CommonJS disagree about them.",
          "href": "/guides/cannot-find-module-node/"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How do I find out what is using port 3000?",
          "a": "Run `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS or Linux, `ss -lptn 'sport = :3000'` on Linux, or `Get-NetTCPConnection -LocalPort 3000 -State Listen` in PowerShell. If the output shows a listener but no process name, the owner is another user: run it again with `sudo`."
        },
        {
          "q": "Does kill -9 free the port immediately?",
          "a": "For that one process, yes, since the kernel closes its sockets as it dies. It will not help if a child process is also holding the socket, and it gives your app no chance to finish writes or drain requests. Send `SIGTERM` first and keep `-9` for a process that ignores it."
        },
        {
          "q": "Why is the port still in use after I pressed Ctrl+C?",
          "a": "Ctrl+C sends `SIGINT` to the foreground process group. If your server runs as a grandchild, through `npm` and then a shell, or if it installs a handler that never finishes, it survives the keystroke. Look for a process whose parent PID is now `1` with `ps -eo pid,ppid,command | grep node`."
        },
        {
          "q": "Can two programs listen on the same port?",
          "a": "Not by accident. Two sockets can share a port when both set `SO_REUSEPORT` on Linux, which is how some servers run several worker processes without a proxy in front. Ordinary binds are exclusive, and a wildcard bind such as `0.0.0.0:3000` excludes more specific binds on the same port."
        },
        {
          "q": "Why do I get EADDRINUSE on port 5000 on a Mac with nothing running?",
          "a": "AirPlay Receiver. On recent macOS versions it listens on 5000 and 7000, and `lsof` shows `ControlCenter` as the owner, which looks alarming and is harmless. Disable the receiver in System Settings or move your app to another port. Confirm on your own macOS version, because these defaults have shifted between releases."
        },
        {
          "q": "Is changing the port a real fix?",
          "a": "In development, yes, and it is often the fastest one. In a deployed system it skips the question that matters: what else is bound to that port on that host, and did you mean to run it? Identify the holder first, then decide whether to move it or stop it."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-04",
  "updated": "2026-12-04",
  "author": "jackson",
  "related": [
    "/guides/cannot-find-module-node/",
    "/reviews/best-crm-for-small-business/"
  ]
};
