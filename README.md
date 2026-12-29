<div align="center">

<img src="app/icon.png" width="96" alt="Jamroom logo">

# Jamroom

**English** · [Bahasa Indonesia](README.id.md)

**One room, one playlist. Everyone hears the same song at the same second.**

Listen to music together in the browser, with commands like a Discord music bot.<br>
Free, with no API key.

[![Try it](https://img.shields.io/badge/Try_it-1ED760?style=for-the-badge&logo=vercel&logoColor=black)](https://jamroom-mit.vercel.app)
[![Deploy to Vercel](https://img.shields.io/badge/Deploy_to_Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Faveril7%2Fjamroom)

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB)
![Node.js 20.9+](https://img.shields.io/badge/Node.js-20.9+-339933?logo=nodedotjs&logoColor=white)
![No API key](https://img.shields.io/badge/API_key-not_needed-1ED760)

<br>

<img src="docs/room.png" alt="A Jamroom room: radio on the left, equalizer and queue in the middle, chat on the right">

<sub>The song titles, artists, and covers in every image on this page are made up.</sub>

</div>

## Features

<table>
<tr>
<td width="50%" valign="top">

### An equalizer that follows the song

<img src="docs/equalizer.gif" alt="Equalizer bars moving with the song">

The bars read the frequencies of the song that is playing, from bass to treble. For YouTube the animation is simulated, because its audio data is closed.

</td>
<td width="50%" valign="top">

### 24/7 lofi radio

<img src="docs/radio.png" alt="The Chillhop station playing">

Bored of the playlist? Pick one of 9 stations. The queue is saved and picks up where it stopped.

</td>
</tr>
<tr>
<td width="50%" valign="top" align="center">

### Music bot commands

<img src="docs/commands.png" width="300" alt="Command suggestions appear after typing a slash">

Type `/` in the chat and the options appear.

</td>
<td width="50%" valign="top" align="center">

### Works on phones

<img src="docs/mobile.png" width="260" alt="Jamroom on a phone screen">

Music, radio, and chat on one screen.

</td>
</tr>
</table>

- **In sync for everyone.** Pausing, seeking, and changing songs apply to the whole room.
- **Almost no gap between songs.** The next song is loaded before its turn.
- **Paste a link.** YouTube songs and playlists, Spotify songs, and Audius all work.
- **DJ mode.** Lock the room so only DJs control the music. Everyone else can vote to skip.
- **Automatic lofi.** The radio can start by itself when the queue ends.
- **Two languages.** Switch between English and Indonesian with the **EN / ID** button. Each person reads the bot's messages in their own language.

## Quick start

You need [Node.js](https://nodejs.org) 20.9 or newer.

```bash
git clone https://github.com/averil7/jamroom.git
cd jamroom
npm install
npm run build
npm start
```

Open <http://localhost:3000>, create a room, then type `/lofi`.

Rooms are saved in the `.data` folder, so they survive a restart. A room that goes unused for 7 days is deleted.

<details>
<summary><b>Invite friends to a room on your own computer</b></summary>

<br>

Install [cloudflared](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/), then run this in a second terminal:

```bash
cloudflared tunnel --url http://localhost:3000
```

Share the `https://….trycloudflare.com` address it prints. No account is needed. The address changes every time, and your computer has to stay on.

</details>

<details>
<summary><b>Deploy to Vercel</b></summary>

<br>

Vercel doesn't keep data in memory, so you need Redis. There is a free plan, but it requires an account.

1. Click **Deploy to Vercel** above, or push this repo to GitHub and import it in Vercel.
2. In Vercel, open **Storage**, add **Upstash Redis**, and connect it to the project.
3. Redeploy.

To save quota, a room is checked every 2 seconds when other people are in it, and every 6 seconds when you are alone.

</details>

## Commands

Type them in the chat box, starting with `/` or `!`.

| Command | What it does |
| --- | --- |
| `/play <title or link>` | Add a song. Write the artist first, then the title |
| `/skip` | Skip the song, or vote if the room is locked |
| `/pause` `/resume` `/stop` | Pause, resume, stop |
| `/lofi [station]` | Turn on 24/7 radio |
| `/playlist` | Turn off the radio, back to the last song |

<details>
<summary><b>All commands</b></summary>

<br>

| Command | What it does |
| --- | --- |
| `/yt <title or link>` | Add a song from YouTube. Tick **Allow YouTube** first |
| `/queue` `/np` | Show the queue, show the current song |
| `/loop off` `/loop track` `/loop queue` | Repeat mode |
| `/seek 1:30` | Jump to a time |
| `/jump 3` `/remove 3` `/move 5 2` | Play, remove, or move a song |
| `/shuffle` `/clear` | Shuffle or clear the queue |
| `/volume 50` `/join` `/leave` `/help` | Only affect your own device |

Radio stations: `lofi`, `chillhop`, `hunter`, `hotmix`, `classic`, `jazzhop`, `cafe`, `sleep`, `vapor`.

</details>

## Music sources

| Source | Video | Sign-in |
| --- | :---: | --- |
| 24/7 radio | No | Not needed |
| [Audius](https://audius.co) (default search) | No | Not needed |
| YouTube (optional, off by default) | Small player | YouTube may ask for it |

YouTube songs in the queue are replaced with an audio version automatically. If there is no match, the song is skipped unless **Allow YouTube** is ticked.

<details>
<summary><b>Questions and answers</b></summary>

<br>

**Why can't I find a song?**<br>
The Audius catalog is smaller than YouTube's. Many major-label songs are missing, or exist only as remixes and covers.

**Why not just hide the YouTube video?**<br>
YouTube requires its player to be visible, at least 200 x 200 pixels.

**I'm signed in to YouTube. Why does it still ask?**<br>
Firefox keeps cookies separate for each site. Click the shield icon to the left of the address and turn off Enhanced Tracking Protection for the Jamroom site. In other browsers, allow third-party cookies.

**Why did YouTube search suddenly stop working?**<br>
It uses an internal endpoint of the YouTube site, not an official API, so it can change. The code is in `lib/youtube.js`.

</details>

## Settings

All of these are optional, except Redis on Vercel. See [`.env.example`](.env.example).

| Variable | Purpose |
| --- | --- |
| `DJ_PIN` | DJ PIN for every room. The default is `123456`, so you should change it |
| `ADMIN_PASSWORD` | Spare DJ password |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Redis storage, required on Vercel |
| `DATA_DIR` | Folder where rooms are saved. The default is `.data` |

Whoever creates a room becomes its DJ. Others can use the **Become DJ** button with the PIN.

## Development

```bash
npm run dev   # development server
npm test      # tests for room rules, commands, song matching, and translations
```

| Location | Contents |
| --- | --- |
| `lib/room.js` | Room rules, used by the server and the browser |
| `lib/i18n.js` | Every text in both languages |
| `lib/stations.js` | Radio stations |
| `lib/match.js` | Matches YouTube songs to audio versions |
| `components/usePlayer.js` | Audio and YouTube player |
| `components/Equalizer.js` | Equalizer animation |

**Adding a language:** open `lib/i18n.js`, then add one entry to `LANGS` and one set of texts to `MSG`. The button appears by itself.

<div align="center">
<br>

Made by [Rayhan (@rayhnr_)](https://www.instagram.com/rayhnr_)

</div>
