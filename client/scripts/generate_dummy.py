# save_as_csv.py
import csv
from datetime import date
import random

# Pools for generating names & departments
first_names = [
    "Asha", "Ravi", "Maya", "Kiran", "Neha", "Amit", "Pooja", "Suresh", "Divya", "Anil",
    "Kavita", "Harish", "Sunita", "Vikas", "Priya", "Nitin", "Meera", "Rahul", "Sneha", "Arjun",
    "Varun", "Sonia", "Deepak", "Ritu", "Rohan", "Jatin", "Rashmi", "Anita", "Gaurav", "Payal"
]

last_names = [
    "Patel", "Kumar", "Singh", "Sharma", "Gupta", "Verma", "Iyer", "Das", "Nair", "Reddy",
    "Chopra", "Bansal", "Saxena", "Bhatt", "Mehta", "Yadav", "Agarwal", "Pandey", "Joshi", "Chaudhary"
]

departments = [
    "Engineering", "Sales", "HR", "Finance", "Support",
    "Marketing", "Operations", "IT", "Admin", "Logistics"
]

def random_date(start_year=1970, end_year=2000):
    """Generate random DOB (any date)."""
    year = random.randint(start_year, end_year)
    month = random.randint(1, 12)
    day = random.randint(1, 28)  # keep simple/valid for all months
    return f"{year}-{month:02d}-{day:02d}"

def random_joining_date(min_years_ago=0, max_years_ago=8):
    """Generate random Date of Joining."""
    today = date.today()
    years_ago = random.randint(min_years_ago, max_years_ago)
    join_year = today.year - years_ago
    join_month = random.randint(1, 12)
    join_day = random.randint(1, 28)
    return f"{join_year}-{join_month:02d}-{join_day:02d}"

# --- Generate 100 random employees ---
employees = []

for _ in range(100):
    name = f"{random.choice(first_names)} {random.choice(last_names)}"
    dept = random.choice(departments)
    dob = random_date()
    doj = random_joining_date()

    employees.append({
        "Name": name,
        "Department": dept,
        "DOB": dob,
        "DateOfJoining": doj
    })

today = date.today()
one_year_ago = today.replace(year=today.year - 1)

# --- Add 1 guaranteed first-anniversary employee ---
employees.append({
    "Name": "Test Anniversary Employee",
    "Department": "Engineering",
    "DOB": "1992-05-11",
    "DateOfJoining": one_year_ago.strftime("%Y-%m-%d")
})

# --- Add AT LEAST 20 guaranteed TODAY'S BIRTHDAY employees ---
today_mm = today.month
today_dd = today.day

# If today is Feb 29, pick leap years so DOB stays valid
leap_years = [1980, 1984, 1988, 1992, 1996, 2000]

for i in range(20):
    if today_mm == 2 and today_dd == 29:
        year = random.choice(leap_years)
    else:
        year = random.randint(1970, 2000)

    birthday_emp = {
        "Name": f"Test Birthday Employee {i+1}",
        "Department": random.choice(departments),
        "DOB": f"{year}-{today_mm:02d}-{today_dd:02d}",  # same month/day as today
        "DateOfJoining": random_joining_date()
    }
    employees.append(birthday_emp)

# --- Write to CSV ---
output_file = "employees.csv"

with open(output_file, mode="w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=["Name", "Department", "DOB", "DateOfJoining"])
    writer.writeheader()
    for emp in employees:
        writer.writerow(emp)

print(f"Written {len(employees)} rows to {output_file}. Open it in Excel.")
