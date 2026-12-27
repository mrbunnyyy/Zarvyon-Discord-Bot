# ZARVYON — BUILDING THE FUTURE

## Setup
1. Install Node.js 20.10+.
2. Copy `.env.example` to `.env`; fill in `DISCORD_TOKEN` and `OWNER_ID`.
3. Enable Server Members, Message Content and Message Reactions intents in the Discord Developer Portal.
4. Run `npm install`, then `npm start`.

## Commands
- `!ZARVYON` — owner-only settings panel.
- `!xp [@member]` and `!level [@member]` — member profile.
- `!answers` — reviewer question list.

## Features in this build
- Chat XP: 5 XP per member per 60 seconds.
- Configurable reaction XP: owner/reward-giver reacts to another member's message with selected emoji.
- Question rewards: choose a text/forum channel, set mark emoji and XP, authorize reviewers by Discord user ID. Reviewers react to an answer with the mark emoji; the answer author receives XP and the bot replies:
  # Answered
  -# Answered By @member
  Marked By @reviewer
- Enable/disable `!xp` and `!level` from the panel.
- Persistent XP/settings JSON data.

## Notes
- XP formula: floor(sqrt(total XP / 100)).
- Bot requires View Channels, Send Messages, Embed Links, Read Message History, Add Reactions.
- This is a source build; it has not been tested in a live Discord server. Test in a private server before deployment.
- Never share your bot token.
