"""Generates dashboard/public/mock/{cooked,safe,borderline,doomed}.json in the extension's storage shape.
Cooked reproduces the real aggregates (75/158). Run: python3 scripts/make-mock.py"""
import json, random, datetime as dt, os
rnd = random.Random(2026)
# key, code, name, type, present, credited, absent  (real full-term numbers)
C = [("HS622","HS622","PROFESSIONAL ETHICS","Theory",5,2,5),
     ("CSEAM632P","CSEAM632P","DEEP LEARNING","Practical",8,2,19),
     ("CSEAM633","CSEAM633","DIGITAL IMAGE PROCESSING","Theory",7,2,6),
     ("BTOE661T5P","BTOE661T5P","SERVER INTEGRATION USING JSON AND DB CONNECTIVITY","Practical",8,2,9),
     ("CSEAM631P","CSEAM631P","NATURAL LANGUAGE PROCESSING","Practical",4,6,17),
     (None,None,None,"Mentoring",4,8,4),
     ("OEC671","OEC671","ABILITY ENHANCEMENT COURSE VI","Theory",4,0,2),
     ("CSE682","CSE682","SERVICE-LEARNING PROJECT","Practical",4,4,2),
     ("CSE642E02","CSE642E02","INTRODUCTION TO ETHICAL HACKING","Theory",3,0,15),
     (None,None,None,"Sports",0,2,4)]
TIMES = [("08:30","09:30"),("09:30","10:30"),("10:45","11:45"),("11:45","12:45"),("13:45","14:45"),("14:45","15:45")]
holidays = {dt.date(2026,11,14), dt.date(2026,11,21), dt.date(2026,11,27)}
days, d = [], dt.date(2026,11,2)
while d <= dt.date(2026,12,15):
    if d.weekday() != 6 and d not in holidays: days.append(d)
    d += dt.timedelta(days=1)
assert len(days) == 35
dec = [x for x in days if x.month == 12]; nov = [x for x in days if x.month == 11]
slots = []
for group, five in ((dec, 8), (nov, 10)):
    fives = set(rnd.sample(range(len(group)), five))
    for i, day in enumerate(group):
        slots += [(day, p) for p in range(5 if i in fives else 4)]
assert len(slots) == 158
# timetable: each course prefers 3 weekdays
tot = lambda c: c[4] + c[5] + c[6]
free, assign = list(slots), {}
for c in sorted(C, key=tot, reverse=True):
    pref = set(rnd.sample(range(6), 3)); n = tot(c); got = []
    for _ in range(n):
        w = [4 if s[0].weekday() in pref else 1 for s in free]
        got.append(free.pop(rnd.choices(range(len(free)), weights=w)[0]))
    assign[c[3] + str(c[0])] = got
assert not free

def variant(split):
    rows = []
    for c in C:
        p, cr, a = split(c)
        sl = assign[c[3] + str(c[0])]; idx = list(range(len(sl))); rnd.shuffle(idx)
        for k, i in enumerate(idx):
            day, per = sl[i]; present = k < p; cred = p <= k < p + cr
            rows.append({"courseCode": c[1], "courseName": c[2], "periodName": f"Period {per+1}",
                "periodStartTime": TIMES[per][0], "periodEndTime": TIMES[per][1],
                "status": "P" if present else "A", "sessionName": "Term", "isPresent": present,
                "isMedical": False, "isCocurricular": cred, "attendanceType": c[3],
                "attendanceDate": day.isoformat()})
    rows.sort(key=lambda r: (r["attendanceDate"], r["periodName"]))
    cnt = {}
    for r in rows:
        x = cnt.setdefault(r["attendanceDate"], [0, 0, 0])
        if r["isPresent"]: x[0] += 1
        elif r["isCocurricular"] or r["isMedical"]: x[2] += 1
        else: x[1] += 1
    count = [{"scheduledHours": None, "presentCount": v[0], "absentCount": v[1], "cocurricularCount": v[2],
              "medicalLeaveCount": 0, "overallPercentage": None, "isCocurricularPercentage": None,
              "isMedicalPercentage": None, "cocurricularPercentage": None,
              "withCocurricularAndMedicalPercentage": None, "date": k + "T00:00:00"} for k, v in sorted(cnt.items())]
    return rows, count

def frac(fs):
    def f(c):
        t = tot(c); i = C.index(c); att = round(t * fs[i % len(fs)]); cr = min(round(t * 0.05), att)
        return att - cr, cr, t - att
    return f

out = {
 "cooked": (lambda c: (c[4], c[5], c[6]), "2027-03-12"),
 "safe": (frac([.95,.92,.97,.90,.93,.96,.91,.94,.92,.95]), "2027-03-12"),
 "borderline": (frac([.80,.74,.78,.76,.82,.77,.75,.79,.73,.80]), "2027-03-12"),
 "doomed": (lambda c: (c[4], c[5], c[6]), "2026-12-19"),
}
os.makedirs("dashboard/public/mock", exist_ok=True)
for name, (split, end) in out.items():
    rows, count = variant(split)
    with open(f"dashboard/public/mock/{name}.json", "w") as f:
        json.dump({"settings": {"threshold": 0.75, "termEnd": end}, "details": rows, "count": count}, f, separators=(",", ":"))
    print(name, len(rows), "classes", len(count), "days")
