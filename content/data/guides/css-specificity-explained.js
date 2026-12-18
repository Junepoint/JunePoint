module.exports = {
  "slug": "css-specificity-explained",
  "title": "CSS Specificity: Why Your Rule Is Not Applying",
  "h1": "Why your CSS rule is not applying",
  "eyebrow": "CSS",
  "description": "How specificity is actually counted, where cascade layers and inline styles sit in the cascade, and the cases where the rule never matched at all.",
  "standfirst": "Specificity decides fewer fights than most people assume. This walks the cascade in the order a browser applies it, so you can tell a lost contest from a rule that never matched.",
  "keywords": [
    "css specificity",
    "css rule not applying",
    "cascade layers",
    "css important override",
    "specificity calculator"
  ],
  "cardDesc": "Read the cascade in the order browsers do, and find out whether your rule is losing or never matched at all.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Specificity is consulted late. Origin, importance, inline styles and cascade layers are all resolved before any selector weights are compared.",
        "Specificity is three numbers, not one. Columns never carry: `0-1-0` beats `0-0-11`, and no quantity of classes outranks a single ID.",
        "`:where()` contributes zero specificity. `:is()`, `:not()` and `:has()` take the weight of their most specific argument.",
        "A large share of \"my CSS is not working\" cases are not specificity at all. The selector never matched, the value was invalid and dropped, or a later shorthand reset it."
      ]
    },
    {
      "t": "h2",
      "x": "First, confirm the rule is actually being beaten"
    },
    {
      "t": "p",
      "x": "Open DevTools, select the element, and look at the Styles pane. A declaration that lost a cascade fight is still listed, with a line through it. That is the signature of a specificity or order problem, and the winning declaration sits somewhere above it in the same pane. If your declaration is not shown at all, stop looking at specificity. Something earlier went wrong."
    },
    {
      "t": "ul",
      "items": [
        "**The selector never matched.** A typo, a class applied by JavaScript after render, a CSS Modules or styled-components hash, or a parent that is not where you think it is.",
        "**The declaration was invalid.** Browsers discard declarations they cannot parse, per property, at parse time. `color: #gggggg` or `width: 100px px` simply vanishes. DevTools marks these with a warning icon.",
        "**The stylesheet is not loaded.** Check the Network tab for a 404 or a stale cached build. A stylesheet that failed to load produces exactly the same symptom as a bad selector.",
        "**A media query, container query or `@supports` block is false.** The rules inside are inert, not overridden.",
        "**A later shorthand reset it.** `background: red` written after `background-image: url(...)` wipes the image, because the shorthand resets every longhand it covers.",
        "**The property does nothing on that element.** `width` on a non-replaced inline element, `gap` outside a flex or grid container, `z-index` without a stacking context. The value applies and still changes nothing visible."
      ]
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Struck through versus missing",
      "x": "Struck through means the cascade considered your declaration and preferred another one. Missing means it never got that far. Those two symptoms have almost no debugging steps in common, so check which one you have before you start adding selectors."
    },
    {
      "t": "h2",
      "x": "How specificity is counted"
    },
    {
      "t": "p",
      "x": "A selector's specificity is a triple, usually written `A-B-C`. `A` counts ID selectors. `B` counts classes, attribute selectors and pseudo-classes. `C` counts element type selectors and pseudo-elements. Comparison runs left to right and stops at the first difference. The columns are independent, which is the part people get wrong: eleven classes do not add up to one ID, because the comparison never reaches the class column once the ID column differs. The old browser bug where 256 classes wrapped around into the ID column is long dead and not worth planning around."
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
          "0-0-0",
          "The universal selector and combinators (`>`, `+`, `~`, descendant space) contribute nothing."
        ],
        [
          "`p`",
          "0-0-1",
          "Type selector."
        ],
        [
          "`p::before`",
          "0-0-2",
          "Pseudo-elements count in the element column."
        ],
        [
          "`.card`",
          "0-1-0",
          "Class."
        ],
        [
          "`[type=\"text\"]`",
          "0-1-0",
          "Attribute selectors sit in the class column."
        ],
        [
          "`[id=\"nav\"]`",
          "0-1-0",
          "Matching an ID by attribute is deliberately weaker than `#nav`."
        ],
        [
          "`a:hover`",
          "0-1-1",
          "Pseudo-classes count as classes."
        ],
        [
          "`#nav`",
          "1-0-0",
          "ID."
        ],
        [
          "`.card.card.card`",
          "0-3-0",
          "Repeating a class is legal and does raise specificity."
        ],
        [
          "`:where(.sidebar) a`",
          "0-0-1",
          "`:where()` always contributes zero, whatever is inside it."
        ],
        [
          "`:is(.sidebar, #main) a`",
          "1-0-1",
          "Takes the most specific argument, here the ID."
        ],
        [
          "`:not(.promo)`",
          "0-1-0",
          "Same rule: the weight of its most specific argument."
        ],
        [
          "`:has(> img)`",
          "0-1-0",
          "`:has()` itself is a pseudo-class whose weight comes from its argument."
        ]
      ],
      "caption": "Specificity of common selector forms. The function brackets of :is, :not and :has are free; their contents are not."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Columns never carry. The first row wins. */\n.card p { color: rebeccapurple; }                /* 0-1-0 */\nhtml body div main article section aside ul li p /* 0-0-10 */\n  { color: green; }\n\n/* Same element, very different weights */\n#nav       { color: red; }   /* 1-0-0, wins */\n[id=\"nav\"] { color: blue; }  /* 0-1-0 */\n\n/* Equal specificity: the later rule in source order wins */\n.btn { padding: 8px; }\n.btn { padding: 12px; }       /* 12px */"
    },
    {
      "t": "p",
      "x": "When two declarations tie on specificity, source order decides, and later wins. That is why bundler output order matters so much in practice. Two component stylesheets that each define `.title` will fight, and the winner depends on which one your build happened to concatenate second. If you have ever fixed a style by reordering imports, this is what you were doing."
    },
    {
      "t": "h2",
      "x": "The cascade steps that run before specificity"
    },
    {
      "t": "p",
      "x": "The CSS cascade resolves a conflict in stages, and specificity is near the bottom of the list. Each stage only runs if the previous one produced a tie. Roughly, in the order a browser applies them:"
    },
    {
      "t": "ol",
      "items": [
        "**Origin and importance.** Browser default styles, then user styles, then author styles for normal declarations. For `!important` declarations the order reverses, so a user stylesheet's important declaration beats an author's important one. This is intentional, and it is how accessibility overrides work.",
        "**Context.** Where shadow DOM is involved, normal declarations from the outer tree win over the shadow tree, and important declarations go the other way.",
        "**Element-attached styles.** An inline `style` attribute beats every selector in the same origin. It is common to describe it as `1-0-0-0`, which is a useful mental model, though the spec treats it as its own step rather than a fourth specificity column.",
        "**Cascade layers.** Covered in the next section. This is decided before any selector is weighed.",
        "**Specificity.** Only now do the three numbers matter.",
        "**Order of appearance.** Last one wins."
      ]
    },
    {
      "t": "p",
      "x": "Two side channels sit outside that ladder. Declarations coming from a running CSS animation override normal author declarations but lose to important ones. Declarations from a running transition override everything, including `!important`, for as long as the transition is in flight. If a value snaps back to the right thing a moment after it looks wrong, suspect a transition rather than a selector."
    },
    {
      "t": "note",
      "kind": "info",
      "title": "Inheritance is not specificity",
      "x": "An inherited value loses to any declaration that targets the element directly, no matter how weak that declaration is. `#page .wrapper { color: red }` on an ancestor does not beat `a { color: blue }` on the link itself, because inheritance only supplies a value when nothing else does. In DevTools, inherited declarations appear in a separate \"Inherited from\" group further down the Styles pane."
    },
    {
      "t": "h2",
      "x": "Cascade layers reorder the fight"
    },
    {
      "t": "p",
      "x": "`@layer` lets you declare bands of priority, and a later layer beats an earlier one regardless of specificity. A single class in your last layer will defeat an ID selector in an earlier layer. Browser support arrived across Chrome, Firefox and Safari in early 2022, so layers are safe for most projects now; verify against your own support matrix if you still ship to older embedded browsers."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Declare the order once, near the top of your entry stylesheet. */\n@layer reset, vendor, components, utilities;\n\n/* A third-party sheet can be imported straight into a low layer. */\n@import url(\"vendor-widget.css\") layer(vendor);\n\n@layer components {\n  #sidebar .promo .title { color: red; }   /* 1-2-0 */\n}\n\n@layer utilities {\n  .text-blue { color: blue; }              /* 0-1-0, and it wins */\n}\n\n/* Unlayered normal declarations beat every layer. */\n.text-green { color: green; }              /* beats both of the above */"
    },
    {
      "t": "p",
      "x": "Two consequences of that model surprise people. First, unlayered styles are the strongest band for normal declarations, not the weakest, so dropping a stylesheet in without a layer gives it the loudest voice. Second, the layer order reverses for `!important`: an important declaration in an early layer beats an important declaration in a later one, and layered important beats unlayered important. If you are using layers, treat `!important` as a tool for pinning a base layer rather than for shouting over the top."
    },
    {
      "t": "p",
      "x": "Importing a vendor stylesheet into a dedicated low layer is the cleanest fix for the usual third-party widget problem. The widget's `#widget .btn.btn--primary` selectors stop being a problem, because your own single-class rule in a later layer outranks all of it. The `revert-layer` keyword is the matching escape hatch: `all: revert-layer` on an element rolls its values back to whatever the previous layer said, which is useful for undoing a theme without hunting down each property."
    },
    {
      "t": "h2",
      "x": "Where !important actually belongs"
    },
    {
      "t": "p",
      "x": "`!important` is not forbidden. It is just expensive, because the only way to beat it later is another `!important` with higher specificity, and that escalation never reverses on its own. A codebase with important declarations scattered through component styles is genuinely harder to change than one with a few deep selectors."
    },
    {
      "t": "ul",
      "items": [
        "**Defensible:** a user stylesheet or browser extension overriding a site you do not control.",
        "**Defensible:** overriding an inline `style` attribute written by a third-party script, where no selector can reach it. Cascade layers do not help here, since inline styles outrank every layer.",
        "**Defensible:** single-purpose utility classes in a framework where the author has decided a utility must always win, and has documented that.",
        "**Usually a mistake:** making a component rule stick. Check the cascade order first. The answer is often a layer, or moving the rule later in the file.",
        "**Almost always a mistake:** `!important` on a shorthand such as `background` or `font`, which marks every longhand it expands to as important."
      ]
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "The important-on-important dead end",
      "x": "If a declaration marked `!important` is still being overridden, the winner is either another `!important` with greater specificity, an important declaration in an earlier cascade layer, a user stylesheet, or a running transition. Adding a second `!important` to the same rule changes nothing. Find the winner in DevTools instead of raising the volume."
    },
    {
      "t": "h2",
      "x": "A debugging order that works"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Confirm the element matches",
          "x": "Run the selector in the console against the live DOM. If it returns an empty list, the problem is the selector or the markup, not the cascade.",
          "code": "document.querySelectorAll('#sidebar .promo .title').length"
        },
        {
          "title": "Read the Styles pane top to bottom",
          "x": "The winner is the first non-struck declaration for that property. Note which file and line it came from. Current Chrome and Firefox DevTools also surface the computed specificity of a selector on hover, which saves counting by hand; the exact presentation varies by version, so check what yours shows."
        },
        {
          "title": "Check the Computed tab",
          "x": "Expand the property to see every declaration that tried to set it, ordered by who won. This is the fastest way to find an override hiding in a stylesheet you forgot was loaded."
        },
        {
          "title": "Look for the non-specificity causes",
          "x": "Invalid value, shorthand reset, inherited-versus-direct, inline style, animation or transition. Each has a distinct fingerprint in the panes above."
        },
        {
          "title": "Fix at the lowest level that works",
          "x": "In order of preference: move the rule later in the same layer, put it in a later layer, scope it with `:is()` to add exactly one class of weight, then, only if nothing else can reach it, use `!important` with a comment explaining why.",
          "code": "/* Adds 0-1-0, no nesting required */\n:is(.theme-dark) .card__title { color: #eee; }\n\n/* Zero-specificity defaults are easy to override later */\n:where(.prose) a { text-decoration: underline; }"
        }
      ]
    },
    {
      "t": "h2",
      "x": "Writing CSS that does not get into these fights"
    },
    {
      "t": "p",
      "x": "Flat, single-class selectors are easy to override because they all tie, which pushes the decision onto source order, which you control from one place. Deep selectors like `#app .panel .list li a` are the opposite: each one is a local win and a global liability. Keep resets and base styles in `:where()` so they contribute nothing and anything beats them. Keep third-party CSS in a low layer. Reach for a repeated class such as `.btn.btn` when you need exactly one notch more weight and want it to be obvious that the bump is deliberate."
    },
    {
      "t": "p",
      "x": "The tradeoff is real, not just stylistic. Low-specificity CSS is easy to override, which also means it is easy to override accidentally, and a stray utility class can undo a component's styling with no warning. Layers give you back some of that safety by making the priority bands explicit, at the cost of one more concept every contributor has to hold in their head. Native CSS nesting pulls in the other direction, since nested selectors compile to descendant selectors and quietly raise specificity as the file grows. `@scope` offers a narrower alternative, though it reached the major engines later than layers did, so check support for your targets before depending on it."
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox",
          "desc": "A decision rule for picking a layout module, plus the details that prevent overflow bugs.",
          "href": "/guides/css-grid-vs-flexbox/",
          "eyebrow": "CSS"
        },
        {
          "title": "Color Contrast Checker",
          "desc": "Check any foreground and background pair against WCAG AA and AAA thresholds.",
          "href": "/tools/color-contrast-checker/",
          "eyebrow": "Tool"
        },
        {
          "title": "React useState Not Updating",
          "desc": "Five causes for state that looks one render behind, including stale closures.",
          "href": "/guides/react-usestate-not-updating/",
          "eyebrow": "JavaScript"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "How many classes does it take to beat an ID in CSS?",
          "a": "No number of classes beats an ID. Specificity columns are compared left to right and never carry, so `#nav` at `1-0-0` wins against a selector with fifty classes at `0-50-0`. To override an ID selector you need another ID selector plus something extra, an inline style, a later cascade layer, or `!important`."
        },
        {
          "q": "Why is my CSS not applying even with !important?",
          "a": "Most often another `!important` declaration with higher specificity is winning, or an important declaration in an earlier cascade layer, since layer order reverses for important declarations. A running CSS transition also overrides `!important` while it is animating. If the declaration does not show up struck through in DevTools at all, the rule never matched or the value was invalid, and `!important` will never help with either."
        },
        {
          "q": "What is the specificity of an inline style attribute?",
          "a": "It beats every selector in the same origin. It is commonly described as `1-0-0-0`, which gives the right answer in practice, though the spec handles inline styles as a separate cascade step rather than an extra specificity column. The only author-origin way to override one is `!important`, because no selector, layer or nesting trick can outrank it."
        },
        {
          "q": "Do cascade layers override specificity?",
          "a": "Yes, for normal declarations. Layer order is decided before specificity, so a `0-1-0` class rule in a later layer defeats a `1-2-0` rule in an earlier one. Unlayered normal declarations rank above all layers. For `!important` declarations the whole order flips, with earlier layers winning and layered important beating unlayered important."
        },
        {
          "q": "How do I override a third-party stylesheet without using !important?",
          "a": "Import it into a low cascade layer, for example `@import url(\"vendor.css\") layer(vendor);` with `@layer vendor, app;` declared above it. Everything in your `app` layer then wins on layer order, and single-class selectors are enough. This does not cover styles the widget writes to inline `style` attributes from JavaScript, which still need `!important`."
        },
        {
          "q": "Does the order of CSS rules matter if specificity is the same?",
          "a": "Yes. When specificity, origin, importance and layer all tie, the declaration that appears later wins. That makes bundler and import order part of your styling logic, which is why two components that both style `.title` can behave differently after a build config change."
        },
        {
          "q": "What is the difference between :is() and :where()?",
          "a": "They match identically. `:where()` always contributes zero specificity, while `:is()` takes the specificity of its most specific argument, so `:is(.a, #b) p` counts as `1-0-1`. Use `:where()` for resets and defaults you want to be easy to override, and `:is()` when you want the weight."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-18",
  "updated": "2026-12-18",
  "author": "jackson",
  "related": [
    "/tools/cloud-cost-calculator/",
    "/tools/color-contrast-checker/",
    "/tools/cron-expression-generator/"
  ]
};
