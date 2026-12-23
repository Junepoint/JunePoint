module.exports = {
  "slug": "css-specificity-explained",
  "title": "CSS Specificity: Why Your Rule Is Not Applying",
  "h1": "Why your CSS rule is not applying",
  "eyebrow": "Guides",
  "description": "Your CSS rule is not applying. Work through selector matching, invalid declarations, specificity, cascade layers and !important in the order the browser does.",
  "standfirst": "Specificity is only one of the six things the browser compares, and it is not the first. Here is the order it actually uses, and how to find which step is beating you.",
  "keywords": [
    "css specificity",
    "css rule not applying",
    "cascade layers",
    "css important override",
    "specificity calculation"
  ],
  "cardDesc": "Selector matching, invalid declarations, specificity, layers and !important, checked in the order the browser does.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Before blaming specificity, confirm the rule matches and parsed. A single invalid value drops that declaration silently, and a malformed selector drops the whole block.",
        "Specificity is three numbers compared left to right: ID, then class/attribute/pseudo-class, then type/pseudo-element. The columns never carry. Two hundred classes still lose to one `#id`.",
        "Specificity is step five of six. Origin and importance, shadow context, and the inline `style` attribute are all compared before it, and cascade layers come between inline styles and specificity.",
        "Inside a cascade layer, specificity only decides fights against other rules in the same layer. A weak selector in a later layer beats a strong one in an earlier layer.",
        "`!important` reverses layer order. The *earliest* layer wins, and layered important declarations beat unlayered ones, which is the opposite of normal behaviour.",
        "`:where()` has zero specificity and is the cleanest fix for a selector that is too strong. `:is()` and `:not()` take the specificity of their most specific argument instead."
      ]
    },
    {
      "t": "p",
      "x": "Open DevTools and look at the Styles pane. If your declaration is there with a line through it, the cascade beat you and specificity or layers is the likely cause. If the rule is not listed at all, the selector did not match. If the rule is listed but your one property is missing while its siblings survived, the value was invalid and the parser discarded it. Those three symptoms have almost nothing in common, and people spend hours adding `!important` to a problem in the second category."
    },
    {
      "t": "h2",
      "x": "First: does the rule match, and did it parse?"
    },
    {
      "t": "p",
      "x": "CSS fails quietly by design. The error recovery rules in the spec say an unknown property or an unparseable value is thrown away as if it were never written, so there is no console warning and no red squiggle unless your editor catches it. That is a feature for forward compatibility. It is miserable for debugging."
    },
    {
      "t": "code",
      "lang": "css",
      "x": ".card {\n  color: red;\n  margin: 10;          /* dropped: a non-zero length needs a unit */\n  padding: 1rem;\n  width: calc(100% -2rem);  /* dropped: calc() needs spaces around the minus */\n  grid-template-colums: 1fr; /* dropped: typo in the property name */\n}"
    },
    {
      "t": "p",
      "x": "Three of those five declarations never reach the element, and the other two apply normally. The rule looks healthy in your editor. A missing closing brace is worse: the parser keeps consuming until it finds one, so a single typo can swallow every rule after it in the file. If a whole section of your stylesheet stopped working at once, look upward from the first broken rule rather than at the rule itself."
    },
    {
      "t": "p",
      "x": "Then check matching. A selector can be perfectly valid and still select nothing. Common causes include a class that is applied conditionally and currently is not, a descendant combinator where the element is actually a sibling, a `:has()` or `:nth-child()` that is off by one, and a stylesheet that is cached or never loaded. Build tooling adds its own layer of this. CSS Modules hashes `.button` into `.button_a7f3c`, so a hand-written `.button` selector in a global file will never match the hashed element."
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Two checks that cost ten seconds",
      "x": "In the console, run `document.querySelectorAll('your selector').length`. Zero means the selector is the problem and specificity is irrelevant. Then select the element and read the Computed pane: it shows the winning value and lets you expand each property to see every declaration that was considered, in priority order, including ones the Styles pane groups elsewhere."
    },
    {
      "t": "h2",
      "x": "How specificity is actually counted"
    },
    {
      "t": "p",
      "x": "Specificity is a tuple of three counts, usually written `(A, B, C)`. `A` counts ID selectors. `B` counts classes, attribute selectors and pseudo-classes. `C` counts element types and pseudo-elements. Universal selectors and combinators contribute nothing. The comparison runs left to right and stops at the first difference, which is the detail that trips people up: the columns are independent, not digits in a base-10 number. There is no quantity of classes that adds up to an ID."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/*                          A  B  C  */\n*                        /* 0  0  0 */\nli                       /* 0  0  1 */\nul li                    /* 0  0  2 */\nli::marker               /* 0  0  2 */  /* pseudo-element counts as C */\n.nav                     /* 0  1  0 */\n[data-open=\"true\"]       /* 0  1  0 */\na:hover                  /* 0  1  1 */\n.nav .item a             /* 0  2  1 */\n#header                  /* 1  0  0 */\n#header .nav li          /* 1  1  1 */\n\n/* The functional pseudo-classes behave differently from each other */\n:where(#header) a        /* 0  0  1 */  /* :where() is always zero */\n:is(#header, .nav) a     /* 1  0  1 */  /* takes the strongest argument */\n:not(.a, #b)             /* 1  0  0 */  /* same rule as :is() */"
    },
    {
      "t": "p",
      "x": "Note what `:is()` and `:not()` do. They are scored by their most specific argument, even when the element matched on a much weaker one. Writing `:is(#modal, .panel) .title` to save typing gives every match the weight of an ID selector, including the `.panel` case. That is a frequent and invisible source of escalation in a growing codebase."
    },
    {
      "t": "p",
      "x": "Here is the classic defeat, and it is worth recognising by shape:"
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* layout.css */\n#sidebar a { color: #555; }      /* (1,0,1) */\n\n/* components.css, loaded afterwards */\n.link-primary { color: #06c; }   /* (0,1,0) -> loses everywhere inside #sidebar */"
    },
    {
      "t": "p",
      "x": "The component is written to be reusable and then fails in exactly one region of the page. The instinct is `.link-primary { color: #06c !important; }`. The better fix is to stop the first rule from being heavy in the first place: `:where(#sidebar) a { color: #555; }` scores `(0,0,1)`, which any class-based component can override, and the selector still matches the same elements. Rewriting the strong rule is almost always cheaper long term than escalating every rule that has to fight it."
    },
    {
      "t": "h2",
      "x": "Specificity is step five of six"
    },
    {
      "t": "p",
      "x": "The cascade sorts competing declarations through a sequence of tests, and specificity sits near the end. Everything above it in the list wins outright, no matter how lopsided the selectors are."
    },
    {
      "t": "table",
      "head": [
        "Step",
        "What is compared",
        "Practical consequence"
      ],
      "rows": [
        [
          "1. Origin and importance",
          "Browser default, user stylesheet, author stylesheet, plus whether the declaration is `!important`",
          "An `!important` author declaration beats a normal inline style, because importance is settled before anything about where the style lives"
        ],
        [
          "2. Context",
          "Shadow tree against the outer document",
          "Outer-page styles do not reach into a shadow root at all unless the part is exposed with `::part()` or a custom property"
        ],
        [
          "3. Element-attached styles",
          "The inline `style` attribute",
          "An inline style beats every normal author rule in every layer, regardless of selector weight"
        ],
        [
          "4. Cascade layer",
          "Which `@layer` the declaration is in, with unlayered styles treated as last",
          "A `(0,0,1)` rule in a later layer beats a `(1,1,1)` rule in an earlier one"
        ],
        [
          "5. Specificity",
          "The `(A, B, C)` tuple",
          "Only decides fights between declarations that tied on every step above"
        ],
        [
          "6. Order of appearance",
          "Which declaration came last in document order",
          "The tiebreaker people rely on without naming it, and the reason import order in your bundle matters"
        ]
      ],
      "caption": "Cascade sorting order, simplified. `@scope` adds a scope-proximity tiebreaker between steps 5 and 6 where it is supported."
    },
    {
      "t": "p",
      "x": "Within step one, the full priority order runs: CSS transitions, then `!important` browser defaults, then `!important` user styles, then `!important` author styles, then CSS animations, then normal author styles, then normal user styles, then normal browser defaults. Two things in that list surprise people. An in-flight transition outranks an `!important` declaration, which is why a hover colour can appear to ignore your override mid-animation. And animation declarations sit above normal author rules, so a running `@keyframes` will hold a property against any ordinary rule you write."
    },
    {
      "t": "h2",
      "x": "Cascade layers, and the part that reverses"
    },
    {
      "t": "p",
      "x": "`@layer` lets you set precedence explicitly instead of inferring it from selector weight. Declare the order once, at the top, and the names are ranked from that moment regardless of where the blocks are actually written. Later layers win. Anything outside a layer wins over everything inside one."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Declare the order up front. Later layers win. */\n@layer reset, base, components, utilities;\n\n/* Third-party CSS can be dropped into a layer on import */\n@import url(\"normalize.css\") layer(reset);\n\n@layer base {\n  #sidebar a { color: #555; }      /* (1,0,1), but in an early layer */\n}\n\n@layer components {\n  .link-primary { color: #06c; }   /* (0,1,0) and it wins */\n}\n\n/* Unlayered. Beats every layer above, at any specificity. */\n.debug-outline { outline: 2px solid red; }"
    },
    {
      "t": "p",
      "x": "This is the main reason a rule that should obviously win does not. You check both selectors, you confirm yours is more specific, and it still loses, because the comparison never reached specificity. DevTools shows the layer name above each rule group in the Styles pane, so the answer is visible once you know to look for it."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "!important inverts the layer ordering",
      "x": "For `!important` declarations, layer precedence runs backwards: the earliest layer wins, and layered important declarations beat unlayered ones. So `@layer reset` containing `color: red !important` defeats `@layer utilities` containing `color: blue !important`, and both defeat an unlayered `color: green !important`. The logic is consistent, in that whoever is least able to override normally gets the strongest important, but it reads as backwards the first time you hit it."
    },
    {
      "t": "p",
      "x": "Layers have been supported in Chrome, Edge, Firefox and Safari since 2022. Check your own browser-support baseline before shipping, particularly if you support embedded webviews. `@scope`, which adds a proximity tiebreaker so the nearest matching ancestor wins, arrived later: Chromium shipped it in late 2023 and Safari during 2024, with Firefox following. Verify current support for your targets rather than taking those dates as a guarantee."
    },
    {
      "t": "h2",
      "x": "What !important is for, and what it costs"
    },
    {
      "t": "p",
      "x": "`!important` moves a declaration into a higher importance band, which is settled at step one of the cascade. It does not raise specificity. Two `!important` declarations still fight each other with the normal rules, in reverse layer order, and whoever wins is now very hard to override by any means short of another `!important` with better standing."
    },
    {
      "t": "p",
      "x": "There are legitimate uses. Utility classes that must win by contract, print stylesheets, accessibility overrides such as forced `prefers-reduced-motion` behaviour, and overriding a third-party widget whose styles you cannot edit are all reasonable. Tailwind historically shipped an `!important` option for exactly the third-party case. The cost is that it collapses the whole cascade for that property into a single flat tier, and the next person needing to change it has no gentle option left."
    },
    {
      "t": "ul",
      "items": [
        "**Try a layer first.** Putting vendor CSS in an early layer removes the fight entirely, and your own unlayered or later-layer rules win without escalation.",
        "**Try `:where()` on the heavy selector.** Zero specificity, same matching behaviour, no change to the markup.",
        "**Reach for `revert-layer`.** It rolls a property back to the value it would have had from lower-priority layers, which is more precise than restating a value you had to guess at.",
        "**If you must use it, scope it narrowly.** One property on one class, not a block of twenty declarations.",
        "**Never add it to a custom property definition casually.** `--color: red !important` makes the variable itself unoverridable, and `var()` consumers inherit the problem in a way that is hard to trace."
      ]
    },
    {
      "t": "h2",
      "x": "Causes that are not the cascade at all"
    },
    {
      "t": "p",
      "x": "A good share of \"my CSS is not applying\" reports are not cascade problems. The declaration won, and the browser is ignoring it for an unrelated reason."
    },
    {
      "t": "ol",
      "items": [
        "**The property does not apply to that display type.** `width`, `height` and vertical `margin` do nothing on a non-replaced inline element. Set `display: inline-block` or `block` first.",
        "**An inherited value is losing to a direct match.** Inheritance is the weakest thing in CSS. Setting `color` on `.card` will not affect a descendant `<a>`, because the browser default stylesheet matches that anchor directly, and any direct match beats an inherited value no matter how specific the ancestor rule was.",
        "**A shorthand later in the file reset it.** `background: #fff` after `background-color: red` wipes the colour, because a shorthand sets every longhand it covers, including the ones you left out. Same story with `font`, `grid` and `border`.",
        "**The media query never matched.** A `min-width` breakpoint on a page without a viewport meta tag, or a `prefers-color-scheme` branch under the wrong system setting.",
        "**A parent is clipping, transforming or containing.** `overflow: hidden`, a `transform` creating a new containing block, or `contain: paint` can make a correctly applied style invisible rather than absent.",
        "**JavaScript is writing inline styles.** Animation libraries and some component frameworks set `element.style` directly, which puts them at step three and above every rule you wrote. The Styles pane shows these in an `element.style` block at the very top."
      ]
    },
    {
      "t": "p",
      "x": "The last one has a sibling in React specifically: the style is correct and the class never changes, because the state update did not do what you expected. That is a different problem with the same symptom, and it is covered in [React useState not updating](/guides/react-usestate-not-updating/)."
    },
    {
      "t": "h2",
      "x": "A short debugging order"
    },
    {
      "t": "p",
      "x": "Work down this list and stop at the first hit. It takes a couple of minutes and it beats guessing."
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Confirm the element matches",
          "x": "Run the selector in the console. Zero results means nothing downstream matters.",
          "code": "document.querySelectorAll('.nav .link-primary').length"
        },
        {
          "title": "Look for the rule in the Styles pane",
          "x": "Present and struck through means the cascade beat you. Absent means a matching or loading problem. Present with one declaration missing means the value was invalid."
        },
        {
          "title": "Read the layer label",
          "x": "DevTools prints the layer name on each rule group. If the winner is in a later layer, specificity was never consulted."
        },
        {
          "title": "Check for inline styles and animations",
          "x": "An `element.style` block at the top of the pane, or a running transition or keyframe animation, outranks your rule by origin rather than by weight."
        },
        {
          "title": "Only now compare specificity",
          "x": "Count the tuples by hand or hover the selector in DevTools, which shows the computed specificity. If yours is genuinely lower, raise it by one step rather than jumping to `!important`."
        },
        {
          "title": "Fix the cause, not the symptom",
          "x": "If you keep losing to the same ID selector, wrap it in `:where()` or move it into an early layer once. That removes a whole class of future bugs instead of one instance."
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my CSS not working even with !important?",
          "a": "Usually because something else is also `!important` and has better standing, or because the problem was never specificity. Check three things in order: whether the selector matches at all, whether the declaration parsed (an invalid value is discarded silently), and whether a competing `!important` sits in an earlier cascade layer. Layer order reverses for important declarations, so an `!important` rule in your reset layer beats one in your utilities layer. An in-flight CSS transition also outranks `!important`, which explains overrides that only fail during a hover."
        },
        {
          "q": "Does an ID really beat ten classes in CSS?",
          "a": "Yes, and it beats a thousand. Specificity is a tuple of three independent counts compared left to right, not a number in base 10 or base 256. The ID column is checked first, and the comparison stops as soon as one column differs, so `#x` at `(1,0,0)` defeats any selector with zero IDs regardless of how many classes it stacks. Old browsers had overflow bugs around 256 selectors in a column; modern engines do not."
        },
        {
          "query": "",
          "q": "How do I override a third-party stylesheet without !important?",
          "a": "Import it into a cascade layer: `@import url(\"vendor.css\") layer(vendor)`. Declare that layer early, and every unlayered rule you write beats it at any specificity, because layer precedence is compared before specificity. If you cannot control the import, the alternatives are wrapping your own heavy selectors in `:where()` to stop them escalating, or using `revert-layer` to roll a property back. `!important` remains a reasonable last resort for a widget you genuinely cannot reach."
        },
        {
          "q": "What order do cascade layers apply in?",
          "a": "Later layers win for normal declarations, and anything unlayered wins over every layer. The order is fixed by the first `@layer` statement that names them, usually a single line at the top of your entry stylesheet, not by where the blocks appear. For `!important` declarations the order inverts: the earliest layer wins, and layered important beats unlayered important."
        },
        {
          "q": "Why does :where() have zero specificity?",
          "a": "That is its entire purpose. `:where()` exists so you can match elements without adding weight, which makes defaults and resets overridable by ordinary class selectors. `:is()` matches identically but is scored by its most specific argument, so `:is(#modal, .panel) p` carries ID-level weight for both branches. Pick `:where()` for anything you expect a component to override, and `:is()` only when you actually want the weight."
        },
        {
          "q": "Why is my CSS crossed out in DevTools?",
          "a": "A struck-through declaration lost the cascade to another declaration for the same property, which DevTools normally lists above it. Hover the winner to see its specificity and layer. A struck-through declaration with a warning triangle next to it is different: that one was invalid and discarded at parse time, so the problem is the property name or the value, not the selector."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox",
          "desc": "Choosing a layout model, and the cases where the answer is genuinely either.",
          "href": "/guides/css-grid-vs-flexbox/",
          "eyebrow": "Guides"
        },
        {
          "title": "Color Contrast Checker",
          "desc": "Check a foreground and background pair against WCAG AA and AAA thresholds.",
          "href": "/tools/color-contrast-checker/",
          "eyebrow": "Tools"
        },
        {
          "title": "React useState not updating",
          "desc": "When the style is right but the class never changes, the bug is in state.",
          "href": "/guides/react-usestate-not-updating/",
          "eyebrow": "Troubleshooting"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-23",
  "updated": "2026-12-23",
  "author": "jackson",
  "related": []
};
