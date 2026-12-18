# Notes to Quiz

An AI-powered web app that converts educational notes into interactive multiple-choice quizzes. Built for HACK DAY 2026 (Challenge 03: Notes to Quiz) at MRVTC.

## Problem
Students spend a lot of time turning class notes into practice questions, so many skip self-testing and only re-read. Notes to Quiz does this in one click.

## Features
- Paste notes or upload a .txt file
- Choose the number of questions (3 to 15) and difficulty
- AI-generated multiple-choice questions with 4 options each
- Correct answer highlighted, with an explanation of why it is correct
- Score and accuracy percentage with a full review at the end
- "New questions" generates a fresh set from the same notes
- Friendly error messages for empty or too-short notes

## Google Technologies
- **Google AI Studio**: used to build and prototype the app
- **Gemini API**: reads the notes and generates questions, options, answers and explanations, using structured JSON output
- **Google Cloud Run**: hosts the live app

## How It Works
1. The student pastes or uploads notes.
2. The app validates the input (empty or very short notes show a message).
3. Notes are sent to Gemini with a prompt to write questions based only on those notes.
4. Gemini returns JSON (question, 4 options, correct answer index, explanation).
5. The app renders the quiz, checks answers, and shows the score, accuracy and review.

## Live Demo
https://notes-to-quiz-406091497990.asia-southeast1.run.app

## Team
TEAM-SVAN: Kandagatla Varshitha, Brahmmarouthu Shashank, Dodla Ashwini, Dasari Sri Nitya

## Note
AI can make mistakes, so check answers against your own notes.
