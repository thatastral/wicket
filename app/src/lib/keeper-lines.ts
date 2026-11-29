/** The Keeper's fixed lines. Shared by the UI (subtitles) and the voice endpoint (allowlist). */
export const KEEPER_LINES = {
  greeting: "Ah. A visitor. Do come in.",
  sit: "Sit, sit. Name and a return address first. Proper procedure.",
  listen: "Now then. State your business, slowly, and in order of importance. I am listening.",
  heard: "Mm. Let me read that back to myself.",
  reading: "One moment. I am consulting the rules of the house.",
  stillReading: "Still reading. Some cases are longer than they look.",
  patience: "Patience. I read every word.",
  question: "One question, before I decide. Answer it, and show me your proof.",
  filed: "Your case is filed. You may go now; my answer will reach you by post.",
  typeInstead: "The recording machine is being difficult. Write it down for me instead, would you?",
  surfacedSeal: "Stamped. It goes on the pile.",
  declinedSeal: "Not today, I'm afraid.",
  held: "My eyes are failing me tonight. I have filed your case unread, and it will still be seen.",
} as const;

export type KeeperLineKey = keyof typeof KEEPER_LINES;
