module.exports = {
  "slug": "css-specificity-explained",
  "title": "Why Your CSS Rule Is Not Applying: Specificity",
  "h1": "Why your CSS rule is not applying",
  "eyebrow": "Guides",
  "description": "Specificity, cascade layers and !important decide which CSS rule wins. Read the cascade in the order browsers apply it, then fix the rule that lost.",
  "standfirst": "A reading order for the cascade: check that the selector matched, count specificity correctly, then work out whether a layer or an important declaration took the decision out of your hands.",
  "keywords": [
    "css specificity",
    "css rule not applying",
    "cascade layers",
    "important override",
    "specificity calculation"
  ],
  "cardDesc": "Specificity, @layer and !important, in the order the browser consults them.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Open DevTools first. A declaration shown struck through lost the cascade. A rule that is not listed at all never matched the element, or the stylesheet never arrived.",
        "Specificity is three counts compared left to right: IDs, then classes plus attributes plus pseudo-classes, then element types plus pseudo-elements. No quantity of classes beats a single ID.",
        "Unlayered styles beat everything inside `@layer` for normal declarations. Moving a component library into layers makes it weaker on purpose.",
        "`!important` does not simply raise priority, it inverts the order around it. Important author rules beat normal inline styles, and important layer order runs backwards.",
        "An inherited value loses to any declaration that matches the element directly, including `* { color: black }`. That is the cascade working, not a specificity bug.",
        "Several common failures are not about specificity at all: an invalid value silently dropped, a shorthand wiping your longhand, a media query that does not match, an animation or transition in flight."
      ]
    },
    {
      "t": "h2",
      "x": "Decide which of three things went wrong"
    },
    {
      "t": "p",
      "x": "Almost every \"my CSS is being ignored\" report is one of three distinct problems, and they need different fixes. Work out which one you have before changing a single selector."
    },
    {
      "t": "ol",
      "items": [
        "**The declaration never reached the element.** The selector does not match, the file 404s, the build did not include it, an `@media` or `@supports` condition is false, or a class name was renamed by CSS Modules or a scoped-style compiler.",
        "**It reached the element and lost.** Another declaration for the same property won on importance, layer, specificity or source order.",
        "**It won and did nothing.** The value is invalid and was dropped at parse time, the property does not apply to that display type, or something outside CSS is writing the value."
      ]
    },
    {
      "t": "p",
      "x": "The Styles panel in Chrome, Firefox and Safari separates the first two cases for you. Select the element and look for your selector. If the rule is absent, you are in case one, so stop reasoning about specificity and go check whether the stylesheet loaded. If the rule is present with your declaration struck through, the cascade decided against you. If the property carries a warning icon, the value itself is the problem."
    },
    {
      "t": "p",
      "x": "The Computed panel answers a better question. Expand a property and the browser lists every declaration that tried to set it, winner at the top, each linked to its file and line. That is the fastest way to find the rule you did not know existed, which in practice is usually a reset, a utility class, or a framework default."
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Rule out the boring causes in ten seconds",
      "x": "In the Network panel, filter by CSS and confirm the file is there with a 200 and a non-zero size. Then search the delivered stylesheet for your class name. A surprising share of specificity questions turn out to be a typo, a stale build artifact, or a selector that matches the parent rather than the element you are inspecting."
    },
    {
      "t": "h2",
      "x": "The cascade, in the order the browser applies it"
    },
    {
      "t": "p",
      "x": "Specificity is one step out of several, and it is nowhere near the first. When two declarations set the same property on the same element, the browser works down this list and stops at the first step that separates them."
    },
    {
      "t": "ol",
      "items": [
        "**Origin and importance.** Where the stylesheet came from (browser default, user, author) combined with whether the declaration is `!important`.",
        "**Encapsulation context.** Styles from inside a shadow tree versus the outer document.",
        "**Element-attached styles.** A `style` attribute outranks any rule from a stylesheet of the same origin and importance.",
        "**Cascade layers.** Later-declared layers beat earlier ones for normal declarations, and unlayered declarations beat all layers.",
        "**Specificity.** The three-part count, compared column by column.",
        "**Order of appearance.** The last matching declaration in document order wins."
      ]
    },
    {
      "t": "p",
      "x": "Read that list backwards and the common surprises explain themselves. If your rule lost to something with lower specificity, specificity was never consulted: an earlier step already settled it. That is why adding a third class changes nothing when the winner lives in a later layer, and why escalating specificity against an `!important` declaration is wasted effort."
    },
    {
      "t": "h2",
      "x": "How specificity is actually counted"
    },
    {
      "t": "p",
      "x": "Specificity is a tuple of three numbers, usually written `(a, b, c)`. Count the selector's components, then compare two selectors from left to right, moving to the next column only when the current one ties."
    },
    {
      "t": "table",
      "head": [
        "Column",
        "Counts",
        "Examples"
      ],
      "rows": [
        [
          "a",
          "ID selectors",
          "`#main`, `#save-button`"
        ],
        [
          "b",
          "Classes, attribute selectors, pseudo-classes",
          "`.card`, `[data-open]`, `[type=text]`, `:hover`, `:nth-child(2)`"
        ],
        [
          "c",
          "Element types and pseudo-elements",
          "`div`, `a`, `::before`, `::marker`"
        ],
        [
          "Counts for nothing",
          "Universal selector and combinators",
          "`*`, `>`, `+`, `~`, the descendant space"
        ]
      ],
      "caption": "Specificity components. Inline styles are not part of this count; they are a separate, earlier step in the cascade."
    },
    {
      "t": "p",
      "x": "Comparison is per column, not by a single total. `(1, 0, 0)` beats `(0, 20, 0)` because the first column already decides it. The old folklore that specificity is a base-10 or base-256 number, so that enough classes eventually overflow into an ID, does not describe how current browsers behave. Treat the columns as independent."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* (0,1,1): one class, one type */\nbutton.primary { background: rebeccapurple; }\n\n/* (0,2,0): two classes. Beats the rule above. */\n.toolbar .primary { background: steelblue; }\n\n/* (1,0,0): one ID. Beats both of the above. */\n#save { background: seagreen; }\n\n/* (0,1,1) again. Ties with the first rule and wins that tie\n   on source order, but still loses to the two rules above. */\nbutton.primary { background: tomato; }"
    },
    {
      "t": "h3",
      "x": "The functional pseudo-classes that change the count"
    },
    {
      "t": "p",
      "x": "`:is()`, `:not()`, `:has()` and `:nth-child(... of S)` take the specificity of their most specific argument, so one careless selector in a list raises the weight of the whole thing. `:where()` is the deliberate exception: it always contributes zero."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* (0,0,1): :where() contributes nothing, only the `a` counts */\n:where(.sidebar, #main) a { color: inherit; }\n\n/* (1,0,1): :is() takes #main, its most specific argument */\n:is(.sidebar, #main) a { color: blue; }\n\n/* (0,1,1): the type `p`, plus the most specific :not() argument */\np:not(.lead, .intro) { margin-block: 0; }\n\n/* (0,2,0): :has() counts nothing itself, its argument counts */\n.card:has(.badge) { padding-block-start: 2rem; }"
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Use :where() for anything meant to be overridden",
      "x": "Wrapping the context part of a selector in `:where()` is the cleanest way to publish a default that authors can override with a plain class. It is why modern resets are increasingly written as `:where(ul, ol) { margin: 0 }` rather than `ul, ol { margin: 0 }`."
    },
    {
      "t": "h2",
      "x": "Cascade layers decide the fight before specificity gets a turn"
    },
    {
      "t": "p",
      "x": "`@layer` lets you order groups of styles explicitly, and that order outranks specificity entirely. Declare the order once near the top of your entry stylesheet, then fill the layers in any order, from any file."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "@layer reset, base, components, utilities;\n\n@layer components {\n  #hero .cta { padding: 1rem 2rem; }   /* (1,1,0) */\n}\n\n@layer utilities {\n  .p-0 { padding: 0; }                 /* (0,1,0), and it wins */\n}\n\n/* Not in any layer. Beats every normal declaration above,\n   whatever its specificity. */\n.cta { padding: 0.5rem 1rem; }"
    },
    {
      "t": "p",
      "x": "Two consequences catch people out. A utilities layer declared last beats a high-specificity component rule with no selector gymnastics, which is the main reason to adopt layers at all. And unlayered styles sit above every layer, so a third-party stylesheet that uses no layers outranks your carefully ordered ones until you wrap its import: `@import url(vendor.css) layer(vendor);`."
    },
    {
      "t": "p",
      "x": "`revert-layer` is the companion keyword. It rolls a property back to the value it would have had from the previous layer, which helps when a state such as `:hover` should drop out rather than hard-code a replacement value."
    },
    {
      "t": "note",
      "kind": "info",
      "title": "Support, as of December 2026",
      "x": "`@layer` shipped in Chrome 99, Firefox 97 and Safari 15.4, all released in the first half of 2022, so it is broadly available now. `:has()` landed later, across 2022 and 2023 depending on the browser. Check current support data against your own analytics before relying on either, since those numbers move."
    },
    {
      "t": "h2",
      "x": "!important, and the inversion nobody expects"
    },
    {
      "t": "p",
      "x": "An important declaration is not a louder normal declaration. It moves into a different band of the cascade, and the ordering within and around that band is reversed."
    },
    {
      "t": "table",
      "head": [
        "Priority",
        "Declaration source"
      ],
      "rows": [
        [
          "1, weakest",
          "Browser default styles (normal)"
        ],
        [
          "2",
          "User styles, such as an accessibility preference (normal)"
        ],
        [
          "3",
          "Author styles (normal): layers in declaration order, then unlayered"
        ],
        [
          "4",
          "CSS animations, while a `@keyframes` animation is applying a value"
        ],
        [
          "5",
          "Author `!important`: unlayered is weakest, then layers in reverse order"
        ],
        [
          "6",
          "User `!important`"
        ],
        [
          "7",
          "Browser default `!important`"
        ],
        [
          "8, strongest",
          "CSS transitions, while a transition is in flight"
        ]
      ],
      "caption": "Origin and importance order. Steps 5 to 7 reverse the normal ranking, which is how a user or browser important style can override an author's."
    },
    {
      "t": "p",
      "x": "Three practical readings of that table. A stylesheet rule with `!important` beats a normal inline style, because importance is consulted before element-attached styles; only `style='color: red !important'` outranks it. An important declaration beats a running CSS animation but not an in-flight transition, which is why a hover effect can appear to ignore an important rule for a few hundred milliseconds. And because layer order reverses for important declarations, `!important` inside your utilities layer loses to `!important` in an earlier layer such as `reset`."
    },
    {
      "t": "p",
      "x": "That last point is the trap. Teams reach for `!important` to escape a specificity problem, then find the escalation has no ceiling and no intuitive ordering. The defensible uses are narrow: overriding a third-party stylesheet you cannot edit, genuine accessibility overrides such as forced-colors or reduced-motion rules, and temporary debugging probes you delete afterwards. Everything else is better served by layers, by `:where()`, or by removing the over-specific selector that started the argument."
    },
    {
      "t": "h3",
      "x": "Raising specificity without shouting"
    },
    {
      "t": "p",
      "x": "When you must beat an ID-based rule in code you do not control, raise your own count deliberately. Repeating a class is the least surprising trick: `.btn.btn { ... }` is `(0, 2, 0)` and still matches a single class attribute. `:is(#any-id-you-like).btn` borrows an ID's weight without requiring that ID to exist anywhere. Both are hacks. They are local, reversible hacks that leave the rest of the cascade intact, which is more than `!important` can claim."
    },
    {
      "t": "h2",
      "x": "Five failures that look like specificity and are not"
    },
    {
      "t": "h3",
      "x": "Inheritance always loses to a direct match"
    },
    {
      "t": "p",
      "x": "Inherited values are not declarations and do not compete on specificity. If `body { color: #333 }` sets a color your paragraph inherits, any rule matching the paragraph itself wins, even `* { color: black }` with a specificity of zero. Target the element you actually mean, or use `inherit` explicitly where the parent value is the point."
    },
    {
      "t": "h3",
      "x": "A shorthand quietly resets its longhands"
    },
    {
      "t": "p",
      "x": "`background: red` also sets `background-image`, `background-position`, `background-size` and the rest back to their initial values. A later shorthand therefore wipes an earlier longhand even though the longhand looks more targeted. Same story for `font`, `border`, `grid`, `inset` and `all`. Look up the property that vanished in the Computed panel and you will usually find a shorthand sitting on top of it."
    },
    {
      "t": "h3",
      "x": "Invalid values are dropped, not clamped"
    },
    {
      "t": "p",
      "x": "CSS error handling discards a declaration it cannot parse and continues with the rest of the block. `width: 100` without a unit, a misspelled property name, and a value from a spec the browser has not implemented all disappear at parse time. No cascade step is involved and the previous value stays in place. DevTools flags these, which is your cue to study the value rather than the selector."
    },
    {
      "t": "h3",
      "x": "Custom properties resolve on the element being styled"
    },
    {
      "t": "p",
      "x": "A `var()` reference is substituted using the custom property's value as computed on the element where it is used. So `.card { --pad: 2rem }` with `.card > * { padding: var(--pad) }` works through inheritance, and setting `--pad` on one child silently changes the result for that child's subtree. Importance applies separately too: `--pad: 2rem !important` controls which value the variable takes, while `padding: var(--pad) !important` controls the padding declaration. They are different statements and are often confused."
    },
    {
      "t": "h3",
      "x": "Something outside CSS is setting the value"
    },
    {
      "t": "p",
      "x": "An inline style written by JavaScript, an animation library mutating `element.style` each frame, a component library forwarding its own style prop, an SVG presentation attribute, or a browser extension injecting a user stylesheet. In DevTools these show up as `element.style` at the top of the Styles panel with no source file. If a value snaps back after you edit it by hand, assume a script rewrites it on an interval or on resize."
    },
    {
      "t": "h2",
      "x": "A debugging order that holds up"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Confirm the stylesheet arrived",
          "x": "Network panel, filter CSS, check for a 200 and a sensible size. Search the delivered file for your class name rather than your source file, so you also catch build-time renaming."
        },
        {
          "title": "Confirm the selector matches",
          "x": "Run it in the console. A zero-length result means the problem is the selector or the markup, not the cascade.",
          "code": "document.querySelectorAll('.card > .title').length"
        },
        {
          "title": "Read the winner from the Computed panel",
          "x": "Expand the property, read the ordered list of declarations, open the one at the top. Now you know exactly what you are competing against."
        },
        {
          "title": "Check importance and layer before specificity",
          "x": "Is the winner `!important`? Is it unlayered while yours sits in a layer? Is it an inline style? Each of those decides the outcome before any counting happens."
        },
        {
          "title": "Count specificity on both selectors",
          "x": "Compare column by column. If they tie, the later declaration wins, and in a bundled stylesheet \"later\" is decided by your import order."
        },
        {
          "title": "Fix the cause, not the symptom",
          "x": "Prefer removing specificity from the winner, or ordering layers properly, over adding weight to the loser. Every selector you escalate becomes the thing someone escalates against next quarter."
        }
      ]
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "One caveat about source order in bundles",
      "x": "Ties are resolved by position in the final stylesheet, and your bundler decides that. Changing an import, splitting a chunk, or swapping CSS extraction plugins can flip a tie you never knew existed. If a style regresses after a build-tool upgrade and no CSS changed, suspect order."
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox",
          "desc": "Which layout module fits the problem, plus the sizing traps in both.",
          "href": "/guides/css-grid-vs-flexbox/",
          "eyebrow": "Guide"
        },
        {
          "title": "Color Contrast Checker",
          "desc": "Test a foreground and background pair against WCAG AA and AAA.",
          "href": "/tools/color-contrast-checker/",
          "eyebrow": "Tool"
        },
        {
          "title": "React useState Not Updating",
          "desc": "The same debugging discipline applied to state that looks one render behind.",
          "href": "/guides/react-usestate-not-updating/",
          "eyebrow": "Guide"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my CSS not working even though the selector looks right?",
          "a": "Check four things in order: the file loaded with a 200, the selector matches something when you run it in the console, your declaration is not struck through in DevTools, and the value has no warning icon. Those checks separate a loading problem from a cascade problem from an invalid value, and each needs a different fix."
        },
        {
          "q": "Does !important override an inline style?",
          "a": "Yes, if the inline style is a normal declaration. Importance is consulted before element-attached styles, so a stylesheet rule with !important beats style='color: red'. It does not beat style='color: red !important', which is also an important author declaration."
        },
        {
          "q": "Do enough classes eventually beat an ID?",
          "a": "No. The three specificity columns are compared independently from left to right, so one ID beats any number of classes. The idea that specificity is a single base-10 or base-256 number that can overflow is folklore and does not match how current browsers compare selectors."
        },
        {
          "q": "Why does my utility class not override the component style?",
          "a": "Usually layer order or specificity. If both are unlayered, a single utility class at (0,1,0) loses to a component rule at (0,2,0) or anything with an ID. Declaring a utilities layer after your components layer fixes it without raising specificity, because layer order is consulted first."
        },
        {
          "q": "How do I override a third-party stylesheet I cannot edit?",
          "a": "Import it into a layer, for example @import url(vendor.css) layer(vendor), and declare that layer before your own. Your layers then win regardless of how specific the vendor selectors are. If the vendor stylesheet already uses !important you will need it too, and placing yours in an earlier layer than theirs gives it priority among important author declarations."
        },
        {
          "q": "Why does my hover style ignore !important for a moment?",
          "a": "In-flight CSS transitions sit above author !important in the cascade, so while a transition runs its value wins. When the transition finishes, the important declaration applies again. A value that snaps into place after a short delay is the usual sign."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-02",
  "updated": "2026-12-02",
  "author": "jackson",
  "related": []
};
