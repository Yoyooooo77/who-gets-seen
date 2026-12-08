# Evidence and Testing

This folder contains website screenshots, testing evidence and experimental data collected during the development of Who Gets Seen?

## 1. Website Testing

**Location:** `screenshots/website-testing/`

This folder contains 11 screenshots documenting the website interface and its interactive features.

The screenshots cover the five website sections, recommendation results, ranking information and algorithmic weight adjustments.

## 2. Mobile Testing

**Location:** `screenshots/mobile-testing/`

This folder contains five screenshots documenting the website on smaller screens.

The purpose of mobile testing is to examine the responsive layout, readability, navigation and accessibility of the interactive features.

## 3. Console Testing

**Location:** `screenshots/console-testing/`

The JavaScript console confirmed that all 17 automated algorithm checks passed and the prototype successfully initialised.

**Result:** 17 out of 17 checks passed.

These automated checks support the reliability of the ranking calculations but do not replace manual interface testing.

## 4. Experimental Data

**Location:** `experiment-data/`

The CSV files were exported directly from the Evidence page of the prototype under three different ranking settings.

| File | Popularity | Relevance |
|---|---:|---:|
| `data-80-20.csv` | 80% | 20% |
| `data-50-50.csv` | 50% | 50% |
| `data-20-80.csv` | 20% | 80% |

Each file contains the synthetic artist data, calculated scores, ranking positions and recommendation changes.

The original dataset, curatorial theme and number of recommendation slots remain unchanged across the three experiments.