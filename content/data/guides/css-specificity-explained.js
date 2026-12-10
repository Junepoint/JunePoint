module.exports = {
  "slug": "css-specificity-explained",
  "title": "Why Your CSS Rule Is Not Applying",
  "h1": "Why your CSS rule is not applying",
  "eyebrow": "Guides",
  "description": "A CSS rule that will not apply is either losing the cascade, failing to match, or invalid. How to tell which, using specificity, cascade layers and !important.",
  "standfirst": "Specificity is only one of three ways a declaration dies, and it is the one developers reach for first. Here is how to tell the three apart in DevTools, and the smallest escalation that fixes each.",
  "keywords": [
    "css specificity",
    "css rule not applying",
    "cascade layers",
    "!important css",
    "css cascade order"
  ],
  "cardDesc": "Tell a matching problem from a cascade problem from an invalid declaration, then fix the right one.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "A declaration can fail in three places: the selector never matched, it matched and lost the cascade, or it was discarded as invalid. DevTools shows a different symptom for each.",
        "Specificity is a three-column comparison (IDs, then classes and attributes and pseudo-classes, then types and pseudo-elements), read left to right. Eleven classes never beat one ID.",
        "Cascade layers are resolved **before** specificity, so a `button` rule in a later layer beats a `.button` rule in an earlier one.",
        "Unlayered styles beat every layer. For `!important` declarations the layer order reverses, which surprises almost everyone the first time.",
        "`!important` loses to a later `!important` in the author origin, to an inline `!important`, and always to a running CSS transition.",
        "If a declaration shows as applied but the computed value is wrong, suspect an undefined custom property or a property that does not apply to that box."
      ]
    },
    {
      "t": "lede",
      "x": "Before you add another class to the selector, find out which failure you have. Three completely different problems produce the same symptom in the browser, and specificity is only one of them. Guessing wrong costs you an hour and leaves a `!important` behind that the next person has to work around."
    },
    {
      "t": "h2",
      "x": "Three failure modes, in the order worth checking"
    },
    {
      "t": "p",
      "x": "Select the element in DevTools and look at the Styles pane for your declaration. What you see there narrows the problem immediately:"
    },
    {
      "t": "ul",
      "items": [
        "**Your rule is not listed at all.** The selector did not match this element, the stylesheet did not load, or the rule sits inside an `@media`, `@supports` or `@container` block whose condition is false. Specificity is irrelevant here.",
        "**It is listed with a line through it.** It matched and lost. That is a cascade problem: specificity, layer, origin, importance or source order.",
        "**It is listed, not struck through, but nothing changed.** The property does not apply to this kind of box, the value resolved to something you did not expect, or a later shorthand quietly reset it.",
        "**The property name is greyed out or carries a warning marker.** The browser could not parse it, so the declaration never entered the cascade. A vendor prefix typo and a stray semicolon both land here."
      ]
    },
    {
      "t": "p",
      "x": "The matching question is the cheapest to settle, so settle it first. One console line is faster and more honest than re-reading your selector, because it asks the live DOM rather than your source file."
    },
    {
      "t": "code",
      "lang": "js",
      "x": "// Does anything match? Zero means the selector, not the cascade.\ndocument.querySelectorAll('.card.is-active').length\n\n// $0 is the element selected in the Elements panel.\n$0.className                        // what the build actually emitted\ngetComputedStyle($0).color          // what the element ended up with\n\n// Walk every matching rule the browser considered, winners and losers.\nfor (const sheet of document.styleSheets) {\n  try {\n    for (const rule of sheet.cssRules) {\n      if (rule.selectorText && $0.matches(rule.selectorText)) {\n        console.log(rule.selectorText, rule.style.cssText);\n      }\n    }\n  } catch (e) {\n    // Cross-origin stylesheets throw on cssRules access. Expected.\n  }\n}"
    },
    {
      "t": "p",
      "x": "A zero count points at your markup or your build rather than your CSS. This is routine with CSS Modules, styled-components and utility-first frameworks, where the class you wrote is not the class in the DOM. It is also routine with state-driven classes: if the element still carries `is-inactive` after a click, the bug is in the component, not the stylesheet. Our notes on [React state that appears one render behind](/guides/react-usestate-not-updating/) cover that case."
    },
    {
      "t": "h2",
      "x": "How specificity is actually counted"
    },
    {
      "t": "p",
      "x": "Specificity is not a score. It is a tuple of three counts, compared column by column from the left, and the first column that differs decides the winner. Only an exact tie falls through to source order, where the later rule wins."
    },
    {
      "t": "ol",
      "items": [
        "**ID selectors.** `#checkout` adds one to the first column.",
        "**Class selectors, attribute selectors and pseudo-classes.** `.card`, `[data-open]`, `:hover`, `:nth-child(2)` each add one to the second column.",
        "**Type selectors and pseudo-elements.** `div`, `a`, `::before`, `::marker` each add one to the third column."
      ]
    },
    {
      "t": "p",
      "x": "The universal selector `*` and every combinator (`>`, `+`, `~`, descendant whitespace) contribute nothing. The `style` attribute does not appear in the tuple at all, because inline declarations are sorted by a different criterion, higher up. Where the old folklore goes wrong is treating the three columns as digits in a base-10 number. They are not. A selector with eleven classes is `0,11,0` and still loses to a single ID at `1,0,0`, in every current browser."
    },
    {
      "t": "table",
      "head": [
        "Selector",
        "Specificity",
        "Worth knowing"
      ],
      "rows": [
        [
          "`#checkout`",
          "1,0,0",
          "One ID outranks any number of classes."
        ],
        [
          "`[id=\"checkout\"]`",
          "0,1,0",
          "Same element, class-level weight. A deliberate way to keep an ID selector weak."
        ],
        [
          "`.card.is-active`",
          "0,2,0",
          "Two classes in the second column."
        ],
        [
          "`nav ul li a`",
          "0,0,4",
          "Four type selectors. Long descendant chains buy almost nothing."
        ],
        [
          "`a:hover`",
          "0,1,1",
          "Pseudo-classes count as classes."
        ],
        [
          "`li::marker`",
          "0,0,2",
          "Pseudo-elements count in the type column."
        ],
        [
          "`:is(#promo, .card)`",
          "1,0,0",
          "Takes the specificity of its most specific argument, matched or not."
        ],
        [
          "`:not(.card)`",
          "0,1,0",
          "Same rule as `:is()`. Negation is not free."
        ],
        [
          "`:where(.card, #promo)`",
          "0,0,0",
          "Always zero. The only built-in way to give a selector away."
        ],
        [
          "`.card > *`",
          "0,1,0",
          "The child combinator and `*` add nothing."
        ],
        [
          "`style=\"...\"`",
          "not a tuple",
          "Beats every author selector, but loses to an author `!important` in a stylesheet."
        ]
      ],
      "caption": "Specificity as the browser computes it: three independent columns, compared left to right."
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Use the attribute form to defuse an ID",
      "x": "If your markup requires an ID but you do not want the specificity, write `[id=\"checkout\"]` instead of `#checkout`. It matches the same element at class-level weight, so a single utility class can still override it."
    },
    {
      "t": "h2",
      "x": "The selectors that bend specificity on purpose"
    },
    {
      "t": "p",
      "x": "`:is()`, `:not()` and `:has()` all adopt the specificity of their most specific argument, whether or not that argument is the one that matched. `:where()` is the exception and contributes zero, which makes it the right tool for library authors and for shared base styles. CSS nesting follows the same logic: the `&` nesting selector behaves like `:is()` wrapped around the parent selector list, so nesting inside a list that contains an ID silently drags an ID into every nested rule."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* 1,1,0  :is() takes its most specific argument, even if .card matched */\n:is(#promo, .card) .title { color: red; }\n\n/* 0,1,0  :where() contributes nothing, so only .title counts */\n:where(#promo, .card) .title { color: blue; }\n\n/* 0,1,1  .card plus the img inside :has() */\n.card:has(img) { border: 1px solid; }\n\n/* Nesting: & is :is(#promo, .card), so the nested rule is 1,1,0 */\n#promo, .card {\n  & .title { color: green; }\n}\n\n/* Library-friendly defaults: zero specificity, so one consumer class wins */\n:where(.btn) {\n  border-radius: 4px;\n  padding-block: 0.5rem;\n}"
    },
    {
      "t": "p",
      "x": "That last pattern is the quiet win. Shipping your design system defaults inside `:where()` means a consumer never has to escalate to beat them, which removes most of the reasons anyone reaches for `!important` in the first place. The cost is real: once a rule is at `0,0,0`, anything at all overrides it, including a stray browser reset you forgot you imported."
    },
    {
      "t": "h2",
      "x": "Cascade layers are decided before specificity"
    },
    {
      "t": "p",
      "x": "The cascade sorts declarations through a sequence of criteria, and specificity sits close to the bottom of it. In precedence order, highest first: origin and importance, then context (a shadow tree versus the outer document), then element-attached styles (the `style` attribute), then cascade layer, then specificity, then order of appearance. Layer beats specificity. That single fact is what makes layers useful, and it is also why they feel wrong at first."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Declare the order once, near the top. Later layers win. */\n@layer reset, vendor, base, components;\n\n/* Third-party CSS can be dropped into a layer as it is imported */\n@import url(\"vendor/datepicker.css\") layer(vendor);\n\n@layer base {\n  .button { background: #e5e7eb; }   /* 0,1,0 */\n}\n\n@layer components {\n  button { background: #2563eb; }    /* 0,0,1 and it wins: later layer */\n}\n\n/* Unlayered styles sit above every layer, whatever their specificity */\nbutton { background: rebeccapurple; }"
    },
    {
      "t": "p",
      "x": "For `<button class=\"button\">`, the winner is `rebeccapurple`. Remove the unlayered rule and `#2563eb` wins, even though `.button` has the higher specificity, because the `components` layer is declared after `base`. Specificity only breaks ties inside one layer."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "!important reverses layer order",
      "x": "For important declarations the layer sequence flips: the earliest layer wins, and unlayered important declarations become the weakest of the lot. A `!important` in your `reset` layer will beat a `!important` in `components`. If a `!important` is losing to a rule you expected it to beat, check which layers the two are in."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "@layer base, overrides;\n\n@layer base {\n  .title { color: red !important; }     /* wins: earliest layer */\n}\n\n@layer overrides {\n  .title { color: green !important; }   /* loses, despite the later layer */\n}\n\n.title { color: blue !important; }      /* unlayered important: weakest */"
    },
    {
      "t": "p",
      "x": "Layers have been supported across the major browsers since early 2022, so for most projects the compatibility argument is settled. Verify against your own support matrix before shipping, since older embedded browsers and some in-app webviews lag. A layer cannot be unwound by specificity, which is the point, so a mistaken layer order is a structural bug rather than something you can patch rule by rule. The companion tool is `revert-layer`, which rolls a property back to the value it would have had from the previous layer, and `revert`, which rolls it back to the previous origin."
    },
    {
      "t": "h2",
      "x": "Where !important sits, and when it is the right call"
    },
    {
      "t": "p",
      "x": "`!important` does not raise specificity. It moves the declaration into a different band of the cascade, and those bands have a fixed order. From weakest to strongest: browser default styles, user normal styles, author normal styles, CSS animations, author important styles, user important styles, browser important styles, and finally CSS transitions, which beat everything. A running transition overriding your `!important` is the usual explanation when a color snaps back for a few hundred milliseconds."
    },
    {
      "t": "p",
      "x": "Two situations genuinely justify it. The first is a third-party widget that writes inline styles from JavaScript, where you cannot reach the source and a layer will not help, because inline styles outrank every layer. The second is a user stylesheet or an accessibility override, where the whole point is to defeat the page author. Everything else has a cheaper fix, and the ladder below is roughly in order of how much damage each option does to the next person reading the code."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* 1. Put the vendor sheet in a layer. Your unlayered rules then win. */\n@import url(\"vendor/datepicker.css\") layer(vendor);\n\n/* 2. Ship your own defaults at zero specificity. */\n:where(.btn) { border-radius: 4px; }\n\n/* 3. Repeat a class to buy one column, without touching the HTML. */\n.btn.btn { padding-block: 0.75rem; }\n\n/* 4. Wipe author styles inside a container you cannot untangle.\n      all: revert drops back to the browser and user origins, so it\n      removes your own styles too. Scope it tightly. */\n.widget-root * { all: revert; }\n\n/* 5. Only now, and only against inline styles you cannot reach. */\n.widget-root .calendar-cell { background: transparent !important; }"
    },
    {
      "t": "p",
      "x": "Step three looks like a hack and is not. `.btn.btn` matches exactly what `.btn` matches, at `0,2,0` instead of `0,1,0`. It is explicit about what it is doing, it is trivially reversible, and unlike `!important` it leaves room above it for the next escalation."
    },
    {
      "t": "h2",
      "x": "When specificity is innocent"
    },
    {
      "t": "p",
      "x": "A surprising share of the time lost to CSS goes into tuning selectors for a declaration that was always going to win and never going to work. These are the patterns that produce a rule shown as applied in DevTools with no visible effect."
    },
    {
      "t": "code",
      "lang": "css",
      "x": ".panel { color: crimson; }\n\n.panel.is-featured {\n  /* --brand is never defined and there is no fallback. This declaration\n     wins the cascade, then becomes invalid at computed-value time, so\n     color falls back to the inherited value, not to crimson. */\n  color: var(--brand);\n}\n\n.list {\n  /* gap applies to flex, grid and multi-column containers. On a plain\n     block container it is parsed, kept, and ignored. */\n  gap: 1rem;\n}\n\na.badge {\n  /* Width and height do not apply to a non-replaced inline box.\n     display: inline-block or inline-flex makes them take effect. */\n  width: 120px;\n}\n\n.tooltip {\n  /* z-index is ignored on a statically positioned child that is not\n     a flex or grid item. */\n  z-index: 10;\n}\n\n.card {\n  background-color: #fff;\n  /* The shorthand resets background-color to its initial value.\n     Order matters: the longhand came first, so it loses. */\n  background: url(\"card.svg\") no-repeat;\n}\n\n@media (max-width: 600px) {\n  /* Media queries add no specificity. A matching rule after this block\n     wins on source order, which is the classic mistake when min-width\n     and max-width queries are mixed in one file. */\n  .sidebar { display: none; }\n}\n\n.sidebar { display: block; }"
    },
    {
      "t": "p",
      "x": "The custom property case is the meanest of the group, because the declaration really did win. CSS substitutes the `var()` first and validates afterwards, so an undefined or malformed custom property leaves you with the inherited value for an inherited property and the initial value for everything else. Reading the Computed pane rather than the Styles pane catches it, because the value shown there will be one you never wrote. Give `var()` a fallback in anything that ships: `color: var(--brand, #2563eb)`."
    },
    {
      "t": "p",
      "x": "Two structural cases are also worth keeping in mind. Styles do not cross a shadow DOM boundary, so a rule in your global sheet will not reach inside a web component unless that component exposes a part or a custom property. And layout properties depend on the display type of the parent as well as the element, which trips people up constantly when flex and grid properties end up on the wrong side of the relationship. Our [Grid and Flexbox comparison](/guides/css-grid-vs-flexbox/) goes through which properties belong to the container and which to the item."
    },
    {
      "t": "h2",
      "x": "A debugging order that holds up"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Confirm you are inspecting the element you styled",
          "x": "Wrappers, pseudo-elements and framework-injected containers all look alike in a crowded DOM tree. Check that the node you selected is the one your selector targets before anything else."
        },
        {
          "title": "Ask the DOM whether the selector matches",
          "x": "A zero count sends you to your markup or your build output, not your stylesheet.",
          "code": "document.querySelectorAll('.card.is-active').length"
        },
        {
          "title": "Look for the declaration in the Styles pane",
          "x": "Absent means not matched, not loaded, or inside a false `@media`, `@supports` or `@container` condition. Greyed out or flagged means invalid. Struck through means you have a cascade problem and should keep going."
        },
        {
          "title": "Read the winner, not your loser",
          "x": "DevTools lists the winning declaration above yours with a link to its source. Open it. The answer is usually visible in the selector itself: an ID you forgot about, a vendor layer, an inline style, an `!important`."
        },
        {
          "title": "Compare in cascade order, not specificity order",
          "x": "Origin and importance first, then inline styles, then layer, then specificity, then source order. If the two rules sit in different layers, the specificity numbers do not matter and you can stop comparing them."
        },
        {
          "title": "Pick the smallest escalation that fixes it",
          "x": "Layer the foreign sheet, or add one class, or duplicate the class you already have. Reserve `!important` for inline styles written by code you do not control, and leave a comment naming that code."
        }
      ]
    },
    {
      "t": "note",
      "kind": "info",
      "title": "One habit prevents most of this",
      "x": "Decide a layer order on day one, even on a small project: `@layer reset, vendor, base, layout, components, utilities;`. Specificity fights almost always come from two unrelated parts of a codebase competing inside the same undifferentiated pile of author styles. Give them an order and most of the fights stop happening."
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox",
          "desc": "Which module fits which layout, and which properties belong to the container.",
          "href": "/guides/css-grid-vs-flexbox/",
          "eyebrow": "Guide"
        },
        {
          "title": "React useState not updating",
          "desc": "Why a state-driven class can lag a render behind, so your selector never matches.",
          "href": "/guides/react-usestate-not-updating/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "Color contrast checker",
          "desc": "Check a color pair against WCAG AA and AAA before you commit the override.",
          "href": "/tools/color-contrast-checker/",
          "eyebrow": "Tool"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my CSS not working even with !important?",
          "a": "Four common reasons. Another important declaration beats yours, either later in the author origin, from an inline style attribute, or from an earlier cascade layer, since layer order reverses for important declarations. A CSS transition is running, and transitions outrank everything including important. The declaration is invalid and never entered the cascade at all. Or the selector does not match, in which case importance changes nothing. Check the Styles pane: struck through means you lost the cascade, absent means you never joined it."
        },
        {
          "q": "Do more classes beat an ID in CSS?",
          "a": "No. Specificity is three separate counts compared left to right, not a single number, so a selector with eleven classes at 0,11,0 loses to one ID at 1,0,0. The base-10 story comes from a real but long-gone overflow bug in very old versions of Internet Explorer. If you need to outrank an ID without adding one, match the element with the attribute form in your own low-weight sheet, or move the ID rule into an early cascade layer."
        },
        {
          "q": "How do I override a third-party CSS file without !important?",
          "a": "Import it into a cascade layer: @import url(\"vendor.css\") layer(vendor). Every unlayered rule of yours then beats it regardless of specificity, and so does any rule in a layer you declare after it. If the library injects inline styles from JavaScript, layers will not help, because inline styles outrank all layers, and that is one of the few places !important is the correct answer. If the library ships its own layers, declare your preferred order before importing it."
        },
        {
          "q": "Do cascade layers change specificity?",
          "a": "No. Layers are a separate, higher-priority step in the cascade. The browser compares origin and importance, then inline styles, then layer, and only reaches specificity when two declarations sit in the same layer. So a type selector in a later layer beats a class selector in an earlier one, and the specificity numbers of both are left untouched."
        },
        {
          "q": "Why does my media query rule not apply?",
          "a": "Media queries contribute nothing to specificity, so a rule inside one can lose to an equal-weight rule that appears later in the file. Put your narrow-viewport overrides after the base rules. Also confirm the query actually matches: DevTools shows which media blocks are active, and mixing min-width and max-width queries for the same breakpoint creates gaps and overlaps that look like a specificity problem but are not."
        },
        {
          "q": "Is an inline style stronger than !important?",
          "a": "A plain inline style loses to an author !important from a stylesheet. An inline style that is itself marked !important wins against a stylesheet !important in the same origin. Both lose to a running CSS transition, and both lose to a user or browser important declaration, which is how accessibility overrides are able to work at all."
        },
        {
          "q": "What does revert-layer do?",
          "a": "It rolls a single property back to the value it would have had if the current layer did not exist, which usually means the value from the previous layer. revert goes further and rolls back to the previous origin, so it discards author styles and lands on the user or browser value. Both are useful for undoing part of a layer without hunting down the rule that set it."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-10",
  "updated": "2026-12-10",
  "author": "jackson",
  "related": [
    "/guides/postgres-connection-refused/"
  ]
};
