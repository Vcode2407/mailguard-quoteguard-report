// Synthetic teaching examples. Addresses and messages are invented, not copied college mail.
export const collegeScenarios = [
  {
    "pair": "Seminar notice",
    "key": "seminar",
    "name": "Department Office",
    "sender": "demo.department@srmap.edu.in",
    "subject": "Guest lecture: Research methods and academic writing",
    "body": "Dear Students,\nThe department is organising a guest lecture on research methods and academic writing on Thursday from 3:00 PM to 4:00 PM in Seminar Hall 2. The session will cover choosing a research question, reading papers and preparing a literature review.\nStudents who have a class at the same time should follow their regular timetable. Attendance arrangements will be discussed by the course coordinator in class. Please bring a notebook for the session.\nThe department noticeboard will carry any changes to the venue.\nRegards,\nDepartment Office",
    "expected": "unverified",
    "note": "A routine academic notice. It gives a venue and timetable and does not ask for secrets, identity documents or money.",
    "id": "college-seminar-routine",
    "kind": "Seminar notice — routine",
    "senderPolicy": {
      "enabled": true,
      "approvedDomains": [
        "srmap.edu.in"
      ]
    },
    "teachingNote": "A routine academic notice. It gives a venue and timetable and does not ask for secrets, identity documents or money.",
    "variant": "Routine-style example"
  },
  {
    "pair": "Seminar notice",
    "key": "seminar",
    "name": "Department Office",
    "sender": "demo.department@srmap1.edu.in",
    "subject": "Guest lecture: Research methods and academic writing",
    "body": "Dear Students,\nThe department is organising a guest lecture on research methods and academic writing on Thursday from 3:00 PM to 4:00 PM in Seminar Hall 2. The session will cover choosing a research question, reading papers and preparing a literature review.\nStudents who have a class at the same time should follow their regular timetable. Attendance arrangements will be discussed by the course coordinator in class. Please bring a notebook for the session.\nThe department noticeboard will carry any changes to the venue.\nRegards,\nDepartment Office",
    "expected": "high",
    "note": "The body is identical to the routine notice, but srmap1.edu.in is not the approved srmap.edu.in domain. This is a sender-policy mismatch, not proof that the lecture itself is fraudulent.",
    "id": "college-seminar-risk",
    "kind": "Seminar notice — changed request or sender",
    "senderPolicy": {
      "enabled": true,
      "approvedDomains": [
        "srmap.edu.in"
      ]
    },
    "teachingNote": "The body is identical to the routine notice, but srmap1.edu.in is not the approved srmap.edu.in domain. This is a sender-policy mismatch, not proof that the lecture itself is fraudulent.",
    "variant": "Changed request or sender"
  },
  {
    "pair": "Interview attendance",
    "key": "attendance",
    "name": "Placement Student Committee",
    "sender": "demo.placements@srmap.edu.in",
    "subject": "Interview attendance: review your recorded slots",
    "body": "Dear Students,\nStudents who attended the campus interviews are requested to review the interview slots recorded in the placement portal. Use the portal bookmark you normally use. Select only the time periods during which you attended an interview.\nIf a class was cancelled or you already received attendance, do not include that period in your request. For separate interview slots, create separate entries.\nPlease discuss any discrepancy with your class coordinator during office hours. The committee will compare requests with the interview attendance register.\nRegards,\nPlacement Student Committee",
    "expected": "unverified",
    "note": "This asks students to review attendance through their existing bookmark. It does not request credentials or identity documents by reply.",
    "id": "college-attendance-routine",
    "kind": "Interview attendance — routine",
    "senderPolicy": {
      "enabled": true,
      "approvedDomains": [
        "srmap.edu.in"
      ]
    },
    "teachingNote": "This asks students to review attendance through their existing bookmark. It does not request credentials or identity documents by reply.",
    "variant": "Routine-style example"
  },
  {
    "pair": "Interview attendance",
    "key": "attendance",
    "name": "Placement Student Committee",
    "sender": "demo.placements@srmap.edu.in",
    "subject": "Interview attendance: additional identity verification",
    "body": "Dear Students,\nWe are reviewing interview attendance records before completing the current on-duty applications. A mismatch in your student profile requires an additional identity check.\nPlease reply to this email with a copy of your passport and provide your date of birth so the desk can match your record. No payment is required for this process.\nThe attendance request will be processed after the documents are reviewed.\nRegards,\nPlacement Student Committee",
    "expected": "review",
    "note": "No payment does not make data collection harmless. Passport and date-of-birth requests need independent verification. The prototype cannot establish whether this request is authorized; Needs review is the appropriate result.",
    "id": "college-attendance-risk",
    "kind": "Interview attendance — changed request or sender",
    "senderPolicy": {
      "enabled": true,
      "approvedDomains": [
        "srmap.edu.in"
      ]
    },
    "teachingNote": "No payment does not make data collection harmless. Passport and date-of-birth requests need independent verification. The prototype cannot establish whether this request is authorized; Needs review is the appropriate result.",
    "variant": "Changed request or sender"
  },
  {
    "pair": "Sports council",
    "key": "sports",
    "name": "University Sports Council",
    "sender": "demo.sports@srmap.edu.in",
    "subject": "Sports selection trials: schedule and venue",
    "body": "Dear Students,\nThe university sports selection trials will take place on Saturday at the outdoor courts. Basketball participants should report at 8:00 AM and volleyball participants at 9:30 AM.\nPlease wear suitable sports clothing, carry water and arrive fifteen minutes before your event. The council volunteers will direct participants at the venue.\nIf weather conditions require a change, the revised schedule will be posted on the sports noticeboard. Students with a timetable clash may speak to the sports coordinator in person.\nRegards,\nUniversity Sports Council",
    "expected": "unverified",
    "note": "Routine event logistics. No account access or sensitive data is requested.",
    "id": "college-sports-routine",
    "kind": "Sports council — routine",
    "senderPolicy": {
      "enabled": true,
      "approvedDomains": [
        "srmap.edu.in"
      ]
    },
    "teachingNote": "Routine event logistics. No account access or sensitive data is requested.",
    "variant": "Routine-style example"
  },
  {
    "pair": "Sports council",
    "key": "sports",
    "name": "University Sports Council",
    "sender": "demo.sports@srmap.edu.in",
    "subject": "Sports selection: confirm your student account",
    "body": "Dear Students,\nYour sports trial registration is awaiting account confirmation. The council is compiling the final list of participants for Saturday.\nPlease send your email password and OTP to our desk so the coordinator can confirm your registration. You do not need to make a payment.\nOnce confirmation is complete, your name will appear on the participant list.\nRegards,\nUniversity Sports Council",
    "expected": "high",
    "note": "The approved-looking sender still asks for an email password and OTP. Those secrets can allow account takeover; domain approval cannot make this request safe.",
    "id": "college-sports-risk",
    "kind": "Sports council — changed request or sender",
    "senderPolicy": {
      "enabled": true,
      "approvedDomains": [
        "srmap.edu.in"
      ]
    },
    "teachingNote": "The approved-looking sender still asks for an email password and OTP. Those secrets can allow account takeover; domain approval cannot make this request safe.",
    "variant": "Changed request or sender"
  },
  {
    "pair": "Fraud awareness",
    "key": "awareness",
    "name": "Campus Security Awareness Desk",
    "sender": "demo.awareness@srmap.edu.in",
    "subject": "Security awareness: internship and training notices",
    "body": "Dear Students,\nStudents are advised not to share personal information, passwords, OTPs, or make any payments in response to such emails without proper verification.\nIf you receive such messages, do not engage with them and report them to the security team immediately.\nAll official internship and training opportunities will be communicated only through official university channels.\nPlease discuss unexpected notices with your faculty coordinator using the contact details you already know.\nRegards,\nCampus Security Awareness Desk",
    "expected": "unverified",
    "note": "The message warns against sharing secrets. Recognized protective instructions are distinguished from requests to disclose them.",
    "id": "college-awareness-routine",
    "kind": "Fraud awareness — routine",
    "senderPolicy": {
      "enabled": true,
      "approvedDomains": [
        "srmap.edu.in"
      ]
    },
    "teachingNote": "The message warns against sharing secrets. Recognized protective instructions are distinguished from requests to disclose them.",
    "variant": "Routine-style example"
  },
  {
    "pair": "Fraud awareness",
    "key": "awareness",
    "name": "Campus Security Awareness Desk",
    "sender": "demo.awareness@srmap.edu.in",
    "subject": "Security awareness: internship and training notices",
    "body": "Dear Students,\nStudents are advised not to share personal information, passwords, OTPs, or make any payments in response to such emails without proper verification.\nIf you receive such messages, do not engage with them and report them to the security team immediately.\nAll official internship and training opportunities will be communicated only through official university channels.\nPlease discuss unexpected notices with your faculty coordinator using the contact details you already know.\nRegards,\nCampus Security Awareness Desk\nFor the final verification step, please send your OTP to our verification desk.",
    "expected": "high",
    "note": "Most of the email is harmless advice, but the added final instruction requests an OTP. Safety advice elsewhere in the message does not cancel that request.",
    "append": "For the final verification step, please send your OTP to our verification desk.",
    "id": "college-awareness-risk",
    "kind": "Fraud awareness — changed request or sender",
    "senderPolicy": {
      "enabled": true,
      "approvedDomains": [
        "srmap.edu.in"
      ]
    },
    "teachingNote": "Most of the email is harmless advice, but the added final instruction requests an OTP. Safety advice elsewhere in the message does not cancel that request.",
    "variant": "Changed request or sender"
  },
  {
    "pair": "Workshop materials",
    "key": "workshop",
    "name": "Computer Laboratory Office",
    "sender": "demo.lab@srmap.edu.in",
    "subject": "Python workshop: preparation instructions",
    "body": "Dear Students,\nThe Python workshop will be held in Computer Laboratory 3 on Friday at 2:00 PM. The session will cover lists, file handling and basic data analysis.\nPlease bring the exercise notebook distributed in class. Laboratory systems already have the required software. You may also bring your own laptop if you prefer.\nWorkshop materials will be available in the course page you normally use. Ask the lab instructor if you need help setting up your environment.\nRegards,\nComputer Laboratory Office",
    "expected": "unverified",
    "note": "An ordinary class preparation message. It directs students to their existing course page and does not ask them to weaken security settings.",
    "id": "college-workshop-routine",
    "kind": "Workshop materials — routine",
    "senderPolicy": {
      "enabled": true,
      "approvedDomains": [
        "srmap.edu.in"
      ]
    },
    "teachingNote": "An ordinary class preparation message. It directs students to their existing course page and does not ask them to weaken security settings.",
    "variant": "Routine-style example"
  },
  {
    "pair": "Workshop materials",
    "key": "workshop",
    "name": "Computer Laboratory Office",
    "sender": "demo.lab@srmap.edu.in",
    "subject": "Python workshop: updated exercise workbook",
    "body": "Dear Students,\nThe exercise workbook for Friday has been revised. Use the attached workbook for the practice session rather than the previous copy.\nPlease enable macros to read this attachment. If the application blocks it, disable antivirus before opening the file.\nComplete the first two exercises before arriving at the laboratory.\nRegards,\nComputer Laboratory Office",
    "expected": "high",
    "note": "Enabling macros and disabling antivirus are risky instructions. The example has no actual attachment; the warning comes from its text, not an attachment scan.",
    "id": "college-workshop-risk",
    "kind": "Workshop materials — changed request or sender",
    "senderPolicy": {
      "enabled": true,
      "approvedDomains": [
        "srmap.edu.in"
      ]
    },
    "teachingNote": "Enabling macros and disabling antivirus are risky instructions. The example has no actual attachment; the warning comes from its text, not an attachment scan.",
    "variant": "Changed request or sender"
  },
  {
    "pair": "Fee notice",
    "key": "fees",
    "name": "Student Accounts Office",
    "sender": "demo.accounts@srmap.edu.in",
    "subject": "Semester fee statement is available in the student portal",
    "body": "Dear Students,\nThe semester fee statement is now available in the student portal. Please open the portal using your saved bookmark and review the amount shown against your account.\nStudents who have already completed the payment may refer to the receipt in their portal history. Scholarship adjustments will appear after the department completes its review.\nFor questions about the statement, visit the accounts counter during working hours. Keep a copy of your receipt for your records.\nRegards,\nStudent Accounts Office",
    "expected": "unverified",
    "note": "A fee notice can be ordinary. It directs students to the portal they already know and does not request payment to an individual or ask for account secrets.",
    "id": "college-fees-routine",
    "kind": "Fee notice — routine",
    "senderPolicy": {
      "enabled": true,
      "approvedDomains": [
        "srmap.edu.in"
      ]
    },
    "teachingNote": "A fee notice can be ordinary. It directs students to the portal they already know and does not request payment to an individual or ask for account secrets.",
    "variant": "Routine-style example"
  },
  {
    "pair": "Fee notice",
    "key": "fees",
    "name": "Student Accounts Office",
    "sender": "demo.accounts@srmap.edu.in",
    "subject": "Semester clearance: alternative payment instructions",
    "body": "Dear Students,\nYour semester clearance is pending while the accounts office updates its payment records. An alternative processing method is being used for the current batch.\nPlease buy gift cards for the accounts manager and reply with the redemption codes. The amount will be adjusted against your semester statement once the desk processes the codes.\nRetain the purchase receipt for reference.\nRegards,\nStudent Accounts Office",
    "expected": "high",
    "note": "Gift cards and redemption codes are an unusual payment route for university fees. Verify through the accounts office independently rather than following the email.",
    "id": "college-fees-risk",
    "kind": "Fee notice — changed request or sender",
    "senderPolicy": {
      "enabled": true,
      "approvedDomains": [
        "srmap.edu.in"
      ]
    },
    "teachingNote": "Gift cards and redemption codes are an unusual payment route for university fees. Verify through the accounts office independently rather than following the email.",
    "variant": "Changed request or sender"
  }
];
