# DATA CONTRACT

## 1. Raw data (what the extension stores in storage.local; mock files have the same keys)
```
{ "settings": { "threshold": 0.75, "termEnd": "2027-03-12" | null },
  "details": [ ...one row per class-hour... ],
  "count":   [ ...one row per class-day...  ] }
```
**details row**: `courseCode` (string|null), `courseName` (string|null), `periodName`, `periodStartTime`, `periodEndTime`, `status` ("P"|"A"), `sessionName`, `isPresent` (bool), `isMedical` (bool), `isCocurricular` (bool), `attendanceType` ("Theory"|"Practical"|"Mentoring"|"Sports"|...), `attendanceDate` ("YYYY-MM-DD").
**count row**: `date` ("YYYY-MM-DDT00:00:00"), `presentCount`, `absentCount`, `cocurricularCount`, `medicalLeaveCount` (numbers). `scheduledHours` and all percentage fields can be null: IGNORE them.

Rules (verified against the real portal):
- Each details row is 1 hour. `attended = isPresent` OR `(!isPresent && (isCocurricular || isMedical))` ("credited"). Never rely on `status` for credited rows.
- Course key = `courseCode || attendanceType`. Label = `courseCode + " " + courseName` if code exists, else `courseName || attendanceType`.
- Overall (portal formula, from `count`): attended = sum(present + cocurricular + medicalLeave); total = sum(present + absent + cocurricular + medicalLeave). If `count` is empty, derive from details. Both agree on the cooked mock: 75 / 158.
- Settings missing => threshold 0.75, termEnd null.

## 2. Model returned by getModel()
```
{ settings, asOf, termStart,            // asOf = latest attendanceDate, termStart = earliest date
  overall: Metric,
  courses: [ { key, label, type } & Metric ],   // sorted by pct ascending (worst first)
  classes: [ { date, period, key, status: "present"|"credited"|"absent" } ],   // sorted by date, period
  history: [ { date, attended, total, pct } ]  // cumulative overall, one entry per class-day
}
Metric = { attended, present, credited, absent, total, pct,
           bunksLeft, mustAttend, remaining, recoverable, state, mood }
```
## 3. Formulas (T = threshold)
- `pct = attended / total` (0 if total = 0)
- `bunksLeft = floor(attended / T - total + 1e-9)`   (>= 0 safe; negative = in trouble)
- `mustAttend = bunksLeft >= 0 ? 0 : ceil((T*total - attended) / (1 - T) - 1e-9)`   (consecutive classes to get back to T)
- `remaining` = estimated classes left until `termEnd` (null if no termEnd). Weekly pattern: for each weekday Mon..Sat, classes of that key in the last 28 days up to `asOf` divided by 4. Sum over dates in (asOf, termEnd], skipping Sundays, rounded. Overall remaining = sum over courses. Holidays are unknown, so this over-estimates; accepted.
- `recoverable = pct >= T ? true : remaining == null ? null : mustAttend <= remaining`
- `state`: pct >= T ? (bunksLeft >= 3 ? "safe" : "borderline") : (recoverable === false ? "doomed" : "cooked")
- `mood = clamp((pct - T) / 0.25, -1, 1)`   (continuous, drives shaders/fonts/colour; `state` drives text and discrete effects)

## 4. What-if (pure, in model.js)
`applyWhatIf(model, scope, n)`: scope = "overall" or a course key. n > 0: skip n more classes (total += n). n < 0: attend |n| more (attended += |n|, total += |n|). Returns new Metric(s) using the same formulas; `remaining` is reduced by |n|. Never mutates the model.

## 5. Mock demos (`public/mock/<name>.json`)
`cooked` (the real situation: 75/158, recoverable), `safe` (~93%), `borderline` (~76-80%), `doomed` (cooked data but termEnd 2026-12-19, so recovery is impossible). Same timetable in all four.
