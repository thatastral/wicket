# **WICKET**

### **A peculiar little way to get someone's attention.**

**Hacksgiving MVP \| Product Requirements Document**

## **1\. Product Overview**

Wicket is a voice-first, agentic attention gateway that helps people reach busy humans without getting buried in DMs, cold emails or notification noise.

Visitors enter a recipient's personal gateway, explain why they want to reach them through voice, complete a short contextual challenge if needed, and submit their case for review. Wicket evaluates the submission against the recipient's criteria and escalates qualified requests through email and a secondary notification channel.

**Tagline:** Don't get lost in the inbox. Get through the wicket.

## **2\. Problem**

People are technically reachable but practically inaccessible. Valuable pitches, introductions, ideas and opportunities get buried in overflowing inboxes and social DMs.

Recipients need a way to protect their attention without completely shutting people out. Visitors need a credible way to know their message has actually reached a review process.

## **3\. Target Users**

* **Recipients:** Founders, investors, creators, professionals and busy people who receive frequent unsolicited messages.  
* **Visitors:** People seeking introductions, pitching ideas, requesting opportunities, proposing collaborations or contacting recipients for legitimate reasons.

## **4\. Core Experience**

### **Recipient onboarding**

1. Enter their personal office.  
2. Speak naturally to Wicket about what they want to hear and what they don't.  
3. Agent converts their spoken preferences into editable criteria.  
4. Recipient approves their criteria.  
5. Connect email and Telegram notifications.  
6. Publish their personal Wicket link.

### **Visitor experience**

1. Open recipient's Wicket link.  
2. See a personalized door/nameplate.  
3. Enter the illustrated office experience.  
4. Speak their request using voice.  
5. Wicket asks one short, relevant challenge when appropriate.  
6. Visitor responds verbally.  
7. Agent evaluates the submission against recipient criteria.  
8. Qualified submissions are escalated.  
9. Visitor receives confirmation that their submission has been surfaced for review.

## **5\. Review Engine**

The agent must:

* Evaluate requests against recipient-defined criteria.  
* Extract relevant information from spoken submissions.  
* Identify missing information.  
* Generate one contextual challenge when necessary.  
* Evaluate challenge answers.  
* Produce a concise submission summary.  
* Escalate qualified requests.  
* Save submissions and conversation state.  
* Retry processing and notification failures.

Passing the gate guarantees a protected submission and a surfaced notification when delivery succeeds, not a guaranteed personal response.

## **6\. Notifications & Replies**

### **Recipient notifications**

* Email is the primary notification channel.  
* Telegram is the mandatory secondary notification channel.  
* Telegram recipients must connect through the bot and initiate the connection.  
* Notifications contain a concise summary and a secure review link.

### **Replies**

* Recipient opens the protected review page.  
* Recipient can respond, decline or defer.  
* Replies are sent to the visitor's email.  
* Visitor can reply directly to the email.  
* Replies are routed back to the same submission thread.

Email remains the universal reply channel for the MVP.

## **7\. Interface & Art Direction**

### **Visual concept**

An illustrated, interactive office with a slightly eccentric, vintage atmosphere. The experience blends a modern agent with a peculiar old office environment.

**Recipient environment:**

* Wooden desk.  
* Notebook.  
* Monitor.  
* Paper stacks.  
* Lamp.  
* Inbox tray.  
* Interactive hotspots.

**Visitor environment:**

* Illustrated door.  
* Recipient nameplate.  
* Entrance interaction.  
* Office interior.

**Interaction:**

* Voice-first.  
* Speech appears on a notepad or paper.  
* Clickable hotspots rather than full 3D movement.  
* Subtle animations: door opening, papers sliding, stamp effects and lighting.

The interface must remain clean, readable and functional. The game-like environment should not interfere with the core task.

## **8\. MVP Stack**

* **Frontend:** Next.js \+ React  
* **Styling:** Tailwind CSS  
* **Animation:** Motion  
* **AI:** Gemini  
* **Agent runtime:** Fly Sprite  
* **Database:** Supabase/Postgres  
* **Voice transcription:** AssemblyAI connector  
* **Push notifications:** Pushover connector  
* **Recipient notification:** Email \+ Telegram Bot API  
* **Reply system:** Email-based routing  
* **Deployment:** Fly.io

## **9\. Sprite Connectors**

Required connector usage:

* **AssemblyAI:** Voice transcription.  
* **Pushover:** Agent-driven push notification action.

Telegram is integrated directly through its Bot API and is not represented as a Sprite connector.

## **10\. Reliability & Safety**

* Persist submissions before agent processing.  
* Retry failed processing and notifications.  
* Maintain submission and notification status.  
* Protect recipient review links.  
* Rate-limit submissions.  
* Treat visitor inputs and links as untrusted.  
* Prevent arbitrary URL execution or unsafe browsing.  
* Do not silently discard submissions.  
* Provide a fallback if voice transcription fails.  
* Avoid misleading visitors about whether a recipient has personally seen or responded.

## **11\. MVP Scope**

**Build:**

* Recipient onboarding.  
* Voice-based criteria setup.  
* Personal gate link.  
* Visitor voice submission.  
* One contextual challenge.  
* Qualification engine.  
* Protected review dashboard.  
* Email notification.  
* Telegram notification.  
* Email reply loop.  
* Illustrated office/door interface.  
* Fly Sprite agent.  
* AssemblyAI \+ Pushover connector usage.

**Defer:**

* Slack.  
* Multiple challenge rounds.  
* 3D navigation.  
* Analytics dashboard.  
* Reputation system.  
* Automated recipient replies.  
* Social networking.  
* Arbitrary link research.  
* Additional integrations.

## **12\. Success Criteria**

* A recipient can set up and publish their gateway.  
* A visitor can complete the submission using voice.  
* The agent can evaluate and escalate a submission.  
* The recipient receives email and Telegram notification.  
* The recipient can reply.  
* The visitor receives the reply and can respond.  
* Failed processing and delivery do not silently lose submissions.  
* The entire flow can be demonstrated end-to-end.

## **13\. Product Story**

The internet made everyone reachable. Nobody is actually reachable anymore.

Wicket replaces inbox roulette with a door. Speak your case, earn a review, and get your message to the person it was meant for.

**Wicket: Don't get lost in the inbox. Get through the wicket.**

