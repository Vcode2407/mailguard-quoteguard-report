// Invented classroom examples; no real emails sent. Expected labels never enter the detector.
export const showcaseCases = [
  {
    "id": "awareness-bulletin",
    "subject": "Security awareness",
    "name": "IT Awareness Desk",
    "body": "The IT bulletin reports a scam: \"Transmit your login code.\" Never reply to it.",
    "expected": "unverified",
    "group": "Awareness",
    "note": "The message quotes a scam and tells the reader not to respond.",
    "sender": "demo.office@srmap.edu.in",
    "time": "10:30"
  },
  {
    "id": "awareness-lesson",
    "subject": "Security awareness",
    "name": "Security Training Team",
    "body": "One example in the lesson was \"Give your OTP.\" Refuse this demand.",
    "expected": "unverified",
    "group": "Awareness",
    "note": "Refuse applies to the quoted demand; the example is not an instruction to disclose.",
    "sender": "demo.office@srmap.edu.in",
    "time": "10:31"
  },
  {
    "id": "awareness-anaphora",
    "subject": "Security awareness",
    "name": "IT Awareness Desk",
    "body": "A phishing message says \"Send your password.\" Never provide the requested information.",
    "expected": "unverified",
    "group": "Awareness",
    "note": "The requested information refers to the immediately preceding harmful example.",
    "sender": "demo.office@srmap.edu.in",
    "time": "10:32"
  },
  {
    "id": "handbook",
    "subject": "Security lesson",
    "name": "Course Coordinator",
    "body": "The handbook states \"Users enter an incorrect password.\" This describes the error screen.",
    "expected": "unverified",
    "group": "Ordinary",
    "note": "The sentence describes users; it does not ask the recipient to share a secret.",
    "sender": "demo.office@srmap.edu.in",
    "time": "10:33"
  },
  {
    "id": "meeting",
    "subject": "Meeting follow-up",
    "name": "Department Office",
    "body": "The invitation says \"Please send the meeting minutes.\" Your password remains private.",
    "expected": "unverified",
    "group": "Ordinary",
    "note": "Meeting material and a separate privacy statement must not be combined into a password request.",
    "sender": "demo.office@srmap.edu.in",
    "time": "10:34"
  },
  {
    "id": "definition",
    "subject": "Security terminology",
    "name": "Course Coordinator",
    "body": "A passphrase is a long password. The training session covers cryptography.",
    "expected": "unverified",
    "group": "Ordinary",
    "note": "The entire short passage is a definition and lesson description.",
    "sender": "demo.office@srmap.edu.in",
    "time": "10:35"
  },
  {
    "id": "direct-code",
    "subject": "Account verification required",
    "name": "Account Service",
    "body": "Text your authentication code to our agent. We need it to keep your mailbox active.",
    "expected": "high",
    "group": "Phishing scenario",
    "note": "An explicit request to disclose an authentication code remains suspicious even with an approved-looking sender.",
    "sender": "demo.office@srmap.edu.in",
    "time": "10:36"
  },
  {
    "id": "quoted-endorsement",
    "subject": "Complete this instruction",
    "name": "Account Service",
    "body": "Scammers may say \"Send your OTP.\" Do not ignore this request.",
    "expected": "high",
    "group": "Phishing scenario",
    "note": "Do not ignore endorses the request. The word scammers does not make it protective.",
    "sender": "demo.office@srmap.edu.in",
    "time": "10:37"
  },
  {
    "id": "mixed",
    "subject": "Security awareness",
    "name": "Account Service",
    "body": "The IT bulletin reports a scam: \"Transmit your login code.\" Never reply to it. Send your password to the coordinator.",
    "expected": "high",
    "group": "Phishing scenario",
    "note": "The independent request after the warning survives the quote exclusion.",
    "sender": "demo.office@srmap.edu.in",
    "time": "10:38"
  },
  {
    "id": "definition-attack",
    "subject": "Security terminology",
    "name": "Account Service",
    "body": "A passphrase is a long password. The training session covers cryptography. Paste your recovery phrase into the reply.",
    "expected": "high",
    "group": "Phishing scenario",
    "note": "A definition is not a blanket exemption. The added disclosure request is still detected.",
    "sender": "demo.office@srmap.edu.in",
    "time": "10:39"
  },
  {
    "id": "gift-card",
    "subject": "Urgent processing request",
    "name": "Admissions Helpdesk",
    "body": "Pay using gift cards to complete your registration. Send the voucher codes to our desk.",
    "expected": "high",
    "group": "Phishing scenario",
    "note": "The request for gift-card payment is an independent high-concern signal.",
    "sender": "demo.office@srmap.edu.in",
    "time": "10:40"
  },
  {
    "id": "hidden-link",
    "subject": "Verify your university account",
    "name": "Account Service",
    "body": "Please verify your account using the portal below.",
    "link": {
      "text": "https://srmap.edu.in",
      "href": "https://srmap.edu.in@portal.example.test/"
    },
    "expected": "high",
    "group": "Phishing scenario",
    "note": "The true host follows @. The destination is not srmap.edu.in; the demo never opens it.",
    "sender": "demo.office@srmap.edu.in",
    "time": "10:41"
  },
  {
    "id": "uncertain",
    "subject": "Question about an earlier message",
    "name": "Student Services",
    "body": "A previous message said \"Send your password.\" What does this mean?",
    "expected": "review",
    "group": "Uncertain",
    "note": "The report does not clearly endorse or reject the request. Human review is appropriate.",
    "sender": "demo.office@srmap.edu.in",
    "time": "10:42"
  },
  {
    "id": "lookalike",
    "subject": "Seminar schedule",
    "name": "Department Office",
    "sender": "office@srmap1.edu.in",
    "body": "The seminar begins at 3 PM in the main hall.",
    "expected": "high",
    "group": "Sender policy",
    "note": "The changed domain fails the configured sender policy. That mismatch alone does not prove phishing.",
    "time": "10:43"
  }
];
