module.exports = {
  "slug": "css-specificity-explained",
  "title": "CSS Specificity and Why Your Rule Is Not Applying",
  "h1": "Why Your CSS Rule Is Not Applying",
  "eyebrow": "CSS",
  "description": "Specificity, cascade layers and !important in the order the browser checks them, plus a debugging sequence for a CSS rule that refuses to apply.",
  "standfirst": "The browser sorts competing declarations in a fixed order, and specificity sits in the middle of that order rather than at the top. Here is the whole sequence, what each step compares, and how to find the declaration that is beating yours.",
  "keywords": [
    "css specificity",
    "css rule not applying",
    "cascade layers",
    "css important override",
    "specificity calculator"
  ],
  "cardDesc": "Which declaration is winning, and why: cascade order, specificity scores, @layer and the real effect of !important.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Specificity only decides anything when two declarations target the same element and the same property. If your rule is not in the computed styles at all, specificity is the wrong thing to be looking at.",
        "The cascade sorts by origin and importance, then encapsulation context, then inline styles, then cascade layers, then specificity, then source order. Each step only runs when the previous one ties.",
        "A cascade layer beats specificity. A `.text-black` utility in a later layer wins over `#card .title` in an earlier one.",
        "`!important` does not raise specificity. It moves the declaration into a higher-priority bucket, and it reverses the order of your cascade layers.",
        "Specificity columns are compared left to right and never carry. Eleven classes lose to one ID."
      ]
    },
    {
      "t": "h2",
      "x": "First prove the rule matches at all"
    },
    {
      "t": "p",
      "x": "**Before reasoning about specificity, confirm two things: that the selector matches the element you are looking at, and that the declaration appears in the browser's computed styles.**"
    },
    {
      "t": "p",
      "x": "In the Elements panel, a declaration that lost the cascade appears struck through. That is the useful signal. If your declaration is struck through, you have an override problem and the rest of this article applies. If the rule does not appear in the Styles pane at all, the selector never matched, and no amount of extra classes or `!important` will change that."
    },
    {
      "t": "p",
      "x": "Two quick checks from the console settle it faster than reading the stylesheet:"
    },
    {
      "t": "code",
      "lang": "js",
      "x": "// Does anything match the selector?\ndocument.querySelectorAll('.card > .title').length;\n\n// What did the element actually resolve to?\nconst el = document.querySelector('.card .title');\ngetComputedStyle(el).color;\n\n// Which rules does the browser think apply? (Chrome and Edge)\n// Right-click the element, Inspect, then read the Styles pane top to bottom."
    },
    {
      "t": "p",
      "x": "When the selector matches nothing, the cause is usually mundane. A class name typo. A stylesheet that 404s, which you can confirm in the Network tab in a second. A rule sitting inside a `@media` or `@supports` block whose condition is false. An element that JavaScript re-renders with different classes after your CSS was written. A property that does not inherit, applied to the parent and expected on the child. Or a declaration with an invalid value, which the browser discards without telling you."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "Invalid declarations vanish silently",
      "x": "`color: #gggggg;` and `width: 100px !improtant;` are both dropped at parse time. The surrounding rule still applies, so the Styles pane shows the rule but not the broken line. A misspelled `!important` is a classic version of this, because the typo invalidates the whole declaration rather than just the flag."
    },
    {
      "t": "h2",
      "x": "The cascade sorts in a fixed order"
    },
    {
      "t": "p",
      "x": "**When two declarations both apply to an element and set the same property, the browser compares them step by step and stops at the first step that produces a winner.**"
    },
    {
      "t": "ol",
      "items": [
        "**Origin and importance.** Author, user and user agent styles, split by whether the declaration is marked `!important`.",
        "**Context.** Shadow DOM encapsulation. Declarations from outside a shadow tree generally outrank ones from inside it for normal declarations.",
        "**Element-attached styles.** The `style` attribute on the element itself.",
        "**Cascade layers.** The `@layer` the declaration lives in, and whether it is in a layer at all.",
        "**Specificity.** The selector score, compared only among declarations that reached this step tied.",
        "**Order of appearance.** The last one in source order wins."
      ]
    },
    {
      "t": "p",
      "x": "Most people learn step five first and never hear about step four, which is why cascade layers surprise so many developers. Specificity is a tiebreaker, not the main event."
    },
    {
      "t": "p",
      "x": "Step one is worth spelling out, because it explains a whole class of confusing behaviour. The full origin ordering, highest priority first:"
    },
    {
      "t": "table",
      "head": [
        "Priority",
        "Declaration source"
      ],
      "rows": [
        [
          "1 (wins)",
          "An active CSS transition"
        ],
        [
          "2",
          "`!important` user agent styles"
        ],
        [
          "3",
          "`!important` user styles"
        ],
        [
          "4",
          "`!important` author styles (yours)"
        ],
        [
          "5",
          "An active CSS animation"
        ],
        [
          "6",
          "Normal author styles (yours)"
        ],
        [
          "7",
          "Normal user styles"
        ],
        [
          "8",
          "Normal user agent styles"
        ]
      ],
      "caption": "Origin and importance, the first sort step. Note that !important inverts the usual author-over-user order, which is what makes user accessibility overrides possible."
    },
    {
      "t": "p",
      "x": "Read rows 5 and 6 together. An animation outranks every normal author declaration. If a keyframe animation with `animation-fill-mode: forwards` has finished and is holding `opacity: 0`, your perfectly good `opacity: 1` rule will never win, no matter how specific you make it. The same applies while a transition is running. These cases look exactly like a specificity problem and are not one."
    },
    {
      "t": "h2",
      "x": "Reading a specificity score"
    },
    {
      "t": "p",
      "x": "**Specificity is three numbers, written here as (A, B, C), counted from the selector that matched.**"
    },
    {
      "t": "ul",
      "items": [
        "**A** counts ID selectors, such as `#nav`.",
        "**B** counts class selectors, attribute selectors and pseudo-classes, such as `.btn`, `[type=\"text\"]` and `:hover`.",
        "**C** counts type selectors and pseudo-elements, such as `div` and `::before`.",
        "The universal selector `*` and combinators (`>`, `+`, `~`, descendant whitespace) contribute nothing."
      ]
    },
    {
      "t": "code",
      "lang": "css",
      "x": "a                      { }  /* (0,0,1) */\na.btn                  { }  /* (0,1,1) */\na.btn[target=\"_blank\"] { }  /* (0,2,1) */\n.menu .item .label     { }  /* (0,3,0) */\nli::marker             { }  /* (0,0,2) */\n:hover                 { }  /* (0,1,0) */\nmain > * + *           { }  /* (0,0,1) */\n#nav                   { }  /* (1,0,0)  beats every line above */"
    },
    {
      "t": "p",
      "x": "The comparison runs left to right and stops at the first difference. There is no carrying between columns. `.a.b.c.d.e.f.g.h.i.j.k` scores (0,11,0) and still loses to `#nav` at (1,0,0). This is the single most common reason a developer concludes that \"specificity is broken\": they added another class and expected it to accumulate past an ID."
    },
    {
      "t": "note",
      "kind": "info",
      "title": "Inline styles are not a specificity score",
      "x": "Older tutorials describe the `style` attribute as specificity 1000 or (1,0,0,0). The modern cascade treats it as its own step above layers and specificity, so it is not expressible as a score at all. The practical effect is similar, but it matters when you are reasoning about layers: an inline style beats every normal declaration in every layer, and no selector rewrite will change that."
    },
    {
      "t": "h2",
      "x": "Selectors that change the arithmetic"
    },
    {
      "t": "p",
      "x": "The functional pseudo-classes added over the last few years do not score the way their contents suggest, and that is the point of them."
    },
    {
      "t": "table",
      "head": [
        "Selector",
        "What it contributes"
      ],
      "rows": [
        [
          "`:is()`",
          "The specificity of its most specific argument"
        ],
        [
          "`:not()`",
          "The specificity of its most specific argument. The `:not()` itself adds nothing"
        ],
        [
          "`:has()`",
          "The specificity of its most specific argument"
        ],
        [
          "`:where()`",
          "Always zero, whatever is inside it"
        ],
        [
          "`:nth-child(n of S)`",
          "The pseudo-class itself, plus the most specific selector in `S`"
        ],
        [
          "Nested selectors",
          "The parent selector list behaves as if wrapped in `:is()`"
        ]
      ],
      "caption": "Specificity contributions of functional pseudo-classes. Browser support for :has() is broad in current versions, but verify against caniuse for the baseline you target."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* (1,0,1): :is() inherits #main, its most specific argument */\n:is(#main, .sidebar) p { color: red; }\n\n/* (0,0,1): :where() contributes zero, so only the p counts */\n:where(#main, .sidebar) p { color: blue; }\n\n/* The blue rule is trivially overridable by any class. That is usually\n   what you want for a reset or a library default. */\n\n/* Nesting gotcha: the parent list is wrapped in :is() */\n.card, #promo {\n  .title { color: green; }  /* (1,1,0), not (0,2,0) */\n}"
    },
    {
      "t": "p",
      "x": "That last example catches people migrating a Sass codebase to native CSS nesting. Sass flattens the parent list into separate selectors with their own scores. Native nesting wraps it in `:is()`, so one `#promo` in the list drags every nested rule up into the ID column."
    },
    {
      "t": "p",
      "x": "Use `:where()` deliberately. Wrapping a reset or a component default in `:where()` means a single utility class can override it without anyone needing to understand your selector. It is the cheapest way to make CSS polite to its consumers."
    },
    {
      "t": "h2",
      "x": "Cascade layers outrank specificity"
    },
    {
      "t": "p",
      "x": "**`@layer` creates ordered buckets. For normal declarations, a later layer beats an earlier one regardless of specificity, and specificity is compared only within a layer.**"
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Declare the order once, up front. This line fixes the priority\n   even if the layer bodies arrive later or out of sequence. */\n@layer reset, base, components, utilities;\n\n@layer components {\n  #card .title { color: rebeccapurple; }  /* (1,1,0) */\n}\n\n@layer utilities {\n  .text-black { color: black; }          /* (0,1,0) and it wins */\n}\n\n/* Not in any layer: wins over both of the above */\n.title { color: teal; }"
    },
    {
      "t": "p",
      "x": "Unlayered styles form an implicit layer that sits above all explicit layers for normal declarations. So if a Tailwind or Open Props utility is not applying, check whether your own stylesheet is unlayered. Tailwind v4 puts its own output in layers, and plain unlayered CSS of yours will quietly outrank all of it."
    },
    {
      "t": "p",
      "x": "`revert-layer` is the escape hatch. Setting a property to `revert-layer` rolls it back to whatever the previous layer would have computed, which is handy for undoing a component default inside one context without writing a more specific selector."
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Where @scope fits",
      "x": "`@scope` adds a proximity comparison, so that the rule whose scope root is nearest the element wins among otherwise tied declarations. The cascade checks that step before specificity. Support is newer than layers, so check current browser support and the CSS Cascade spec text before you depend on the exact ordering."
    },
    {
      "t": "h2",
      "x": "What !important really does"
    },
    {
      "t": "p",
      "x": "**`!important` moves a declaration from the normal author bucket to the important author bucket, which sits above animations and above every normal declaration including inline styles. It changes nothing about specificity.**"
    },
    {
      "t": "p",
      "x": "That distinction matters as soon as you have two important declarations. They are both in the same bucket, so the comparison falls through to layers, then specificity, then source order, exactly as before. An `!important` fight is resolved by the same rules as a normal fight, one bucket up."
    },
    {
      "t": "p",
      "x": "The part that surprises everyone: for important declarations, layer order reverses."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "@layer base, overrides;\n\n@layer base {\n  .btn { color: red !important; }     /* this one wins */\n}\n\n@layer overrides {\n  .btn { color: blue !important; }    /* loses, despite the later layer */\n}\n\n.btn { color: green !important; }     /* unlayered important ranks lowest */"
    },
    {
      "t": "p",
      "x": "Normal declarations go low layer to high layer with unlayered on top. Important declarations run the other way: the earliest layer wins, and unlayered important declarations sit at the bottom of the author important group. The reasoning is that a library author who marks something important inside their own layer is making a stronger statement about their own internals than a consumer is making about them. In practice it means an `!important` added at the end of your stylesheet may do nothing at all if the thing you are fighting lives in an early layer and is also important."
    },
    {
      "t": "note",
      "kind": "danger",
      "title": "!important on a custom property is not what you think",
      "x": "`--accent: red !important;` makes the declaration of `--accent` important. It does not make `color: var(--accent)` important. Any normal declaration of `color` further down the cascade still wins. If you need the final property to be important, put the flag on the property that consumes the variable."
    },
    {
      "t": "p",
      "x": "There are legitimate uses. Overriding a third-party widget whose stylesheet you cannot edit. A user stylesheet or accessibility override, where `!important` is the intended mechanism. Utility classes in a design system that genuinely must be the last word, although cascade layers now do that job better. The cost is that the next person has only two moves available: a more specific important selector, or an earlier layer. Both are worse than the problem you solved."
    },
    {
      "t": "h2",
      "x": "A debugging order that works"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Inspect the actual element",
          "x": "Not the one you think is rendering. Frameworks wrap, portal and re-render. Confirm the node and its class list in the Elements panel first."
        },
        {
          "title": "Find the winning declaration, not the losing one",
          "x": "Open the Computed tab, expand the property, and click through to the rule that won. This tells you what you are actually fighting, which is often not the rule you assumed."
        },
        {
          "title": "Write both specificity scores down",
          "x": "Literally write them. Guessing is where the mistakes happen, especially with `:is()`, `:not()` and nested selectors."
        },
        {
          "title": "Check for a layer",
          "x": "Chrome and Edge show the `@layer` name in the Styles pane above the rule. If the winner is in a later layer, specificity is irrelevant and you need to move your rule, not strengthen it."
        },
        {
          "title": "Rule out inline styles, animations and transitions",
          "x": "An inline `style` attribute beats every normal declaration. An animation or transition beats them too. The Animations panel will show you whether something is holding the property.",
          "code": "getComputedStyle(el).animationName;\ngetComputedStyle(el).transitionProperty;"
        },
        {
          "title": "Fix at the lowest level that works",
          "x": "In order of preference: move the rule later in the same file, put the third-party CSS into an earlier layer, add one class, wrap the default in `:where()`. Reach for `!important` only when you cannot edit the losing stylesheet."
        }
      ]
    },
    {
      "t": "h2",
      "x": "Keeping specificity flat on purpose"
    },
    {
      "t": "p",
      "x": "Specificity problems are almost always architectural. A codebase where every selector scores (0,1,0) has no specificity problems to debug, because source order decides everything and source order is something you control."
    },
    {
      "t": "ul",
      "items": [
        "Target elements with a single class. `.card-title`, not `.card .header h2`.",
        "Keep IDs out of selectors. Use them for fragment links and `label[for]`, then style by class.",
        "Wrap resets, normalizers and component defaults in `:where()` so consumers can override with one class.",
        "Put third-party CSS in an early layer and your own in a later one. This removes most `!important` from a codebase in a single commit.",
        "Watch nesting depth. Native nesting makes it easy to generate a four-level descendant chain without noticing, and each level adds to column B.",
        "Avoid tag selectors inside component styles. They make the score slightly higher and the markup harder to change later."
      ]
    },
    {
      "t": "p",
      "x": "None of this is free. Flat class selectors mean more class names in your markup, and `:where()` means your defaults are easier to override by accident as well as on purpose. Layers add a layer order that someone has to maintain and document. The trade is predictability for verbosity, and on a codebase with more than one contributor it is usually worth making."
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my CSS not applying even though the selector looks right?",
          "a": "Check whether the declaration is struck through in the Styles pane. If it is, something overrode it: a later layer, a higher specificity score, an inline style, an animation, or an important declaration. If the rule is absent entirely, the selector did not match, the stylesheet did not load, a media query is false, or the declaration had an invalid value and was discarded at parse time."
        },
        {
          "q": "Does !important override an inline style?",
          "a": "Yes. An author declaration marked !important outranks a normal inline style, because importance is compared before element-attached styles. The style attribute can carry !important too, and an important inline declaration beats an important declaration from a stylesheet."
        },
        {
          "q": "How do I override a rule that already has !important?",
          "a": "You need another important declaration that wins the later tiebreakers: a higher specificity score in the same layer, a position later in source order, or an earlier cascade layer, since layer order reverses for important declarations. If you control the losing stylesheet, deleting the !important and fixing the layering is the better fix."
        },
        {
          "q": "Is CSS specificity calculated in base 10?",
          "a": "No. The three columns are compared independently from left to right, so no number of classes ever equals an ID. Very old browsers had an internal limit around 256 per column that could overflow; current browsers use a range large enough that you will not hit it in real code."
        },
        {
          "q": "What wins, a cascade layer or specificity?",
          "a": "The layer. Layer order is compared before specificity, so a single-class rule in a later layer beats an ID-plus-class rule in an earlier one. Specificity is only compared between declarations that are in the same layer. Unlayered styles beat all layered styles for normal declarations and lose to them for important ones."
        },
        {
          "q": "Why did my :hover rule stop working?",
          "a": "Usually a scoring tie that source order resolved against you, or a more specific state class. `a:hover` is (0,1,1) and `.nav .link` is (0,2,0), so the second one wins on column B and your hover colour never shows. For links specifically, keep the order link, visited, hover, active, since those pseudo-classes all score the same and the last matching one wins."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox",
          "desc": "A decision rule for layout, plus the overflow and alignment details that cause bugs.",
          "href": "/guides/css-grid-vs-flexbox/",
          "eyebrow": "CSS"
        },
        {
          "title": "Color Contrast Checker",
          "desc": "Check a foreground and background pair against WCAG AA and AAA thresholds.",
          "href": "/tools/color-contrast-checker/",
          "eyebrow": "Tool"
        },
        {
          "title": "React useState Not Updating",
          "desc": "The other \"my change is not showing up\" bug, with five causes to check in order.",
          "href": "/guides/react-usestate-not-updating/",
          "eyebrow": "React"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-29",
  "updated": "2026-12-29",
  "author": "jackson",
  "related": [
    "/tools/cloud-cost-calculator/",
    "/tools/color-contrast-checker/",
    "/tools/cron-expression-generator/"
  ]
};
