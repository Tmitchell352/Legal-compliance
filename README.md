# LSATPathway redesign

A static redesign of the LSATPathway.com homepage and pricing page.

- `index.html`: page markup (copy, prices and claims match the live site)
- `pricing.html`: pricing page (plans, comparison table, tutoring, discounts, FAQ)
- `assets/styles.css`: styles (navy and gold palette, Fraunces + Inter), shared by both pages
- `assets/pricing.css`: pricing-page styles
- `assets/main.js`: mobile menu and the interactive sample questions
- `assets/images/turner-mitchell.jpg`: founder photo

Links use the live site's root-relative paths (`/signup`, `/pricing` and so on), so the page can drop into the existing app.
To preview, open `index.html` in a browser or run `python3 -m http.server` here.
