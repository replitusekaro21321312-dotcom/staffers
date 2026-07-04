# Discord Staff Application Bot

A Discord bot with a `/setupstaff` command that posts a staff application panel with 4 position buttons. Applications are sent to a review channel where admins can approve or deny them.

## Requirements

- [Node.js](https://nodejs.org/) v18 or higher
- A Discord bot token from the [Discord Developer Portal](https://discord.com/developers/applications)

## Setup

### 1. Create a Discord Bot

1. Go to https://discord.com/developers/applications
2. Click **New Application** → give it a name
3. Go to the **Bot** tab → click **Reset Token** → copy the token
4. Under **Privileged Gateway Intents**, enable **Server Members Intent**
5. Go to **OAuth2** → copy the **Client ID**

### 2. Invite the Bot to Your Server

Use this URL (replace `YOUR_CLIENT_ID`):
```
https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=8&scope=bot+applications.commands
```

Permission value `8` = Administrator (needed to assign roles and read channels).

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Edit `.env`:
```
DISCORD_BOT_TOKEN=your_bot_token_here
DISCORD_CLIENT_ID=your_application_client_id_here
DISCORD_GUILD_ID=your_server_id_here
```

**How to get your Guild/Server ID:**
- Enable Developer Mode in Discord (User Settings → Advanced → Developer Mode)
- Right-click your server icon → **Copy Server ID**

### 4. Install Dependencies

```bash
npm install
```

### 5. Run the Bot

```bash
npm start
```

Or for auto-restart on file changes (development):
```bash
npm run dev
```

## Usage

Type `/setupstaff` in any channel where the bot has permission. Only administrators can use this command.

## Important Notes

- The bot's role must be **above all staff roles** in your server's role list for it to assign them.
- The applications channel ID is hardcoded as `1522800747014651944` — change it in `src/index.ts` if needed.
- The bot sends approved/denied DMs to applicants. If their DMs are closed, the application still posts but the DM is skipped gracefully.

## Role Assignments on Approval

| Position | Roles Granted |
|---|---|
| Moderator | `@1456894990897647648`, `@1458408744735084679` |
| Partnership Manager | `@1456894990897647648`, `@1482401689695686686` |
| Manager | `@1456894990897647648`, `@1457074376909258986` |
| Developer | `@1520056500293337118`, `@1456894990897647648` |
