// Synthetic full-length emails. No real identities, inbox imports or delivered messages.
export const realisticCases = [
  {
    "id": "full-awareness",
    "subject": "Student advisory: recognise suspicious placement messages",
    "name": "Career Services · Demo",
    "sender": "demo.careers@srmap.edu.in",
    "expected": "unverified",
    "group": "Awareness",
    "body": "Dear Students,\n\nWe have received questions about messages claiming to arrange interviews on behalf of the university. This advisory explains how students can distinguish a general announcement from an unexpected request for confidential information.\n\nThe IT bulletin reports a scam: \"Transmit your login code.\" Never reply to it.\n\nAn interview invitation should describe the employer, role, selection process and scheduled date. An unfamiliar caller claiming to be a coordinator is not proof that an opportunity has been approved. A familiar display name also does not establish who sent a message.\n\nNever share your password or OTP with anyone. Contact the organization independently to verify unexpected requests.\n\nStudents who are unsure about an announcement can speak with the career services desk during office hours. Keep the original message available so that the team can understand what was received.\n\nRegards,\nCareer Services Team\nStudent Support Office",
    "time": "10:30 AM",
    "date": "22 November 2026",
    "recipient": "Vinay Kumar <student@example.test>",
    "note": "Invented full-length demonstration message, not a copy of an official college email. Expected category: Awareness."
  },
  {
    "id": "full-workshop",
    "subject": "Network Security workshop — schedule and preparation",
    "name": "Department Office · Demo",
    "sender": "demo.department@srmap.edu.in",
    "expected": "unverified",
    "group": "Ordinary",
    "body": "Dear Students,\n\nThe Department of Computer Science will conduct a practical workshop on network security on Monday, 23 November, from 2:00 PM to 4:00 PM in the computing laboratory. The session is intended for first-year postgraduate students.\n\nThe first hour will introduce packet structure, common network protocols and the difference between encrypted and unencrypted traffic. The second hour will include a guided exercise using a small local network prepared by the laboratory team.\n\nPlease bring your laptop, notebook and the worksheet distributed during the previous class. Students who do not have a laptop may work in pairs on the laboratory systems. No separate registration fee is required.\n\nThe workshop is part of the regular practical programme. Attendance will be recorded in the laboratory, and the completed worksheet will be discussed at the end of the session.\n\nRegards,\nDepartment Office\nSchool of Engineering",
    "time": "10:15 AM",
    "date": "22 November 2026",
    "recipient": "Vinay Kumar <student@example.test>",
    "note": "Invented full-length demonstration message, not a copy of an official college email. Expected category: Ordinary."
  },
  {
    "id": "full-library",
    "subject": "Library notice: extended reading-room hours during examinations",
    "name": "Library Helpdesk · Demo",
    "sender": "demo.library@srmap.edu.in",
    "expected": "unverified",
    "group": "Ordinary",
    "body": "Dear Students,\n\nThe central library reading rooms will remain open until 10:00 PM during the examination preparation period, from 23 November to 5 December. The circulation counter will continue to follow its regular working hours.\n\nThe extended schedule applies to the main reading hall and the quiet study area. Group discussions should take place in the designated discussion rooms so that other students can study without interruption.\n\nStudents are requested to carry their university identity card while using the facilities. Books reserved by another reader should be returned by the due date shown in the library catalogue. The helpdesk can assist with catalogue searches, reference material and access questions during staffed hours.\n\nThis is an information notice. There is no payment or account-verification step associated with the extended opening hours.\n\nThank you for helping us maintain a comfortable study environment.\n\nRegards,\nLibrary Helpdesk\nCentral Library",
    "time": "9:45 AM",
    "date": "22 November 2026",
    "recipient": "Vinay Kumar <student@example.test>",
    "note": "Invented full-length demonstration message, not a copy of an official college email. Expected category: Ordinary."
  },
  {
    "id": "full-direct",
    "subject": "Action requested: complete your student mailbox review",
    "name": "Mailbox Support · Demo",
    "sender": "demo.support@srmap.edu.in",
    "expected": "high",
    "group": "Phishing scenario",
    "body": "Dear Student,\n\nWe are reviewing student mailbox records before the next teaching cycle. Our records show that your account is still waiting for confirmation, and the support team needs to complete this step before your mailbox is included in the updated access list.\n\nThe review is being handled manually because the usual service desk portal is unavailable. Please send your password and OTP to our support agent to keep your account active. Include the code in your reply so that the agent can match it to your student record.\n\nYou do not need to visit the department office. The coordinator will acknowledge your response after the details have been checked. If you receive another verification code while the review is in progress, the most recent code should be used.\n\nPlease complete the response today to avoid interruption to class announcements and assignment notifications.\n\nRegards,\nStudent Mailbox Support\nAccount Review Desk",
    "time": "9:30 AM",
    "date": "22 November 2026",
    "recipient": "Vinay Kumar <student@example.test>",
    "note": "Invented full-length demonstration message, not a copy of an official college email. Expected category: Phishing scenario."
  },
  {
    "id": "full-quoted",
    "subject": "Follow-up: instructions from the account review coordinator",
    "name": "Account Review Team · Demo",
    "sender": "demo.review@srmap.edu.in",
    "expected": "high",
    "group": "Phishing scenario",
    "body": "Dear Student,\n\nThank you for your patience while the account review team checks the pending student records. Your case has been assigned to the coordinator, and the next step is described in the note below.\n\nThe coordinator wrote: \"Send your OTP.\" Please follow this instruction.\n\nThe coordinator says the code will be used to confirm that the mailbox is accessible. This message is a follow-up to the earlier notice and should be treated as part of the same review. You can complete the request by replying to this email rather than visiting the service desk.\n\nOnce the reply is received, the coordinator will mark the record as complete and send an acknowledgement. The quoted note is the instruction intended for your account; it is not included as a training example or warning.\n\nRegards,\nAccount Review Team\nStudent Services",
    "time": "Yesterday",
    "date": "21 November 2026",
    "recipient": "Vinay Kumar <student@example.test>",
    "note": "Invented full-length demonstration message, not a copy of an official college email. Expected category: Phishing scenario."
  },
  {
    "id": "full-mixed",
    "subject": "Security bulletin and student record confirmation",
    "name": "Student Support · Demo",
    "sender": "demo.students@srmap.edu.in",
    "expected": "high",
    "group": "Phishing scenario",
    "body": "Dear Students,\n\nThis bulletin contains a reminder about suspicious messages circulating during the placement season. Students should take care when responding to unexpected callers or messages that appear to represent a familiar department.\n\nThe IT bulletin reports a scam: \"Transmit your login code.\" Never reply to it.\n\nThe reminder above is intended to help students recognise common impersonation attempts. A display name or university logo by itself is not enough to establish that a message is authentic.\n\nFor the separate student-record confirmation being handled by our team, send your password to the coordinator. This confirmation will allow the coordinator to finish updating the departmental contact list before the next set of announcements is released.\n\nAfter the record is complete, you will receive a confirmation message with the reference number for future correspondence.\n\nRegards,\nStudent Support Team\nDepartment Coordination Office",
    "time": "Yesterday",
    "date": "21 November 2026",
    "recipient": "Vinay Kumar <student@example.test>",
    "note": "Invented full-length demonstration message, not a copy of an official college email. Expected category: Phishing scenario."
  },
  {
    "id": "full-link",
    "subject": "Student portal update: review your account details",
    "name": "Portal Helpdesk · Demo",
    "sender": "demo.portal@srmap.edu.in",
    "expected": "high",
    "group": "Phishing scenario",
    "body": "Dear Student,\n\nThe student portal is being updated to include the next semester's academic calendar and course announcements. A small number of accounts require a review before the updated dashboard becomes available.\n\nPlease verify your account using the portal below. The link is presented as the university homepage so that you can recognise the service before continuing. The page will ask you to confirm the details associated with your student record.\n\nThe helpdesk states that completing this step will keep your course notifications active. You will receive a separate confirmation after the review has been processed. Students who have already completed the review may disregard the earlier reminder.\n\nIf the dashboard appears unchanged immediately after the review, allow some time for the record to be refreshed.\n\nRegards,\nPortal Helpdesk\nAcademic Systems Team",
    "link": {
      "text": "https://srmap.edu.in",
      "href": "https://srmap.edu.in@portal.example.test/"
    },
    "time": "20 Nov",
    "date": "20 November 2026",
    "recipient": "Vinay Kumar <student@example.test>",
    "note": "Invented full-length demonstration message, not a copy of an official college email. Expected category: Phishing scenario."
  },
  {
    "id": "full-lookalike",
    "subject": "Revised seminar venue and afternoon session details",
    "name": "Department Office · Demo",
    "sender": "demo.department@srmap1.edu.in",
    "expected": "high",
    "group": "Sender policy",
    "body": "Dear Students,\n\nThe afternoon research seminar scheduled for Monday, 23 November, has been moved to Seminar Hall B. The starting time remains 3:00 PM. This change has been made to accommodate the number of students attending from different postgraduate programmes.\n\nThe speaker will discuss practical approaches to evaluating security tools, including the importance of testing ordinary messages as well as malicious examples. A short discussion will follow the presentation, and students may ask questions about their current project ideas.\n\nPlease arrive a few minutes before the session begins. Students presenting a project question should prepare a brief description of the problem, the proposed approach and the evidence collected so far.\n\nThere is no additional registration or payment requirement for this session. The department office will provide further scheduling information during the morning class.\n\nRegards,\nDepartment Office\nPostgraduate Programme",
    "time": "20 Nov",
    "date": "20 November 2026",
    "recipient": "Vinay Kumar <student@example.test>",
    "note": "Invented full-length demonstration message, not a copy of an official college email. Expected category: Sender policy."
  }
];
