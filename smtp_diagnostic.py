import os
from dotenv import load_dotenv
import smtplib

print("=== JARVIS SMTP DIAGNOSTICS ===")

# STEP 2: FORCE LOAD .env
print("Loading .env file...")
load_dotenv(override=True)

# STEP 1 & 3: CONFIRM PASSWORD LENGTH & VARIABLE NAME
password = os.getenv("EMAIL_APP_PASSWORD")
email = os.getenv("EMAIL", "alexofficial198@gmail.com") # Default to the email in your code

print(f"EMAIL_APP_PASSWORD found: {'Yes' if password else 'No'}")
if password:
    print(f"LENGTH: {len(password)}")
    if len(password) != 16:
        print("❌ ERROR: App password should be exactly 16 characters. Yours is not.")
    elif " " in password:
        print("❌ ERROR: Password contains spaces. Please remove them.")
    else:
        print("✅ Password format looks correct.")
else:
    print("❌ ERROR: EMAIL_APP_PASSWORD is None. .env not loaded or variable is missing.")

# STEP 6: TEST SMTP DIRECTLY
if password and len(password) == 16 and " " not in password:
    print("\nTesting SMTP connection...")
    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as smtp:
            smtp.login(email, password)
            print("🏆 FINAL RESULT: ✅ LOGIN SUCCESS. SMTP is fully operational.")
    except Exception as e:
        print(f"❌ SMTP ERROR: {e}")
        print("Possible causes: 1. 2-Step Verification OFF, 2. Wrong App Password, 3. Gmail Security Block.")
else:
    print("\n⚠️ Skipping direct SMTP test because password format is incorrect.")
