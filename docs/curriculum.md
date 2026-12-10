# Curriculum reference: Grade 4 math, Leander ISD (River Place Elementary)

Researched 2026-12-09. Re-verify each school year: pacing dates shift, and Texas is replacing STAAR with the SST (Student Success Tool) starting 2027–28.

## TEKS source

- 19 TAC §111.6 (adopted 2012, still in effect): https://www.law.cornell.edu/regulations/texas/19-Tex-Admin-Code-SS-111-6
- Every student expectation (4.2A–4.10E) is in `src/data/teks-catalog.ts`. 4.1 process standards run through all items and are not tested on their own.
- Readiness standards (most heavily tested): 4.2B, 4.2G, 4.3D, 4.3E, 4.4A, 4.4H, 4.5A, 4.5B, 4.5D, 4.6D, 4.7C, 4.8C, 4.9A. Every other standard is supporting.
- Not state-tested (still taught): 4.5C, 4.7A, 4.7B, 4.10C, 4.10D.
- Assessed curriculum: https://tea2.tea.texas.gov/data-reports/staar/sst-4-math-assessed-curriculum.pdf

## Leander ISD pacing, 2026–27 (Bridges in Mathematics, Grade 4)

Sources:
- LISD Elementary Curriculum page: https://www.leanderisd.org/elementary_curriculum
- Grade 4 Year at a Glance (YAG), linked from that page: https://docs.google.com/spreadsheets/d/1plSOSgNR2oV3SHdIsny_n77_2O7krfXv_PWCJOItrvQ/edit
- Parent curriculum overview: https://docs.google.com/document/d/1itaPDXTcdXBlmAu1HxohQGedakEjdTL1Qoxgbb0ZBsg/edit

About the curriculum:
- The YAG never names the program, but its unit and module names are Bridges in Mathematics Grade 4.
- On June 4, 2026, the board adopted Amplify Desmos Math Texas. It is optional for "early implementation campuses" in 2026–27 and goes district-wide in 2027–28 (https://news.leanderisd.org/board-briefs-june-4-2026/).
- Nothing public says whether River Place is an early campus. Bridges is the best guess. If the parent learns the class uses Amplify, redo this table with `/update-pacing`.
- For 2027–28 (grade 5), expect Amplify.

How the dates were set:
- The YAG puts two units in each nine weeks, each "4-5 Weeks/20 days", and gives no dates. LISD's grading-period dates aren't published.
- So the dates below are estimates. Semester 1 runs to winter break, and the 3rd nine weeks ends before spring break. Each half-semester is split evenly by school days.

| Unit | Title | TEKS (union of the YAG's modules) | Est. dates |
|---|---|---|---|
| 1 | Multiplicative Thinking | 4.4D, 4.4F, 4.4H, 4.5A–B, 4.8A–C | Aug 12 – Sep 10, 2026 |
| 2 | Multi-Digit Multiplication & Early Division | 4.2A–B, 4.4B–F, 4.4H, 4.5A–D, 4.8A | Sep 11 – Oct 14 |
| 3 | Fractions & Decimals | 4.2A–B, 4.2E–H, 4.3A–G | Oct 15 – Nov 13 |
| 4 | Addition, Subtraction & Measurement | 4.2A–D, 4.4A, 4.4G, 4.5A–B, 4.8A–C, 4.9A–B | Nov 16 – Dec 18 |
| 5 | Geometry & Measurement | 4.4C–D, 4.5A, 4.5C–D, 4.6A–D, 4.7A–E, 4.8C | Jan 5 – Feb 5, 2027 |
| 6 | Multiplication & Division, Data & Fractions | 4.2E, 4.2G, 4.3A, 4.3C, 4.3E, 4.4A–H, 4.5A–B, 4.5D, 4.8A, 4.8C, 4.9A–B | Feb 8 – Mar 12 |
| 7 | Reviewing & Extending Fractions, Decimals & Multi-Digit Multiplication | 4.2B, 4.2E–H, 4.3C–D, 4.3G, 4.4C–D, 4.4G–H, 4.5A | Mar 22 – Apr 23 (STAAR in late April) |
| 8 | Playground Design (project unit) | 4.4A, 4.5C–D, 4.6C, 4.7A, 4.7C–D, 4.8A–C, 4.9A–B | Apr 27 – May 27 |

Personal Financial Literacy (4.10A–E) "must be taught in the 1st, 2nd or 3rd nine weeks". It has no fixed slot, so it is in no unit in the app and never gets a class badge.

Module detail from the YAG (each unit has four modules), useful when the parent names a module:
- U1:
  - Models for Multiplication & Division
  - Primes & Composites
  - Multiplicative Comparisons & Equations
  - Measurement Experiences
- U2:
  - Building Multiplication Arrays
  - Arrays & Ratio Tables
  - Multiplication Stories & Strategies
  - Early Division with Remainders
- U3:
  - Equivalent Fractions
  - Comparing, Composing & Decomposing Fractions & Mixed Numbers
  - Introducing Decimals
  - Fractions & Decimals
- U4:
  - Place Value & the Standard Algorithm
  - The Standard Subtraction Algorithm
  - Measurement
  - Measurement & Data Displays
- U5:
  - Measuring Angles
  - Polygons & Symmetry
  - Area & Perimeter
  - Angles in Motion
- U6:
  - Multiplication & Division Strategies
  - Revisiting Area & Perimeter
  - Line Plots, Fractions & Division
  - More Division
- U7:
  - Comparing Fractions & Writing Equivalent Fractions
  - Decimals & Decimal Fractions
  - Introducing the Standard Multiplication Algorithm
  - Extending the Standard Multiplication Algorithm
- U8:
  - Introducing Playground Design
  - Making Decisions
  - Using Scale Models for Our Playground & Field
  - Building Model Playgrounds

LISD 2026–27 calendar:
- Source: https://www.leanderisd.org/calendar
- First day: Wed Aug 12, 2026.
- Fall break: Nov 23–27 (Thanksgiving week).
- Winter break: Dec 21 – Jan 1. Jan 4 is a staff day; school resumes Tue Jan 5, 2027.
- Spring break: Mar 15–19.
- Other student holidays:
  - Sep 7, Sep 21
  - Oct 9, Oct 12–13
  - Nov 2–3
  - Jan 18
  - Feb 12, Feb 15–16
  - Mar 26, Mar 29
  - Apr 26
- STAAR math: about late April 2027.
- Last day: Thu May 27, 2027.

The live pacing data the app uses is `src/data/pacing.ts`. Keep it in sync with this table.

## STAAR Grade 4 math formats

- Online test with no calculator. 32 items, 40 points; eight of the items are worth 2 points.
- Item types:
  - mostly multiple choice (4 options)
  - drag-and-drop
  - multiselect ("Select TWO correct answers")
  - inline-choice drop-downs
  - occasional numeric text entry
  - hot spot
- Wrong answer choices model specific mistakes, for example:
  - added instead of multiplied
  - gave the perimeter when area was asked
  - dropped repeated values from a data set
  - misread a scale
- Recent item stems:
  - read a scale, then multiply
  - expanded notation of "two million, forty-six thousand, and eight hundredths"
  - area of a 16 × 12 rectangle
  - match a list to its dot plot or stem-and-leaf plot
  - classify a triangle from its angles
  - round 754,123 to the nearest hundred thousand
  - input-output table for "position × 4"
  - 21/100 as a decimal
  - lines of symmetry
  - 167 ÷ 7, interpreting the remainder
  - a rectangle with the same area as a room whose perimeter is 32 ft and width is 6 ft
  - read a beaker marked in 25 mL steps
- Answer keys and rationales: https://tea.texas.gov/data-reports/staar/released-test-questions/2026-staar-4-math-rationales.pdf

## STAAR Grade 4 reference sheet (students get this during the test)

- Perimeter: square P = 4s; rectangle P = l + w + l + w, or P = 2l + 2w
- Area: square A = s × s; rectangle A = l × w
- Length:
  - 1 mi = 1,760 yd; 1 yd = 3 ft; 1 ft = 12 in.
  - 1 km = 1,000 m; 1 m = 100 cm; 1 cm = 10 mm
- Capacity:
  - 1 gal = 4 qt; 1 qt = 2 pt; 1 pt = 2 c; 1 c = 8 fl oz
  - 1 L = 1,000 mL
- Weight and mass:
  - 1 T = 2,000 lb; 1 lb = 16 oz
  - 1 kg = 1,000 g; 1 g = 1,000 mg
- Time:
  - 1 year = 12 months = 52 weeks
  - 1 week = 7 days; 1 day = 24 hours
  - 1 hour = 60 minutes; 1 minute = 60 seconds

The sheet gives no fraction, decimal, angle, or money facts. Students must know those.
