# CerebroAegis — App Overview

**Free, bilingual stroke & TIA screening for every community.**
By Ashrit Talluri, Aditya Mirchandani & Angad Singh · 770-649-3107

Every untreated minute of a stroke costs ~1.9 million neurons. CerebroAegis turns any
phone into a rapid full BE-FAST screener (Balance, Eyes, Face, Arms, Speech — Time) with a live symptom clock — installable, offline-capable, English & Español.

## The 2-minute screening
- **Face** — MediaPipe tracks 478 landmarks on-device; measures smile droop & eye asymmetry with live lighting/distance coaching.
- **Arms** — motion sensors run a clinical pronator-drift test, arm vs. arm, with countdown ring and voice cues.
- **Speech** — read a random clinical phrase; Whisper transcription + slur scoring online, real acoustic analysis offline, playback for caregivers.
- Observer fallbacks on every test · caregiver mode · practice drills · time-last-known-well captured up front.

## When danger shows
Auto-opening emergency screen: one-tap 911 · live GPS · prefilled family SMS · "do these now" checklist ·
full-screen Medical ID for EMS · attention alarm (siren + strobe) · Claude bilingual explanation informed by
a six-factor risk profile · results PDF for the ER · "see a doctor" calendar reminder.

## TIA diary
Effortless episode logging (tap chips, or describe it out loud and AI fills the form) · 8-week trend chart ·
red-flag clustering alerts · screening history · clinician PDF with AI-written narrative.

## Preparedness & trust
Family Readiness score (6 steps) · printable BE-FAST fridge card with your family plan · monthly practice-drill
calendar reminder · stroke-signs quiz · education section. Data lives on-device; optional accounts back up only
the diary; export/import anytime; no ads or tracking; reviews publish only after founder approval.

## Tech
Landing (/) · app (/app) · auth (/auth) on one small Express server proxying Claude + OpenAI (keys never reach
the browser). No frameworks or build step. PWA + service worker precache the whole app incl. on-device ML.
Six releases, each passing a 35+ assertion automated suite with zero errors. One-click Render deploy included.

> CerebroAegis is a screening aid, not a medical device or diagnosis. In an emergency, call 911 first.
