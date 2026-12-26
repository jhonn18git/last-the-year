# Last the Year

**Will your money last the year?** A study plan can look affordable and still leave a student
with nothing in month seven. This page shows that month before they enroll.

Live: https://last-the-year.vercel.app/

## What it does

1. The student puts in two options, such as staying home or moving to another city.
2. Twelve columns show the money left each month. Pressing a month shows what came in and out.
3. **What would fix it** lists single changes that each keep the whole year above zero: other
   payment dates, an earlier scholarship, more each month, more saved, or a loan with its full cost.
4. **What if something goes wrong** tries a late scholarship, two months without work, two
   months without family help, and living costs up 15%.
5. A table compares both options, with the cost of the whole degree and the debt at the end.

English and Spanish, any currency, phone or computer. No account and no server: the plan stays
in the browser. The share link keeps it after the `#`, which browsers do not send.

## Run it

```shell
python3 -m http.server 8000   # then open http://localhost:8000
npm test
```

No packages to install. `engine.js` has all the arithmetic and knows nothing about the page.
One test makes 4,000 random plans and checks that every suggested fix works alone, and that
one unit less money does not.

## Limits

The amounts on the page are examples. Prices stay the same through the year unless a problem
is tried. It is arithmetic, not financial advice.

## Made for Cosmo Hacks 2026

By Jhonn Wilder Llanos Rojas, computer science student at USFX in Sucre, Bolivia. Started on
December 26, 2026. The code, the tests and the text were written with an AI coding assistant
(Claude). The font is Familjen Grotesk, from Google Fonts (SIL Open Font License). MIT licence.
