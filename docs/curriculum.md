# Curriculum reference: Grade 4 math, Round Rock ISD (Anderson Mill Elementary)

Researched 2026-12-09. Re-verify each school year: pacing dates shift, and Texas is replacing STAAR with the SST (Student Success Tool) starting 2027–28.

## TEKS source

- 19 TAC §111.6 (adopted 2012, still in effect): https://www.law.cornell.edu/regulations/texas/19-Tex-Admin-Code-SS-111-6
- Every student expectation (4.2A–4.10E) is in `src/data/teks-catalog.ts`. 4.1 process standards run through all items and are not tested on their own.
- Readiness standards (most heavily tested): 4.2B, 4.2G, 4.3D, 4.3E, 4.4A, 4.4H, 4.5A, 4.5B, 4.5D, 4.6D, 4.7C, 4.8C, 4.9A. Every other standard is supporting.
- Not state-tested (still taught): 4.5C, 4.7A, 4.7B, 4.10C, 4.10D.
- Assessed curriculum: https://tea2.tea.texas.gov/data-reports/staar/sst-4-math-assessed-curriculum.pdf

## Round Rock ISD pacing, 2026–27 (Bluebonnet Learning Math Grade 4)

RRISD uses Bluebonnet Learning, TEA's open curriculum based on the Eureka Math TEKS edition. The district pacing guide is behind a login. The dates below come from two RRISD campuses' 4th-grade newsletters, which agree with each other, plus last year's timing.

| Module | Title | TEKS | Approx. dates |
|---|---|---|---|
| 1 | Place Value, Rounding, Addition & Subtraction | 4.2A–D, 4.4A, 4.4G, 4.5A | Aug 19 – Sep 18, 2026 |
| 2 | Unit Conversions & Metric Measurement | 4.8A–C, 4.5B | Sep 18 – Sep 30 |
| 3 | Multi-Digit Multiplication & Division | 4.4B–F, 4.4H, 4.5A, 4.5C–D | Sep 28 – Nov 12 |
| 4 | Angle Measure & Plane Figures | 4.6A–D, 4.7A–E | Nov 13 – Dec 10 |
| 5 | Fraction Equivalence, Ordering & Operations | 4.3A–F, 4.9A–B | Dec 10, 2026 – Feb 19, 2027 |
| 6 | Decimal Fractions & Financial Literacy | 4.2A–B, 4.2E–H, 4.3C, 4.3G, 4.4A, 4.8C, 4.10A–E | Feb 19 – Mar 12 |
| 7 | Exploring Measurement with Multiplication | 4.4H, 4.5A–B, 4.8A–C, 4.9A–B | Mar 22 – mid-Apr, then STAAR review |

Calendar:
- First day: Aug 19, 2026.
- Winter break: Dec 21 – Jan 1. School resumes Jan 5, 2027.
- Spring break: Mar 15–19.
- STAAR math: about late April 2027.
- Last day: May 27, 2027.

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
