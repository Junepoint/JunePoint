module.exports = {
  "slug": "css-specificity-explained",
  "title": "Why Your CSS Rule Is Not Applying",
  "h1": "CSS specificity, cascade layers and !important",
  "eyebrow": "Guides",
  "description": "Your CSS rule is being ignored. Work out whether it lost on specificity, lost to a cascade layer, or never matched the element at all.",
  "standfirst": "The cascade decides in a fixed order, and specificity is only the fifth tiebreaker. Here is how to read that order, count specificity correctly, and find the declaration that actually won.",
  "keywords": [
    "css specificity",
    "css rule not applying",
    "cascade layers",
    "css important override",
    "specificity calculator"
  ],
  "cardDesc": "Diagnose an ignored CSS rule: cascade order, specificity math, layers and legitimate !important.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Before blaming specificity, confirm the rule matches and parsed. `document.querySelectorAll('.your .selector').length` of `0` means the selector is wrong, not the cascade.",
        "Specificity is three numbers, not one: IDs, then classes and attributes and pseudo-classes, then element types. A single ID beats any number of classes.",
        "Cascade layers outrank specificity. A `0-1-0` rule in a later layer beats a `1-2-0` rule in an earlier one, which is the whole point of them.",
        "Unlayered styles beat layered styles. For `!important` declarations that order reverses, so important unlayered styles are the weakest important author styles.",
        "A struck-through declaration in DevTools lost the cascade. A declaration with a warning triangle never parsed. Those are different bugs with different fixes."
      ]
    },
    {
      "t": "p",
      "x": "Most \"my CSS is not working\" bugs are not specificity bugs. They are selectors that never match, values that never parsed, or shorthands quietly resetting a longhand three lines later. Specificity gets blamed because it is the part people half-remember from a job interview. So work through the cheap checks first, then do the math."
    },
    {
      "t": "h2",
      "x": "Check these before you touch specificity"
    },
    {
      "t": "p",
      "x": "Open the console on the page itself and ask three questions."
    },
    {
      "t": "code",
      "lang": "js",
      "x": "// 1. Does the selector match anything at all?\ndocument.querySelectorAll('.card > .title').length;   // 0 => fix the selector, not the weight\n\n// 2. What did the element actually compute to?\nconst el = document.querySelector('.title');\ngetComputedStyle(el).color;                           // \"rgb(102, 102, 102)\"\n\n// 3. Did the stylesheet even load?\n[...document.styleSheets].map((s) => s.href);"
    },
    {
      "t": "p",
      "x": "If the selector matches and the stylesheet is there, the declaration may still have been thrown away at parse time. A browser drops any declaration whose value it cannot understand, silently, and carries on with the rest of the block. One stray unit, one unsupported function, and the line is gone before the cascade is ever consulted."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Dropped at parse time: no unit on a length */\n.card { padding: 12; }\n\n/* Parsed, then thrown away later: invalid at computed-value time.\n   padding does NOT fall back to an earlier rule, it falls back to 0. */\n.card { --pad: 12; padding: var(--pad); }\n\n/* Parsed fine, then undone by a shorthand two lines down */\n.btn {\n  background-image: url(/img/sheen.svg);\n  background: #2563eb;   /* resets background-image to none */\n}"
    },
    {
      "t": "p",
      "x": "That second case trips people up constantly. A broken custom property does not leave the previous value in place. The property becomes `unset`, which means inherited for an inherited property and the initial value for everything else, so your padding collapses to zero rather than keeping the old `12px`. The effect looks like a rule that went missing."
    },
    {
      "t": "ul",
      "items": [
        "**The element does not have the class you think it has.** React conditional class names, a build step, or a typo in a template. Inspect the element, do not trust the source.",
        "**The property does not apply to that element.** `width` and `height` are ignored on non-replaced inline elements. `gap` does nothing without flex, grid or multi-column. `text-align` goes on the parent, not the text.",
        "**A media, container or supports query is not matching.** DevTools shows the rule grayed out or omits it entirely.",
        "**The property is not inherited.** `border`, `padding` and `background` never inherit. `color` and `font-family` do, but a user agent rule on `button`, `input` or `a` overrides the inherited value anyway.",
        "**A build tool removed it.** Tailwind content scanning and CSS Modules hashing both produce class names in the browser that do not match the ones in your editor."
      ]
    },
    {
      "t": "h2",
      "x": "How the cascade actually decides"
    },
    {
      "t": "p",
      "x": "When two declarations set the same property on the same element, the browser compares them step by step and stops at the first step that separates them. Specificity is step five."
    },
    {
      "t": "ol",
      "items": [
        "**Origin and importance.** Author, user and user agent stylesheets, combined with whether the declaration is `!important`.",
        "**Context.** Styles from outside a shadow tree versus styles inside it.",
        "**Element-attached styles.** The `style` attribute, which beats any selector in the same origin and importance bucket.",
        "**Cascade layers.** Later layers beat earlier ones, and unlayered styles beat all layers.",
        "**Specificity.** The three-number count, compared left to right.",
        "**Order of appearance.** The last matching declaration in document order wins the tie."
      ]
    },
    {
      "t": "p",
      "x": "Two things follow from that order. A rule can lose while having higher specificity, because the layer comparison happened first. And `!important` does not sit on a specificity scale at all: it moves the declaration into a different importance bucket, which is compared before anything else."
    },
    {
      "t": "p",
      "x": "The full importance ordering, strongest first, is: transitions, important user agent, important user, important author, animations, normal author, normal user, normal user agent. Read that again if you have ever wondered why a browser accessibility setting overrode your `!important`, or why a running CSS transition seems to ignore every rule you write. Both are working exactly as specified."
    },
    {
      "t": "note",
      "kind": "info",
      "title": "Animations outrank your normal rules",
      "x": "A `@keyframes` animation beats a normal author declaration, so a half-finished animation with `animation-fill-mode: forwards` will hold a value against your stylesheet. Only an `!important` author declaration gets above it."
    },
    {
      "t": "h2",
      "x": "Counting specificity"
    },
    {
      "t": "p",
      "x": "Specificity is a tuple written `A-B-C`."
    },
    {
      "t": "ul",
      "items": [
        "**A** counts ID selectors, like `#checkout`.",
        "**B** counts class selectors, attribute selectors and pseudo-classes: `.card`, `[disabled]`, `:hover`, `:nth-child()`.",
        "**C** counts element types and pseudo-elements: `div`, `li`, `::before`."
      ]
    },
    {
      "t": "p",
      "x": "Compare left to right and stop at the first difference. `1-0-0` beats `0-99-0`. No stack of classes will ever add up to one ID, which is the single most useful fact in this whole article. Combinators (`>`, `+`, `~`, the descendant space) contribute nothing, and neither does `*`."
    },
    {
      "t": "table",
      "head": [
        "Selector",
        "A-B-C",
        "Note"
      ],
      "rows": [
        [
          "`li`",
          "0-0-1",
          "One element type"
        ],
        [
          "`ul > li`",
          "0-0-2",
          "The combinator adds nothing, the two types do"
        ],
        [
          "`.nav`",
          "0-1-0",
          "Any single class"
        ],
        [
          "`a:hover`",
          "0-1-1",
          "Pseudo-class counts in B"
        ],
        [
          "`input[type=\"text\"]`",
          "0-1-1",
          "An attribute selector weighs the same as a class"
        ],
        [
          "`.btn.btn-primary`",
          "0-2-0",
          "The usual reason a framework button resists one class"
        ],
        [
          "`#checkout`",
          "1-0-0",
          "Beats both of the rows above it combined"
        ],
        [
          "`li:not(.done)`",
          "0-1-1",
          "`:not()` takes its most specific argument"
        ],
        [
          "`:is(.card, #app) p`",
          "1-0-1",
          "`:is()` does the same, so the ID cost applies to cards too"
        ],
        [
          "`:where(.card, #app) p`",
          "0-0-1",
          "`:where()` always contributes zero"
        ],
        [
          "`style` attribute",
          "n/a",
          "Not a selector. Compared earlier, and it beats every author rule that is not important"
        ]
      ],
      "caption": "Specificity of common selectors. Count once, write it in a comment, move on."
    },
    {
      "t": "p",
      "x": "`:is()`, `:not()` and `:has()` all inherit the weight of their heaviest argument, which makes `:is(#app, .card)` an expensive way to write `.card`. Split the heavy case into its own rule instead. CSS nesting behaves like `:is()` too, so a nested `& .title` inside a block whose selector list contains an ID carries that ID's weight. That one surprises people who moved to nesting expecting it to be purely cosmetic."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Zero-weight reset: a single class can override it */\n:where(ul, ol) { margin: 0; padding: 0; }              /* 0-0-0 */\n\n/* Scoped, without paying for the element type */\n.prose :where(h2, h3) { margin-block-start: 1.5em; }   /* 0-1-0 */\n\n/* Same result, heavier: this one beats a plain .heading rule */\n.prose h2 { margin-block-start: 1.5em; }               /* 0-1-1 */"
    },
    {
      "t": "h2",
      "x": "Cascade layers change which rule wins"
    },
    {
      "t": "p",
      "x": "Layers exist so you can stop fighting third-party CSS with specificity. Declare the order once at the top of your entry stylesheet. The first appearance of a layer name fixes its position, whatever order the files later load in."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Layer statements may precede @import. The order is fixed here. */\n@layer reset, vendor, components, utilities;\n\n@import url(\"bootstrap.css\") layer(vendor);\n\n@layer components {\n  #app .card .title { color: #111; }   /* 1-2-0 */\n}\n\n@layer utilities {\n  .text-muted { color: #666; }         /* 0-1-0, and it wins */\n}"
    },
    {
      "t": "p",
      "x": "The utility wins because its layer is later. Specificity is never consulted, because the layer comparison already separated the two declarations. This is the behavior you want from a utility layer, and the behavior that will baffle you for twenty minutes the first time you meet it in someone else's codebase."
    },
    {
      "t": "p",
      "x": "Anything not inside a layer is treated as if it sat in a final, highest-priority layer. So a stray unlayered `p { color: red }` beats every layered rule you have, however specific those are. If you adopt layers, move all of your own CSS into one, or a half-finished migration will hand you the worst of both systems."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "!important reverses layer order",
      "x": "For important author declarations the layer precedence flips: the earliest layer wins, and unlayered important styles become the weakest of all. An `!important` in your `reset` layer will therefore beat an `!important` in `utilities`. This is deliberate, and it means `!important` inside a layered architecture does roughly the opposite of what you expect."
    },
    {
      "t": "p",
      "x": "Cascade layers shipped across the major engines in the first half of 2022 (Chrome 99, Firefox 97, Safari 15.4). Check your own support matrix and analytics before relying on them, particularly if you ship into embedded webviews. `@scope`, which inserts a proximity step between layers and specificity, is newer and support for it is still uneven, so verify it on caniuse rather than taking a tutorial's word for it."
    },
    {
      "t": "h2",
      "x": "When !important is the right answer"
    },
    {
      "t": "p",
      "x": "The advice to never use it is too strong. There are cases where it is the correct tool, and a few where it is the only tool."
    },
    {
      "t": "ul",
      "items": [
        "**Overriding inline styles set by a third-party script.** A widget that rewrites `style=\"display:block\"` on every render cannot be beaten by any selector. An `!important` author declaration can beat it.",
        "**Print stylesheets.** Forcing `background: #fff !important` for print is pragmatic, and the blast radius is one media query.",
        "**User stylesheets and accessibility overrides.** Important user declarations beat important author declarations by design. That ordering exists to protect readers from you.",
        "**A genuine last-resort utility.** If a single class must always win, `!important` states that intent more honestly than a selector padded out to `0-4-0`."
      ]
    },
    {
      "t": "p",
      "x": "What makes it harmful is not the keyword, it is reaching for it to win a fight you could have ended structurally. Once two important declarations collide, the tiebreak falls back to layers (reversed), then specificity, then source order, and you are debugging the same problem one level deeper with fewer tools. Try `revert-layer`, a layer boundary, or a lower-specificity rewrite first."
    },
    {
      "t": "h2",
      "x": "Finding the winning declaration in DevTools"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Read the Styles pane top to bottom",
          "x": "Rules appear in cascade order, strongest first. A struck-through property lost. Hover the icon beside an inactive declaration and Chrome explains why, for example that the element is not a flex container."
        },
        {
          "title": "Separate 'lost' from 'never parsed'",
          "x": "A strikethrough means the cascade rejected it. A warning triangle means the parser did. Only the first of those is a specificity question."
        },
        {
          "title": "Use the Computed pane, not the Styles pane",
          "x": "Filter for the property, then expand it. You get every declaration that set it, winner first, each linked to its source line. That answers 'what beat me' directly instead of by inspection.",
          "code": "/* The same answer from the console, when the pane is noisy: */\ngetComputedStyle($0).getPropertyValue('margin-top');"
        },
        {
          "title": "Force the state you cannot click into",
          "x": "The `:hov` toggle holds `:hover`, `:focus-visible` and `:active`. The `.cls` button adds a class without touching the DOM. Both beat editing markup to reproduce a hover bug."
        },
        {
          "title": "Check inheritance last",
          "x": "If no rule targets your element, scroll down to the 'Inherited from' sections. A value arriving from three ancestors up will not yield to a selector written against the child's parent."
        }
      ]
    },
    {
      "t": "h2",
      "x": "Keeping specificity low on purpose"
    },
    {
      "t": "p",
      "x": "Specificity wars are a design problem, not a knowledge problem. Teams that do not have them tend to follow a few rules."
    },
    {
      "t": "ul",
      "items": [
        "Style with classes. Keep IDs for fragment links, label targets and JavaScript hooks, where an ID is genuinely the right identifier for an element.",
        "Keep selectors one class deep where you can. `.card-title` is easier to override than `.card .title`, and it survives the markup being restructured.",
        "Wrap resets and normalizers in `:where()` so anything can override them without thought.",
        "Put third-party CSS in an early layer and your own work in later ones. That removes the entire category of fight.",
        "Write the `A-B-C` count in a comment beside any selector above `0-2-0`. If you cannot justify the number, simplify the selector."
      ]
    },
    {
      "t": "p",
      "x": "None of this is free. Layers add indirection, and a new contributor needs the order explained before they can predict anything. Flat single-class selectors push the complexity into naming, which is its own long argument. The trade is usually still worth making, because the failure mode of the alternative is an `!important` arms race that nobody can unwind later."
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox",
          "desc": "Which layout system fits the problem, and where each one quietly fails.",
          "href": "/guides/css-grid-vs-flexbox/",
          "eyebrow": "Guides"
        },
        {
          "title": "React useState not updating",
          "desc": "Five causes, including the stale closure that makes state look one render behind.",
          "href": "/guides/react-usestate-not-updating/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "Diagnose and fix CORS errors",
          "desc": "Read the browser's message properly, then fix it on the server where it belongs.",
          "href": "/guides/fix-cors-errors/",
          "eyebrow": "Troubleshooting"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my CSS not applying even though the selector looks right?",
          "a": "Check that it matches before you check its weight. `document.querySelectorAll('your selector').length` returning `0` means the element does not have the class or the structure you assumed. If it does match, look for a struck-through declaration in DevTools, which lost the cascade, or a warning triangle, which means the value never parsed."
        },
        {
          "q": "Does !important always win?",
          "a": "No. Important user agent and important user declarations both beat important author declarations, and an in-progress CSS transition beats all of them. Among important author declarations, cascade layer order applies in reverse, so an `!important` in an early layer beats one in a later layer."
        },
        {
          "q": "How do I override an ID selector without using !important?",
          "a": "Three options, in order of preference. Put your rule in a later cascade layer, which skips the specificity comparison entirely. Change the offending rule to use a class. Or repeat your class to raise the count, as in `.title.title.title`, which is ugly but at least honest about what it is doing."
        },
        {
          "q": "Do cascade layers override specificity?",
          "a": "Yes, for normal declarations. Layer order is compared before specificity, so a `0-1-0` rule in a later layer beats a `1-2-0` rule in an earlier one. Unlayered styles count as the last and strongest layer, which is why one stray rule outside your layers can beat all of them."
        },
        {
          "q": "What is the specificity of :is(), :where() and :has()?",
          "a": "`:where()` is always zero. `:is()`, `:not()` and `:has()` take the specificity of their most specific argument, so `:is(.card, #app)` costs a full ID even when it matches a card. CSS nesting follows the `:is()` rule, so nested selectors can weigh more than they look."
        },
        {
          "q": "Why does my rule lose to an inline style?",
          "a": "Inline styles are compared at an earlier step than specificity, so no selector can outrank them within the same origin and importance bucket. Adding `!important` to your author rule moves it into a higher bucket and does beat a non-important inline style. That is the main legitimate reason to use the keyword against third-party widgets."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-16",
  "updated": "2026-12-16",
  "author": "jackson",
  "related": [
    "/tools/cloud-cost-calculator/",
    "/tools/color-contrast-checker/",
    "/tools/cron-expression-generator/"
  ]
};
