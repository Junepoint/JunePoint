module.exports = {
  "slug": "css-specificity-explained",
  "title": "Why Your CSS Rule Is Not Applying",
  "h1": "Your CSS rule is not applying: find out why, in order",
  "eyebrow": "Guides",
  "description": "Specificity counting, cascade layers, !important, and the quieter reasons a CSS declaration gets dropped, plus a diagnostic order that finds the winner fast.",
  "standfirst": "Specificity gets blamed for most of these, and it is guilty maybe half the time. Work through the cascade in the order the browser does and the real cause usually falls out in under a minute.",
  "keywords": [
    "css specificity",
    "css rule not applying",
    "cascade layers",
    "css important override",
    "specificity calculator"
  ],
  "cardDesc": "Specificity counting, cascade layer order, and the dropped declarations that only look like a specificity problem.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Before you count anything, check whether the rule matched at all. A selector typo, a non-matching media query and an invalid value all look identical from the page: nothing happens.",
        "Specificity is three independent counters, not a number: IDs, then classes/attributes/pseudo-classes, then element types/pseudo-elements. In current browsers no quantity of classes outranks one ID.",
        "The cascade checks origin and importance, then context, then the `style` attribute, then cascade layers, then specificity, then source order. Specificity is a late tie-breaker.",
        "`@layer` reverses itself for `!important`. Normal declarations: later layers win, and unlayered wins over everything. Important declarations: earlier layers win, and unlayered loses.",
        "`:where()` contributes zero specificity. `:is()`, `:not()` and `:has()` take the specificity of their most specific argument. That difference is the cleanest tool you have for writing defaults people can override.",
        "A bad `var()` does not fall back to your previous declaration. It makes the property inherit or reset, which looks nothing like a cascade problem."
      ]
    },
    {
      "t": "h2",
      "x": "First: did the rule match the element?"
    },
    {
      "t": "p",
      "x": "Select the element in DevTools and read the Styles pane. There are only three things you can see there, and each one points at a different kind of bug."
    },
    {
      "t": "ul",
      "items": [
        "**Your rule is not listed.** The selector never matched this element. Suspect a typo, a wrong class name, an `@media` or `@supports` block that is false right now, a stylesheet that failed to load, or a scoping attribute added by CSS Modules, Vue `scoped` or styled-components.",
        "**Your rule is listed and the declaration is struck through.** Something else won. Now the cascade matters, and the sections below apply.",
        "**Your rule is listed, not struck through, and the page still looks wrong.** The declaration was parsed but has no effect on this element, or it was dropped at computed-value time. This is the case people waste the most time on."
      ]
    },
    {
      "t": "code",
      "lang": "javascript",
      "x": "// In the DevTools console, $0 is the element selected in the Elements panel.\n// Does the selector you wrote actually match it?\n$0.matches('.card > .title')        // false means your selector is wrong, not weak\n\n// What is the browser actually using?\ngetComputedStyle($0).color          // \"rgb(0, 0, 0)\"\n\n// How many elements does the selector hit on this page?\ndocument.querySelectorAll('.card > .title').length"
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Rule out caching before you debug",
      "x": "If you are editing a file and seeing nothing change, confirm the file is the one being served. The Sources panel shows the stylesheet the browser parsed. A service worker, a CDN, or a build that writes to a different output directory will happily serve you yesterday's CSS while you stare at today's selector."
    },
    {
      "t": "h2",
      "x": "How specificity is actually counted"
    },
    {
      "t": "p",
      "x": "A selector's specificity is a tuple of three counts, usually written `1-2-0` or `(1,2,0)`. Compare the first column; if it ties, compare the second; if that ties too, compare the third. Nothing carries between columns."
    },
    {
      "t": "table",
      "head": [
        "Selector",
        "Specificity",
        "What counts"
      ],
      "rows": [
        [
          "`*`",
          "0-0-0",
          "The universal selector contributes nothing. Neither do combinators: `>`, `+`, `~` and descendant whitespace are free."
        ],
        [
          "`li`",
          "0-0-1",
          "Element type selectors land in the third column."
        ],
        [
          "`li::marker`",
          "0-0-2",
          "Pseudo-elements count as element types, not as pseudo-classes."
        ],
        [
          "`.card`",
          "0-1-0",
          "Classes, attribute selectors such as `[data-state=\"open\"]`, and pseudo-classes such as `:hover` or `:nth-child(2)` all share the second column."
        ],
        [
          "`#checkout`",
          "1-0-0",
          "IDs, and only IDs, land in the first column."
        ],
        [
          "`#checkout .card li`",
          "1-1-1",
          "Counts add up across a compound selector, column by column."
        ],
        [
          "`:where(#checkout) .card`",
          "0-1-0",
          "`:where()` zeroes out whatever is inside it, including IDs."
        ],
        [
          "`:is(#checkout, .theme) .card`",
          "1-1-0",
          "`:is()` takes the specificity of its most specific argument, so the ID counts even when the `.theme` branch is what matched."
        ],
        [
          "`style=\"...\"`",
          "n/a",
          "The `style` attribute is a separate, higher cascade step. It beats every selector, however you write it."
        ]
      ],
      "caption": "Specificity columns, highest-priority column first."
    },
    {
      "t": "p",
      "x": "The practical consequence of the columns being independent is the thing that surprises people. Eleven classes do not beat one ID. Twenty do not either. There was a real overflow bug in IE6 at 256, which is why you still find blog posts describing specificity as base-256 arithmetic, but modern engines use counters wide enough that you will never reach the limit by hand."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* For <a class=\"btn promo\" id=\"checkout\" href=\"#\"> */\n\na.btn.promo.promo.promo   { color: blue; }   /* 0-4-1, loses */\n#checkout                 { color: red; }    /* 1-0-0, wins   */\n\n/* A tie in every column is broken by source order: the last one wins. */\n.btn { color: green; }\n.btn { color: teal; }     /* teal */"
    },
    {
      "t": "p",
      "x": "The functional pseudo-classes are where specificity becomes a design decision rather than an accident. `:where()` always contributes zero, so a default written inside it can be overridden by a single class. `:is()`, `:not()` and `:has()` take the specificity of their most specific argument, which means one careless ID inside a long `:is()` list quietly inflates every selector that uses it."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* 0-0-1. A later `.prose a { color: ... }` overrides this easily. */\n:where(.prose) a { color: inherit; }\n\n/* 1-0-1. The #app branch sets the price even when .theme-dark matched. */\n:is(#app, .theme-dark) a { color: white; }\n\n/* 1-0-0. :not() is priced by its argument, not by the negation. */\n:not(#hero) { outline: none; }\n\n/* 0-0-2: li plus the img inside :has(). */\nli:has(> img) { padding: 0; }\n\n/* Nesting uses :is() semantics for the parent selector list,\n   so this compound is 1-1-0, not 0-2-0. */\n.card, #hero {\n  & .title { font-weight: 700; }\n}"
    },
    {
      "t": "h2",
      "x": "The cascade is larger than specificity"
    },
    {
      "t": "p",
      "x": "Specificity is step five of six. If two declarations differ at an earlier step, the browser never looks at the selectors at all, which is exactly why a rule with ten classes can lose to a bare element selector and leave you confused. The steps, in the order they are applied:"
    },
    {
      "t": "ol",
      "items": [
        "**Origin and importance.** Highest first: active CSS transitions, important user-agent rules, important user rules, important author rules, CSS animations, normal author rules, normal user rules, normal user-agent rules. Note that importance flips the author/user order, which is deliberate: it is what lets a user stylesheet force a font size that a site insisted on.",
        "**Context.** Declarations from outside a shadow tree outrank the shadow tree's own, for normal declarations, and the reverse for important ones.",
        "**Element-attached styles.** A declaration in the `style` attribute beats any selector in the same origin and importance band.",
        "**Cascade layers.** Covered in the next section. This is above specificity, and it is the step most recently added to real browsers.",
        "**Specificity.** The three columns above.",
        "**Order of appearance.** The declaration that comes later in the final stylesheet order wins. Link order in the document decides this between files, which is why a reset loaded after your components quietly erases them."
      ]
    },
    {
      "t": "p",
      "x": "Inline styles deserve a line of their own because they are so common in widget code and in JavaScript that sets `element.style`. An author rule with `!important` does beat a normal inline style. An inline style with `!important` beats every author rule, important or not. From a page's own stylesheet there is nothing above that: you change the DOM, or you stop fighting it."
    },
    {
      "t": "h2",
      "x": "Cascade layers, and how !important reverses them"
    },
    {
      "t": "p",
      "x": "`@layer` lets you declare precedence up front instead of encoding it in selector length. Layers are ordered by first mention, not by where the rules live, so one `@layer` statement at the top of your entry file fixes the order for the whole build."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Declares the order once. Later layers beat earlier ones. */\n@layer reset, base, components, utilities;\n\n@layer components {\n  #checkout .btn { background: navy; }   /* 1-1-0 */\n}\n\n@layer utilities {\n  .bg-white { background: white; }       /* 0-1-0, and it still wins */\n}\n\n/* Unlayered. Beats every layered normal declaration,\n   regardless of specificity or source order. */\n.btn { background: rebeccapurple; }"
    },
    {
      "t": "p",
      "x": "Two parts of that trip people up. The first is that unlayered normal styles sit above all layers, so dropping one stray rule outside your layer stack gives it authority over everything inside. The second is the reversal: for important declarations, the whole layer order inverts. Earlier layers win, and unlayered important declarations are the weakest author styles in the document."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "@layer base, overrides;\n\n@layer base     { .x { color: red  !important; } }\n@layer overrides{ .x { color: blue !important; } }\n\n/* Red wins. For !important, earlier layers outrank later ones. */\n\n.x { color: green !important; }  /* unlayered: loses to both */"
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "This is why a utility class can lose to a component",
      "x": "Utility-first frameworks rely on layer order to make a short class beat a long selector. If a utility stops working after you add a plugin or a third-party stylesheet, check the layer order in the generated CSS before you reach for `!important`. An import that registers a layer earlier than you expected changes the result for every rule inside it."
    },
    {
      "t": "h2",
      "x": "!important: tool or symptom"
    },
    {
      "t": "p",
      "x": "It is not forbidden, it is just expensive. Every `!important` you add raises the floor for the next person, who now needs their own `!important` plus a win on specificity or layer order. Reasonable uses exist, and they share a shape: you are overriding something you genuinely do not control."
    },
    {
      "t": "ul",
      "items": [
        "Overriding inline styles written by a third-party widget or an analytics script.",
        "User stylesheets and accessibility overrides, where the whole point is to outrank the site.",
        "A print stylesheet forcing a background or colour that the screen rules set unconditionally.",
        "A temporary, commented, dated patch while you wait on an upstream fix."
      ]
    },
    {
      "t": "p",
      "x": "What it is not good for is winning an argument inside your own codebase. If both sides of a conflict are files you can edit, the cheaper fixes are to move one of them into a lower cascade layer, to wrap the losing default in `:where()` so it costs nothing, or to delete the ID selector that caused the problem. `revert-layer` is also worth knowing: it rolls a property back to whatever the previous layer would have given it, which is a precise way to opt out of one declaration without raising its priority."
    },
    {
      "t": "h2",
      "x": "Declarations that are dropped, not overridden"
    },
    {
      "t": "p",
      "x": "This is the category that looks least like a cascade problem and accounts for a surprising share of the lost hours. Nothing is overriding your rule. The declaration simply never produced a value."
    },
    {
      "t": "code",
      "lang": "css",
      "x": ".a { width: 100; }              /* invalid: no unit. Discarded at parse time. */\n.b { colour: red; }             /* unknown property. Discarded. */\n.c { color: #ff00gg; }          /* invalid value. Discarded. */\n\n/* Invalid at computed-value time: the var() does not resolve,\n   so `color` becomes inherit (it is an inherited property),\n   NOT the blue from the earlier declaration. */\n.d { color: blue; color: var(--does-not-exist); }\n\n/* Shorthands reset the longhands they contain. */\n.e { background-image: url(hero.jpg); background: #fff; }  /* image gone */\n.f { font: 16px/1.4 system-ui; }   /* also resets font-weight, font-style */\n.g { flex: 1; }                     /* flex-basis becomes 0%, not auto */"
    },
    {
      "t": "p",
      "x": "The `var()` case is worth internalising, because the usual CSS safety net does not apply. Normally an unparseable declaration is thrown away and the previous one survives. A declaration containing a custom property parses fine, so it replaces the earlier one, and only later, when the substitution fails, does the property fall back to `inherit` or its initial value. Typo a custom property name and you can get an inherited colour from three ancestors up with no struck-through declaration anywhere in DevTools to explain it."
    },
    {
      "t": "p",
      "x": "The other half of this category is properties that are valid but inert on the element you applied them to. These are easy to check and easy to forget:"
    },
    {
      "t": "ul",
      "items": [
        "`width`, `height` and vertical `margin` do nothing on a non-replaced inline element. Add `display: block` or `inline-block`.",
        "`gap` needs a flex, grid or multi-column container.",
        "`z-index` needs a positioned element or a flex/grid item, and it only orders siblings inside the same stacking context. A parent with `opacity` below 1, a `transform`, a `filter` or `will-change` creates one.",
        "`position: fixed` resolves against the nearest ancestor with a `transform`, `filter`, `perspective`, `contain` or `backdrop-filter`, not the viewport. A single animation wrapper will break a fixed header.",
        "`height: 100%` needs every ancestor to have a resolvable height. Percentage heights against `auto` parents compute to `auto`.",
        "`overflow`, `text-align` and `white-space` apply to the container, while people often write them on the child."
      ]
    },
    {
      "t": "h2",
      "x": "Inheritance is not a specificity contest"
    },
    {
      "t": "p",
      "x": "Inherited values do not compete in the cascade. They are what an element gets when no declaration applies to that element at all. So any matching rule on the child, however weak, beats any rule on the parent, however strong. This is the real explanation for the two most-asked CSS questions."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Links and form controls ignore this, and it is not about specificity. */\n#page body.theme .content { color: #333; }   /* 1-2-1 */\n\n/* The user-agent stylesheet has its own matching rules, at 0-0-1: */\n/*   a:any-link { color: -webkit-link; }     */\n/*   button { color: buttontext; font: 400 13.33px Arial; }  */\n/* A matching rule always beats an inherited value. Opt in explicitly: */\na { color: inherit; }\nbutton, input, select, textarea { font: inherit; color: inherit; }"
    },
    {
      "t": "p",
      "x": "Only some properties inherit at all. `color`, `font-*`, `line-height`, `letter-spacing`, `text-align`, `visibility`, `cursor` and `list-style` do. `background`, `border`, `padding`, `margin`, `display`, `width` and `box-shadow` do not, so a rule on a wrapper will never give them to a child. Use `inherit` to force it on a per-property basis, and `all: inherit` or `all: revert` sparingly, because they are blunt."
    },
    {
      "t": "h2",
      "x": "A diagnostic order that works"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Confirm the element and the selector",
          "x": "Select the element, then verify the selector matches it. If `matches()` returns false, stop here: every later step is about the wrong rule.",
          "code": "$0.matches('.card > .title')"
        },
        {
          "title": "Read the computed value, not the declaration",
          "x": "The Computed pane shows what the browser settled on, and expanding a property reveals which rule supplied it. If the computed value is what you wrote and the page still looks wrong, your problem is layout or stacking, not the cascade.",
          "code": "getComputedStyle($0).getPropertyValue('color')"
        },
        {
          "title": "Look for a warning icon on the declaration",
          "x": "DevTools flags unknown properties and invalid values. An unresolved `var()` usually shows as the literal text. That is the dropped-declaration path, not an override."
        },
        {
          "title": "Identify the winner, then find where it outranked you",
          "x": "Work the cascade steps in order: is the winner important, inline, or in a different layer? Only then compare specificity columns. Checking them in this order stops you from rewriting selectors for a conflict that layer order decided."
        },
        {
          "title": "Fix at the lowest level that holds",
          "x": "In rough order of preference: correct the selector; move the loser into a later layer; wrap the default in `:where()`; use `revert-layer` for a single property; delete the ID selector. Reach for `!important` only when the other side is genuinely out of your control, and leave a comment saying which side that is."
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my CSS not working even though the selector is right?",
          "a": "If DevTools lists the rule and nothing is struck through, the declaration is either invalid or inert. Check for a missing unit, a misspelled property, an unresolved `var()`, or a property that does nothing on that element: `width` on an inline element, `gap` without a flex or grid container, `z-index` without positioning. If the rule is not listed at all, it never matched, so look at the markup, the media query and whether the stylesheet actually loaded."
        },
        {
          "q": "Can multiple classes beat an ID in CSS?",
          "a": "No. Specificity columns are compared independently, so any ID beats any number of classes in current browsers. If you need to override an ID rule and cannot edit it, your options are a cascade layer that outranks it, `!important`, or adding an ID to your own selector. The IE6 overflow at 256 that older articles mention does not apply to any browser in use."
        },
        {
          "q": "What is the difference between :is() and :where() for specificity?",
          "a": "`:where()` always contributes zero, no matter what is inside it. `:is()` contributes the specificity of its most specific argument. Both match the same elements. Use `:where()` for defaults and resets you want people to override with a single class, and `:is()` when you want the selector to carry normal weight."
        },
        {
          "q": "Does !important override inline styles?",
          "a": "An author rule with `!important` beats a normal inline style, yes. It does not beat an inline style that is itself marked `!important`, which is the strongest author declaration a document can have. Overriding that from the page's own CSS is not possible; you have to change the element, or use a user stylesheet, where important user declarations outrank important author ones."
        },
        {
          "q": "Why does my utility class not override the component style?",
          "a": "Usually cascade layer order rather than specificity. Normal declarations in a later layer win, and unlayered declarations win over every layer, so one rule sitting outside your layer stack can beat all of them. Open the generated CSS, find the `@layer` statement that sets the order, and check where each stylesheet registered itself. If both rules are in the same layer, then compare specificity."
        },
        {
          "q": "How do I find out which CSS rule is actually winning?",
          "a": "In DevTools, select the element and open the Computed pane, then expand the property. It shows the winning value and a link to the rule and file that supplied it, including user-agent rules. The Styles pane shows the losers with a strikethrough, in cascade order, which is the fastest way to see whether you lost to importance, a layer, specificity or source order."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox",
          "desc": "Choosing a layout model by the shape of the problem rather than by habit.",
          "href": "/guides/css-grid-vs-flexbox/",
          "eyebrow": "Guides"
        },
        {
          "title": "Color contrast checker",
          "desc": "Check a foreground and background pair against WCAG AA and AAA before you ship the override.",
          "href": "/tools/color-contrast-checker/",
          "eyebrow": "Tools"
        },
        {
          "title": "React useState not updating",
          "desc": "The other kind of \"my change is not showing up\", and the five causes worth checking first.",
          "href": "/guides/react-usestate-not-updating/",
          "eyebrow": "Troubleshooting"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-25",
  "updated": "2026-12-25",
  "author": "jackson",
  "related": [
    "/tools/cloud-cost-calculator/",
    "/tools/color-contrast-checker/",
    "/tools/cron-expression-generator/"
  ]
};
