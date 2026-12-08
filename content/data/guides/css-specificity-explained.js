module.exports = {
  "slug": "css-specificity-explained",
  "title": "Why Your CSS Rule Is Not Applying",
  "h1": "CSS specificity, cascade layers and !important",
  "eyebrow": "CSS",
  "description": "A debugging order for CSS that will not apply: confirm the selector matches, count specificity correctly, then check cascade layers and !important.",
  "standfirst": "Specificity is only one of six things the browser compares, and it is rarely the first one to go wrong. Here is how to find the declaration that is actually winning.",
  "keywords": [
    "css specificity",
    "css not applying",
    "cascade layers",
    "css important",
    "css cascade order"
  ],
  "cardDesc": "Find the declaration that is actually winning, using the cascade order the browser really uses.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Ask the questions in order: does the selector match, is the declaration valid, and only then is something more specific beating it.",
        "Specificity is three numbers compared left to right: IDs, then classes/attributes/pseudo-classes, then types and pseudo-elements. Eleven classes still lose to one ID.",
        "Cascade layers are compared **before** specificity. A `#sidebar .link` rule in an early layer loses to a plain `.link` rule in a later layer.",
        "`!important` is not a bigger number. It moves the declaration into a different bucket, and it reverses the order of both origins and layers.",
        "DevTools strikes through every declaration that lost. Reading that is faster than counting selectors by hand."
      ]
    },
    {
      "t": "p",
      "x": "**Open DevTools, select the element, and look at whether your declaration appears struck through.** That single observation splits the problem in two. A struck-through declaration matched the element and lost the cascade, so the question is what beat it. A declaration that does not appear at all never matched, and specificity has nothing to do with it."
    },
    {
      "t": "p",
      "x": "Most reports of broken specificity turn out to be a selector that does not match, a value the parser threw away, or a cascade layer nobody knew was there. The sections below follow that order, from the cheapest check to the most involved."
    },
    {
      "t": "h2",
      "x": "First confirm the rule reaches the element"
    },
    {
      "t": "p",
      "x": "If the rule is missing from the Styles pane entirely, work backwards through the delivery path. Did the stylesheet load? Check the Network tab for a 200 and a response body that contains your class name. Build tools are a frequent culprit: a CSS Modules class written as `.title` ships as something like `Button_title__a9f31`, and a purge step in a utility framework will drop a class whose name you assembled at runtime from a string."
    },
    {
      "t": "p",
      "x": "When the stylesheet is present but the rule is not, the selector is the problem. Two mistakes account for most of it."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* A space means descendant. No space means the same element. */\n.btn .primary { }   /* a .primary inside a .btn */\n.btn.primary  { }   /* one element with both classes */\n\n/* > is a direct child. A wrapper div silently breaks this. */\n.card > .title { }  /* fails for .card > div > .title */\n\n/* Attribute selectors are exact by default. */\n[data-state=\"open\"] { }      /* no match for data-state=\"open loading\" */\n[data-state~=\"open\"] { }     /* matches a space-separated list */"
    },
    {
      "t": "p",
      "x": "Also check the obvious state conditions. A `:hover` rule will not show up while the pointer is elsewhere, though DevTools can force element state. A rule inside `@media (min-width: 64rem)` does nothing in a narrow window. A rule inside `@supports` for a feature the browser lacks is dead weight. And a selector aimed at the internals of a native form control may have nothing to attach to, since those parts are only reachable through the specific pseudo-elements each engine chooses to expose."
    },
    {
      "t": "h2",
      "x": "How specificity is actually counted"
    },
    {
      "t": "p",
      "x": "Specificity is a tuple of three counts, usually written `(a,b,c)` or `0-1-0`. Count your selector once and the ambiguity disappears."
    },
    {
      "t": "table",
      "head": [
        "Component",
        "What counts",
        "Examples"
      ],
      "rows": [
        [
          "a (IDs)",
          "ID selectors",
          "`#hero`"
        ],
        [
          "b (classes)",
          "Classes, attribute selectors, most pseudo-classes",
          "`.card`, `[disabled]`, `:hover`, `:nth-child(2)`"
        ],
        [
          "c (types)",
          "Element types and pseudo-elements",
          "`div`, `a`, `::before`, `::placeholder`"
        ],
        [
          "Nothing",
          "Universal selector and combinators",
          "`*`, `>`, `+`, `~`, descendant space"
        ]
      ],
      "caption": "The three specificity buckets. Combinators and the universal selector contribute zero."
    },
    {
      "t": "p",
      "x": "Comparison is left to right, and there is no carrying between columns. `(0,11,0)` loses to `(1,0,0)`. That is the rule people find counterintuitive, and it is also why ID selectors in a stylesheet cause trouble later: nothing short of another ID, an inline style, an earlier layer or `!important` will get past one."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* 0,0,1 */  p { }\n/* 0,1,1 */  p.lede { }\n/* 0,2,1 */  a.btn:hover { }\n/* 0,3,0 */  .card .title.is-active { }\n/* 1,0,0 */  #hero { }\n/* 1,1,0 */  #hero .title { }\n\n/* :where() always contributes zero, so this whole thing is 0,0,1 */\n/* 0,0,1 */  :where(.theme-dark, #app) p { }\n\n/* :is(), :not() and :has() take the specificity of their most\n   specific argument, even when a different argument matched. */\n/* 1,0,0 */  :is(#app, article) { }\n/* 0,1,1 */  p:not(.lede) { }\n/* 0,2,0 */  .card:has(.badge) { }"
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Use :where() for defaults you want people to override",
      "x": "Wrapping the scoping part of a selector in `:where()` drops it to zero specificity, so a single class in application code can beat it. `:where(.prose) h2 { margin-block-start: 2em; }` is overridable by `.page-title { margin-block-start: 0; }`. This is how several CSS resets and component libraries keep their defaults polite."
    },
    {
      "t": "p",
      "x": "Inline `style` attributes are not part of the tuple at all. In the modern cascade they are a separate comparison step that happens before specificity is considered, which is why an inline style beats any selector of the same origin and importance. It does not beat an `!important` declaration in a stylesheet, because importance is compared earlier still."
    },
    {
      "t": "h2",
      "x": "The full cascade order, in the order it runs"
    },
    {
      "t": "p",
      "x": "Specificity is step five of six. Everything above it decides the winner before specificity gets a vote, and that is usually where the surprise lives."
    },
    {
      "t": "table",
      "head": [
        "Step",
        "What is compared",
        "Why it bites"
      ],
      "rows": [
        [
          "1. Origin and importance",
          "Transitions, important user-agent, important user, important author, animations, normal author, normal user, normal user-agent",
          "An in-flight CSS transition outranks even `!important`. Important user styles outrank important author styles, by design."
        ],
        [
          "2. Context",
          "Shadow trees versus the outer document",
          "For normal declarations the outer tree wins; for important declarations the inner tree wins."
        ],
        [
          "3. Element-attached styles",
          "The `style` attribute",
          "Beats every selector at the same origin and importance."
        ],
        [
          "4. Cascade layers",
          "Layer order within the origin",
          "Runs before specificity, so a later layer wins no matter how specific the earlier selector was."
        ],
        [
          "5. Specificity",
          "The `(a,b,c)` tuple",
          "Only reached when the steps above tie."
        ],
        [
          "6. Order of appearance",
          "Last matching declaration wins",
          "Import order and bundler chunk order quietly decide ties."
        ]
      ],
      "caption": "Declarations are compared step by step; the first step that distinguishes them decides it."
    },
    {
      "t": "p",
      "x": "Two consequences are worth remembering. First, source order is the final tiebreaker, so a bundler that reorders chunks between development and production can change rendering without anyone touching CSS. Second, transitions sit above importance, so a value that appears to ignore your rule for a fraction of a second is probably mid-transition rather than mis-specified."
    },
    {
      "t": "h2",
      "x": "Cascade layers, and why unlayered CSS wins"
    },
    {
      "t": "p",
      "x": "`@layer` gives you an explicit priority ordering that does not depend on how specific anyone's selectors are. Declare the order once, near the top of your entry stylesheet, and the order holds no matter where the blocks are defined or imported."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Establish the order first. Later layers win for normal declarations. */\n@layer reset, vendor, components, utilities;\n\n/* Third-party CSS can be dropped into a layer at import time. */\n@import url(\"normalize.css\") layer(reset);\n\n@layer components {\n  #sidebar .nav-link { color: rebeccapurple; }  /* 1,1,0 */\n}\n\n@layer utilities {\n  .text-slate { color: #475569; }               /* 0,1,0 but later layer, so it wins */\n}\n\n/* Unlayered normal declarations outrank every layer. */\n.nav-link { color: black; }                     /* beats both of the above */"
    },
    {
      "t": "p",
      "x": "That last line catches people out. For normal declarations, unlayered styles are the strongest group, which means adopting layers halfway through a codebase makes your legacy unlayered CSS the winner by default. If you want layers to govern everything, put the legacy CSS into a low-priority layer rather than leaving it loose."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "!important reverses layer order",
      "x": "For important declarations the layer comparison runs backwards: the **earliest** layer wins, and unlayered important declarations become the weakest. So `@layer reset { .x { color: red !important } }` beats an unlayered `.x { color: blue !important }`. Mixing `!important` into a layered architecture produces results that look random until you remember the reversal."
    },
    {
      "t": "p",
      "x": "Layers also give you `revert-layer`, which rolls a property back to the value it would have had from the previous layer rather than to the browser default. It is the cleanest way to undo a single declaration from a layer you do not control."
    },
    {
      "t": "p",
      "x": "Browser support is not a concern for cascade layers in current evergreen browsers. Chrome, Edge, Firefox and Safari all shipped `@layer` during the first half of 2022; confirm against caniuse.com if you still support anything older than that. The practical constraint is tooling and team knowledge, not the renderer. Check your framework's own documentation before reordering anything, because utility-first frameworks increasingly define their own layer order and fighting it is harder than joining it."
    },
    {
      "t": "h2",
      "x": "!important: what it really does"
    },
    {
      "t": "p",
      "x": "`!important` does not raise specificity. It moves a declaration into a different origin-and-importance bucket, and that bucket is compared first. Within author styles, an important declaration beats every normal one regardless of selectors, inline styles included."
    },
    {
      "t": "p",
      "x": "When both sides are important, the comparison continues down the same list: context, then the `style` attribute, then layers in reverse order, then specificity, then source order. So there are four honest ways to beat a third-party `!important` rule, and only one of them is a hack."
    },
    {
      "t": "ol",
      "items": [
        "Put your important declaration in an **earlier** layer than theirs, or import their CSS into a later layer than yours.",
        "Make your important selector **more specific** than theirs, if you are both in the same layer and context.",
        "Load your important declaration **after** theirs when specificity ties.",
        "Set it as an important inline style, which wins the element-attached step. Fine for a one-off override of a widget you cannot patch, bad as a pattern."
      ]
    },
    {
      "t": "p",
      "x": "Defensible uses of `!important` do exist. Utility classes that must win by definition, print stylesheets, user stylesheets for accessibility, and overriding inline styles written by a third-party script are all reasonable. Using it to win an argument with your own design system is how a codebase ends up with hundreds of important declarations and no way to predict any of them."
    },
    {
      "t": "h2",
      "x": "When the problem is not the cascade at all"
    },
    {
      "t": "p",
      "x": "If DevTools shows your declaration as the winner and the element still looks wrong, the cascade has already done its job. Check these instead."
    },
    {
      "t": "h3",
      "x": "The value was discarded at parse time"
    },
    {
      "t": "p",
      "x": "An invalid value makes the browser drop the whole declaration and move on, so whatever came before stands. `margin: 10` without a unit, a mistyped color, a property name wrong by one character: each is silently ignored. DevTools flags these with a warning marker next to the declaration, and the Console says nothing."
    },
    {
      "t": "h3",
      "x": "A shorthand later in the file reset your longhand"
    },
    {
      "t": "code",
      "lang": "css",
      "x": ".card {\n  background-color: #1e293b;\n  background: url(\"/pattern.svg\");  /* resets background-color to transparent */\n}\n\n.body-text {\n  line-height: 1.6;\n  font: 16px/1 system-ui;           /* the font shorthand resets line-height to 1 */\n}"
    },
    {
      "t": "p",
      "x": "Shorthands reset every longhand they cover, including the ones you did not mention. `background`, `font`, `border`, `grid`, `transition` and `all` are the usual offenders. Order matters here even when specificity is identical."
    },
    {
      "t": "h3",
      "x": "The property does not inherit, or does not apply"
    },
    {
      "t": "p",
      "x": "Setting `border` or `padding` on a parent does nothing for its children, because those properties are not inherited. `color`, `font-family`, `line-height` and `visibility` are. Separately, many properties only apply in a particular context: `width` and vertical margins do nothing on a non-replaced inline element, `align-items` does nothing unless the element is a flex or grid container, and `z-index` is ignored on a statically positioned element that is not a flex or grid item. Our [Grid versus Flexbox guide](/guides/css-grid-vs-flexbox/) covers which properties belong to which container type."
    },
    {
      "t": "h3",
      "x": "A custom property is invalid at computed-value time"
    },
    {
      "t": "p",
      "x": "`color: var(--brand, red)` uses `red` only when `--brand` is genuinely not set. If `--brand` is set to something that is not a valid color, the fallback is not used: the declaration becomes invalid at computed-value time, which makes it behave as `unset`. For an inherited property such as `color`, that means the inherited value rather than the fallback you wrote."
    },
    {
      "t": "h2",
      "x": "A debugging order that works"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Read the Computed pane, not the Styles pane",
          "x": "Find the property and expand it. DevTools names the winning rule and links to its source line. This answers what is actually setting the value in one step, including user-agent defaults and inherited values."
        },
        {
          "title": "Look for the strike-through and the layer label",
          "x": "In the Styles pane, losing declarations are struck through. Current Chrome and Safari also surface the cascade layer a rule belongs to, which is the fastest way to discover a layer you did not know existed."
        },
        {
          "title": "Count the specificity of both sides, honestly",
          "x": "Do this only after confirming both rules sit in the same layer and the same importance bucket. Write the tuples down; Chrome DevTools also shows a selector's specificity when you hover it."
        },
        {
          "title": "Probe with a temporary !important",
          "x": "If adding `!important` makes your rule apply, the problem is the cascade and you now know roughly where to look. If it changes nothing, the selector is not matching or the value is invalid. Remove the probe either way.",
          "code": "/* diagnostic only, delete afterwards */\n.nav-link { color: hotpink !important; }"
        },
        {
          "title": "Search the shipped CSS, not the source",
          "x": "If the class name is absent from the built file, the problem is your build rather than your cascade.",
          "code": "grep -rn \"nav-link\" dist/assets/*.css | head"
        }
      ]
    },
    {
      "t": "note",
      "kind": "info",
      "title": "Keep specificity low on purpose",
      "x": "Codebases that stay debuggable tend to share a few habits: no ID selectors in stylesheets, shallow nesting, `:where()` for resets and library defaults, and one explicit `@layer` order declared in a single place. None of it is exotic. It just stops step five of the cascade from turning into an arms race."
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my CSS not applying even though the selector looks correct?",
          "a": "Check in this order. If the rule is absent from the DevTools Styles pane, the selector did not match or the stylesheet did not load as you expect. If it is present but struck through, something won the cascade: most often a later cascade layer, an unlayered rule, an `!important` declaration, or higher specificity. If it is present and winning but the page looks unchanged, the value was probably invalid and discarded, overwritten by a later shorthand, or the property does not apply to that element's layout context."
        },
        {
          "q": "Do ten classes beat one ID in CSS?",
          "a": "No. Specificity components are compared left to right with no carrying, so any selector containing an ID beats any selector made only of classes, however many there are. `(0,10,0)` loses to `(1,0,0)`. That is the main reason to avoid ID selectors in stylesheets: once one is in place, overriding it needs another ID, an inline style, `!important`, or an earlier cascade layer."
        },
        {
          "q": "Do cascade layers override specificity?",
          "a": "Yes, for normal declarations. Layer order is compared before specificity, so a rule in a later layer wins even if the earlier layer's selector is far more specific. Unlayered normal declarations beat all layered ones. For important declarations the layer order reverses: the earliest layer wins and unlayered important declarations are the weakest."
        },
        {
          "q": "What specificity do :is(), :where(), :not() and :has() have?",
          "a": "`:where()` always contributes zero, whatever is inside it. `:is()`, `:not()` and `:has()` take the specificity of their most specific argument, and that applies even when a less specific argument is the one that matched. So `:is(#app, article)` counts as `(1,0,0)` on an `article` with no `#app` anywhere on the page."
        },
        {
          "q": "How do I override a third-party library's !important rule?",
          "a": "Use your own `!important`, then win one of the later comparison steps. The cleanest option is cascade layers: put the library in a later layer than your overrides, because important declarations in earlier layers win. Otherwise match or exceed their specificity within the same layer, or load your declaration after theirs when specificity ties. An important inline style wins too, but keep it as a last resort for widgets you cannot patch."
        },
        {
          "q": "Is !important always bad practice?",
          "a": "No, but inside your own CSS it is a one-way door. It is defensible for utility classes that are meant to win, print stylesheets, user stylesheets for accessibility, and overriding inline styles injected by scripts you do not control. It becomes a problem when it settles disputes between parts of your own codebase, because every later override then has to escalate as well. Cascade layers now cover most of the cases `!important` used to be needed for."
        },
        {
          "q": "Does !important beat inline styles and animations?",
          "a": "An `!important` declaration in an author stylesheet beats a normal inline `style` attribute, and it beats CSS animations, which rank just below important author declarations. It does not beat an important inline style, and it does not beat an in-progress CSS transition, which sits at the very top of the origin and importance order."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox",
          "desc": "Which container type a property belongs to, and why some declarations do nothing.",
          "href": "/guides/css-grid-vs-flexbox/",
          "eyebrow": "Guide"
        },
        {
          "title": "Color Contrast Checker",
          "desc": "Check the colors you actually end up with against WCAG AA and AAA.",
          "href": "/tools/color-contrast-checker/",
          "eyebrow": "Tool"
        },
        {
          "title": "React useState Not Updating",
          "desc": "The same debugging instinct applied to state that looks one render behind.",
          "href": "/guides/react-usestate-not-updating/",
          "eyebrow": "Guide"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-08",
  "updated": "2026-12-08",
  "author": "jackson",
  "related": [
    "/guides/postgres-connection-refused/"
  ]
};
