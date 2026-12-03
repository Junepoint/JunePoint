module.exports = {
  "slug": "css-specificity-explained",
  "title": "Why Your CSS Rule Is Not Applying",
  "h1": "Why your CSS rule is not applying: specificity, layers and !important",
  "eyebrow": "Guides",
  "description": "Specificity, cascade layers, inline styles and !important, in the order a browser actually resolves them, plus the checks that find the real culprit fast.",
  "standfirst": "A struck-through declaration and a missing declaration are two different bugs with two different fixes. This page covers how to tell them apart, then how the cascade decides the winner.",
  "keywords": [
    "css specificity",
    "css not applying",
    "cascade layers",
    "css important",
    "css cascade order"
  ],
  "cardDesc": "The cascade in resolution order, where specificity really decides things, and how to stop reaching for !important.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "If the declaration never shows up in the DevTools Styles pane, specificity is not your problem. The selector is not matching, the stylesheet is not loading, or the value was discarded as invalid.",
        "Conflicts are resolved in a fixed order: origin and importance, then the `style` attribute, then cascade layers, then specificity, then source order. Specificity only settles a fight between declarations that already tied on everything above it.",
        "Specificity is three numbers compared left to right, not one score. `.lede` at (0,1,0) beats `html body main div p` at (0,0,5), and no quantity of classes will ever outrank a single ID.",
        "`:is()` and `:not()` take the specificity of their most specific argument. `:where()` always contributes zero, which makes it the correct wrapper for defaults you want other people to override.",
        "Cascade layers let you lose a specificity fight on purpose. Put a third-party stylesheet in an early layer and your one-class rules win, with no `!important` anywhere.",
        "`!important` reverses layer order. An important declaration in the first layer beats one in a later layer, and important declarations outside any layer rank lowest of all author important styles."
      ]
    },
    {
      "t": "lede",
      "x": "Before touching specificity, look at whether the declaration exists. Open DevTools, select the element, and find your rule in the Styles pane. If it is there with a line through it, something else won the cascade and the rest of this page applies. If it is not there at all, the cascade never got a chance, and no amount of extra selectors will help."
    },
    {
      "t": "h2",
      "x": "Matching problem or cascade problem?"
    },
    {
      "t": "p",
      "x": "The two failures look identical from the page and completely different in DevTools. A rule that lost the cascade is listed and struck through. A rule that never matched is simply absent."
    },
    {
      "t": "p",
      "x": "Several things can make a rule vanish. A typo in a property value drops that single declaration and leaves its neighbours alone, which is why half a rule can work. An unrecognised selector behaves far more destructively: in a comma-separated selector list, one selector the browser cannot parse invalidates the whole rule, including the parts it understood perfectly well. The forgiving selector lists inside `:is()` and `:where()` exist for exactly this reason."
    },
    {
      "t": "code",
      "lang": "css",
      "x": ".btn {\n  color: redd;        /* invalid value: only this declaration is dropped */\n  background: #fff;   /* still applies */\n}\n\n/* If the engine does not know :user-invalid, the ENTIRE rule is\n   discarded, so plain .field loses its border colour too */\n.field,\n.field:user-invalid { border-color: #c00; }\n\n/* :is() takes a forgiving list, so the rest of the rule survives */\n.field,\n.field:is(:user-invalid) { border-color: #c00; }"
    },
    {
      "t": "p",
      "x": "Other common reasons a declaration is missing: the file is cached or 404ing, the media or container query is not currently true, the build tool emitted your stylesheet before the framework's instead of after, or the property does not apply to that element. `width` on a non-replaced inline element does nothing. Neither does `gap` on an element that is not a flex or grid container. Those read as cascade bugs and are not."
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "A fast two-second test",
      "x": "Add the declaration to the element's `style` attribute in DevTools. If it takes effect, you have a cascade fight and specificity or layers will settle it. If nothing changes, the property does not apply to that element, or an `!important` declaration or a running transition is beating even inline styles."
    },
    {
      "t": "h2",
      "x": "The order the browser actually uses"
    },
    {
      "t": "p",
      "x": "Most people learn specificity first and assume it is the whole cascade. It is one step out of several, and it is not the first. When two declarations set the same property on the same element, the browser compares them in this sequence and stops at the first step that separates them."
    },
    {
      "t": "ol",
      "items": [
        "**Origin and importance.** Author styles, user styles, user-agent defaults, and whether each declaration carries `!important`.",
        "**Context.** Declarations crossing a shadow DOM boundary are sorted before anything else below this line.",
        "**Element-attached styles.** A declaration in the `style` attribute outranks any selector from a stylesheet at the same importance level.",
        "**Cascade layers.** Later layers beat earlier layers for normal declarations, and unlayered styles beat every layer.",
        "**Specificity.** The three-number comparison, and only now does it matter.",
        "**Scope proximity.** With `@scope`, the rule whose scoping root is nearer the element wins a tie.",
        "**Order of appearance.** Last one in wins."
      ]
    },
    {
      "t": "table",
      "head": [
        "Priority",
        "Origin and importance"
      ],
      "rows": [
        [
          "1 (wins)",
          "A CSS transition currently running"
        ],
        [
          "2",
          "`!important` in the user-agent stylesheet"
        ],
        [
          "3",
          "`!important` in user styles, including browser accessibility preferences"
        ],
        [
          "4",
          "`!important` in author styles, including an inline `style` attribute"
        ],
        [
          "5",
          "A CSS animation currently running"
        ],
        [
          "6",
          "Normal author styles: your stylesheets and inline styles"
        ],
        [
          "7",
          "Normal user styles"
        ],
        [
          "8 (loses)",
          "Normal user-agent styles"
        ]
      ],
      "caption": "Origin and importance is decided before specificity is looked at. A normal author rule with ten IDs still loses to any author !important declaration."
    },
    {
      "t": "p",
      "x": "Two consequences are worth internalising. An `!important` declaration in a stylesheet beats a normal inline style, which surprises people who think inline styles are untouchable. And an `!important` inline style is the strongest author declaration there is, which is why third-party widgets that write inline styles are so unpleasant to restyle."
    },
    {
      "t": "h2",
      "x": "How specificity is counted"
    },
    {
      "t": "p",
      "x": "Specificity is a tuple of three counts. IDs first, then classes plus attribute selectors plus pseudo-classes, then element types plus pseudo-elements. The columns are compared left to right and the comparison stops at the first difference. Combinators and the universal selector contribute nothing."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* 0,0,5 */\nhtml body main div p { color: gray; }\n\n/* 0,1,0 wins: the class column is compared before the type column */\n.lede { color: black; }\n\n/* 1,0,0 wins over any number of classes, not just this one */\n#intro { color: rebeccapurple; }"
    },
    {
      "t": "p",
      "x": "This is where the old \"specificity is a base-10 number\" explanation falls apart. There is no carrying between columns in current engines, so a hundred classes do not add up to an ID. If you find yourself stacking selectors to climb past an ID, you are in an arms race that cascade layers were designed to end."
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
          "`#nav .item a:hover`",
          "1, 2, 1",
          "One ID, a class and a pseudo-class, one type"
        ],
        [
          "`.card.card.card`",
          "0, 3, 0",
          "Repeating a class is valid and does raise the count"
        ],
        [
          "`:is(h1, #title)`",
          "1, 0, 0",
          "Takes its most specific argument, even if that argument never matches"
        ],
        [
          "`:where(#title)`",
          "0, 0, 0",
          "Always zero, whatever is inside"
        ],
        [
          "`a:not(.external)`",
          "0, 1, 1",
          "`:not()` contributes its argument's specificity"
        ],
        [
          "`[data-open=\"true\"]`",
          "0, 1, 0",
          "Attribute selectors count in the class column"
        ],
        [
          "`li::marker`",
          "0, 0, 2",
          "Pseudo-elements count in the type column"
        ],
        [
          "`:nth-child(2n of .card)`",
          "0, 2, 0",
          "The pseudo-class, plus the most specific selector in its `of` list"
        ]
      ],
      "caption": "Worked examples. Specificity is computed from the selector text, not from what it matches on the page."
    },
    {
      "t": "p",
      "x": "Native nesting adds a trap. The `&` reference behaves like `:is()` wrapped around the whole parent selector list, so it inherits the specificity of the most specific selector in that list. Add an ID to a parent selector and every nested rule beneath it quietly gains an ID too."
    },
    {
      "t": "code",
      "lang": "css",
      "x": ".card {\n  & .title { font-size: 1.25rem; }   /* 0,2,0 */\n}\n\n.card, #promo {\n  /* & is :is(.card, #promo), so this is 1,1,0 */\n  & .title { color: #c00; }\n}"
    },
    {
      "t": "note",
      "kind": "info",
      "title": "Inheritance is not a declaration",
      "x": "An inherited value loses to any declaration that matches the element directly, including one from `*`. If a global `* { color: inherit }` or a reset rule is undoing what you set on a parent, that is not a specificity problem. The child has its own matching declaration and the parent's value never reaches it."
    },
    {
      "t": "h2",
      "x": "Cascade layers let you lose on purpose"
    },
    {
      "t": "p",
      "x": "Layers move the whole fight above specificity. A single `@layer` statement declares the order once, and from then on every normal declaration in a later layer beats every normal declaration in an earlier one, no matter how the selectors compare. Your `.btn` rule at (0,1,0) can override a vendor `#app .btn--primary` rule at (1,1,0) purely because of where it sits."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Declare the order first. Everything else follows from this line. */\n@layer reset, vendor, components, utilities;\n\n@import url(\"normalize.css\") layer(reset);\n@import url(\"some-ui-kit.css\") layer(vendor);\n\n@layer components {\n  .btn { background: #1f6feb; }   /* 0,1,0, and it wins */\n}"
    },
    {
      "t": "p",
      "x": "Anything you leave outside a layer sits above all of them for normal declarations. That makes unlayered CSS a reasonable home for genuinely final page-level overrides, and a bad home for a design system, because the design system then cannot be layered under anything."
    },
    {
      "t": "p",
      "x": "`revert-layer` is the escape hatch for a single property. Used inside a layer, it rolls that property back to the value the previous layers computed, which is cleaner than guessing what the vendor value was and retyping it."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "@layer vendor, app;\n\n@layer app {\n  .widget { border: 0; }\n\n  /* Hand one property back to the vendor layer */\n  .widget.keep-border { border: revert-layer; }\n}"
    },
    {
      "t": "p",
      "x": "Layers shipped in Chrome and Edge 99, Firefox 97 and Safari 15.4, all during the first half of 2022, so support is broad on current browsers. Check caniuse.com against your own analytics before you depend on it, because a stylesheet written around layers degrades badly where they are unsupported: an unknown `@layer` block is skipped entirely, taking its rules with it."
    },
    {
      "t": "h2",
      "x": "What !important actually does, and how to beat it"
    },
    {
      "t": "p",
      "x": "`!important` promotes a declaration into a different band of the cascade, as the table above shows. Within that band the normal rules resume, so one important declaration can still be beaten by another with higher specificity or later source order."
    },
    {
      "t": "p",
      "x": "The part almost nobody expects is that layer order flips for important declarations. The first layer wins instead of the last, and declarations outside any layer rank lowest rather than highest."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "@layer base, overrides;\n\n@layer base     { .btn { color: red  !important; } }\n@layer overrides{ .btn { color: blue !important; } }\n\n/* Computed colour: red.\n   For important declarations the layer order is reversed,\n   so the layer declared FIRST takes precedence. */"
    },
    {
      "t": "p",
      "x": "So when you have to override someone else's `!important`, you have five options, roughly in order of how much you will regret them: put your rule in an earlier layer, raise specificity among the important declarations, move your rule later in source order, use `revert-layer` or `revert`, or write an important inline style. If the offender is an inline style written by JavaScript at runtime, only an `!important` declaration in a stylesheet will reach it, and only if that script does not also use `!important`."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "Two places !important does not work",
      "x": "Inside `@keyframes`, an `!important` flag on a declaration is ignored per the specification. And a CSS transition in flight outranks author `!important` declarations, so a property that snaps back mid-animation is not a specificity failure. Check what is animating it first."
    },
    {
      "t": "p",
      "x": "Legitimate uses remain. Accessibility and user stylesheets rely on it. Print rules sometimes have to force a value a framework set inline. A one-line hotfix against a vendor widget at 5pm on a Friday is a defensible trade, as long as someone writes down why. The cost is that the next person to override that property needs `!important` too, and the person after that needs it with higher specificity."
    },
    {
      "t": "h2",
      "x": "Working it out in DevTools"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Find the declaration in the Styles pane",
          "x": "Struck through means it lost a cascade fight. Absent means it never matched. These need different fixes, so settle this before anything else."
        },
        {
          "title": "Read the Computed pane to find the winner",
          "x": "The Styles pane shows every matching rule in a long list. The Computed pane shows the resolved value and lets you expand a property to see which rule supplied it, which is usually faster than scanning for the topmost unstruck copy."
        },
        {
          "title": "Check for a layer badge",
          "x": "Chrome and Firefox annotate rules with their `@layer`. If the winning declaration is unlayered and yours is in a layer, specificity was never consulted and adding selectors will do nothing."
        },
        {
          "title": "Confirm the property applies to the element",
          "x": "Toggle the declaration off and on. If the computed value does not budge either way, you are setting a property the element ignores. `height: 100%` with no resolved height on the parent is the classic version of this."
        },
        {
          "title": "Verify specificity rather than eyeballing it",
          "x": "Count the three columns from the selector text. Browsers expose this too: in Chrome, hovering a selector in the Styles pane shows its specificity.",
          "code": "/* Quick check in the console: does the selector match what you think? */\ndocument.querySelectorAll('#nav .item a:hover').length\ndocument.querySelector('.btn').matches('.card .btn')"
        }
      ]
    },
    {
      "t": "h2",
      "x": "Checklist when a rule still will not apply"
    },
    {
      "t": "ol",
      "items": [
        "Is the rule in the Styles pane at all? If not, stop thinking about specificity.",
        "Did an unknown selector elsewhere in the same comma-separated list invalidate the whole rule?",
        "Is the property value valid? An unsupported value drops that declaration silently.",
        "Is a `var()` resolving to something invalid? An invalid substitution makes the property inherit or take its initial value, which looks exactly like being overridden.",
        "Is an `!important` declaration involved anywhere, including inline styles written by a script?",
        "Are layers in play, and is the winner unlayered?",
        "Does the property apply to this element's display type and box?",
        "Is the stylesheet order what you think it is after bundling, or did a dynamically injected `<style>` land after your file?"
      ]
    },
    {
      "t": "p",
      "x": "One habit prevents most of this. Keep author specificity flat and low, wrap library defaults in `:where()` so consumers can override them with a single class, and use layers for ordering instead of selector weight. Layout problems get easier for the same reason specificity does, by describing intent plainly rather than stacking workarounds. Our [CSS Grid vs Flexbox](/guides/css-grid-vs-flexbox/) guide covers the layout half of that."
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox",
          "desc": "Which module describes your layout, and the sizing traps in each.",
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
          "title": "React useState Not Updating",
          "desc": "The same kind of bug one layer up: your value is set, something else wins.",
          "href": "/guides/react-usestate-not-updating/",
          "eyebrow": "Guide"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my CSS not working even with !important?",
          "a": "Three likely reasons. Another important declaration is beating yours on specificity, source order or layer order, and remember that layer order reverses for important declarations so the first layer wins. Or a CSS transition is running, which outranks author !important. Or the rule is not matching at all, in which case !important changes nothing. Check whether the declaration appears struck through in DevTools or is missing entirely."
        },
        {
          "q": "How do I override an !important declaration from a library?",
          "a": "Best option is to put the library in an earlier cascade layer than your own CSS, since earlier layers win for important declarations. Failing that, match or exceed its specificity with your own !important and place your rule later in source order. If the library writes inline styles from JavaScript, an !important declaration in a stylesheet is the only thing that reaches it."
        },
        {
          "q": "Does an inline style beat an ID selector?",
          "a": "Yes. The style attribute is compared at an earlier step than specificity, so a normal inline declaration beats any normal declaration from a stylesheet regardless of selector. It does not beat an !important declaration in a stylesheet, and an inline style with !important beats both."
        },
        {
          "q": "How many classes does it take to beat an ID in CSS?",
          "a": "None will. The three specificity columns are compared left to right with no carrying, so (0,50,0) still loses to (1,0,0). Some very old engines had a base-10 overflow bug that made the opposite appear true; do not design around it."
        },
        {
          "q": "Are cascade layers safe to use in production?",
          "a": "On current browsers, yes. They shipped in Chrome and Edge 99, Firefox 97 and Safari 15.4 during the first half of 2022, so support is broad as of December 2026, but verify against your own traffic on caniuse.com. The failure mode matters: an engine that does not understand @layer skips the entire block, so there is no graceful partial degradation."
        },
        {
          "q": "What is the difference between :is() and :where()?",
          "a": "They match identically. :is() takes the specificity of its most specific argument, while :where() always contributes zero. Use :where() for defaults you want others to override easily, and :is() when you want the grouping without giving up weight."
        },
        {
          "q": "Why did my nested CSS rule suddenly get more specific?",
          "a": "The & reference behaves like :is() around the full parent selector list, so it takes the specificity of the most specific selector in that list. Adding an ID to a parent selector raises every rule nested inside it. Splitting the parent list into separate blocks avoids the surprise."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-03",
  "updated": "2026-12-03",
  "author": "jackson",
  "related": [
    "/guides/postgres-connection-refused/"
  ]
};
