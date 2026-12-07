module.exports = {
  "slug": "css-specificity-explained",
  "title": "Why Your CSS Rule Is Not Applying",
  "h1": "Why your CSS rule is not applying",
  "eyebrow": "Guides",
  "description": "A debugging order for CSS that will not apply: matching, specificity scores, source order, cascade layers, animations and the real role of !important.",
  "standfirst": "Specificity gets blamed for most of these bugs and causes maybe half of them. Here is how to tell which half you are in, and what to do about each.",
  "keywords": [
    "css specificity",
    "css not applying",
    "cascade layers",
    "!important override",
    "css cascade order"
  ],
  "cardDesc": "Work out why a CSS declaration loses: matching, specificity, source order, @layer, animations, !important.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Before counting specificity, confirm the selector matches and the declaration parsed. A dropped value and a losing value look identical from the outside.",
        "Specificity is three numbers, roughly (IDs, classes, types), compared left to right. One `#id` beats any number of classes, forever.",
        "Inline `style` is not part of that count. It is a separate, higher rung on the cascade.",
        "With equal specificity the last matching declaration wins, and your bundler decides what *last* means.",
        "`@layer` outranks specificity entirely: for normal declarations, anything unlayered beats anything layered.",
        "`!important` reverses layer order and origin order. That is exactly why one `!important` tends to breed three more."
      ]
    },
    {
      "t": "h2",
      "x": "First check it matches at all"
    },
    {
      "t": "p",
      "x": "A declaration that never matched and a declaration that lost the cascade both show up as \"nothing happened\". They need completely different fixes, so separate them first. Open the element in DevTools and look at the Styles pane. If your rule is not listed there, the selector did not match. If it is listed but struck through, it matched and lost. If the property has a warning icon next to it, the browser parsed the rule and threw that one declaration away."
    },
    {
      "t": "p",
      "x": "That last case catches people more often than it should, because CSS error handling is silent and per declaration:"
    },
    {
      "t": "code",
      "lang": "css",
      "x": ".card {\n  color: #ff00gg;   /* invalid hex, discarded at parse time */\n  background: red;  /* unaffected, still applies */\n}"
    },
    {
      "t": "p",
      "x": "The invalid declaration is dropped on its own. The rest of the block survives. No console error, no visible clue unless you look at the element. Same story for a unit the property does not accept, a typo'd custom property name, or a value behind a browser flag."
    },
    {
      "t": "p",
      "x": "Other reasons a rule legitimately does nothing while looking perfectly correct:"
    },
    {
      "t": "ul",
      "items": [
        "**The property does not apply to that box.** `width` and `height` are ignored on a non-replaced inline element. `vertical-align` does nothing on a flex item. `gap` does nothing on a block container.",
        "**You set a non-inherited property on an ancestor.** `border` and `padding` do not flow down. `color`, `font-*` and `visibility` do.",
        "**The element is not there yet.** Styling markup a framework renders later, or styling inside a Shadow DOM boundary from outside it, will match nothing.",
        "**A media or container query is false.** `@media (min-width: 768px)` at 767.5 CSS pixels is a real thing on fractional viewport widths.",
        "**Something later in the file sets it again.** Reading your own stylesheet top to bottom is still a legitimate debugging technique."
      ]
    },
    {
      "t": "h2",
      "x": "How specificity is actually counted"
    },
    {
      "t": "p",
      "x": "Specificity is a tuple of three counts: ID selectors, then class-like selectors, then type-like selectors. Browsers compare the first number; if it ties, the second; if that ties, the third. There is no carrying. Twenty classes score 0-20-0 and still lose to a single 0-21-0, and all of them lose to one ID at 1-0-0."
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
          "`*`, `>`, `+`, `~`",
          "0-0-0",
          "The universal selector and all combinators contribute nothing."
        ],
        [
          "`:where(#a, .b)`",
          "0-0-0",
          "`:where()` always scores zero, whatever is inside it."
        ],
        [
          "`p`, `::before`",
          "0-0-1",
          "Type selectors and pseudo-elements."
        ],
        [
          "`.btn`, `[type=\"text\"]`, `:hover`",
          "0-1-0",
          "Classes, attribute selectors and most pseudo-classes rank together."
        ],
        [
          "`#main`",
          "1-0-0",
          "An ID. Unbeatable by classes."
        ],
        [
          "`:is(#main, p)`",
          "1-0-0",
          "`:is()` and `:not()` take the specificity of their *most specific* argument."
        ],
        [
          "`nav ul li a.active`",
          "0-1-4",
          "Long descendant chains are weaker than they feel."
        ],
        [
          "`style=\"color: red\"`",
          "not counted",
          "Wins over every normal author rule, by a separate cascade step."
        ]
      ],
      "caption": "Specificity of common selectors, written as ID-class-type."
    },
    {
      "t": "p",
      "x": "Two practical consequences. First, `:where()` is the tool for low-specificity defaults in a shared stylesheet, because consumers can override it with a plain class. Second, native CSS nesting resolves `&` like `:is()`, which means a nested rule inherits the specificity of the most specific selector in the parent list. This surprises people:"
    },
    {
      "t": "code",
      "lang": "css",
      "x": "#app, .widget {\n  & p { color: red; }   /* specificity 1-0-1, not 0-1-1 */\n}\n\n/* The same rule written flat, with the same result: */\n:is(#app, .widget) p { color: red; }\n\n/* A later, reasonable-looking override that loses: */\n.widget p { color: blue; }  /* 0-1-1. Never applies. */"
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Read the numbers, do not count them",
      "x": "Chrome and Firefox both show the computed specificity of a selector on hover in the Styles pane. Use that instead of counting by hand, especially for anything involving `:is()`, `:not()`, or nesting."
    },
    {
      "t": "h2",
      "x": "Ties are broken by source order, and your bundler owns that"
    },
    {
      "t": "p",
      "x": "When specificity ties, the declaration that appears later wins. Simple rule, annoying in practice, because \"later\" means later in the final document order rather than later in the file you are editing. A `<link>` higher in the `<head>` loses to one below it. An `@import` is hoisted to the top of the stylesheet it appears in, so imported rules come before everything written locally. A bundler that splits CSS into chunks and injects them per route decides injection order at runtime, and dev servers that inject style tags for hot reload frequently produce a different order than the production build."
    },
    {
      "t": "p",
      "x": "If a style works in `npm run dev` and fails in the deployed build, or the other way round, stop reading your source and read the output. View source on the built page, check the order of the stylesheet links, then search the built CSS for the property. The answer is usually sitting there in plain text."
    },
    {
      "t": "h2",
      "x": "Cascade layers sit above specificity"
    },
    {
      "t": "p",
      "x": "`@layer` is the part that breaks people's mental model, because it is evaluated *before* specificity and cannot be out-specified. A statement listing layer names establishes their order, and later layers win for normal declarations:"
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Establish order once, early. Later layers win. */\n@layer reset, vendor, components, overrides;\n\n@layer vendor {\n  #sidebar a.link { color: rebeccapurple; }  /* 1-1-1 */\n}\n\n@layer overrides {\n  a { color: teal; }                         /* 0-0-1 */\n}\n\n/* Result: teal. The layer decided it; the selectors never got compared. */"
    },
    {
      "t": "p",
      "x": "Specificity still matters, but only as a tiebreak *within* a single layer. Across layers it is irrelevant. And unlayered styles are the strongest of all the normal author declarations, which means a stray rule in a stylesheet nobody thought to wrap in `@layer` quietly outranks your carefully ordered system."
    },
    {
      "t": "p",
      "x": "This is the clean way to tame a third-party stylesheet. Import it into a low-priority layer and your own unlayered or later-layered CSS wins without a single `!important`:"
    },
    {
      "t": "code",
      "lang": "css",
      "x": "@layer vendor, app;\n\n@import url(\"bootstrap.css\") layer(vendor);\n\n@layer app {\n  .btn { border-radius: 0; }  /* beats .btn.btn-primary in vendor */\n}"
    },
    {
      "t": "p",
      "x": "`revert-layer` is the companion keyword: it rolls a property back to the value it would have had from earlier layers, which is handy for undoing one property of a component override without knowing what the original value was. Cascade layers shipped across Chrome, Firefox and Safari during the first half of 2022, so support is broad now, but check caniuse for the browsers you actually support before you restructure a stylesheet around them. Some frameworks already emit their rules inside named layers; grep the generated CSS for `@layer` before assuming yours does not."
    },
    {
      "t": "h2",
      "x": "The whole ladder, highest rung first"
    },
    {
      "t": "p",
      "x": "When all of the above fails to explain it, the problem is usually a rung you forgot existed. The cascade sorts declarations in this order:"
    },
    {
      "t": "ol",
      "items": [
        "Transition declarations. An in-flight transition beats everything, including `!important`.",
        "`!important` browser (user agent) styles.",
        "`!important` user styles, which includes browser extensions and OS-level accessibility settings.",
        "`!important` author styles, meaning yours.",
        "Animation declarations. A running `@keyframes` animation beats all normal author rules.",
        "Normal author styles. Almost everything you write lives here.",
        "Normal user styles.",
        "Normal browser styles, the default stylesheet."
      ]
    },
    {
      "t": "p",
      "x": "Rung five explains a specific and maddening bug: an element mid-animation ignores your class because animation declarations outrank normal author declarations, no matter how specific the selector. If an element only misbehaves while something is animating, that is why. The fix is to change the keyframes or stop the animation, not to add another class."
    },
    {
      "t": "p",
      "x": "Rung three explains the reports you cannot reproduce. A user stylesheet, a dark-mode extension or a forced-colors mode can override author `!important`. Those users are not wrong and the platform is working as designed."
    },
    {
      "t": "h2",
      "x": "When !important is the right answer"
    },
    {
      "t": "p",
      "x": "It has real uses. Utility classes that must win by contract, user stylesheets and accessibility overrides, print stylesheets, and overriding inline styles injected by a widget whose JavaScript you do not control. In that last case there is no alternative: nothing in a stylesheet beats an inline style except `!important`."
    },
    {
      "t": "p",
      "x": "What makes it corrosive is that it inverts the structure you built. For important declarations, layer order reverses: the *first* declared layer wins, and important declarations outside any layer become the weakest of the important author declarations. So `!important` inside a vendor layer, added to win one argument, now beats your app layer's `!important` too. Each escalation reduces the number of tools left."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "Two rules worth internalising",
      "x": "Never reach for `!important` before you have read the losing declaration in DevTools and understood *why* it lost. And if you add one, add a comment saying what it is beating, because the next person cannot infer it. Per the spec, the style attribute's precedence also reverses for important declarations, so an `!important` rule in a stylesheet can outrank an `!important` inline style. Test that in your target browsers rather than relying on it from memory."
    },
    {
      "t": "h2",
      "x": "Four things that look like specificity and are not"
    },
    {
      "t": "h3",
      "x": "Shorthands silently resetting longhands"
    },
    {
      "t": "p",
      "x": "A shorthand sets every longhand it covers, including the ones you did not mention, back to their initial values. Order decides the winner, and the direction people get wrong is this one:"
    },
    {
      "t": "code",
      "lang": "css",
      "x": ".hero {\n  background-image: url(hero.jpg);\n  background: #333;  /* wipes background-image back to none */\n}\n\n/* Same trap with font, border, inset, flex, grid-area, transition. */"
    },
    {
      "t": "h3",
      "x": "Custom properties resolving somewhere else"
    },
    {
      "t": "p",
      "x": "`var()` is substituted using the value of the custom property computed *on that element*. Winning the cascade for `color: var(--brand)` is useless if `--brand` is not defined on or inherited by the element. An invalid substitution makes the whole declaration invalid at computed-value time, which falls back to the inherited or initial value rather than to the previous declaration. Check the Computed pane for the custom property itself, not just the property you set."
    },
    {
      "t": "h3",
      "x": "Shadow DOM boundaries"
    },
    {
      "t": "p",
      "x": "Styles from the outer tree and styles inside a shadow root are sorted by context before specificity, and that ordering flips for important declarations. The practical version: a web component's internal styles are not reachable with a more specific selector from outside. You need the component's exposed custom properties, `::part()`, or its own API."
    },
    {
      "t": "h3",
      "x": "Scope proximity"
    },
    {
      "t": "p",
      "x": "`@scope` adds a tiebreak that sits between specificity and source order: among rules with equal specificity, the one whose scope root is nearest the element wins. It is a newer feature with uneven support as of December 2026, so verify on caniuse, but if you are using it, that is a tiebreak that did not exist in your old mental model."
    },
    {
      "t": "h2",
      "x": "A debugging order that works"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Is the rule listed on the element?",
          "x": "Inspect the element, scan the Styles pane for your selector. Not listed means the selector did not match, or the element is not the one you think it is. Stop here and fix the selector."
        },
        {
          "title": "Is the declaration struck through, or flagged?",
          "x": "Struck through means it lost the cascade: read the rule above it that won. A warning icon means the value was invalid and discarded. These are different bugs."
        },
        {
          "title": "Read the winner, from the top of the Styles pane.",
          "x": "DevTools lists matching rules in winning order. The topmost occurrence of the property is the one in effect, and recent Chrome and Firefox builds also label the cascade layer a rule came from."
        },
        {
          "title": "Compare, in this order: origin and importance, layer, inline style, specificity, source order.",
          "x": "Working down the ladder stops you from counting selectors for ten minutes when the real answer was an unlayered rule or a running animation."
        },
        {
          "title": "Fix it at the right level.",
          "code": "/* Weakest workable fix, in order of preference: */\n/* 1. Put the vendor CSS in an earlier layer. */\n/* 2. Lower the other rule's specificity with :where(). */\n/* 3. Match the other rule's specificity and come later in order. */\n/* 4. Only then, and with a comment, !important. */"
        },
        {
          "title": "Confirm in the production build.",
          "x": "If the bug is order-related, the dev server can disagree with the deployed bundle. Check the built CSS before you call it fixed."
        }
      ]
    },
    {
      "t": "p",
      "x": "The general principle: add the weakest thing that wins. Every increase in specificity, every unlayered override, every `!important` removes options from whoever debugs this next, and fairly often that person is you in four months. Low-specificity selectors and a small set of named layers cost a little discipline up front and save the escalation war later."
    },
    {
      "t": "cards",
      "items": [
        {
          "eyebrow": "Guides",
          "title": "CSS Grid vs. Flexbox: How to Choose",
          "desc": "Layout decisions, and the cases where the two genuinely overlap.",
          "href": "/guides/css-grid-vs-flexbox/"
        },
        {
          "eyebrow": "Tools",
          "title": "Color Contrast Checker",
          "desc": "Check WCAG AA and AAA ratios once you have worked out which color is actually winning.",
          "href": "/tools/color-contrast-checker/"
        },
        {
          "eyebrow": "Troubleshooting",
          "title": "How to Diagnose and Fix CORS Errors",
          "desc": "Another failure where the browser is enforcing a rule rather than reporting a bug.",
          "href": "/guides/fix-cors-errors/"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my CSS not working even with !important?",
          "a": "Four common reasons. The selector is not matching, so nothing is being applied at all. The value is invalid and was discarded at parse time. A transition or animation is running, and transitions outrank even important declarations. Or another `!important` is beating yours, which depends on layer order (reversed for important declarations, so earlier layers win) and then on specificity. Inspect the element and look at which declaration is struck through, rather than adding a second `!important`."
        },
        {
          "q": "Does an ID always beat a class in CSS?",
          "a": "Within the same cascade layer and origin, yes, always. Specificity compares ID count first, so 1-0-0 beats 0-50-0. But layers, origins, importance and inline styles are all evaluated before specificity, so an ID selector in an early layer loses to a type selector in a later one, and a normal ID rule loses to any `!important` author rule."
        },
        {
          "q": "What is the specificity of :is(), :where() and :not()?",
          "a": "`:where()` is always 0-0-0, whatever you put inside it, which makes it the right choice for overridable defaults. `:is()` and `:not()` both take the specificity of their most specific argument, so `:not(#id)` scores 1-0-0. Native CSS nesting resolves `&` like `:is()`, so a nested rule under `#app, .widget` carries the ID's specificity."
        },
        {
          "q": "Do cascade layers override specificity?",
          "a": "Layers are compared before specificity, so for normal declarations layer order wins outright and specificity only breaks ties inside a single layer. Later-declared layers beat earlier ones, and any unlayered normal declaration beats all layered ones. For `!important` declarations the whole order reverses: the earliest layer wins and unlayered important styles rank lowest among important author styles."
        },
        {
          "q": "How do I override a third-party stylesheet without !important?",
          "a": "Import it into a cascade layer you declare first: `@layer vendor, app;` then `@import url(\"vendor.css\") layer(vendor);`. Everything in your `app` layer then wins regardless of how specific the vendor selectors are. If you cannot control the import, the fallbacks are matching its specificity and loading your stylesheet after it, or wrapping the component in a scope you control."
        },
        {
          "q": "Why does my style only break while an element is animating?",
          "a": "Animation declarations sit above all normal author declarations in the cascade, and transitions sit above everything including `!important`. While a `@keyframes` animation is running, its declarations for the animated properties win no matter what your selector looks like. Change the keyframes, shorten or remove the animation, or animate a different property."
        },
        {
          "q": "Can a browser extension override my !important styles?",
          "a": "Yes. Important user-origin declarations outrank important author declarations, and user stylesheets, dark-mode extensions and forced-colors mode all live in that origin. This is deliberate accessibility design. It is also why some visual bug reports are impossible to reproduce until you ask which extensions the reporter has enabled."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-07",
  "updated": "2026-12-07",
  "author": "jackson",
  "related": [
    "/guides/postgres-connection-refused/"
  ]
};
