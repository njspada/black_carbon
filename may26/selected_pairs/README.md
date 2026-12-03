# May BC and traffic dashboard

Open [dashboard.html](dashboard.html) directly in a browser. All data, Plotly, Leaflet, and highway routes are embedded. Only the optional street basemap needs internet. No heatmaps are used.

## Controls

Choose any of the 22 May sensors and any of the 21 existing I-80 study-area stations. **Show this pair** replaces the active comparison; **Add to comparison** retains active pairs. Map markers populate these menus. Listed-pair checkboxes and dashed links toggle pairs. The original three candidates remain listed; AL80-0025 / 404409 W is the single initial active pair. Choices are not saved across reloads.

Choose **Traffic flow**, **Traffic speed**, or **Flow and speed**. BC stays the outcome in both graph areas:

1. **Patterns over time:** aligned rows for BC and the chosen traffic measurements, with separate units and shared time axes. Full month, average clock-hour pattern, and individual-day views remain available. Each selected pair has its own trace; shared stations may produce overlapping traffic traces.
2. **Relationship with BC:** scatter plot(s), one dot per complete paired hour, with a linear fit and Pearson correlation for each pair separately. Horizontal position means flow or speed, not time. Selecting both measurements creates two side-by-side scatter panels. No pairs are pooled.

BC mean/P95, weekdays/weekends, and the observation filter affect both areas. Missing hours remain gaps; negative BC readings and duplicates remain preserved. Hour-of-day profiles average available hourly values with equal hourly weighting; averaged hourly P95 values are not a pooled monthly P95. Scatter points and correlations always use the underlying hours, not the 24 profile averages.

## What percent observed means

PeMS defines percent observed as the share of lane data points observed rather than imputed (estimated replacements). For illustration, 80 observed lane points out of 100 contributing points means 80% observed. This is not 80% accuracy, 80% of vehicles counted, 80% of the month, or necessarily 48 minutes of the hour: the points span lanes as well as time.

- [Caltrans PeMS field specifications](https://pems.dot.ca.gov/?dnode=pass) define observed versus imputed lane points.
- [UC Davis UCPRC-TM-2013-04, printed p. 10](https://www.ucprc.ucdavis.edu/pdf/UCPRC-TM-2013-04.pdf) describes hourly observed percentage in terms of five-minute lane points.

The dashboard uses the provided hourly percentage rather than reconstructing it. ≥80% is an exploratory sensitivity cutoff, not an established validity rule. A zero-observed hour can still contain an estimated flow/speed value; it is not necessarily a zero-traffic hour.

Coverage now appears as counts, not another graph: possible hours → matched BC/traffic hours → hours meeting the observation threshold. For AL80-0088 / 408178 over all May days, these are 744 → 741 → 264. The correlation table counts complete BC/selected-traffic values, so an unavailable metric can reduce its n further. Unique BC measurement minutes are reported separately in the expandable sampling detail.

## Correlation and adjustment

The relationship table compares **all matched hours** with **≥80% observed hours** simultaneously, within the selected period and day type. Pearson r ranges from −1 to +1 and describes linear association. It is unavailable with fewer than three complete observations or no variation. Ordinary least-squares lines are descriptive; no p-values, confidence intervals, or causal claims are made.

**Remove usual daily pattern** subtracts each variable's mean within California clock-hour × weekday/weekend groups. Means are calculated separately within each selected period and observation-filter sample. Both scatter axes then represent deviations; zero means the group average. Time panels remain in original values. Single-day groups contain one hour each, leaving zero residual variation and no adjusted correlation. Small groups can make adjustment uninformative.

Multiple sensors may share the same station. Correlations are calculated separately per pair; repeated hours and shared stations are not independent observations. Wind, other emission sources, and measurement quality remain unresolved. Flow/speed/BC labels retain source units because the exact export units have not been independently confirmed.

## Data and selection

All 462 combinations of the current sensor/station universe are available. No proximity or coverage threshold restricts user choices. Straight-line distance to a station is not distance to the highway. Candidate stations remain limited to the original I-80 mainline coordinate rectangle.

The original three suggestions are AL80-0025 / 404409 W (398 m), AL80-0088 / 408178 E (342 m), and AL80-0028 / 408178 E (881 m). The latter two share station 408178 near I-780. Their rationale is retained for context, not as an exposure classification.

Sensor summaries come from the existing May paired-hourly file, deduplicating repeated directional matches. Traffic comes from the prepared May I-80 study-area hourly file. Arbitrary pairs join on California hour. All 744 May slots are retained. Station locations use April 8 metadata; embedded Caltrans road geometry is described as an October 2022 extraction.

## Build and checks

From the black_carbon root, with Plotly installed:

```sh
python3 may26/selected_pairs/build_dashboard.py
node may26/selected_pairs/verify_dashboard.js
```

Keep `dashboard_template.html`: it is the editable source used to rebuild the standalone output. The template was recovered from the existing output after it was found missing during this update. `selection_audit.json` records input hashes and initial pair context. Source datasets are never rewritten.

Checks pass for all 462 pair constructions, flow/speed/both switching, three time views, raw/adjusted correlations against the earlier independent Python analysis, perfect/constant-data correlation cases, sparse sensors, zero eligible hours, missing gaps, P95, and empty selections. Browser rendering could not be verified because the browser access host is unavailable. Files remain local under the existing Git ignore rules.
