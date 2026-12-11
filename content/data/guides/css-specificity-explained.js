module.exports = {
  "slug": "css-specificity-explained",
  "title": "Why Your CSS Rule Is Not Applying",
  "h1": "Why your CSS rule is not applying",
  "eyebrow": "CSS",
  "description": "Specificity, cascade layers, !important and silently dropped declarations: how to work out which CSS rule won, and why yours lost.",
  "standfirst": "Most \"CSS not working\" bugs are one of four things: the selector never matched, another declaration outranked it, the whole declaration was thrown away as invalid, or a cascade layer reordered everything. Here is how to tell them apart.",
  "keywords": [
    "css specificity",
    "css not applying",
    "cascade layers",
    "css important",
    "specificity calculator"
  ],
  "cardDesc": "Work out which rule won: specificity counting, cascade layers, !important and silently dropped declarations.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Open the element in DevTools first. A declaration with a line through it lost the cascade. A rule that does not appear at all never matched, which is a completely different bug.",
        "Specificity is three numbers compared left to right: IDs, then classes/attributes/pseudo-classes, then element types/pseudo-elements. Eleven classes still lose to one ID.",
        "Specificity is only the fifth tie-breaker. Origin and importance, shadow context, inline styles and cascade layers are all decided before it.",
        "A **normal** declaration outside any `@layer` beats every layered declaration, however specific the layered selector is. For `!important` declarations that order flips.",
        "`width: 100` with no unit, or `var(--x)` resolving to garbage, does not fall back to your earlier declaration. It is discarded or reset instead."
      ]
    },
    {
      "t": "h2",
      "x": "Before you blame the cascade: does the selector match?"
    },
    {
      "t": "p",
      "x": "**If the rule is not listed in the Styles pane for that element, specificity is irrelevant.** The selector simply did not match, and no amount of `!important` will help."
    },
    {
      "t": "p",
      "x": "Inspect the element, then look at the Styles pane in Chrome, Firefox or Safari DevTools. Every rule whose selector matched that element is listed there, strongest first, including the ones that lost. Rules that did not match are absent. That single distinction splits the problem in half, and it takes about three seconds."
    },
    {
      "t": "p",
      "x": "Common reasons a selector never matches: the class is on the wrong node (a wrapper instead of the child), a framework renamed it during the build, the markup is generated after the stylesheet expected it, the rule is inside an `@media` or `@supports` block that is false right now, or there is a typo one level up in the selector chain. Descendant combinators are also easy to get wrong. `.card > .title` requires a direct child, so an extra wrapper `div` breaks it silently."
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Use the Computed tab",
      "x": "In Chrome and Firefox DevTools the Computed panel lets you expand any property and see exactly which rule supplied the winning value, with a link to the source line. When you have no idea where a colour is coming from, that is faster than reading the Styles pane top to bottom."
    },
    {
      "t": "h2",
      "x": "How specificity is actually counted"
    },
    {
      "t": "p",
      "x": "A selector's specificity is a triple, often written `(A, B, C)`. `A` counts ID selectors. `B` counts classes, attribute selectors and pseudo-classes. `C` counts element type selectors and pseudo-elements. Comparison is component-wise from the left, and there is no carrying: `(0, 11, 0)` loses to `(1, 0, 0)` because the ID column is checked first and wins outright."
    },
    {
      "t": "table",
      "head": [
        "Selector",
        "Specificity",
        "Notes"
      ],
      "rows": [
        [
          "`*`",
          "0, 0, 0",
          "The universal selector and combinators (`>`, `+`, `~`, whitespace) add nothing."
        ],
        [
          "`li`",
          "0, 0, 1",
          "A type selector."
        ],
        [
          "`li::before`",
          "0, 0, 2",
          "Pseudo-elements count in the type column."
        ],
        [
          "`.card`",
          "0, 1, 0",
          "Class."
        ],
        [
          "`[type=\"text\"]`",
          "0, 1, 0",
          "Attribute selectors count as a class."
        ],
        [
          "`:hover`",
          "0, 1, 0",
          "Regular pseudo-classes count as a class."
        ],
        [
          "`[id=\"main\"]`",
          "0, 1, 0",
          "Targeting the id as an attribute keeps it out of the ID column."
        ],
        [
          "`#main`",
          "1, 0, 0",
          "One ID beats any number of classes."
        ],
        [
          "`#main .card li`",
          "1, 1, 1",
          "Each part contributes to its own column."
        ],
        [
          "`:is(.card, #main)`",
          "1, 0, 0",
          "`:is()`, `:not()` and `:has()` take the specificity of their most specific argument."
        ],
        [
          "`:where(.card, #main)`",
          "0, 0, 0",
          "`:where()` always contributes zero. Useful for defaults you want easy to override."
        ]
      ],
      "caption": "Specificity is (IDs, classes/attributes/pseudo-classes, types/pseudo-elements)."
    },
    {
      "t": "p",
      "x": "Two rules with identical specificity are resolved by source order: the later one wins. This is where bundlers cause trouble. If two CSS files both define `.button { padding: ... }` at `(0, 1, 0)`, the winner depends entirely on which file your bundler concatenated last, which can change when an import moves."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* (0, 1, 0) */\n.button { background: teal; }\n\n/* (0, 2, 0) wins over both of the .button rules */\n.theme-dark .button { background: black; }\n\n/* (0, 1, 0) again, but later in the file, so it beats the first rule */\n.button { background: rebeccapurple; }\n\n/* (0, 0, 1). Loses to every rule above, even though it is last. */\nbutton { background: red; }"
    },
    {
      "t": "h2",
      "x": "Specificity is only the fifth tie-breaker"
    },
    {
      "t": "p",
      "x": "The cascade applies its criteria in a fixed order and stops as soon as one of them produces a winner. Specificity sits near the bottom of that list, which is why a very specific selector sometimes still loses."
    },
    {
      "t": "ol",
      "items": [
        "**Origin and importance.** Browser default styles, user styles and your author styles are ranked, and `!important` inverts parts of that ranking.",
        "**Context.** Declarations from outside a shadow tree and from inside it are ranked against each other before anything else about the selectors is considered.",
        "**Element-attached styles.** A `style=\"...\"` attribute beats every normal author rule, regardless of selector.",
        "**Cascade layers.** Layer position decides the winner before specificity is even looked at.",
        "**Specificity.** The three numbers above.",
        "**Order of appearance.** Last one wins."
      ]
    },
    {
      "t": "p",
      "x": "Two extra participants sit outside the selector world entirely. Running CSS animations override normal author declarations while they are active, and running transitions override almost everything, including `!important` author styles, for the duration of the transition. If a value looks correct in DevTools but renders wrong for a fraction of a second, suspect a transition."
    },
    {
      "t": "p",
      "x": "The full importance ranking, weakest to strongest, is: browser normal, user normal, author normal, animations, author `!important`, user `!important`, browser `!important`, transitions. The two surprises there are worth remembering. A user stylesheet with `!important` can override your `!important`, by design, because accessibility overrides should win. And browser `!important` rules sit above both, which is why you cannot style certain internals of native form controls out of existence."
    },
    {
      "t": "h2",
      "x": "Cascade layers, and why your reset keeps winning"
    },
    {
      "t": "p",
      "x": "`@layer` gives you explicit priority ordering that ignores specificity. You declare the order once, then anything in a later layer beats anything in an earlier layer, even a bare type selector beating an ID."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Declare the order first. Later layers win. */\n@layer reset, base, components, utilities;\n\n@layer components {\n  #sidebar .card h2 { color: teal; }   /* (1, 1, 1) */\n}\n\n@layer utilities {\n  .text-red { color: crimson; }        /* (0, 1, 0) but a later layer, so it wins */\n}\n\n/* No layer at all. Beats every normal declaration in every layer. */\nh2 { color: black; }"
    },
    {
      "t": "p",
      "x": "That last rule is the part that catches people. **Unlayered normal declarations are treated as the final, highest-priority layer.** So if you adopt a framework that puts its styles in layers and you write plain unlayered CSS, your CSS wins easily. That is usually convenient. It also means that moving your own styles into a layer can suddenly make them lose to code they used to beat, which looks like a mysterious regression."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "The important ordering is reversed",
      "x": "For `!important` declarations, layer order flips: the *earliest* layer wins, and unlayered `!important` declarations become the weakest of all. An `!important` in your `reset` layer will therefore beat an `!important` in `utilities`. This is deliberate, so that low-level layers can lock values down, but it reads as backwards until you have hit it once."
    },
    {
      "t": "p",
      "x": "Layers have been supported in current versions of Chrome, Firefox and Safari since 2022, and Tailwind CSS v4 builds on them directly. Check the exact support floor for your project against caniuse before relying on them, since figures here are as of December 2026 and your browser baseline may differ."
    },
    {
      "t": "h2",
      "x": "Declarations that are dropped, not overridden"
    },
    {
      "t": "p",
      "x": "Sometimes nothing outranked your declaration. It was thrown away. CSS has no error console for this: an unparseable declaration is discarded silently and the parser moves to the next one."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Discarded at parse time: a length needs a unit. The browser keeps 50%. */\n.panel {\n  width: 50%;\n  width: 100;\n}\n\n/* Discarded: 'flex-wrap: nowrap' is not a valid value for display */\n.row { display: flex-wrap; }\n\n/* Shorthand resets what the longhand set, because it comes later */\n.box {\n  background-color: teal;\n  background: url(/noise.png);  /* background-color is now transparent */\n}"
    },
    {
      "t": "p",
      "x": "Custom properties behave differently again, and the difference matters. A `var()` substitution happens late, so the browser cannot discard the declaration at parse time and fall back to your previous one. Instead the property becomes invalid at computed-value time, which means it is set to its inherited value if the property inherits, or its initial value if it does not."
    },
    {
      "t": "code",
      "lang": "css",
      "x": ":root { --badge-color: nope; }\n\n.badge {\n  color: green;\n  color: var(--badge-color);  /* NOT green. Inherits the parent's color. */\n}\n\n/* The fallback only covers an undefined variable, not an invalid value */\n.badge-2 { color: var(--badge-color, green); }  /* still not green */"
    },
    {
      "t": "p",
      "x": "Two more non-cascade reasons a correct-looking declaration does nothing. The property may not apply to that element's display type, for example setting `width` on a non-replaced inline element, or `vertical-align` on a flex item. Or the element may be painting somewhere you are not looking: a `z-index` that does nothing because the element does not create a stacking context, or a `position: sticky` that never sticks because an ancestor has `overflow: hidden`."
    },
    {
      "t": "h2",
      "x": "A debugging order that works"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Confirm the rule matched",
          "x": "Inspect the element. If your selector is not in the Styles pane, fix the selector or the markup and stop here. Everything below assumes the rule matched and lost."
        },
        {
          "title": "Find the winner, not the loser",
          "x": "Expand the property in the Computed tab and follow the link to the rule that supplied the value. Guessing which rule won wastes more time than looking."
        },
        {
          "title": "Compare the two selectors honestly",
          "x": "Count the triple for both. DevTools shows specificity on hover in Chrome and Firefox. If the numbers are equal, it is source order, so check your build output rather than your source tree.",
          "code": "/* yours:   (0, 1, 0) */\n.title { font-weight: 400; }\n/* theirs:  (0, 2, 1) -> theirs wins */\n.card .title h2 { font-weight: 700; }"
        },
        {
          "title": "Check for a layer or an inline style",
          "x": "If the winner has lower specificity than yours, look for `@layer` around it, an `!important`, a `style` attribute on the element, or a running transition."
        },
        {
          "title": "Raise specificity deliberately, not blindly",
          "x": "Prefer a structural selector that describes real intent. `:is()` is handy for adding weight without lengthening the match, and repeating a class is a blunt but legible way to add one point.",
          "code": "/* (0, 2, 0) without changing what it matches */\n.title.title { font-weight: 400; }\n\n/* (0, 2, 0), reads better, matches the same elements */\n:is(.card) .title { font-weight: 400; }"
        },
        {
          "title": "Reach for !important last, and comment it",
          "x": "It is a legitimate tool for utility classes and for overriding third-party CSS you cannot edit. It is a trap in component styles, because the only way to beat it later is another `!important` with higher specificity."
        }
      ]
    },
    {
      "t": "h2",
      "x": "Keeping specificity low on purpose"
    },
    {
      "t": "p",
      "x": "Specificity fights are a design smell more than a syntax problem. A codebase where every override needs one more selector than the last one is a codebase slowly climbing a ladder it cannot get off."
    },
    {
      "t": "ul",
      "items": [
        "**Style with single classes where you can.** `(0, 1, 0)` for nearly everything leaves room above and below.",
        "**Avoid IDs in stylesheets.** If you need to target one, `[id=\"main\"]` keeps it in the class column at `(0, 1, 0)`.",
        "**Wrap defaults in `:where()`.** `:where(.prose) p { margin-block: 1em; }` contributes zero specificity, so any later single class overrides it cleanly.",
        "**Declare `@layer` order once, near the top.** An explicit `@layer reset, base, components, utilities;` line documents priority better than any comment.",
        "**Keep `!important` to one or two named zones,** such as utility classes and third-party overrides, and nowhere else.",
        "**Watch `:has()` and `:is()` arguments.** `:has(#main)` quietly costs you an ID. Firefox was the last major browser to ship `:has()`, in late 2023, so verify support if you target older versions."
      ]
    },
    {
      "t": "note",
      "kind": "info",
      "title": "One honest trade-off",
      "x": "Flat, low-specificity CSS is easy to override, which is the point, and also means accidental overrides are easier. Zero-specificity defaults via `:where()` will be beaten by any stray class a teammate adds. Layers trade that risk for an explicit ordering you have to maintain. Neither is free."
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox",
          "desc": "Choosing a layout module before you start fighting alignment bugs.",
          "href": "/guides/css-grid-vs-flexbox/",
          "eyebrow": "CSS"
        },
        {
          "title": "Color Contrast Checker",
          "desc": "Check a foreground and background pair against WCAG AA and AAA.",
          "href": "/tools/color-contrast-checker/",
          "eyebrow": "Tool"
        },
        {
          "title": "React useState Not Updating",
          "desc": "The other common \"my change is not showing up\" bug, on the JS side.",
          "href": "/guides/react-usestate-not-updating/",
          "eyebrow": "React"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my CSS not working even though the selector looks right?",
          "a": "Check whether the rule appears at all in the DevTools Styles pane for that element. If it is missing, the selector did not match, usually because of a wrapper element breaking a `>` combinator, a renamed class from the build, or a false `@media` condition. If it appears with a line through it, something outranked it and you need to compare specificity, layers and `!important`."
        },
        {
          "q": "Do 10 classes beat one ID in CSS?",
          "a": "No. Specificity is compared column by column from the left, with no carrying between columns, so `(0, 10, 0)` loses to `(1, 0, 0)`. The old \"ID is worth 100 points\" explanation gives the right answer for small selectors and the wrong answer once you have more than nine classes, which is why the triple notation is the better mental model."
        },
        {
          "q": "Is it ever okay to use !important?",
          "a": "Yes, in two places. Utility classes whose entire job is to win, and overrides of third-party CSS you cannot edit. Avoid it inside component styles, because the next person who needs to override that component has to escalate to another `!important` with higher specificity, and that ladder only goes up."
        },
        {
          "q": "How do I override a library's styles without !important?",
          "a": "Put the library in an early cascade layer and your own styles in a later one, or leave your styles unlayered. Unlayered normal declarations beat every layered normal declaration regardless of specificity, so a single class of yours can override a long library selector. If the library ships `!important` declarations, note that layer order reverses for those."
        },
        {
          "q": "Why does my unlayered CSS beat styles in a cascade layer?",
          "a": "Because that is specified behaviour: unlayered normal styles are treated as the last and highest-priority layer. This is what makes layers adoptable incrementally, since existing unlayered CSS keeps working. The flip side is that moving your own CSS into a layer can make it start losing to rules it previously beat."
        },
        {
          "q": "Why does an inline style win, and how do I override it?",
          "a": "A `style` attribute is checked before specificity and beats every normal author rule. An author `!important` declaration will override it, which is one of the few genuinely good uses of `!important`. Better, find whichever script or component is setting the attribute and fix it there, because inline styles set in JavaScript tend to be rewritten on the next render."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-11",
  "updated": "2026-12-11",
  "author": "jackson",
  "related": [
    "/tools/cloud-cost-calculator/",
    "/tools/color-contrast-checker/",
    "/tools/cron-expression-generator/"
  ]
};
