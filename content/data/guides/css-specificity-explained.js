module.exports = {
  "slug": "css-specificity-explained",
  "title": "Why Your CSS Rule Is Not Applying",
  "h1": "Specificity, cascade layers and !important",
  "eyebrow": "Guides",
  "description": "Specificity is three numbers and step five of six in the cascade. How to tell a selector that never matched from a declaration that lost, and fix each.",
  "standfirst": "A declaration can fail in two completely different ways, and the fix for one makes the other worse. Here is how to tell them apart in about thirty seconds.",
  "keywords": [
    "css specificity",
    "css rule not applying",
    "cascade layers",
    "css !important",
    "specificity calculator",
    "css cascade order"
  ],
  "cardDesc": "Read the specificity tuple, understand layer order, and find out why !important sometimes loses.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Most \"my CSS is not applying\" bugs are not specificity at all. Confirm the selector matches the element, then confirm the value parsed, then start counting.",
        "Specificity is three numbers, not one: IDs, then classes and attributes and pseudo-classes, then types and pseudo-elements. The columns never carry, so eleven classes still lose to one ID.",
        "The cascade resolves origin and importance, then context, then inline styles, then cascade layers, and only then specificity. A rule in a later layer beats a far more specific rule in an earlier one.",
        "`!important` reverses layer order. An important declaration in your *first* layer beats an important declaration in your last, and important unlayered styles lose to important layered ones.",
        "`:where()` costs nothing. `:is()`, `:not()` and `:has()` take the specificity of their most specific argument, even when a cheaper branch is the one that matched."
      ]
    },
    {
      "t": "p",
      "x": "Select the element in DevTools and look at the Styles pane. If your declaration is listed with a line through it, something beat it, and the rest of this page is about finding what. If your declaration is not listed at all, the selector never matched the element, and specificity has nothing to do with your problem. Two different bugs. Two different fixes. People lose afternoons to the first one while actually having the second."
    },
    {
      "t": "h2",
      "x": "First check: did the selector match anything?"
    },
    {
      "t": "p",
      "x": "Before you reason about priority, prove that the browser ever considered your rule. The console is faster than reading your own CSS, because it answers about the live DOM rather than about what you think the DOM contains."
    },
    {
      "t": "code",
      "lang": "js",
      "x": "// Select the element in the Elements panel first, then in the console:\n$0.matches('.card > .title')       // false => this selector never matched\ndocument.querySelectorAll('.card > .title').length   // 0 => matches nothing on the page\ngetComputedStyle($0).color         // the value that actually won\n$0.closest('[style]')              // an inline style on this element or an ancestor?\n\n// Is the property even inheritable from where you set it?\ngetComputedStyle($0.parentElement).color"
    },
    {
      "t": "p",
      "x": "A surprising share of failures die here. The child combinator was wrong because a wrapper div sits in between. The class is applied by a framework on a different element than the one you inspected. The rule lives in a stylesheet that was never imported, or in a CSS module whose class name got hashed to something else. In every one of those cases, adding `!important` does nothing, because there is no rule in the fight to begin with."
    },
    {
      "t": "p",
      "x": "The second check is parsing. Browsers discard a declaration with an invalid property name or an unparseable value at parse time, silently, and most DevTools mark it with a warning triangle rather than an error. `color: #ff00` and `width: 50 px` are not applied and are not overridden either. They simply do not exist by the time the cascade runs."
    },
    {
      "t": "h2",
      "x": "How specificity is actually counted"
    },
    {
      "t": "p",
      "x": "Specificity is a tuple of three integers, usually written as `0-1-0` or `(0,1,0)`. The first column counts ID selectors. The second counts classes, attribute selectors and pseudo-classes. The third counts type selectors and pseudo-elements. Compare the columns left to right and stop at the first difference."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* 0-1-0 : one class */\n.title { color: teal; }\n\n/* 0-2-1 : two classes, one type */\n.card .byline a { color: navy; }\n\n/* 0-3-0 : three classes on one element */\n.a.b.c { color: green; }\n\n/* 1-0-0 : a single ID beats all three of the above */\n#masthead { color: red; }"
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "The columns do not carry",
      "x": "`0-11-0` is not \"eleven\", and it does not become `1-1-0`. Any selector with one ID outranks any selector with no IDs, no matter how long. This is the single most common mistake in hand-rolled specificity math."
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
          "`*`, `>`, `+`, `~`, `&` nesting combinator",
          "0-0-0",
          "The universal selector and combinators contribute nothing on their own."
        ],
        [
          "`div`, `::before`",
          "0-0-1",
          "Type selectors and pseudo-elements sit in the third column."
        ],
        [
          "`.card`, `[href]`, `[type=\"text\"]`, `:hover`, `:nth-child(2)`",
          "0-1-0",
          "Classes, attribute selectors and regular pseudo-classes are all priced identically."
        ],
        [
          "`#masthead`",
          "1-0-0",
          "An ID selector. Also matches regardless of which attribute you used, if the element has that id."
        ],
        [
          "`:where(#app, .sidebar)`",
          "0-0-0",
          "Always zero, whatever is inside it."
        ],
        [
          "`:is(#app, .sidebar)`",
          "1-0-0",
          "Takes the most specific argument, even when the matching branch was the cheap one."
        ],
        [
          "`.btn:not(#ignore)`",
          "1-1-0",
          "`:not()` is priced like `:is()`."
        ],
        [
          "`.card:has(#hero)`",
          "1-1-0",
          "So is `:has()`."
        ],
        [
          "`style=\"color:red\"`",
          "not a selector",
          "Sorts above every normal author rule, below any author `!important`."
        ],
        [
          "SVG presentation attribute, e.g. `fill=\"red\"`",
          "0-0-0",
          "Loses to every author rule, including a bare `*`."
        ]
      ],
      "caption": "Specificity by selector type, written as ID column, class column, type column."
    },
    {
      "t": "h2",
      "x": "The functional pseudo-classes change the arithmetic"
    },
    {
      "t": "p",
      "x": "`:where()` exists purely to zero out specificity, and it is the cleanest tool CSS has for writing defaults that are easy to override. Library authors use it so consumers do not need an escalation war. The others behave the opposite way, which trips people up."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* 0-1-0 : :where() contributes nothing, so only .title counts */\n:where(#app, .sidebar) .title { color: teal; }\n\n/* 1-1-0 : :is() takes #app, its most specific argument */\n:is(#app, .sidebar) .title { color: navy; }\n\n/* 1-1-0 : and this is why the override below fails */\n.btn:not(#ignore) { color: red; }\n.btn.btn-primary  { color: white; }   /* 0-2-0, loses */"
    },
    {
      "t": "p",
      "x": "Read that last pair carefully. The author wrote `:not(#ignore)` as a small exclusion and accidentally priced the whole rule at ID level. Nothing about the markup suggests an ID is involved. The fix is `:not(:where(#ignore))`, which excludes the element without paying for it."
    },
    {
      "t": "h2",
      "x": "Specificity is step five, not step one"
    },
    {
      "t": "p",
      "x": "The cascade runs a sequence of tie-breakers, and specificity is near the end of it. If an earlier step decides the winner, specificity is never consulted. Roughly, from strongest signal to weakest:"
    },
    {
      "t": "ol",
      "items": [
        "**Origin and importance.** Transition declarations outrank everything, including `!important`. Then important user agent styles, important user styles, important author styles, then animation declarations, then normal author, normal user, normal user agent.",
        "**Context.** Shadow tree versus document tree, which matters once web components are involved.",
        "**Element-attached styles.** The `style` attribute, which sorts above author stylesheet rules of the same importance.",
        "**Cascade layers.** Later layers beat earlier layers for normal declarations, and the order reverses for important ones.",
        "**Specificity.** The three-column comparison above.",
        "**Order of appearance.** Last declaration in source order wins. In a bundle, \"source order\" means the order your build tool concatenated the files, which is not always the order you think."
      ]
    },
    {
      "t": "p",
      "x": "That last point deserves its own debugging habit. Two rules with identical selectors in different files produce a winner determined entirely by import order, and import order is often decided by a glob in a bundler config. If a style changes behaviour when you reorder imports, you have an order-of-appearance problem, not a specificity one."
    },
    {
      "t": "h2",
      "x": "Cascade layers reorder everything above specificity"
    },
    {
      "t": "p",
      "x": "`@layer` lets you declare priority buckets explicitly, and the declared order wins over specificity entirely. A `0-1-0` utility class in a late layer beats a `0-4-2` selector in an early layer. This is the point of the feature: you stop encoding priority in selector length."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Declare the order once, at the top. Later wins, for normal declarations. */\n@layer reset, vendor, components, utilities;\n\n/* Pull a third-party sheet into a layer you control */\n@import url(\"vendor.css\") layer(vendor);\n\n@layer components {\n  .card .byline .title { color: navy; }   /* 0-3-0 */\n}\n\n@layer utilities {\n  .text-teal { color: teal; }             /* 0-1-0, and it wins */\n}\n\n/* Not in any layer: beats every normal layered rule, whatever its specificity */\n.title { color: black; }"
    },
    {
      "t": "p",
      "x": "Unlayered styles are treated as the highest-priority layer for normal declarations. That is usually what you want during migration, because your existing stylesheet keeps working while vendor CSS goes into a layer underneath. It also means a stray unlayered rule can quietly outrank your entire utility layer, and the Styles pane will show your layered rule struck through with no obvious reason why."
    },
    {
      "t": "p",
      "x": "Cascade layers reached all four major engines during the first half of 2022, so as of December 2026 they are safe in current browsers. Check the usual support tables against whatever legacy targets your project still claims, because the fallback behaviour is bad: a browser that does not understand `@layer` drops the entire block."
    },
    {
      "t": "h2",
      "x": "What !important really does, including when it loses"
    },
    {
      "t": "p",
      "x": "`!important` moves a declaration into a different origin bucket at step one. It does not increase specificity. Two important declarations are then compared by the normal rules, which is why a second `!important` sometimes fails to override the first and people start adding a third."
    },
    {
      "t": "p",
      "x": "The behaviour that catches almost everyone is layer reversal. For important declarations, the layer order runs backwards, and unlayered important styles are the weakest of the author important group."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "@layer base, utilities;\n\n@layer base {\n  .title { color: red !important; }      /* WINS: first layer, important */\n}\n\n@layer utilities {\n  .title { color: teal !important; }     /* loses */\n}\n\n.title { color: green !important; }      /* loses to both: unlayered important */"
    },
    {
      "t": "note",
      "kind": "info",
      "title": "The logic behind the reversal",
      "x": "A layer declared early is meant to be the overridable base. When an author in that base layer marks something important, they are saying \"this one is not negotiable\", so the reversal lets a low-priority layer protect a single declaration without being promoted wholesale. It is consistent, but it reads as backwards until you have hit it once."
    },
    {
      "t": "p",
      "x": "Against inline styles, the ordering is: a normal `style` attribute beats normal author rules, an author `!important` beats a normal `style` attribute, and `style=\"color:red !important\"` beats both. If you are fighting a third-party widget that writes inline styles from JavaScript, an important author rule is the correct tool, and it is one of the few places where reaching for it is not a smell."
    },
    {
      "t": "p",
      "x": "The honest trade-off: `!important` works, and it is cheap, and every use of it removes a knob that someone later will need. The alternatives are a cascade layer, a `:where()`-wrapped default, or one extra class on the element. Prefer those in code you maintain. Use `!important` at the boundary with code you do not control, and leave a comment saying which widget you are overriding."
    },
    {
      "t": "h2",
      "x": "Failures that look like specificity and are not"
    },
    {
      "t": "h3",
      "x": "A shorthand later in the file reset your longhand"
    },
    {
      "t": "p",
      "x": "`background: red` sets `background-image` to `none` as a side effect. `font: 16px/1.5 system-ui` resets `font-weight` to `normal`. If your longhand declaration disappears from the computed value with nothing struck through nearby, look for a shorthand further down with equal or greater specificity."
    },
    {
      "t": "h3",
      "x": "The property does not inherit"
    },
    {
      "t": "p",
      "x": "`color` and `font-family` inherit. `border`, `padding`, `display` and `background` do not. Setting a non-inherited property on a parent and expecting the child to pick it up produces a computed value that looks unexplainable until you check which bucket the property is in."
    },
    {
      "t": "h3",
      "x": "Tailwind and other utility frameworks"
    },
    {
      "t": "p",
      "x": "Tailwind v4 emits real cascade layers, which means your unlayered component CSS outranks every utility regardless of specificity. In v3 the `@layer` directive was a build-time construct that did not produce native layers, so the mental model differs between the two. Confirm which major version your project is on before reasoning about why `text-teal-500` lost, and verify against the current docs rather than against a blog post."
    },
    {
      "t": "h3",
      "x": "The value is right and something repaints over it"
    },
    {
      "t": "p",
      "x": "A running transition or a `@keyframes` animation holding a property will show the CSS correctly in the Styles pane while the rendered value differs. Animation declarations outrank normal author declarations but lose to `!important`. Transitions outrank even that."
    },
    {
      "t": "h2",
      "x": "A debugging order that works"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Confirm the element matches the selector",
          "x": "In the console with the element selected. If this is false, stop: you have a selector bug, not a cascade bug.",
          "code": "$0.matches('your > selector')"
        },
        {
          "title": "Read the computed value, not the rule list",
          "x": "The Computed tab tells you what won and links to the rule that set it. That link is usually the whole answer.",
          "code": "getComputedStyle($0).getPropertyValue('color')"
        },
        {
          "title": "Look at what is struck through, and in which layer",
          "x": "Modern DevTools group rules by cascade layer and let you click a layer name to see the declared order. If the winner is in a later layer, specificity is irrelevant and selector surgery will not help."
        },
        {
          "title": "Count specificity only if both rules sit in the same layer",
          "x": "Write both tuples out. If they tie, the later one in the concatenated output wins, so check bundle order next."
        },
        {
          "title": "Fix it at the lowest level that works",
          "x": "In order of preference: move the rule into the right layer, wrap the expensive part of the competing selector in `:where()`, add one class, and only then reach for `!important`.",
          "code": "/* cheapest real fix: stop paying for the exclusion */\n.btn:not(:where(#ignore)) { color: red; }   /* 0-1-0, not 1-1-0 */"
        },
        {
          "title": "If you inherited a specificity war, consider revert-layer",
          "x": "`all: revert-layer` rolls an element back to whatever the previous layer said, which is often a faster escape than unpicking twelve overrides."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox",
          "desc": "Which layout model fits the problem, and where the two overlap.",
          "href": "/guides/css-grid-vs-flexbox/",
          "eyebrow": "Guide"
        },
        {
          "title": "Color Contrast Checker",
          "desc": "Check a foreground and background pair against WCAG AA and AAA.",
          "href": "/tools/color-contrast-checker/",
          "eyebrow": "Tool"
        },
        {
          "title": "HTTP Status Codes Reference",
          "desc": "A practical reference for the codes that actually come up in API work.",
          "href": "/guides/http-status-codes-explained/",
          "eyebrow": "Reference"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my CSS not working even though the selector looks correct?",
          "a": "Check whether it matched at all. Run `$0.matches('your-selector')` in the console with the element selected. If it returns false, no amount of specificity or `!important` will help, because the rule was never a candidate. If it returns true and your declaration is struck through in the Styles pane, then you have a genuine cascade contest. If it returns true and the declaration is not shown at all, the value probably failed to parse and the browser discarded it."
        },
        {
          "q": "Can multiple classes ever beat an ID in CSS?",
          "a": "No. The specificity columns are compared left to right and never carry, so a selector with one ID outranks a selector with any number of classes. If you need to beat an ID without adding one, your options are a later cascade layer, an `!important` declaration, or editing the original rule to use a class."
        },
        {
          "q": "Is !important always bad practice?",
          "a": "It is a bad default and a reasonable boundary tool. Inside code you maintain, a cascade layer or a single extra class solves the same problem without removing the override knob for whoever comes next. Against a third-party widget that writes inline styles from JavaScript, `!important` is the correct and sometimes only answer. Leave a comment naming what you are overriding."
        },
        {
          "q": "What is the specificity of :is(), :where(), :not() and :has()?",
          "a": "`:where()` contributes zero, always, no matter what is inside it. `:is()`, `:not()` and `:has()` all take the specificity of their most specific argument, even when the branch that actually matched was cheaper. So `.btn:not(#ignore)` is `1-1-0`, which is why it quietly beats `.btn.btn-primary` at `0-2-0`."
        },
        {
          "q": "Do cascade layers override specificity?",
          "a": "Yes, for normal declarations. Layer order is checked before specificity, so a one-class rule in a later layer beats a four-class rule in an earlier one. Styles outside any layer behave as the highest-priority layer. For `!important` declarations the layer order reverses, and important unlayered styles become the weakest of the author important group."
        },
        {
          "q": "Why do my Tailwind utility classes lose to my own component CSS?",
          "a": "Tailwind v4 emits native cascade layers, and unlayered CSS outranks every normal layered declaration, so your hand-written component styles win by position rather than by specificity. Either put your component CSS into a layer declared before the utilities layer, or scope the few places you need to win. Tailwind v3 used a build-time directive instead of real layers, so check your major version before applying either fix, and verify against the current Tailwind docs."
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
