// Shared vocabulary prevents the quotation and verdict stages disagreeing on a secret.
export const SECRET_SOURCE=String.raw`\b(?:passwords?|passcodes?|otps?|one[ -]time (?:codes?|passwords?)|verification codes?|authentication codes?|login codes?|recovery (?:codes?|phrases?)|seed phrases?|banking pins?|upi pins?|cvv)\b`;
export const ACTION_SOURCE=String.raw`\b(?:send|share|forward|disclose|reveal|provide|submit|email|enter|type|give|copy|text|transmit|paste)\b`;
