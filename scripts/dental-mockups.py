"""
Generates the UI screens for the Dental Appointment System (final year project)
shown in the Gallery's Education room.

These are recreated mockups for the portfolio, not original screenshots.
Run:  python3 scripts/dental-mockups.py
Out:  public/images/projects/dental-fyp/*.svg
"""
from pathlib import Path
from xml.sax.saxutils import escape

OUT = Path(__file__).resolve().parent.parent / "public/images/projects/dental-fyp"
OUT.mkdir(parents=True, exist_ok=True)

W, H = 1600, 1000
FONT = "Inter, 'Segoe UI', Helvetica, Arial, sans-serif"
C = dict(
    bg="#f3f6f9", card="#ffffff", line="#e3e8ee", ink="#16202a", muted="#6b7785",
    primary="#0e7490", primarySoft="#e0f2f5", primaryDark="#0b3b4a",
    green="#15803d", greenSoft="#dcfce7", amber="#b45309", amberSoft="#fef3c7",
    red="#b91c1c", redSoft="#fee2e2", blue="#1d4ed8", blueSoft="#dbeafe", grey="#475569", greySoft="#e2e8f0",
)


class Svg:
    def __init__(self):
        self.parts = []

    def add(self, s):
        self.parts.append(s)

    def rect(self, x, y, w, h, fill, r=0, stroke=None, sw=1):
        st = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ""
        self.add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"{st}/>')

    def text(self, x, y, s, size=16, fill=C["ink"], weight=400, anchor="start"):
        self.add(f'<text x="{x}" y="{y}" font-family="{FONT}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}">{escape(s)}</text>')

    def circle(self, cx, cy, r, fill, stroke=None, sw=1):
        st = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ""
        self.add(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}"{st}/>')

    def pill(self, x, y, label, fg, bg, size=13):
        w = len(label) * size * 0.62 + 24
        self.rect(x, y - size - 5, w, size + 14, bg, r=(size + 14) / 2)
        self.text(x + w / 2, y + 1, label, size, fg, 600, "middle")
        return w

    def button(self, x, y, w, h, label, primary=True):
        self.rect(x, y, w, h, C["primary"] if primary else C["card"], r=10, stroke=None if primary else C["line"])
        self.text(x + w / 2, y + h / 2 + 6, label, 16, "#fff" if primary else C["ink"], 600, "middle")

    def tooth(self, x, y, s=1, fill="#fff"):
        self.add(f'<path transform="translate({x},{y}) scale({s})" fill="{fill}" d="M12 2c-2.2 0-3.3 1-5 1S4 2 2.8 3.2C1 5 1.6 8.6 2.6 11c.8 2 1.2 4.2 1.5 6.4.3 2.3.8 4.6 2.3 4.6 1.6 0 1.9-2.6 2.4-4.6.4-1.6 1.1-2.4 3.2-2.4s2.8.8 3.2 2.4c.5 2 .8 4.6 2.4 4.6 1.5 0 2-2.3 2.3-4.6.3-2.2.7-4.4 1.5-6.4 1-2.4 1.6-6-.2-7.8C20 2 18.7 3 17 3s-2.8-1-5-1z"/>')

    def save(self, name):
        body = "\n".join(self.parts)
        (OUT / name).write_text(
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">\n'
            f'<rect width="{W}" height="{H}" fill="{C["bg"]}"/>\n{body}\n</svg>\n'
        )


def topbar(s, active):
    s.rect(0, 0, W, 76, C["card"])
    s.rect(0, 76, W, 1, C["line"])
    s.rect(48, 18, 40, 40, C["primary"], r=12)
    s.tooth(56, 26, 1.0)
    s.text(102, 46, "Dental Appointment System", 20, C["ink"], 700)
    x = 980
    for item in ["Book", "My appointments", "Dentists", "Help"]:
        on = item == active
        s.text(x, 45, item, 16, C["primary"] if on else C["muted"], 600 if on else 500)
        if on:
            s.rect(x, 72, len(item) * 9.4, 4, C["primary"], r=2)
        x += len(item) * 9.4 + 40
    s.circle(1530, 38, 18, C["primarySoft"])
    s.text(1530, 44, "AS", 14, C["primary"], 700, "middle")


def card(s, x, y, w, h, title=None, sub=None):
    s.rect(x, y, w, h, C["card"], r=16, stroke=C["line"])
    if title:
        s.text(x + 28, y + 44, title, 20, C["ink"], 700)
    if sub:
        s.text(x + 28, y + 70, sub, 14, C["muted"])


# ---------------------------------------------------------------- 1. Booking
def booking():
    s = Svg()
    topbar(s, "Book")
    s.text(64, 140, "Book an appointment", 34, C["ink"], 700)
    s.text(64, 172, "Pick a treatment, a dentist and a time that suits you.", 17, C["muted"])

    # Stepper
    for i, (label, state) in enumerate([("Service", "done"), ("Date & time", "active"), ("Confirm", "todo")]):
        x = 1010 + i * 190
        fill = C["primary"] if state != "todo" else C["greySoft"]
        s.circle(x, 150, 16, fill)
        s.text(x, 156, "✓" if state == "done" else str(i + 1), 15, "#fff" if state != "todo" else C["grey"], 700, "middle")
        s.text(x + 26, 156, label, 15, C["ink"] if state != "todo" else C["muted"], 600)
        if i < 2:
            s.rect(x + 26 + len(label) * 8.5 + 10, 149, 40, 2, C["line"])

    # Services
    card(s, 64, 210, 420, 730, "Choose a service")
    services = [("Check-up & cleaning", "30 min", "RM 60"), ("Scaling & polishing", "45 min", "RM 120"),
                ("Tooth filling", "60 min", "RM 150"), ("Tooth extraction", "45 min", "RM 180"),
                ("Braces consultation", "30 min", "Free"), ("Teeth whitening", "90 min", "RM 650")]
    for i, (name, dur, price) in enumerate(services):
        y = 280 + i * 104
        sel = i == 1
        s.rect(88, y, 372, 88, C["primarySoft"] if sel else C["card"], r=12, stroke=C["primary"] if sel else C["line"], sw=2 if sel else 1)
        s.circle(118, y + 44, 10, "#fff", C["primary"] if sel else "#cbd5e1", 2)
        if sel:
            s.circle(118, y + 44, 5, C["primary"])
        s.text(142, y + 40, name, 17, C["ink"], 600)
        s.text(142, y + 64, dur, 14, C["muted"])
        s.text(440, y + 52, price, 16, C["primary"] if sel else C["ink"], 700, "end")

    # Calendar: November 2020 starts on a Sunday
    card(s, 508, 210, 560, 730, "November 2020")
    s.text(1040, 254, "‹   ›", 22, C["muted"], 600, "end")
    days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
    for i, d in enumerate(days):
        s.text(560 + i * 72, 300, d, 13, C["muted"], 600, "middle")
    unavailable = {1, 8, 15, 22, 29, 3, 10}
    for day in range(1, 31):
        idx = day - 1
        col, row = idx % 7, idx // 7
        cx, cy = 560 + col * 72, 350 + row * 66
        if day == 18:
            s.circle(cx, cy - 6, 26, C["primary"])
            s.text(cx, cy, str(day), 17, "#fff", 700, "middle")
        else:
            past = day < 16
            off = day in unavailable or past
            s.text(cx, cy, str(day), 17, "#c2cad3" if off else C["ink"], 500, "middle")
            if not off and day % 3 == 0:
                s.circle(cx, cy + 12, 3, C["green"])
    s.circle(540, 708, 4, C["green"])
    s.text(552, 713, "Many slots", 13, C["muted"])
    s.text(660, 713, "Grey = closed or fully booked", 13, C["muted"])

    s.text(536, 770, "Dentist", 16, C["ink"], 700)
    dentists = [("Dr. Aisyah Rahman", True), ("Dr. Kumar Raj", False), ("Dr. Wong Mei", False)]
    for i, (name, sel) in enumerate(dentists):
        x, y = 536, 790 + i * 46
        s.rect(x, y, 504, 38, C["primarySoft"] if sel else C["card"], r=10, stroke=C["primary"] if sel else C["line"])
        s.circle(x + 22, y + 19, 12, C["primary"] if sel else C["greySoft"])
        s.text(x + 44, y + 25, name, 15, C["ink"], 600)
        s.text(x + 490, y + 25, "General dentistry" if i != 1 else "Orthodontics", 13, C["muted"], 400, "end")

    # Time slots + summary
    card(s, 1092, 210, 444, 730, "Available times", "Wednesday, 18 November")
    slots = ["9:00 AM", "9:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM", "2:00 PM", "2:30 PM", "3:00 PM", "3:30 PM"]
    taken = {"9:30 AM", "11:30 AM", "3:00 PM"}
    for i, t in enumerate(slots):
        x, y = 1120 + (i % 2) * 196, 300 + (i // 2) * 62
        sel = t == "10:00 AM"
        off = t in taken
        s.rect(x, y, 180, 48, C["primary"] if sel else (C["bg"] if off else C["card"]), r=10, stroke=None if sel else C["line"])
        s.text(x + 90, y + 30, t, 16, "#fff" if sel else ("#b6bfca" if off else C["ink"]), 600, "middle")

    s.rect(1120, 630, 388, 210, C["bg"], r=12)
    rows = [("Service", "Scaling & polishing"), ("Dentist", "Dr. Aisyah Rahman"), ("Date", "Wed, 18 Nov 2020"), ("Time", "10:00 AM · 45 min")]
    for i, (k, v) in enumerate(rows):
        s.text(1144, 670 + i * 42, k, 14, C["muted"])
        s.text(1484, 670 + i * 42, v, 15, C["ink"], 600, "end")
    s.button(1120, 860, 388, 56, "Continue  →")
    s.save("booking.svg")


# ---------------------------------------------------------------- 2. Clinic dashboard
def dashboard():
    s = Svg()
    s.rect(0, 0, 264, H, C["primaryDark"])
    s.rect(28, 28, 40, 40, C["primary"], r=12)
    s.tooth(36, 36, 1.0)
    s.text(80, 54, "Clinic Admin", 19, "#fff", 700)
    for i, item in enumerate(["Dashboard", "Appointments", "Patients", "Dentists", "Services", "Reports", "Settings"]):
        y = 120 + i * 56
        if i == 0:
            s.rect(16, y, 232, 44, "#ffffff1f", r=10)
        s.rect(40, y + 15, 14, 14, "#ffffff" if i == 0 else "#ffffff66", r=4)
        s.text(70, y + 28, item, 16, "#fff" if i == 0 else "#ffffffb3", 600 if i == 0 else 500)
    s.rect(16, 900, 232, 72, "#ffffff14", r=12)
    s.circle(52, 936, 18, C["primary"])
    s.text(52, 942, "AD", 13, "#fff", 700, "middle")
    s.text(80, 931, "Admin", 15, "#fff", 600)
    s.text(80, 952, "Front desk", 13, "#ffffff99")

    s.text(312, 74, "Good morning, Admin", 30, C["ink"], 700)
    s.text(312, 104, "Monday, 16 November 2020", 16, C["muted"])
    s.rect(1100, 46, 300, 44, C["card"], r=10, stroke=C["line"])
    s.text(1124, 74, "Search patients or bookings…", 15, "#9aa5b1")
    s.button(1416, 46, 152, 44, "+ New booking")

    stats = [("Today's appointments", "18", "+3 vs last Monday", C["primary"]), ("Waiting to confirm", "4", "Reply within 2 hours", C["amber"]),
             ("Completed today", "9", "50% of today", C["green"]), ("New patients", "3", "This week: 11", C["blue"])]
    for i, (k, v, sub, col) in enumerate(stats):
        x = 312 + i * 318
        card(s, x, 136, 298, 140)
        s.rect(x + 24, 160, 6, 30, col, r=3)
        s.text(x + 42, 182, k, 15, C["muted"], 600)
        s.text(x + 24, 238, v, 40, C["ink"], 700)
        s.text(x + 274, 238, sub, 13, C["muted"], 400, "end")

    card(s, 312, 300, 860, 670, "Today's appointments")
    s.text(1148, 344, "View all →", 14, C["primary"], 600, "end")
    cols = [("Time", 340), ("Patient", 450), ("Treatment", 660), ("Dentist", 860), ("Status", 1030)]
    s.rect(312, 368, 860, 44, C["bg"])
    for name, x in cols:
        s.text(x, 396, name.upper(), 12, C["muted"], 700)
    rows = [
        ("9:00", "Nur Aina Sofea", "Check-up & cleaning", "Dr. Aisyah", "Completed"),
        ("9:30", "Daniel Lim", "Tooth filling", "Dr. Wong", "Completed"),
        ("10:00", "Priya Devi", "Scaling & polishing", "Dr. Aisyah", "Checked in"),
        ("10:30", "Hakim Zulkifli", "Braces consultation", "Dr. Kumar", "Confirmed"),
        ("11:00", "Tan Mei Ling", "Tooth extraction", "Dr. Wong", "Confirmed"),
        ("11:30", "Farah Izzati", "Check-up & cleaning", "Dr. Aisyah", "Pending"),
        ("2:00", "Arjun Nair", "Teeth whitening", "Dr. Wong", "Pending"),
        ("2:30", "Siti Khadijah", "Tooth filling", "Dr. Kumar", "Cancelled"),
        ("3:00", "Lee Wei Jie", "Scaling & polishing", "Dr. Aisyah", "Confirmed"),
    ]
    status = {"Completed": (C["grey"], C["greySoft"]), "Checked in": (C["blue"], C["blueSoft"]), "Confirmed": (C["green"], C["greenSoft"]),
              "Pending": (C["amber"], C["amberSoft"]), "Cancelled": (C["red"], C["redSoft"])}
    for i, r in enumerate(rows):
        y = 448 + i * 56
        if i:
            s.rect(336, y - 32, 812, 1, C["line"])
        s.text(340, y, r[0], 16, C["ink"], 700)
        s.circle(462, y - 6, 15, C["primarySoft"])
        s.text(462, y - 1, "".join(w[0] for w in r[1].split()[:2]), 11, C["primary"], 700, "middle")
        s.text(486, y, r[1], 16, C["ink"], 600)
        s.text(660, y, r[2], 15, C["muted"])
        s.text(860, y, r[3], 15, C["ink"])
        fg, bg = status[r[4]]
        s.pill(1030, y, r[4], fg, bg)

    card(s, 1196, 300, 372, 330, "Dentists today")
    for i, (name, booked, cap) in enumerate([("Dr. Aisyah Rahman", 7, 9), ("Dr. Kumar Raj", 4, 8), ("Dr. Wong Mei", 7, 8)]):
        y = 380 + i * 80
        s.text(1224, y, name, 15, C["ink"], 600)
        s.text(1540, y, f"{booked}/{cap} slots", 13, C["muted"], 400, "end")
        s.rect(1224, y + 16, 316, 10, C["bg"], r=5)
        s.rect(1224, y + 16, 316 * booked / cap, 10, C["primary"], r=5)

    card(s, 1196, 650, 372, 320, "Bookings this week")
    vals = [14, 18, 11, 16, 20, 9]
    for i, v in enumerate(vals):
        x = 1232 + i * 54
        h = v * 9
        s.rect(x, 920 - h, 30, h, C["primary"] if i == 0 else "#a5d8e2", r=6)
        s.text(x + 15, 948, ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][i], 12, C["muted"], 500, "middle")
    s.save("dashboard.svg")


# ---------------------------------------------------------------- 3. Patient confirmation
def confirmation():
    s = Svg()
    topbar(s, "My appointments")
    card(s, 64, 120, 760, 820)
    s.circle(444, 230, 52, C["greenSoft"])
    s.add(f'<path d="M418 230 l18 18 l36 -38" fill="none" stroke="{C["green"]}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>')
    s.text(444, 330, "Booking confirmed", 32, C["ink"], 700, "middle")
    s.text(444, 364, "We've sent the details to your email and phone.", 17, C["muted"], 400, "middle")
    s.rect(120, 404, 648, 300, C["bg"], r=14)
    rows = [("Booking no.", "DAS-20201118-0042"), ("Treatment", "Scaling & polishing"), ("Dentist", "Dr. Aisyah Rahman"),
            ("Date", "Wednesday, 18 November 2020"), ("Time", "10:00 AM (about 45 minutes)"), ("Clinic", "Level 1, Room 3")]
    for i, (k, v) in enumerate(rows):
        s.text(152, 452 + i * 44, k, 16, C["muted"])
        s.text(736, 452 + i * 44, v, 16, C["ink"], 600, "end")
    s.rect(120, 730, 648, 72, C["amberSoft"], r=12)
    s.text(148, 763, "Please arrive 10 minutes early.", 16, C["amber"], 700)
    s.text(148, 787, "Need to change it? You can reschedule up to 24 hours before.", 14, C["amber"])
    s.button(120, 836, 312, 56, "Add to calendar")
    s.button(456, 836, 312, 56, "Reschedule", primary=False)

    card(s, 848, 120, 688, 420, "Upcoming appointments")
    up = [("18", "NOV", "Scaling & polishing", "10:00 AM · Dr. Aisyah Rahman", "Confirmed"),
          ("16", "DEC", "Check-up & cleaning", "9:30 AM · Dr. Aisyah Rahman", "Pending")]
    for i, (d, m, t, sub, st) in enumerate(up):
        y = 196 + i * 150
        s.rect(876, y, 632, 126, C["card"], r=12, stroke=C["line"])
        s.rect(900, y + 22, 82, 82, C["primarySoft"], r=12)
        s.text(941, y + 64, d, 30, C["primary"], 700, "middle")
        s.text(941, y + 88, m, 13, C["primary"], 700, "middle")
        s.text(1008, y + 56, t, 19, C["ink"], 700)
        s.text(1008, y + 84, sub, 15, C["muted"])
        fg, bg = (C["green"], C["greenSoft"]) if st == "Confirmed" else (C["amber"], C["amberSoft"])
        s.pill(1388, y + 60, st, fg, bg)

    card(s, 848, 564, 688, 376, "Past visits")
    past = [("12 Aug 2020", "Tooth filling", "Dr. Wong Mei"), ("20 Feb 2020", "Check-up & cleaning", "Dr. Aisyah Rahman"),
            ("05 Sep 2019", "Tooth extraction", "Dr. Kumar Raj")]
    for i, (d, t, who) in enumerate(past):
        y = 650 + i * 86
        if i:
            s.rect(876, y - 44, 632, 1, C["line"])
        s.text(876, y, d, 15, C["muted"])
        s.text(1040, y, t, 17, C["ink"], 600)
        s.text(1040, y + 26, who, 14, C["muted"])
        s.text(1508, y + 8, "View notes →", 14, C["primary"], 600, "end")
    s.save("confirmation.svg")


booking()
dashboard()
confirmation()
print("Wrote", ", ".join(p.name for p in sorted(OUT.glob("*.svg"))))
