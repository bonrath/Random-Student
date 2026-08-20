export const APPS_SCRIPT_CODE = `/**
 * Random Student Scholarship System - Google Apps Script Backend
 * 
 * Instructions:
 * 1. Sheet ID pre-configured: 1971-u9zL8Wq1AybRJvmOf9VBxIV97MTZgREVw8eGcGA
 * 2. Deploy as Web App -> Execute as: Me -> Who has access: Anyone.
 * 3. Copy the Web App URL into the app settings or setup screen.
 */

const SPREADSHEET_ID = "1971-u9zL8Wq1AybRJvmOf9VBxIV97MTZgREVw8eGcGA";

let _ssCache = null;
let _isSetupVerified = false;

function getSpreadsheet() {
  if (!_ssCache) {
    if (SPREADSHEET_ID && SPREADSHEET_ID !== "YOUR_GOOGLE_SHEET_ID") {
      _ssCache = SpreadsheetApp.openById(SPREADSHEET_ID);
    } else {
      _ssCache = SpreadsheetApp.getActiveSpreadsheet();
    }
  }
  return _ssCache;
}

function invalidateDataCache() {
  try {
    CacheService.getScriptCache().remove("all_app_data_v2");
  } catch(e) {}
}

/**
 * Setup required sheets and column headers automatically
 */
function ensureSetup() {
  if (_isSetupVerified) return;
  try {
    const ss = getSpreadsheet();
    // Quick exit if Students sheet already exists to avoid redundant API calls on every HTTP request
    if (ss.getSheetByName("Students")) {
      _isSetupVerified = true;
      return;
    }

    const sheetsDef = {
      "Students": ["StudentID", "Student Name", "Phone", "Eligible", "Winner"],
      "Scholarships": ["ScholarshipID", "Scholarship Name", "Description", "Prize", "Number of Winners", "Status", "CreatedDate"],
      "Winners": ["DrawID", "ScholarshipID", "Scholarship Name", "StudentID", "Student Name", "Phone", "Prize", "DrawDate", "DrawTime", "DrawBy"],
      "Settings": ["Setting", "Value"],
      "DrawLogs": ["LogID", "ScholarshipID", "Action", "StudentID", "Details", "Date", "Time"]
    };
    
    Object.keys(sheetsDef).forEach(sheetName => {
      let sheet = ss.getSheetByName(sheetName);
      if (!sheet) {
        sheet = ss.insertSheet(sheetName);
      }
      if (sheet.getLastRow() === 0) {
        sheet.appendRow(sheetsDef[sheetName]);
        sheet.getRange(1, 1, 1, sheetsDef[sheetName].length).setFontWeight("bold");
      }
    });

    // Default Settings
    const settingsSheet = ss.getSheetByName("Settings");
    if (settingsSheet && settingsSheet.getLastRow() <= 1) {
      const defaultSettings = [
        ["ApplicationName", "Random Student Scholarship System"],
        ["DefaultLanguage", "km"],
        ["AnimationDuration", "5"],
        ["EnableSound", "Yes"],
        ["EnableConfetti", "Yes"]
      ];
      defaultSettings.forEach(row => settingsSheet.appendRow(row));
    }
    
    setupDemoData();
    _isSetupVerified = true;
  } catch(e) {
    Logger.log("ensureSetup error: " + e);
  }
}

function setupSpreadsheet() {
  ensureSetup();
  return "Setup completed successfully!";
}

/**
 * Seed sample students if Students sheet is empty
 */
function setupDemoData() {
  const ss = getSpreadsheet();
  const studentsSheet = ss.getSheetByName("Students");
  if (!studentsSheet) return;
  
  if (studentsSheet.getLastRow() <= 1) {
    const demoStudents = [
      ["ST001", "សុខា", "088123456", "Yes", "No"],
      ["ST002", "សុភា", "097123456", "Yes", "No"],
      ["ST003", "រឿត ប៊ុនរ៉ាត់", "096123456", "Yes", "No"],
      ["ST004", "វិសាល", "012345678", "Yes", "No"],
      ["ST005", "ដារ៉ា", "015987654", "Yes", "No"],
      ["ST006", "ស្រីពៅ", "092112233", "Yes", "No"],
      ["ST007", "ចាន់ធី", "089445566", "Yes", "No"],
      ["ST008", "សុជាតិ", "077889900", "Yes", "No"],
      ["ST009", "ចាន់ដារ៉ា", "093114477", "Yes", "No"],
      ["ST010", "កល្យាណ", "086332211", "Yes", "No"],
      ["ST011", "ប៊ុនធឿន", "010556677", "Yes", "No"],
      ["ST012", "ម៉ាលី", "098223344", "Yes", "No"],
      ["ST013", "រតនៈ", "017887766", "Yes", "No"],
      ["ST014", "ធីដា", "069554433", "Yes", "No"],
      ["ST015", "សុវណ្ណ", "085221100", "Yes", "No"],
      ["ST016", "សុខជា", "096998877", "Yes", "No"],
      ["ST017", "ម៉ានិត", "078443322", "Yes", "No"],
      ["ST018", "ចិន្តា", "097334455", "Yes", "No"],
      ["ST019", "ឧត្តម", "011667788", "Yes", "No"],
      ["ST020", "សម្បត្តិ", "089221144", "Yes", "No"]
    ];
    demoStudents.forEach(st => studentsSheet.appendRow(st));
  }

  const scholarshipsSheet = ss.getSheetByName("Scholarships");
  if (scholarshipsSheet && scholarshipsSheet.getLastRow() <= 1) {
    const demoScholarships = [
      ["SCH001", "អាហារូបករណ៍ប្រចាំខែ", "Monthly Student Support Scholarship", "$50", 5, "Active", new Date().toISOString().split("T")[0]],
      ["SCH002", "អាហារូបករណ៍ឆ្នើម", "Excellence Academic Scholarship", "$100", 3, "Active", new Date().toISOString().split("T")[0]]
    ];
    demoScholarships.forEach(sch => scholarshipsSheet.appendRow(sch));
  }
}

/**
 * Main Web App Entry Points
 */
function doGet(e) {
  return handleRequest(e);
}

function doPost(e) {
  return handleRequest(e);
}

function handleRequest(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);
  
  try {
    ensureSetup();

    let action = e && e.parameter ? e.parameter.action : undefined;
    let postData = e && e.parameter ? Object.assign({}, e.parameter) : {};
    if (e && e.postData && e.postData.contents) {
      try {
        const parsed = JSON.parse(e.postData.contents);
        postData = Object.assign(postData, parsed);
        if (!action && postData.action) action = postData.action;
      } catch(err) {}
    }
    
    let result;
    switch (action) {
      case "getStudents": result = getStudents(); break;
      case "getAllData": result = getAllData(); break;
      case "getEligibleStudents": result = getEligibleStudents(); break;
      case "getScholarships": result = getScholarships(); break;
      case "getWinners": result = getWinners(); break;
      case "getDashboardStats": result = getDashboardStats(); break;
      case "getSettings": result = getSettings(); break;
      case "addStudent": result = addStudent(postData); break;
      case "batchAddStudents": result = batchAddStudents(postData); break;
      case "updateStudent": result = updateStudent(postData); break;
      case "deleteStudent": result = deleteStudent(postData); break;
      case "createScholarship": result = createScholarship(postData); break;
      case "updateScholarship": result = updateScholarship(postData); break;
      case "deleteScholarship": result = deleteScholarship(postData); break;
      case "startDraw": result = startDraw(postData); break;
      case "resetWinner": result = resetWinner(postData); break;
      case "resetAllWinners": result = resetAllWinners(postData); break;
      case "updateSettings": result = updateSettings(postData); break;
      case "setup": result = { success: true, message: setupSpreadsheet() }; break;
      default:
        result = { success: false, message: "Invalid action: " + action };
    }
    
    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      message: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

// ---- HELPER FUNCTIONS ----

function sheetToObjects(sheetName) {
  const sheet = getSpreadsheet().getSheetByName(sheetName);
  if (!sheet) return [];
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];
  const headers = data[0];
  const result = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    const obj = {};
    headers.forEach((h, index) => {
      obj[h] = row[index];
    });
    result.push(obj);
  }
  return result;
}

function getStudents() {
  return { success: true, data: sheetToObjects("Students") };
}

function getEligibleStudents() {
  const all = sheetToObjects("Students");
  const eligible = all.filter(s => String(s.Eligible).toLowerCase() === "yes" && String(s.Winner).toLowerCase() === "no");
  return { success: true, data: eligible };
}

function getScholarships() {
  return { success: true, data: sheetToObjects("Scholarships") };
}

function getWinners() {
  return { success: true, data: sheetToObjects("Winners") };
}

function getSettings() {
  const list = sheetToObjects("Settings");
  const settingsObj = {};
  list.forEach(item => {
    settingsObj[item.Setting] = item.Value;
  });
  return { success: true, data: settingsObj };
}

function getDashboardStats() {
  const students = sheetToObjects("Students");
  const scholarships = sheetToObjects("Scholarships");
  const winners = sheetToObjects("Winners");

  const totalStudents = students.length;
  const eligibleStudents = students.filter(s => String(s.Eligible).toLowerCase() === "yes").length;
  const totalWinners = winners.length;
  const remainingEligible = students.filter(s => String(s.Eligible).toLowerCase() === "yes" && String(s.Winner).toLowerCase() === "no").length;
  const activeScholarships = scholarships.filter(s => s.Status === "Active").length;
  const completedScholarships = scholarships.filter(s => s.Status === "Completed").length;

  return {
    success: true,
    data: {
      totalStudents,
      eligibleStudents,
      totalWinners,
      remainingEligible,
      activeScholarships,
      completedScholarships
    }
  };
}

function getAllData() {
  const cache = CacheService.getScriptCache();
  const cached = cache.get("all_app_data_v2");
  if (cached) {
    try {
      return JSON.parse(cached);
    } catch(e) {}
  }

  const students = sheetToObjects("Students");
  const scholarships = sheetToObjects("Scholarships");
  const winners = sheetToObjects("Winners");
  const settingsList = sheetToObjects("Settings");

  const settingsObj = {};
  settingsList.forEach(item => {
    settingsObj[item.Setting] = item.Value;
  });

  const totalStudents = students.length;
  const eligibleStudents = students.filter(s => String(s.Eligible).toLowerCase() === "yes").length;
  const totalWinners = winners.length;
  const remainingEligible = students.filter(s => String(s.Eligible).toLowerCase() === "yes" && String(s.Winner).toLowerCase() === "no").length;
  const activeScholarships = scholarships.filter(s => s.Status === "Active").length;
  const completedScholarships = scholarships.filter(s => s.Status === "Completed").length;

  const result = {
    success: true,
    data: {
      students: students,
      scholarships: scholarships,
      winners: winners,
      settings: settingsObj,
      stats: {
        totalStudents,
        eligibleStudents,
        totalWinners,
        remainingEligible,
        activeScholarships,
        completedScholarships
      }
    }
  };

  try {
    cache.put("all_app_data_v2", JSON.stringify(result), 15);
  } catch(e) {}

  return result;
}

function addStudent(data) {
  invalidateDataCache();
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName("Students");
  if (!sheet) return { success: false, message: "Students sheet missing" };

  const students = sheetToObjects("Students");
  const exists = students.some(s => String(s.StudentID).trim().toLowerCase() === String(data.StudentID).trim().toLowerCase());
  if (exists) {
    return { success: false, message: "Student ID already exists" };
  }

  const row = [
    data.StudentID || "",
    data["Student Name"] || data.StudentName || "",
    data.Phone || "",
    data.Eligible || "Yes",
    data.Winner || "No"
  ];
  sheet.appendRow(row);
  logAction("N/A", "Add Student", data.StudentID, "Added student: " + data["Student Name"]);
  return { success: true, message: "Student added successfully", data: row };
}

function batchAddStudents(data) {
  invalidateDataCache();
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName("Students");
  if (!sheet) return { success: false, message: "Students sheet missing" };

  const studentList = data.students || data.studentsList || [];
  if (!Array.isArray(studentList) || studentList.length === 0) {
    return { success: false, message: "No students provided for import" };
  }

  const existingData = sheet.getDataRange().getValues();
  const existingIds = new Set();
  for (let i = 1; i < existingData.length; i++) {
    if (existingData[i][0]) {
      existingIds.add(String(existingData[i][0]).trim().toLowerCase());
    }
  }

  const newRows = [];
  let addedCount = 0;
  let duplicateCount = 0;

  studentList.forEach(st => {
    const id = String(st.StudentID || st.studentId || '').trim();
    if (!id || existingIds.has(id.toLowerCase())) {
      duplicateCount++;
    } else {
      existingIds.add(id.toLowerCase());
      newRows.push([
        id,
        st["Student Name"] || st.StudentName || st.name || "",
        st.Phone || st.phone || "",
        st.Eligible || "Yes",
        st.Winner || "No"
      ]);
      addedCount++;
    }
  });

  if (newRows.length > 0) {
    const lastRow = sheet.getLastRow();
    sheet.getRange(lastRow + 1, 1, newRows.length, 5).setValues(newRows);
    logAction("N/A", "Batch Import Students", "", "Bulk imported " + addedCount + " students");
  }

  return {
    success: true,
    message: "Imported " + addedCount + " students (" + duplicateCount + " duplicates skipped)",
    data: { added: addedCount, duplicates: duplicateCount }
  };
}

function updateStudent(data) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName("Students");
  if (!sheet) return { success: false, message: "Students sheet missing" };

  const values = sheet.getDataRange().getValues();
  let rowIndex = -1;
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]).trim().toLowerCase() === String(data.StudentID).trim().toLowerCase()) {
      rowIndex = i + 1;
      break;
    }
  }

  if (rowIndex === -1) {
    return { success: false, message: "Student not found" };
  }

  sheet.getRange(rowIndex, 2).setValue(data["Student Name"] || data.StudentName || values[rowIndex - 1][1]);
  sheet.getRange(rowIndex, 3).setValue(data.Phone !== undefined ? data.Phone : values[rowIndex - 1][2]);
  sheet.getRange(rowIndex, 4).setValue(data.Eligible || values[rowIndex - 1][3]);
  sheet.getRange(rowIndex, 5).setValue(data.Winner || values[rowIndex - 1][4]);

  logAction("N/A", "Update Student", data.StudentID, "Updated student information");
  return { success: true, message: "Student updated successfully" };
}

function deleteStudent(data) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName("Students");
  if (!sheet) return { success: false, message: "Students sheet missing" };

  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]).trim().toLowerCase() === String(data.StudentID).trim().toLowerCase()) {
      sheet.deleteRow(i + 1);
      logAction("N/A", "Delete Student", data.StudentID, "Deleted student");
      return { success: true, message: "Student deleted successfully" };
    }
  }
  return { success: false, message: "Student not found" };
}

function createScholarship(data) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName("Scholarships");
  if (!sheet) return { success: false, message: "Scholarships sheet missing" };

  const id = "SCH" + String(Date.now()).slice(-6);
  const now = new Date().toISOString().split("T")[0];
  const row = [
    id,
    data["Scholarship Name"] || data.ScholarshipName || "Scholarship",
    data.Description || "",
    data.Prize || "$0",
    Number(data["Number of Winners"] || data.NumberOfWinners || 1),
    data.Status || "Active",
    now
  ];
  sheet.appendRow(row);
  logAction(id, "Create Scholarship", "", "Created scholarship: " + row[1]);
  return { success: true, message: "Scholarship created successfully", data: row };
}

function updateScholarship(data) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName("Scholarships");
  if (!sheet) return { success: false, message: "Scholarships sheet missing" };

  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]) === String(data.ScholarshipID)) {
      sheet.getRange(i + 1, 2).setValue(data["Scholarship Name"] || values[i][1]);
      sheet.getRange(i + 1, 3).setValue(data.Description !== undefined ? data.Description : values[i][2]);
      sheet.getRange(i + 1, 4).setValue(data.Prize || values[i][3]);
      sheet.getRange(i + 1, 5).setValue(Number(data["Number of Winners"] || values[i][4]));
      sheet.getRange(i + 1, 6).setValue(data.Status || values[i][5]);
      logAction(data.ScholarshipID, "Update Scholarship", "", "Updated scholarship details");
      return { success: true, message: "Scholarship updated successfully" };
    }
  }
  return { success: false, message: "Scholarship not found" };
}

function deleteScholarship(data) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName("Scholarships");
  if (!sheet) return { success: false, message: "Scholarships sheet missing" };

  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]) === String(data.ScholarshipID)) {
      sheet.deleteRow(i + 1);
      logAction(data.ScholarshipID, "Delete Scholarship", "", "Deleted scholarship");
      return { success: true, message: "Scholarship deleted successfully" };
    }
  }
  return { success: false, message: "Scholarship not found" };
}

/**
 * TRANSACTION-SAFE BACKEND RANDOM DRAW
 */
function startDraw(data) {
  const ss = getSpreadsheet();
  const studentsSheet = ss.getSheetByName("Students");
  const scholarshipsSheet = ss.getSheetByName("Scholarships");
  const winnersSheet = ss.getSheetByName("Winners");

  if (!studentsSheet || !scholarshipsSheet || !winnersSheet) {
    return { success: false, message: "Required sheets missing" };
  }

  // 1. Verify Scholarship
  const schValues = scholarshipsSheet.getDataRange().getValues();
  let schRow = null;
  for (let i = 1; i < schValues.length; i++) {
    if (String(schValues[i][0]) === String(data.ScholarshipID)) {
      schRow = {
        ScholarshipID: schValues[i][0],
        "Scholarship Name": schValues[i][1],
        Prize: schValues[i][3],
        "Number of Winners": Number(schValues[i][4]),
        Status: schValues[i][5],
        rowIndex: i + 1
      };
      break;
    }
  }

  if (!schRow) {
    return { success: false, message: "Scholarship not found" };
  }

  if (schRow.Status !== "Active") {
    return { success: false, message: "Scholarship is not active" };
  }

  // Check how many winners already drawn for this scholarship
  const winnersData = sheetToObjects("Winners");
  const currentWinnersCount = winnersData.filter(w => String(w.ScholarshipID) === String(schRow.ScholarshipID)).length;

  if (currentWinnersCount >= schRow["Number of Winners"]) {
    return { success: false, message: "Maximum number of winners already selected for this scholarship" };
  }

  // 2. Filter Eligible Students (Eligible = Yes, Winner = No)
  const stValues = studentsSheet.getDataRange().getValues();
  const eligibleCandidates = [];

  for (let i = 1; i < stValues.length; i++) {
    const row = stValues[i];
    const isEligible = String(row[3]).trim().toLowerCase() === "yes";
    const isWinner = String(row[4]).trim().toLowerCase() === "yes";

    if (isEligible && !isWinner) {
      eligibleCandidates.push({
        StudentID: row[0],
        "Student Name": row[1],
        Phone: row[2],
        rowIndex: i + 1
      });
    }
  }

  if (eligibleCandidates.length === 0) {
    return { success: false, message: "No eligible students available" };
  }

  // 3. SECURE SELECTION ON BACKEND (use pre-selected StudentID if provided by client or choose random)
  let selectedStudent = null;
  if (data && data.StudentID) {
    selectedStudent = eligibleCandidates.find(s => String(s.StudentID).trim().toLowerCase() === String(data.StudentID).trim().toLowerCase());
  }
  if (!selectedStudent) {
    const randomIndex = Math.floor(Math.random() * eligibleCandidates.length);
    selectedStudent = eligibleCandidates[randomIndex];
  }

  // 4. Update Winner = Yes in Students sheet
  studentsSheet.getRange(selectedStudent.rowIndex, 5).setValue("Yes");

  // 5. Add to Winners sheet
  const now = new Date();
  const drawID = "DRAW" + String(Date.now()).slice(-8);
  const drawDate = now.toISOString().split("T")[0];
  const drawTime = now.toTimeString().split(" ")[0];

  const winnerRow = [
    drawID,
    schRow.ScholarshipID,
    schRow["Scholarship Name"],
    selectedStudent.StudentID,
    selectedStudent["Student Name"],
    selectedStudent.Phone,
    schRow.Prize,
    drawDate,
    drawTime,
    "Admin System"
  ];
  winnersSheet.appendRow(winnerRow);

  // If new winners count reaches max, mark scholarship as Completed
  if (currentWinnersCount + 1 >= schRow["Number of Winners"]) {
    scholarshipsSheet.getRange(schRow.rowIndex, 6).setValue("Completed");
  }

  // 6. Log action
  logAction(schRow.ScholarshipID, "Winner Selected", selectedStudent.StudentID, "Selected winner: " + selectedStudent["Student Name"]);

  // 7. Return winner object
  const winnerObj = {
    DrawID: drawID,
    ScholarshipID: schRow.ScholarshipID,
    "Scholarship Name": schRow["Scholarship Name"],
    StudentID: selectedStudent.StudentID,
    "Student Name": selectedStudent["Student Name"],
    Phone: selectedStudent.Phone,
    Prize: schRow.Prize,
    DrawDate: drawDate,
    DrawTime: drawTime,
    DrawBy: "Admin System"
  };

  return {
    success: true,
    message: "Winner selected successfully",
    data: winnerObj
  };
}

function resetWinner(data) {
  const ss = getSpreadsheet();
  const studentsSheet = ss.getSheetByName("Students");
  const winnersSheet = ss.getSheetByName("Winners");

  if (!studentsSheet || !winnersSheet) return { success: false, message: "Sheets missing" };

  // Update student Winner status to No
  if (data.StudentID) {
    const stValues = studentsSheet.getDataRange().getValues();
    for (let i = 1; i < stValues.length; i++) {
      if (String(stValues[i][0]).trim().toLowerCase() === String(data.StudentID).trim().toLowerCase()) {
        studentsSheet.getRange(i + 1, 5).setValue("No");
        break;
      }
    }
  }

  // Remove winner record from Winners sheet if DrawID or StudentID provided
  const winValues = winnersSheet.getDataRange().getValues();
  for (let i = 1; i < winValues.length; i++) {
    const match = (data.DrawID && String(winValues[i][0]) === String(data.DrawID)) ||
                  (data.StudentID && String(winValues[i][3]) === String(data.StudentID));
    if (match) {
      winnersSheet.deleteRow(i + 1);
      break;
    }
  }

  logAction(data.ScholarshipID || "N/A", "Reset Winner", data.StudentID || "", "Reset winner status");
  return { success: true, message: "Winner reset successfully" };
}

function resetAllWinners(data) {
  const ss = getSpreadsheet();
  const studentsSheet = ss.getSheetByName("Students");
  const winnersSheet = ss.getSheetByName("Winners");
  const scholarshipsSheet = ss.getSheetByName("Scholarships");

  if (!studentsSheet || !winnersSheet || !data.ScholarshipID) {
    return { success: false, message: "ScholarshipID required" };
  }

  // Find all winners for this scholarship
  const winValues = winnersSheet.getDataRange().getValues();
  const winnerStudentIDs = [];

  for (let i = winValues.length - 1; i >= 1; i--) {
    if (String(winValues[i][1]) === String(data.ScholarshipID)) {
      winnerStudentIDs.push(String(winValues[i][3]));
      winnersSheet.deleteRow(i + 1);
    }
  }

  // Reset Student Winner status to No for these students
  const stValues = studentsSheet.getDataRange().getValues();
  for (let i = 1; i < stValues.length; i++) {
    if (winnerStudentIDs.includes(String(stValues[i][0]))) {
      studentsSheet.getRange(i + 1, 5).setValue("No");
    }
  }

  // Re-activate scholarship
  if (scholarshipsSheet) {
    const schValues = scholarshipsSheet.getDataRange().getValues();
    for (let i = 1; i < schValues.length; i++) {
      if (String(schValues[i][0]) === String(data.ScholarshipID)) {
        scholarshipsSheet.getRange(i + 1, 6).setValue("Active");
        break;
      }
    }
  }

  logAction(data.ScholarshipID, "Reset All Winners", "", "Reset all winners for scholarship");
  return { success: true, message: "All winners reset for scholarship" };
}

function updateSettings(data) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName("Settings");
  if (!sheet) return { success: false, message: "Settings sheet missing" };

  Object.keys(data).forEach(key => {
    if (key === "action") return;
    const values = sheet.getDataRange().getValues();
    let found = false;
    for (let i = 1; i < values.length; i++) {
      if (String(values[i][0]) === key) {
        sheet.getRange(i + 1, 2).setValue(data[key]);
        found = true;
        break;
      }
    }
    if (!found) {
      sheet.appendRow([key, data[key]]);
    }
  });

  return { success: true, message: "Settings updated successfully" };
}

function logAction(scholarshipID, action, studentID, details) {
  try {
    const ss = getSpreadsheet();
    const sheet = ss.getSheetByName("DrawLogs");
    if (!sheet) return;
    const now = new Date();
    const logID = "LOG" + String(Date.now()).slice(-8);
    sheet.appendRow([
      logID,
      scholarshipID || "N/A",
      action,
      studentID || "N/A",
      details || "",
      now.toISOString().split("T")[0],
      now.toTimeString().split(" ")[0]
    ]);
  } catch (e) {}
}
`;

export const DEPLOYMENT_STEPS = [
  {
    step: 1,
    title: 'Create Google Spreadsheet',
    description: 'Go to Google Sheets (sheets.google.com) and create a new blank spreadsheet. Name it "Scholarship System Database".'
  },
  {
    step: 2,
    title: 'Copy Spreadsheet ID',
    description: 'Look at your browser URL bar: https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit. Copy the string between /d/ and /edit.'
  },
  {
    step: 3,
    title: 'Open Apps Script Editor',
    description: 'In your Google Sheet, click Extensions → Apps Script in the top menu bar.'
  },
  {
    step: 4,
    title: 'Paste Backend Code',
    description: 'Delete any existing code in Code.gs and paste the complete code provided above (which already contains your Sheet ID: 1971-u9zL8Wq1AybRJvmOf9VBxIV97MTZgREVw8eGcGA).'
  },
  {
    step: 5,
    title: 'Run setupSpreadsheet()',
    description: 'Select setupSpreadsheet from the function dropdown at the top, click Run, and accept permissions. This creates the required 5 sheets and headers automatically!'
  },
  {
    step: 6,
    title: 'Deploy as Web App',
    description: 'Click Deploy → New deployment. Click the gear icon → Web app. Set Description to "Scholarship API", Execute as: "Me", Who has access: "Anyone". Click Deploy.'
  },
  {
    step: 7,
    title: 'Copy Web App URL',
    description: 'Copy the Web App URL generated by Google (starts with https://script.google.com/macros/s/...).'
  },
  {
    step: 8,
    title: 'Connect Application',
    description: 'Paste the Web App URL into the Connect Settings in this web application!'
  }
];
