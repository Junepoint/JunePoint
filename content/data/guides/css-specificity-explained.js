module.exports = {
  "slug": "css-specificity-explained",
  "title": "Why Your CSS Rule Is Not Applying",
  "h1": "Why your CSS rule is not applying",
  "eyebrow": "Guides",
  "description": "Specificity, cascade layers, inline styles and !important, in the order the browser actually evaluates them, plus the failures that are not specificity at all.",
  "standfirst": "A rule that does not apply has either lost the cascade or never matched. These are different bugs. Here is how to tell them apart in about ten seconds, and what to do about each.",
  "keywords": [
    "css specificity",
    "css rule not applying",
    "cascade layers",
    "css important",
    "specificity calculation"
  ],
  "cardDesc": "Tell a lost cascade battle from a selector that never matched, and fix the right one.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Open DevTools first. A declaration shown struck through **lost** the cascade. A declaration that does not appear at all means the selector **never matched**.",
        "Specificity is compared component by component, not as a number. One ID selector (`1-0-0`) beats any number of classes (`0-99-0`).",
        "Cascade layers are compared **before** specificity. A bare `p` in a later layer beats `#main .post p` in an earlier one.",
        "For `!important` declarations the layer order reverses, and unlayered `!important` becomes the weakest author declaration rather than the strongest.",
        "`:where()` contributes zero specificity. `:is()`, `:not()` and `:has()` take the specificity of their most specific argument, which surprises people constantly.",
        "Plenty of rules lose for reasons unrelated to specificity: an invalid value, a shorthand later in the file, a non-inherited property, or a media query that is not matching."
      ]
    },
    {
      "t": "lede",
      "x": "Most of the time the rule is applying. It is applying and losing. That distinction matters because the two failures have almost nothing in common: one is a cascade problem you solve by changing weight or order, the other is a matching problem you solve by fixing the selector or the markup. Guessing which one you have is how an afternoon disappears, so start by looking."
    },
    {
      "t": "h2",
      "x": "Step one: decide which failure you have"
    },
    {
      "t": "p",
      "x": "Select the element in the inspector and read the Styles pane. Your rule will be in one of three states. It is listed with the declaration struck through, which means the selector matched and some other declaration won. It is listed and not struck through, in which case the property is winning and your problem is elsewhere, probably a different property or a different element. Or it is not listed, which means the selector did not match this element at all."
    },
    {
      "t": "p",
      "x": "Firefox adds something useful here: it flags declarations that are syntactically fine but have no effect, such as `width` on an inline element, and explains why in a tooltip. Chrome and Safari show invalid values with a warning marker. Both are quicker than reasoning about it from first principles."
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Check you selected the element you think you did",
      "x": "Component frameworks love wrapper elements. If your rule targets `.card` and the padding you expected is not showing, confirm that the node you highlighted is the element carrying the `card` class and not a child or a wrapper div that happens to occupy the same box."
    },
    {
      "t": "h2",
      "x": "The cascade, in the order it is evaluated"
    },
    {
      "t": "p",
      "x": "Specificity is one step in a longer sequence, and it is a late one. The browser works down this list and stops as soon as one step produces a single winner."
    },
    {
      "t": "table",
      "head": [
        "Step",
        "What is compared",
        "Note"
      ],
      "rows": [
        [
          "1. Origin and importance",
          "User agent, user and author stylesheets, with normal and important declarations interleaved",
          "Author `!important` beats author normal, but loses to user `!important`. This is how user accessibility overrides are meant to work."
        ],
        [
          "2. Context",
          "Shadow DOM tree boundaries",
          "Only relevant if you are using web components."
        ],
        [
          "3. Cascade layers",
          "Order the layers were declared in",
          "Reversed for `!important`. Unlayered normal declarations win; unlayered important ones lose."
        ],
        [
          "4. The style attribute",
          "Inline styles beat any selector",
          "Not part of the specificity triple. Only an `!important` author declaration can beat an inline normal one."
        ],
        [
          "5. Specificity",
          "The `a-b-c` triple, compared left to right",
          "The part everyone means when they say \"specificity\"."
        ],
        [
          "6. Order of appearance",
          "Last matching declaration in source order",
          "The final tiebreak, and the reason stylesheet concatenation order matters."
        ]
      ],
      "caption": "Simplified cascade order. Active CSS transitions sit above everything, and animations sit between important and normal author declarations."
    },
    {
      "t": "p",
      "x": "Two consequences fall out of this table. First, if your rule is losing you do not have to raise its specificity, you can often just move it later or into a later layer. Second, specificity never rescues a declaration that has already lost on origin, layer or the style attribute. Adding another class to a selector that is losing to an inline style is wasted effort."
    },
    {
      "t": "h2",
      "x": "How specificity is actually counted"
    },
    {
      "t": "p",
      "x": "Three buckets. IDs, then classes plus attribute selectors plus pseudo-classes, then element types plus pseudo-elements. Combinators (`>`, `+`, `~`, the descendant space) and the universal selector `*` count for nothing. The result is written as a triple and compared from the left, so it behaves like version numbers rather than like a three-digit integer."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* 0-0-1 */   p { }\n/* 0-1-0 */   .card { }\n/* 0-1-1 */   p.card { }\n/* 0-2-1 */   .page .card p { }\n/* 0-2-0 */   a[href^=\"https\"]:hover { }\n/* 1-0-1 */   #sidebar a { }\n/* 0-0-2 */   li::before { }\n\n/* The classic surprise: this loses to #sidebar a */\n/* 0-4-1 */   .site .nav .list .item a { }"
    },
    {
      "t": "p",
      "x": "That last pair is worth sitting with. Four classes and a type selector lose to one ID and a type selector, and no amount of further nesting will change it, because the comparison never gets past the first component. If you are in a codebase where IDs are used for styling, you will hit this wall repeatedly. The fix is to stop fighting it: either remove the ID from the selector, or move your rule into a later cascade layer where specificity stops mattering."
    },
    {
      "t": "h2",
      "x": "The selectors that do not count how you expect"
    },
    {
      "t": "p",
      "x": "Functional pseudo-classes changed the rules, and most specificity intuition predates them."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* :where() always contributes 0. Its arguments are free. */\n:where(.theme-dark) .button { }       /* 0-1-0 */\n\n/* :is() takes its MOST specific argument. */\n:is(#app, .app) .button { }           /* 1-1-0 */\n\n/* :not() does too. This is not a negation discount. */\n.button:not(#disabled) { }            /* 1-1-0 */\n\n/* :has() follows the same rule as :is(). */\n.card:has(#badge) { }                 /* 1-1-0 */\n\n/* Native nesting behaves like :is() on the parent selector list. */\n.card, #promo {\n  & .title { }                        /* 1-1-0, because of #promo */\n}"
    },
    {
      "t": "p",
      "x": "`:where()` is the most useful of these for library and reset authors. Wrapping a reset in `:where()` gives it zero weight, so any author rule beats it without an arms race. The trap is the opposite case: a single ID inside an `:is()` or a nesting parent list quietly promotes every descendant rule to `1-x-y`, and nothing in the source looks unusual. If a nested block is beating rules you expected to win, expand the parent selector list and look for an ID."
    },
    {
      "t": "h2",
      "x": "Cascade layers outrank specificity entirely"
    },
    {
      "t": "p",
      "x": "This is the part that most often produces the \"my rule is more specific and it still loses\" bug report. Layer order is step three. Specificity is step five. Specificity is only consulted when two declarations are in the same layer."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "@layer reset, vendor, app;\n\n@layer vendor {\n  #widget .button { background: rebeccapurple; }  /* 1-1-0 */\n}\n\n@layer app {\n  .button { background: white; }                  /* 0-1-0, and it WINS */\n}\n\n/* An unlayered rule beats every layer, for normal declarations */\n.button { background: black; }                    /* this wins overall */"
    },
    {
      "t": "p",
      "x": "The ordering is fixed by the `@layer reset, vendor, app;` statement at the top, regardless of where the blocks themselves appear in the file or which file they come from. That is the whole point: you declare the priority once and then stop thinking about import order. Layers have been in Chrome, Edge, Firefox and Safari since early 2022, so support is broad as of December 2026, but check caniuse against your own support floor before relying on it."
    },
    {
      "t": "p",
      "x": "One behaviour catches people out. Unlayered styles are treated as an implicit final layer, which is why the bare `.button` rule above wins. Mixing layered and unlayered CSS in the same project means your unlayered rules silently outrank everything you carefully organised, which is fine if intentional and confusing if not."
    },
    {
      "t": "h2",
      "x": "!important, and why it is not a bigger hammer than you think"
    },
    {
      "t": "p",
      "x": "`!important` moves a declaration into a different importance band, where it competes only against other important declarations. Inside that band, the layer order reverses."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "@layer base, overrides;\n\n@layer base {\n  .lead { color: black !important; }   /* WINS: earlier layer wins for !important */\n}\n\n@layer overrides {\n  .lead { color: red !important; }     /* loses */\n}\n\n/* And unlayered !important is now the WEAKEST author declaration */\n.lead { color: blue !important; }      /* loses to both */"
    },
    {
      "t": "p",
      "x": "The reversal is deliberate. It lets a low-level layer lock a value that later layers cannot casually undo, which is how a design system can enforce a non-negotiable token. It also means that pasting `!important` into a file at random now has unpredictable results in a layered codebase."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "One legitimate use, several bad ones",
      "x": "`!important` is the right answer when you need to beat an inline style you do not control, typically one written by a third-party script. It is the wrong answer when you are losing to another stylesheet you own, because the next person will answer your `!important` with theirs, and the file ends with thirty of them and no way to reason about any of it."
    },
    {
      "t": "h2",
      "x": "Losses that have nothing to do with specificity"
    },
    {
      "t": "p",
      "x": "Before you reach for a stronger selector, rule these out. Each one produces the same symptom and none of them are fixed by weight."
    },
    {
      "t": "ul",
      "items": [
        "**An invalid value.** The browser discards the declaration and keeps the previous one. `margin: 10` without a unit, `color: #ff00ff00` in a context that rejects it, a custom property that resolved to an empty string. DevTools marks these.",
        "**A shorthand later in the file.** `background: blue` resets `background-image`. `font: 16px/1.4 sans-serif` resets `font-weight`. The shorthand wins on source order and wipes out longhands you set earlier.",
        "**The property does not inherit.** Setting `border` on a parent does nothing for children. Only a specific set of properties, mostly typographic, inherit by default.",
        "**A media or container query that is not matching.** The rule is real but the condition is false, so the rule never enters the cascade. Check the breakpoint, and check that the container actually has containment applied.",
        "**Build and import order.** With bundlers, CSS modules or utility frameworks, the order your source files appear in is not always the order the output has. Read the compiled stylesheet, not the source.",
        "**Shadow DOM.** Author styles from the outer document do not reach inside a shadow tree except through inherited properties, `::part()` and custom properties.",
        "**The element is not painted where you think.** A rule can win and still look broken because of stacking context, `overflow: hidden` on an ancestor, or a transform creating a new containing block."
      ]
    },
    {
      "t": "h2",
      "x": "A debugging order that works"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Confirm the selector matched",
          "x": "Find your rule in the Styles pane. Absent means it never matched. Test the selector against the live document before changing anything else.",
          "code": "document.querySelectorAll('.site .nav .item a').length"
        },
        {
          "title": "Find out what beat it",
          "x": "Switch to the Computed tab, expand the property, and read the winning declaration and the file it came from. This is faster than scanning the Styles pane for strikethroughs, and it tells you exactly which rule you are up against."
        },
        {
          "title": "Classify the win",
          "x": "Is the winner in a later layer, an inline style, an `!important`, or just more specific? Each needs a different response, and only the last one calls for touching your selector."
        },
        {
          "title": "Prefer order and layers to weight",
          "x": "Moving a rule into a later layer, or later in the same layer, solves the problem without raising specificity. Raising specificity solves it today and creates the next person's problem."
        },
        {
          "title": "If you must reset, reset precisely",
          "x": "`revert-layer` rolls a property back to the value from the previous layer. `revert` goes back to the user agent or user value. `unset` resolves to inherit or initial depending on the property. `initial` is almost never what you want for layout properties, because the initial value of `display` is `inline`.",
          "code": ".card .title {\n  color: revert-layer;\n}"
        }
      ]
    },
    {
      "t": "h2",
      "x": "Patterns that keep this from recurring"
    },
    {
      "t": "p",
      "x": "Flat selectors are the single biggest win. A rule like `.card__title` has specificity `0-1-0` and can be beaten by anything, which sounds like a weakness and is actually the property you want: predictable, low, uniform weight across a codebase means source order decides, and source order is something you control. Deep descendant chains create a ladder that every future override has to climb."
    },
    {
      "t": "p",
      "x": "Declare your layer order once, at the top of your entry stylesheet, with third-party CSS in an early layer and your own code later. Then you never have to out-specify a vendor stylesheet again. Wrap resets and defaults in `:where()` so they cost nothing. Keep IDs out of selectors; use them for anchors and `for` attributes, which is what they are good at. And treat every `!important` in your own code as a bug report about the cascade rather than a solution, because that is usually what it is."
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my more specific CSS rule not working?",
          "a": "Almost always because specificity is not the step that decided it. Check in order: is the winner an inline style, is it in a later cascade layer, is it marked `!important`, or is your value invalid and being discarded? Specificity is only compared between declarations that already tie on origin, layer and the style attribute."
        },
        {
          "q": "How do I override an inline style without !important?",
          "a": "You cannot, in CSS alone. The style attribute beats every selector in the same origin and importance band. Your options are `!important` in your own stylesheet, removing the attribute with JavaScript, or stopping whatever is writing it. If a third-party widget is setting it on every render, `!important` is the pragmatic answer."
        },
        {
          "q": "Does !important override cascade layers?",
          "a": "Yes, it moves the declaration into the important band where layer order is reversed. So `!important` in an early layer beats `!important` in a later one, and `!important` in an unlayered rule is the weakest author declaration of the three. This trips up people who expect `!important` to be a flat trump card."
        },
        {
          "q": "What is the specificity of :is() and :where()?",
          "a": "`:where()` always contributes zero, no matter what is inside it. `:is()` contributes the specificity of its most specific argument, so `:is(#app, .app)` counts as `1-0-0`. `:not()` and `:has()` follow the same rule as `:is()`. Native CSS nesting treats the parent selector list like `:is()`, so a single ID in that list promotes everything nested under it."
        },
        {
          "q": "Can a lot of classes beat one ID selector?",
          "a": "No. The triple is compared component by component from the left, so `1-0-0` beats `0-50-0` and always will. There is no carry between columns. If you need to beat an ID selector without adding one, put your rule in a later cascade layer, since layer order is evaluated before specificity."
        },
        {
          "q": "Why does my rule work in DevTools but not in the stylesheet?",
          "a": "Editing a declaration in the Styles pane applies it as an inline-equivalent override on that element, which skips most of the cascade. When you move the same declaration into a stylesheet it has to compete normally. If the behaviour changes, the cause is cascade position, not the value itself."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox",
          "desc": "Which layout model fits the problem, and where each one quietly fails.",
          "href": "/guides/css-grid-vs-flexbox/",
          "eyebrow": "Guides"
        },
        {
          "title": "React useState Not Updating",
          "desc": "The other \"my change is not showing up\" bug, five causes deep.",
          "href": "/guides/react-usestate-not-updating/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "Color Contrast Checker",
          "desc": "Check a foreground and background pair against WCAG AA and AAA.",
          "href": "/tools/color-contrast-checker/",
          "eyebrow": "Tool"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-24",
  "updated": "2026-12-24",
  "author": "jackson",
  "related": []
};
