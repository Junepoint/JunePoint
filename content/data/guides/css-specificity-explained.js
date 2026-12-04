module.exports = {
  "slug": "css-specificity-explained",
  "title": "Why Your CSS Rule Is Not Applying",
  "h1": "CSS specificity, cascade layers and !important",
  "eyebrow": "Guides",
  "description": "A debugging order for CSS that will not apply: confirm the declaration is live, count specificity correctly, then check what outranks it in the cascade.",
  "standfirst": "Specificity gets blamed for most of these bugs and causes maybe half of them. Here is how the cascade actually picks a winner, and how to find out which rule won without guessing.",
  "keywords": [
    "css specificity",
    "cascade layers",
    "css not applying",
    "important css",
    "css cascade order",
    "specificity calculation"
  ],
  "cardDesc": "Work out why a CSS declaration loses: specificity tuples, cascade layers, inline styles and !important.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Specificity is a tuple, not a score. `(id, class, type)` is compared component by component, so eleven classes never outrank a single ID.",
        "Many \"not applying\" bugs have nothing to do with specificity. The declaration was dropped as invalid, the selector never matched, or the property is not inherited.",
        "Four things beat specificity outright: layer order, a `style` attribute, `!important`, and a running transition or animation.",
        "`@layer` settles the winner *before* specificity is consulted, which makes it the honest fix for a utility class losing to a component rule.",
        "`!important` reverses layer order. The first layer wins among important declarations, and unlayered important loses to every layered one.",
        "Equal specificity is broken by document order, which in a bundled app means import order. That is why a rule can win locally and lose in production."
      ]
    },
    {
      "t": "h2",
      "x": "Rule out the boring causes first"
    },
    {
      "t": "p",
      "x": "Open the element in DevTools and look at the Styles pane. Your declaration will be in one of three states, and each points at a different bug. If it is shown with a strikethrough, something overrode it and the rest of this article applies. If the rule is listed but the single declaration is greyed out or carries a warning triangle, the parser threw the value away. If the rule does not appear at all, the selector never matched this element, or the stylesheet never arrived."
    },
    {
      "t": "p",
      "x": "That third case is worth a second look before you start editing selectors. A sheet can 404 in production while loading fine from a dev server. A rule inside `@media`, `@supports` or `@container` is invisible until its condition is true. Elements inside a shadow root do not see page styles unless the component opted in. And a selector with a stray space (`.card .title` instead of `.card.title`) is a perfectly valid selector that matches nothing in your markup."
    },
    {
      "t": "p",
      "x": "The silent-drop case is the most annoying because the rest of the rule works fine. CSS discards invalid declarations individually: a missing unit (`width: 100`), a typo in the property name (`font-wieght: 600`), a value in the wrong syntax for that property. Nothing is logged to the console. The declaration simply does not exist. Two other quiet overrides live in this category: a duplicate property later in the same rule block always wins, and a shorthand like `background` resets every longhand you set above it, including `background-color`."
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Two checks before you touch a selector",
      "x": "`document.querySelector('.price').matches('.card .price')` tells you whether the selector matches that element. `getComputedStyle(el).color` tells you the value that actually won. If `matches()` returns `true` and the computed value is still wrong, you have a cascade problem rather than a selector problem."
    },
    {
      "t": "h2",
      "x": "How specificity is really counted"
    },
    {
      "t": "p",
      "x": "Specificity is three numbers: IDs, then classes, then element types. Compare them left to right and stop at the first difference. The old mental model of 100 points per ID and 10 per class is wrong in a way that matters, because it implies ten classes tie one ID. They do not. A selector with one ID beats a selector with a hundred classes and always will."
    },
    {
      "t": "table",
      "head": [
        "Selector",
        "Specificity",
        "Why"
      ],
      "rows": [
        [
          "`*`, `>`, `+`, `~`",
          "(0,0,0)",
          "The universal selector and combinators contribute nothing"
        ],
        [
          "`li`",
          "(0,0,1)",
          "One element type"
        ],
        [
          "`li::marker`",
          "(0,0,2)",
          "Pseudo-elements count in the type column"
        ],
        [
          "`.card`, `[data-open]`, `:hover`",
          "(0,1,0)",
          "Classes, attribute selectors and pseudo-classes share a column"
        ],
        [
          "`#main`",
          "(1,0,0)",
          "One ID beats any number of classes"
        ],
        [
          "`.card .title`",
          "(0,2,0)",
          "Two classes"
        ],
        [
          "`a:not(.external)`",
          "(0,1,1)",
          "`:not()` takes the specificity of its most specific argument"
        ],
        [
          "`:is(.promo, #hero) p`",
          "(1,0,1)",
          "`:is()` and `:has()` also inherit their heaviest argument"
        ],
        [
          "`:where(.promo, #hero) p`",
          "(0,0,1)",
          "`:where()` always contributes zero"
        ],
        [
          "`style=\"color: red\"`",
          "n/a",
          "Not a selector, and it outranks every selector in the same origin"
        ]
      ],
      "caption": "Specificity components, compared left to right rather than summed."
    },
    {
      "t": "p",
      "x": "`:where()` is the useful one here. Wrapping the context part of a selector in it keeps the match but drops the weight, which is how library authors publish defaults that consumers can override with a plain class. `:is()` looks similar and behaves oppositely: it quietly imports the specificity of the worst-case branch, so one ID in a long `:is()` list makes the whole selector an ID selector."
    },
    {
      "t": "p",
      "x": "CSS nesting has the same trap. A nested selector gets the specificity of `:is()` applied to the parent selector list, so a single ID anywhere in that list pushes every child rule up with it."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Parent list contains an ID, so the nested rule is (1,0,1), not (0,1,1). */\n.card, #promo {\n  & .title { color: #1a1a1a; }\n}\n\n/* Same match, far lower weight: (0,0,1). */\n:where(.card, #promo) .title { color: #1a1a1a; }"
    },
    {
      "t": "p",
      "x": "When two declarations have identical specificity, the later one in document order wins. In a single hand-written stylesheet that is obvious. In an app where CSS is injected by a bundler, a CSS-in-JS runtime or a lazily loaded component, document order is decided by module graph and load timing, which is why the same two rules can resolve differently between dev and a production build. If you are fighting that, the fix is a layer, not another class."
    },
    {
      "t": "h2",
      "x": "What outranks specificity"
    },
    {
      "t": "p",
      "x": "The cascade consults specificity late. Several comparisons happen first, and if any of them separates two declarations, specificity is never examined. Lowest priority first:"
    },
    {
      "t": "ol",
      "items": [
        "User-agent normal declarations (the browser's own defaults).",
        "User normal declarations, from a user stylesheet or an extension.",
        "Author normal declarations, layer by layer in the order the layers were declared, with unlayered styles treated as the last and strongest layer.",
        "A normal declaration in a `style` attribute, which beats every selector-matched author rule regardless of specificity.",
        "Declarations from a running `@keyframes` animation. These override inline styles.",
        "Author `!important` declarations, in **reverse** layer order, with unlayered important the weakest and `style=\"... !important\"` the strongest.",
        "User `!important`, then user-agent `!important`. This is how accessibility overrides such as forced colors win.",
        "Declarations from a running transition, which sit above everything else while the transition is in flight."
      ]
    },
    {
      "t": "p",
      "x": "Two consequences catch people out. An element mid-animation ignores your inline style, so a value that looks correct in the DOM inspector is not the value being painted. And `!important` in a `style` attribute cannot be beaten from an author stylesheet at all, which is the usual explanation for a third-party widget that refuses every override you write."
    },
    {
      "t": "h2",
      "x": "Cascade layers change the question"
    },
    {
      "t": "p",
      "x": "`@layer` lets you declare priority explicitly instead of encoding it in selector weight. Layers are ordered by first declaration, and for normal declarations a later layer beats an earlier one no matter how weak its selectors are. One line at the top of your entry sheet is usually all the configuration you need."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Declare the order once, up front. Later layers win for normal declarations. */\n@layer reset, vendor, components, utilities;\n\n/* @import must come before style rules, after the layer statement. */\n@import url(\"vendor/datepicker.css\") layer(vendor);\n\n@layer components {\n  .card .title { color: #1a1a1a; }   /* (0,2,0) */\n}\n\n@layer utilities {\n  .text-brand { color: #0b63ce; }    /* (0,1,0) and it still wins */\n}\n\n/* Unlayered rules act as the last layer, so this beats both of the above. */\n.debug-outline { outline: 2px solid magenta; }"
    },
    {
      "t": "p",
      "x": "Note the `layer()` function on `@import`. That is the cleanest answer to an uncooperative vendor stylesheet: pull it into a low layer you control and every rule in it loses to your own CSS, including its ID selectors. The vendor file needs no modification. Its `!important` declarations still win, because importance is compared before layers."
    },
    {
      "t": "p",
      "x": "Important declarations invert layer order, which is the part of the feature most likely to surprise you the first time."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "@layer base, overrides;\n\n@layer base {\n  .alert { color: red !important; }     /* wins: first layer, important */\n}\n\n@layer overrides {\n  .alert { color: blue !important; }    /* loses, despite coming later */\n}\n\n.alert { color: green !important; }     /* loses to both: unlayered important is weakest */"
    },
    {
      "t": "p",
      "x": "There is also a `revert-layer` keyword for stepping back one rung. Used inside a layer, it rolls a property back to the value it would have had if that layer did not exist. Used in an unlayered rule it behaves like `revert` and falls back to the previous origin, which is rarely what you meant, so keep it inside a layer."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "@layer reset {\n  button { border-radius: 0; }\n}\n\n@layer components {\n  .button { border-radius: 999px; }\n  /* Back to the reset value, without redeclaring it. */\n  .button.is-square { border-radius: revert-layer; }\n}"
    },
    {
      "t": "note",
      "kind": "info",
      "title": "Support and tooling",
      "x": "`@layer` shipped in Chrome, Edge, Firefox and Safari during 2022 and is in every current release of those browsers as of December 2026. Check your own support baseline before relying on it, and confirm against caniuse rather than this page. Current DevTools in Chrome and Firefox show the owning layer next to each rule, which makes a layer mistake much easier to see than a specificity one."
    },
    {
      "t": "h2",
      "x": "When !important is defensible"
    },
    {
      "t": "p",
      "x": "The blanket advice to never use `!important` is too strong. It is the right tool in a few narrow places: a utility class whose entire job is to force one property, a print stylesheet, a debugging outline you will delete in ten minutes, and an override against markup you cannot edit, such as a widget that writes inline styles. In those cases it expresses the intent accurately."
    },
    {
      "t": "p",
      "x": "The cost is that it is not a priority bump, it is a jump to a different tier. Once a property is important somewhere, the only way to beat it is another important declaration, so the next override has to be important too, and the one after that. The escalation ends with an entire file of important rules and no way left to make an exception. Layers give you the same outcome with a reversible mechanism, and `:where()` gives you low-weight defaults, so reach for those first."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "Do not use !important to beat a transition",
      "x": "A running transition outranks author `!important`. If a value snaps back during an interaction, the problem is the transition, not the weight of your rule. Change the transitioned property or the state that triggers it."
    },
    {
      "t": "h2",
      "x": "A debugging order that works"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Confirm the declaration exists",
          "x": "Find the rule in the Styles pane. Greyed out means invalid value or unknown property. Absent means the selector did not match or the sheet did not load.",
          "code": "document.styleSheets.length\ndocument.querySelectorAll('.card .price').length"
        },
        {
          "title": "Read the computed value, not the rule list",
          "x": "The Computed tab shows the winner and lets you expand it to see every rule that lost. This is faster and more reliable than counting specificity by hand.",
          "code": "getComputedStyle(document.querySelector('.price')).color"
        },
        {
          "title": "Check for an out-of-band winner",
          "x": "Look for a `style` attribute on the element, an `!important` in the winning rule, an active animation, or a transition in flight. Any of these means specificity is irrelevant."
        },
        {
          "title": "Check layer order",
          "x": "If both rules are layered, the later layer wins for normal declarations and the earlier layer wins for important ones. Unlayered normal styles beat all layered normal styles."
        },
        {
          "title": "Only now compare specificity",
          "x": "Write both tuples out. If they are equal, the winner is whichever comes later in document order, which in a bundled app means import order."
        },
        {
          "title": "Fix it at the right level",
          "x": "Prefer a layer or `:where()` over adding weight. Adding a class or an ID to win an argument raises the floor for every future override, which is how a stylesheet becomes unmaintainable."
        }
      ]
    },
    {
      "t": "p",
      "x": "One last check that catches a whole class of false alarms: not every property inherits. Setting `font-family` on a container reaches its descendants; setting `border` or `padding` does not. If a child looks unstyled and no rule appears to be fighting you, confirm the property is inheritable before assuming the cascade is at fault. The same applies to properties that do not apply to the element's display type, such as `width` on a non-replaced inline element. For the layout side of that problem, our [Grid and Flexbox guide](/guides/css-grid-vs-flexbox/) covers which container governs which property."
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my CSS not working even with !important?",
          "a": "Something is in a higher tier. A running transition beats author !important, as does an !important declaration in a style attribute, a user stylesheet or a forced-colors mode. Another author !important can also beat yours: within the author origin, important declarations compare in reverse layer order, so an earlier layer wins and an unlayered important loses to every layered one. Check for an inline style on the element before anything else."
        },
        {
          "q": "Do 10 classes beat an ID in CSS?",
          "a": "No. Specificity is a three-part tuple compared column by column, not a sum. The ID column is checked first, so (1,0,0) beats (0,10,0) and would beat (0,100,0). The 100/10/1 points model is a teaching simplification that gives the wrong answer here."
        },
        {
          "q": "How do I override a third-party stylesheet without !important?",
          "a": "Import it into a low cascade layer: @layer reset, vendor, app; then @import url(\"vendor.css\") layer(vendor);. Every normal declaration in that file now loses to your own CSS regardless of its selector weight, and you did not have to edit the vendor file. Its !important declarations still win, because importance is compared before layer order."
        },
        {
          "q": "Does an inline style always win?",
          "a": "No. A normal inline style beats every selector-matched author rule, which is why it feels unbeatable, but it loses to any author !important declaration and to a running animation or transition. An inline style marked !important is the strongest thing an author can write and cannot be overridden from a stylesheet."
        },
        {
          "q": "Why did my utility class stop working after I added a component style?",
          "a": "A utility is usually a single class, (0,1,0), while a component rule is often two or three, so the component wins on specificity and the utility looks broken. Put the utilities in a later cascade layer than the components. The weight stays low and the utility still wins, which is what layers are for."
        },
        {
          "q": "How do I see which CSS rule is winning?",
          "a": "Use the Computed tab in DevTools rather than the Styles list. It shows the winning value and expands to every rule that contributed, in cascade order, including the layer each one came from. In the console, getComputedStyle(el).propertyName gives you the resolved value, and el.matches(selector) confirms whether a selector applies to that element at all."
        },
        {
          "q": "Is there a way to lower a selector's specificity without changing what it matches?",
          "a": "Yes. Wrap the parts you do not want counted in :where(), which always contributes zero. :where(#app) .title matches the same elements as #app .title but scores (0,1,0) instead of (1,1,0). Do not confuse it with :is(), which takes the specificity of its most specific argument."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox: How to Choose",
          "desc": "Which module to reach for, and why 1fr tracks overflow.",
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
          "desc": "The same debugging habit applied to stale state and render timing.",
          "href": "/guides/react-usestate-not-updating/",
          "eyebrow": "Guide"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-04",
  "updated": "2026-12-04",
  "author": "jackson",
  "related": [
    "/guides/postgres-connection-refused/"
  ]
};
