# Random Student Scholarship System
**ប្រព័ន្ធចាប់ឆ្នោតអាហារូបករណ៍សិស្ស**

A complete, production-ready web application for transparently selecting student scholarship recipients using **React**, **Google Sheets**, and **Google Apps Script**.

---

## 🌟 Key Features

- **Dual Backend Support**: Live integration with **Google Sheets** via Google Apps Script Web App API, with an automatic **Local / Demo Database Mode** for offline testing.
- **Bilingual Interface**: Seamless switching between **Khmer (ខ្មែរ)** and **English** with comprehensive translations.
- **Transaction-Safe Random Selection**: Random selection logic runs securely on the backend server (`Math.random()` over eligible candidates where `Eligible = Yes` and `Winner = No`).
- **Dramatic Slot-Machine Cycling Animation**: 5-second rapid student name wheel rotation with realistic audio ticking and smooth deceleration.
- **Celebration Winner Popup**: High-impact congratulations modal featuring floating particles, gift animations, custom audio fanfare, and full **canvas-confetti** explosions.
- **Multiple Winners Flow**: Automatically sequence through multiple winner selection rounds per scholarship campaign, concluding with a printable **Draw Results Summary**.
- **Student Database Management**: Add, edit, delete, search, and import students via CSV with duplicate detection and dry-run validation. (Enforces strict columns: `StudentID`, `Student Name`, `Phone`, `Eligible`, `Winner`).
- **Scholarship Campaign Manager**: Create, edit, activate, deactivate, and track prize progress across campaigns.
- **Winner History & Reports**: Filterable winner log, CSV exporter, print certificate views, and reset winner tools.
- **Complete Audit Trail**: Log of all draws, additions, edits, and resets in the `DrawLogs` sheet.

---

## 🗄️ Google Sheets Database Schema

The system automatically manages 5 required sheets:

### 1. `Students`
| Column | Type | Rules |
| :--- | :--- | :--- |
| `StudentID` | Text | Unique, Required |
| `Student Name` | Text | Required |
| `Phone` | Text | Optional |
| `Eligible` | Text | `Yes` or `No` |
| `Winner` | Text | `Yes` or `No` (Auto-updated to `Yes` on win) |

> ⚠️ **Note**: No `Gender`, `Class`, or `Branch` columns exist.

### 2. `Scholarships`
| Column | Type | Description |
| :--- | :--- | :--- |
| `ScholarshipID` | Text | Unique ID (e.g. `SCH001`) |
| `Scholarship Name` | Text | Name of the program |
| `Description` | Text | Program details |
| `Prize` | Text | Reward amount (e.g. `$50`) |
| `Number of Winners` | Number | Maximum winner quota |
| `Status` | Text | `Active`, `Inactive`, or `Completed` |
| `CreatedDate` | Text | Creation date (YYYY-MM-DD) |

### 3. `Winners`
Columns: `DrawID`, `ScholarshipID`, `Scholarship Name`, `StudentID`, `Student Name`, `Phone`, `Prize`, `DrawDate`, `DrawTime`, `DrawBy`

### 4. `Settings`
Columns: `Setting`, `Value` (Stores application configuration)

### 5. `DrawLogs`
Columns: `LogID`, `ScholarshipID`, `Action`, `StudentID`, `Details`, `Date`, `Time`

---

## 🚀 Google Apps Script Setup & Deployment Instructions

### STEP 1: Create a Google Spreadsheet
1. Go to [Google Sheets](https://sheets.google.com) and create a new blank spreadsheet.
2. Name it **"Scholarship System Database"**.

### STEP 2: Copy your Spreadsheet ID
From your browser URL bar: `https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit`
Copy the string between `/d/` and `/edit`.

### STEP 3: Open Apps Script Editor
In your Google Sheet, click **Extensions** → **Apps Script** in the top menu bar.

### STEP 4: Paste Code.gs
Delete any existing code in `Code.gs`. Copy the complete Google Apps Script code provided in the application's **Settings → Google Apps Script & Setup** tab. Replace `YOUR_GOOGLE_SHEET_ID` at line 8 with your copied Spreadsheet ID.

### STEP 5: Run `setupSpreadsheet()`
1. Select `setupSpreadsheet` from the function dropdown menu at the top.
2. Click **Run** and accept Google permissions.
3. This automatically creates the 5 required sheets with correct headers and populates ~20 demo Cambodian students if empty!

### STEP 6: Deploy as Web App
1. Click **Deploy** → **New deployment**.
2. Click the gear icon → Select **Web app**.
3. Set:
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
4. Click **Deploy**.

### STEP 7: Connect Frontend Application
1. Copy the generated **Web App URL** (starts with `https://script.google.com/macros/s/...`).
2. Open the web app, click **Connect Google Sheets** in the header or setup screen, paste the URL, and click **Connect**!

---

## 🛠️ Frontend Tech Stack

- **Framework**: React 19 + TypeScript + Vite
- **Styling**: Tailwind CSS v4
- **Animations**: Motion + canvas-confetti + CSS Keyframes
- **Icons**: Lucide React
- **Audio**: Native Web Audio API sound synthesis

---

## 📖 API Endpoint Reference

The Google Apps Script Web App accepts HTTP requests formatted as JSON:

- `GET ?action=getStudents`
- `GET ?action=getEligibleStudents`
- `GET ?action=getScholarships`
- `GET ?action=getWinners`
- `GET ?action=getDashboardStats`
- `POST { "action": "addStudent", "StudentID": "...", "Student Name": "...", "Phone": "...", "Eligible": "Yes" }`
- `POST { "action": "startDraw", "ScholarshipID": "SCH001" }`
- `POST { "action": "resetWinner", "StudentID": "ST001" }`
- `POST { "action": "resetAllWinners", "ScholarshipID": "SCH001" }`

---

## 🛡️ License

Built for Google AI Studio. Apache-2.0 License.
